/*
 * INFU RETRO 폴대 펌웨어 — ESP32-S3 (Arduino-ESP32 3.x)
 *
 *  ADS1232 ×2 (80 SPS, 채널 전환) → 채널별 1초 중앙값 → g 환산
 *  → infu_core (칼만 · 적응 차분 · 4×4 CNN · 지속 확인 FSM) → MQTT
 *
 *  전송은 두 가지 중 하나 (시리얼 명령으로 선택, NVS 저장):
 *   · HTTPS (서버리스 운영 기본): server https://infutech-server.vercel.app + key <장치 키>
 *       POST /api/v1/device/{id}/telemetry|event|status, 헤더 X-Device-Key
 *       응답 {"cmds":[...], "interval": 초, "time": ms} — 명령 수신 · 전송 간격 · 시각 동기화
 *       네트워크 전송은 별도 태스크(코어 0)에서 — 1 Hz 측정 루프가 절대 막히지 않는다.
 *       이벤트는 큐에 쌓아 성공할 때까지 재전송(지수 백오프), 텔레메트리는 최신값만.
 *   · MQTT (사내 브로커가 있을 때):
 *    infu/v1/pole/{id}/telemetry  2초, QoS0
 *    infu/v1/pole/{id}/event      즉시, QoS1 (연결 끊김 중에는 큐에 쌓았다가 재전송)
 *    infu/v1/pole/{id}/status     retained, LWT = {"online":false}
 *    infu/v1/pole/{id}/cmd        구독: config / ack / tare / reset / buzzer
 *
 *  시리얼 명령 (115200): help 참조. 보정값·Wi-Fi·브로커·폴대 ID는 NVS에 저장된다.
 */
#include <WiFi.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include <time.h>
#include "mqtt_client.h"
#include "esp_http_client.h"
#include "esp_crt_bundle.h"
#include "board.h"
#include "ads1232.h"
#include "infu_core.h"
#include "infu_weights.h"
#if __has_include("secrets.h")
#include "secrets.h"
#else
#include "secrets.example.h"
#endif

#define FW_VERSION "infu-1.0.0"

// ─── 전역 ──────────────────────────────────────────────────────────────
static Ads1232 adc1(PIN_U1_DOUT, PIN_U1_SCLK, PIN_U1_A0, PIN_U1_PDWN);
static Ads1232 adc2(PIN_U2_DOUT, PIN_U2_SCLK, PIN_U2_A0, PIN_U2_PDWN);
static Preferences nvs;
static infu_channel_t ch[N_CH];
static infu_output_t last[N_CH];
static bool hasLast[N_CH];
static double rawNow[N_CH];          // 최근 1초 원시값 (영점 명령용)
static double offs[N_CH], scale[N_CH];   // g = (raw - off) * scale

static String poleId, wifiSsid, wifiPass, mqttUri, mqttUser, mqttPass;
static String serverUrl, deviceKey;        // HTTPS 모드 (serverUrl 이 있으면 HTTPS)
static bool httpsMode = false;
static volatile int telSec = 2;            // 텔레메트리 간격: MQTT 2초, HTTPS 는 서버가 정해 줌(기본 10초)
static volatile bool linkUp = false;       // HTTPS: 마지막 전송 성공 여부
static volatile bool statusPending = true; // HTTPS: 부팅 · 재접속 때 status 전송
static portMUX_TYPE telMux = portMUX_INITIALIZER_UNLOCKED;
static char telBuf[1536];
static volatile bool telReady = false;
static char topicTel[64], topicEvt[64], topicSta[64], topicCmd[64];
static esp_mqtt_client_handle_t mqtt;
static volatile bool mqttUp = false;
static uint32_t bootId, seq;
static bool buzzerManual = false;

// MQTT 태스크 → loop 로 명령 전달 (경합 없이)
struct CmdMsg { char buf[384]; };
static QueueHandle_t cmdQ;
// 연결이 끊겼을 때 쌓아 두는 이벤트
struct EvtMsg { char buf[512]; };
static QueueHandle_t evtQ;

// ─── 유틸 ──────────────────────────────────────────────────────────────
static uint64_t nowMs() {
  struct timeval tv; gettimeofday(&tv, nullptr);
  return tv.tv_sec > 1700000000 ? (uint64_t)tv.tv_sec * 1000 + tv.tv_usec / 1000 : 0;   // NTP 전이면 0 (서버가 수신 시각 사용)
}

static int batteryPct(float v) {   // 1셀 Li-ion 개방전압 근사 곡선
  static const float V[] = {3.30, 3.50, 3.60, 3.70, 3.75, 3.80, 3.85, 3.92, 4.00, 4.10, 4.20};
  for (int i = 1; i < 11; i++) if (v < V[i]) return (int)(10 * (i - 1) + 10 * (v - V[i - 1]) / (V[i] - V[i - 1]));
  return 100;
}

static void loadConfig() {
  nvs.begin("infu", false);
  uint8_t mac[6]; WiFi.macAddress(mac);
  char def[24]; snprintf(def, sizeof def, "IVP-%02X%02X%02X", mac[3], mac[4], mac[5]);
  poleId   = nvs.getString("id", def);
  wifiSsid = nvs.getString("ssid", WIFI_SSID);
  wifiPass = nvs.getString("pass", WIFI_PASSWORD);
  mqttUri  = nvs.getString("uri", MQTT_URI);
  mqttUser = nvs.getString("muser", MQTT_USER);
  mqttPass = nvs.getString("mpass", MQTT_PASSWORD);
  serverUrl = nvs.getString("srv", "");
  deviceKey = nvs.getString("dkey", "");
  while (serverUrl.endsWith("/")) serverUrl.remove(serverUrl.length() - 1);
  httpsMode = serverUrl.startsWith("https://") || serverUrl.startsWith("http://");
  for (int i = 0; i < N_CH; i++) {
    char k[8];
    snprintf(k, sizeof k, "off%d", i); offs[i] = nvs.getDouble(k, 0);
    snprintf(k, sizeof k, "scl%d", i); scale[i] = nvs.getDouble(k, 0.001);   // 보정 전 기본값
  }
  snprintf(topicTel, sizeof topicTel, "infu/v1/pole/%s/telemetry", poleId.c_str());
  snprintf(topicEvt, sizeof topicEvt, "infu/v1/pole/%s/event", poleId.c_str());
  snprintf(topicSta, sizeof topicSta, "infu/v1/pole/%s/status", poleId.c_str());
  snprintf(topicCmd, sizeof topicCmd, "infu/v1/pole/%s/cmd", poleId.c_str());
}

// ─── MQTT ──────────────────────────────────────────────────────────────
static void publishStatus(bool online) {
  JsonDocument d;
  d["online"] = online; d["fw"] = FW_VERSION; d["boot"] = String(bootId);
  d["ip"] = WiFi.localIP().toString();
  char b[160]; size_t n = serializeJson(d, b, sizeof b);
  esp_mqtt_client_publish(mqtt, topicSta, b, n, 1, 1);
}

static void flushEvents() {
  EvtMsg m;
  while (mqttUp && xQueueReceive(evtQ, &m, 0) == pdTRUE)
    esp_mqtt_client_publish(mqtt, topicEvt, m.buf, 0, 1, 0);
}

static void onMqtt(void *, esp_event_base_t, int32_t id, void *data) {
  auto *e = (esp_mqtt_event_handle_t)data;
  switch ((esp_mqtt_event_id_t)id) {
    case MQTT_EVENT_CONNECTED:
      mqttUp = true;
      esp_mqtt_client_subscribe(mqtt, topicCmd, 1);
      publishStatus(true);
      Serial.println("[mqtt] 연결");
      break;
    case MQTT_EVENT_DISCONNECTED:
      mqttUp = false;
      Serial.println("[mqtt] 끊김");
      break;
    case MQTT_EVENT_DATA:
      if (e->data_len > 0 && e->data_len < (int)sizeof(CmdMsg::buf) && e->total_data_len == e->data_len) {
        CmdMsg m; memcpy(m.buf, e->data, e->data_len); m.buf[e->data_len] = 0;
        xQueueSend(cmdQ, &m, 0);
      }
      break;
    default: break;
  }
}

static void startMqtt() {
  static char lwt[96];
  snprintf(lwt, sizeof lwt, "{\"online\":false,\"fw\":\"%s\",\"boot\":\"%lu\"}", FW_VERSION, (unsigned long)bootId);
  esp_mqtt_client_config_t c = {};
  c.broker.address.uri = mqttUri.c_str();
  if (mqttUri.startsWith("mqtts")) c.broker.verification.crt_bundle_attach = esp_crt_bundle_attach;
  c.credentials.client_id = poleId.c_str();
  if (mqttUser.length()) { c.credentials.username = mqttUser.c_str(); c.credentials.authentication.password = mqttPass.c_str(); }
  c.session.keepalive = 15;
  c.session.last_will.topic = topicSta;
  c.session.last_will.msg = lwt;
  c.session.last_will.qos = 1;
  c.session.last_will.retain = 1;
  c.network.reconnect_timeout_ms = 3000;
  c.buffer.size = 2048;
  mqtt = esp_mqtt_client_init(&c);
  esp_mqtt_client_register_event(mqtt, MQTT_EVENT_ANY, onMqtt, nullptr);
  esp_mqtt_client_start(mqtt);
}

// ─── 이벤트 · 텔레메트리 ───────────────────────────────────────────────
static const char *EV_NAMES[] = {"BAG_HUNG", "BAG_REMOVED", "BAG_CHANGED", "MONITOR_START", "CALIB_RETRY",
                                 "ALARM_FREE_FLOW", "ALARM_OCCLUSION", "RECOVERED", "LOW", "EMPTY", "HELD"};

static void sendEvent(int i, const char *type, const infu_output_t *o) {
  JsonDocument d;
  d["id"] = poleId + "-" + String(bootId) + "-" + String(++seq);
  d["ts"] = nowMs(); d["ch"] = i + 1; d["type"] = type;
  if (o) {
    const infu_channel_t &c = ch[i];
    if (o->has_probs) { JsonArray p = d["p"].to<JsonArray>(); for (int k = 0; k < 3; k++) p.add(o->probs[k]); }
    JsonArray pat = d["pat"].to<JsonArray>();
    for (int k = 0; k < INFU_WINDOW; k++) pat.add(c.ring[k]);
    d["w"] = o->w; d["flow"] = o->flow_mlh; d["rem"] = o->remaining_ml;
  }
  EvtMsg m; serializeJson(d, m.buf, sizeof m.buf);
  if (!httpsMode && mqttUp) esp_mqtt_client_publish(mqtt, topicEvt, m.buf, 0, 1, 0);
  else if (xQueueSend(evtQ, &m, 0) != pdTRUE) {   // 가득 차면 가장 오래된 것을 버린다
    EvtMsg drop; xQueueReceive(evtQ, &drop, 0); xQueueSend(evtQ, &m, 0);
  }
  Serial.printf("[event] CH%d %s\n", i + 1, type);
}

static void sendTelemetry() {
  if (!httpsMode && !mqttUp) return;
  float vbat = analogReadMilliVolts(PIN_VBAT) * VBAT_DIVIDER / 1000.0f;
  bool usb = digitalRead(PIN_PGOOD_N) == LOW, chg = digitalRead(PIN_CHG_N) == LOW;
  JsonDocument d;
  d["ts"] = nowMs(); d["seq"] = seq; d["fw"] = FW_VERSION; d["rssi"] = WiFi.RSSI();
  JsonObject b = d["bat"].to<JsonObject>();
  b["pct"] = batteryPct(vbat); b["mv"] = (int)(vbat * 1000); b["chg"] = chg; b["usb"] = usb;
  JsonArray a = d["ch"].to<JsonArray>();
  for (int i = 0; i < N_CH; i++) {
    if (!hasLast[i]) continue;
    const infu_output_t &o = last[i];
    JsonObject c = a.add<JsonObject>();
    c["i"] = i + 1; c["ph"] = infu_phase_name(o.phase); c["w"] = o.w; c["flow"] = o.flow_mlh;
    c["rem"] = o.remaining_ml < 0 ? 0 : o.remaining_ml; c["eta"] = o.eta_s; c["fsm"] = infu_fsm_name(o.fsm);
    c["lab"] = o.label == LAB_NONE ? "" : infu_label_name(o.label);
    if (o.has_probs) { JsonArray p = c["p"].to<JsonArray>(); for (int k = 0; k < 3; k++) p.add(o.probs[k]); }
  }
  char buf[1536]; size_t n = serializeJson(d, buf, sizeof buf);
  if (httpsMode) {                                  // 네트워크 태스크가 가져가도록 최신값만 둔다
    portENTER_CRITICAL(&telMux); memcpy(telBuf, buf, n + 1); telReady = true; portEXIT_CRITICAL(&telMux);
    return;
  }
  esp_mqtt_client_publish(mqtt, topicTel, buf, n, 0, 0);
}

// ─── HTTPS 전송 (네트워크 태스크) ─────────────────────────────────────
static esp_http_client_handle_t http;
static char respBuf[2048];
static int respLen;

static esp_err_t onHttp(esp_http_client_event_t *e) {
  if (e->event_id == HTTP_EVENT_ON_DATA && respLen + e->data_len < (int)sizeof(respBuf) - 1) {
    memcpy(respBuf + respLen, e->data, e->data_len); respLen += e->data_len;
  }
  return ESP_OK;
}

static void handleResponse(const char *body) {
  JsonDocument d;
  if (deserializeJson(d, body)) return;
  for (JsonVariant c : d["cmds"].as<JsonArray>()) {
    CmdMsg m; serializeJson(c, m.buf, sizeof m.buf);
    xQueueSend(cmdQ, &m, 0);
  }
  int iv = d["interval"] | 0;
  if (iv >= 2 && iv <= 300) telSec = iv;
  uint64_t t = d["time"] | 0ULL;                    // NTP가 아직이면 서버 시각으로 맞춘다
  if (t > 1700000000000ULL && nowMs() == 0) {
    struct timeval tv = { (time_t)(t / 1000), (suseconds_t)((t % 1000) * 1000) };
    settimeofday(&tv, nullptr);
  }
}

/** true = 처리 끝(성공 또는 다시 보내도 소용없는 요청), false = 나중에 재시도 */
static bool httpPost(const char *kind, const char *body) {
  char url[224];
  snprintf(url, sizeof url, "%s/api/v1/device/%s/%s", serverUrl.c_str(), poleId.c_str(), kind);
  if (!http) {
    esp_http_client_config_t c = {};
    c.url = url; c.method = HTTP_METHOD_POST; c.timeout_ms = 15000; c.event_handler = onHttp;
    c.crt_bundle_attach = esp_crt_bundle_attach; c.keep_alive_enable = true;
    http = esp_http_client_init(&c);
  } else {
    esp_http_client_set_url(http, url);
  }
  esp_http_client_set_method(http, HTTP_METHOD_POST);
  esp_http_client_set_header(http, "Content-Type", "application/json");
  esp_http_client_set_header(http, "X-Device-Key", deviceKey.c_str());
  esp_http_client_set_post_field(http, body, strlen(body));
  respLen = 0;
  esp_err_t err = esp_http_client_perform(http);
  int code = esp_http_client_get_status_code(http);
  if (err != ESP_OK) {
    Serial.printf("[https] %s 연결 실패: %s\n", kind, esp_err_to_name(err));
    esp_http_client_cleanup(http); http = nullptr; linkUp = false;
    return false;
  }
  respBuf[respLen] = 0;
  if (code == 200) { if (!linkUp) Serial.println("[https] 서버 연결됨"); linkUp = true; handleResponse(respBuf); return true; }
  linkUp = false;
  Serial.printf("[https] %s → %d %s\n", kind, code, respBuf);
  // 401(키) · 503(수신 닫힘) · 5xx · 429 는 설정이 고쳐질 때까지 재시도, 그 밖의 4xx 는 버린다
  return code >= 400 && code < 500 && code != 401 && code != 408 && code != 429;
}

static void netTask(void *) {
  uint32_t backoff = 1000, nextTry = 0;
  bool wasUp = false;
  for (;;) {
    bool up = WiFi.isConnected();
    if (up && !wasUp) statusPending = true;           // Wi-Fi 재접속 → status 다시 알림
    wasUp = up;
    if (!up) { linkUp = false; vTaskDelay(pdMS_TO_TICKS(500)); continue; }
    if ((int32_t)(millis() - nextTry) < 0) { vTaskDelay(pdMS_TO_TICKS(50)); continue; }

    bool did = true, ok = true;
    EvtMsg m;
    if (statusPending) {
      JsonDocument d;
      d["online"] = true; d["fw"] = FW_VERSION; d["boot"] = String(bootId); d["ip"] = WiFi.localIP().toString();
      char b[192]; serializeJson(d, b, sizeof b);
      ok = httpPost("status", b);
      if (ok) statusPending = false;
    } else if (xQueuePeek(evtQ, &m, 0) == pdTRUE) {   // 이벤트 우선, 성공해야 큐에서 뺀다
      ok = httpPost("event", m.buf);
      if (ok) xQueueReceive(evtQ, &m, 0);
    } else if (telReady) {
      static char b[1536];
      portENTER_CRITICAL(&telMux); memcpy(b, telBuf, sizeof b); telReady = false; portEXIT_CRITICAL(&telMux);
      ok = httpPost("telemetry", b);
    } else {
      did = false;
    }
    if (!did) { vTaskDelay(pdMS_TO_TICKS(50)); continue; }
    if (ok) backoff = 1000;
    else { nextTry = millis() + backoff; backoff = backoff * 2 > 30000 ? 30000 : backoff * 2; }
  }
}

// ─── 명령 ──────────────────────────────────────────────────────────────
static void saveCal(int i) {
  char k[8];
  snprintf(k, sizeof k, "off%d", i); nvs.putDouble(k, offs[i]);
  snprintf(k, sizeof k, "scl%d", i); nvs.putDouble(k, scale[i]);
}

static void handleCmd(const char *json) {
  JsonDocument d;
  if (deserializeJson(d, json)) return;
  const char *t = d["type"] | "";
  int i = (d["ch"] | 0) - 1;
  bool okCh = i >= 0 && i < N_CH;
  if (!strcmp(t, "config") && okCh) {
    double rx = d["rx"] | 0.0, bag = d["bag"] | 500.0, tare = d["tare"] | 30.0;
    int drip = d["drip"] | 20;
    infu_channel_set_prescription(&ch[i], rx, bag, tare, drip);
    Serial.printf("[cmd] CH%d 처방 %.0f mL · %.0f mL/h · %d gtt/mL\n", i + 1, bag, rx, drip);
  } else if (!strcmp(t, "ack") && okCh) {
    infu_channel_ack(&ch[i]);
  } else if (!strcmp(t, "reset") && okCh) {
    double rx = 0, bag = 500, tare = ch[i].tare_g; int drip = 20;
    infu_channel_init(&ch[i], &INFU_WEIGHTS, tare, bag, rx, drip);
  } else if (!strcmp(t, "tare") && okCh) {
    offs[i] = rawNow[i]; saveCal(i);            // 빈 갈고리 상태에서 영점
    Serial.printf("[cmd] CH%d 영점 %.0f\n", i + 1, offs[i]);
  } else if (!strcmp(t, "buzzer")) {
    buzzerManual = d["on"] | false;
  }
}

static void serialCommand(String line) {
  line.trim();
  int sp = line.indexOf(' ');
  String c = sp < 0 ? line : line.substring(0, sp), a = sp < 0 ? "" : line.substring(sp + 1);
  if (c == "wifi") { int s = a.indexOf(' '); nvs.putString("ssid", a.substring(0, s)); nvs.putString("pass", s < 0 ? "" : a.substring(s + 1)); Serial.println("저장 · 재부팅"); ESP.restart(); }
  else if (c == "mqtt") { nvs.putString("uri", a); Serial.println("저장 · 재부팅"); ESP.restart(); }
  else if (c == "mqttauth") { int s = a.indexOf(' '); nvs.putString("muser", a.substring(0, s)); nvs.putString("mpass", s < 0 ? "" : a.substring(s + 1)); ESP.restart(); }
  else if (c == "server") { nvs.putString("srv", a); Serial.println(a.length() ? "HTTPS 서버 저장 · 재부팅" : "HTTPS 끔(MQTT 사용) · 재부팅"); ESP.restart(); }
  else if (c == "key") { nvs.putString("dkey", a); Serial.println("장치 키 저장 · 재부팅"); ESP.restart(); }
  else if (c == "id") { nvs.putString("id", a); Serial.println("저장 · 재부팅"); ESP.restart(); }
  else if (c == "tare") { int i = a.toInt() - 1; if (i >= 0 && i < N_CH) { offs[i] = rawNow[i]; saveCal(i); Serial.printf("CH%d 영점\n", i + 1); } }
  else if (c == "cal") {   // cal <ch> <g> : 알려진 무게를 건 상태에서 배율 보정
    int s = a.indexOf(' '); int i = a.substring(0, s).toInt() - 1; double g = a.substring(s + 1).toDouble();
    if (i >= 0 && i < N_CH && g > 0 && rawNow[i] != offs[i]) { scale[i] = g / (rawNow[i] - offs[i]); saveCal(i); Serial.printf("CH%d 배율 %.8f g/count\n", i + 1, scale[i]); }
  }
  else if (c == "status") {
    Serial.printf("id=%s wifi=%s ip=%s link=%s(%s) key=%s interval=%ds\n", poleId.c_str(), WiFi.isConnected() ? "OK" : "--",
                  WiFi.localIP().toString().c_str(), httpsMode ? "HTTPS" : "MQTT", (httpsMode ? linkUp : mqttUp) ? "OK" : "--",
                  deviceKey.length() ? "설정됨" : "없음", (int)telSec);
    for (int i = 0; i < N_CH; i++) if (hasLast[i])
      Serial.printf(" CH%d raw=%.0f w=%.2fg %s %s rem=%.0fmL flow=%.0fmL/h\n", i + 1, rawNow[i], last[i].w,
                    infu_phase_name(last[i].phase), infu_fsm_name(last[i].fsm), last[i].remaining_ml, last[i].flow_mlh);
  }
  else Serial.println("명령: wifi <ssid> <pw> | server <https://…> | key <장치키> | mqtt <uri> | mqttauth <user> <pw> | id <폴대ID> | tare <ch> | cal <ch> <g> | status");
}

// ─── 부저 ──────────────────────────────────────────────────────────────
static void updateBuzzer(uint32_t ms) {
  bool alarm = false;
  // 측정이 끊겨도 확인 전인 경보는 유지한다.
  for (int i = 0; i < N_CH; i++) if (ch[i].fsm == FSM_ALARM) alarm = true;
  bool on = buzzerManual ? ((ms / 150) % 2) : alarm ? ((ms % 1000) < 120 || ((ms % 1000) > 240 && (ms % 1000) < 360)) : false;
  digitalWrite(PIN_BUZZER, on);
}

// ─── setup / loop ─────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  pinMode(PIN_ADS_SPEED, OUTPUT); digitalWrite(PIN_ADS_SPEED, HIGH);   // 80 SPS
  pinMode(PIN_BUZZER, OUTPUT); digitalWrite(PIN_BUZZER, LOW);
  pinMode(PIN_CHG_N, INPUT); pinMode(PIN_PGOOD_N, INPUT);
  if (PIN_CALL_BTN >= 0) pinMode(PIN_CALL_BTN, INPUT_PULLUP);
  analogReadResolution(12);
  adc1.begin(); adc2.begin();

  WiFi.mode(WIFI_STA);
  loadConfig();
  bootId = esp_random() % 100000;
  cmdQ = xQueueCreate(8, sizeof(CmdMsg));
  evtQ = xQueueCreate(16, sizeof(EvtMsg));
  for (int i = 0; i < N_CH; i++) infu_channel_init(&ch[i], &INFU_WEIGHTS, 30.0, 500.0, 0.0, 20);

  Serial.printf("\nINFU RETRO %s · 폴대 %s\n", FW_VERSION, poleId.c_str());
  WiFi.setAutoReconnect(true);
  if (wifiSsid.length()) WiFi.begin(wifiSsid.c_str(), wifiPass.c_str());
  else Serial.println("Wi-Fi 미설정: 시리얼에서 'wifi <ssid> <pw>' 입력");
  configTzTime("KST-9", "pool.ntp.org", "time.google.com");
  if (httpsMode) {
    telSec = 10;
    if (!deviceKey.length()) Serial.println("장치 키 없음: 대시보드 [IV 폴대 → 장치 키 발급] 후 'key <키>' 입력");
    xTaskCreatePinnedToCore(netTask, "net", 8192, nullptr, 1, nullptr, 0);   // 측정 루프(코어 1)와 분리
    Serial.printf("HTTPS 모드 → %s\n", serverUrl.c_str());
  } else {
    startMqtt();
  }
}

void loop() {
  static uint32_t nextTick = millis() + 1000, tick = 0, lastBtn = 0;
  static String line;
  adc1.poll(); adc2.poll();

  CmdMsg m;
  while (xQueueReceive(cmdQ, &m, 0) == pdTRUE) handleCmd(m.buf);
  while (Serial.available()) { char c = Serial.read(); if (c == '\n') { serialCommand(line); line = ""; } else if (c != '\r') line += c; }
  if (mqttUp && uxQueueMessagesWaiting(evtQ)) flushEvents();

  if (PIN_CALL_BTN >= 0 && digitalRead(PIN_CALL_BTN) == LOW && millis() - lastBtn > 3000) {
    lastBtn = millis(); sendEvent(-1, "CALL_BUTTON", nullptr);
  }

  uint32_t now = millis();
  if ((int32_t)(now - nextTick) >= 0) {          // 1 Hz 파이프라인
    nextTick += 1000; tick++;
    for (int i = 0; i < N_CH; i++) {
      double raw;
      bool ok = (i < 2 ? adc1 : adc2).take(i % 2, raw);
      // 지난 측정값을 재전송하면 서버가 updatedAt과 종료 예상을 계속 연장한다.
      hasLast[i] = false;
      if (!ok) continue;
      double g = (raw - offs[i]) * scale[i];
      if (!isfinite(g)) continue;
      rawNow[i] = raw;
      infu_channel_step(&ch[i], g, &last[i]);
      uint32_t ev = last[i].events;
      hasLast[i] = (ev & EV_HELD) == 0;
      for (int b = 0; b < 11; b++)
        if ((ev & (1u << b)) && (1u << b) != EV_HELD && (1u << b) != EV_CALIB_RETRY) sendEvent(i, EV_NAMES[b], &last[i]);
    }
    if (tick % (uint32_t)telSec == 0) sendTelemetry();
  }
  updateBuzzer(now);
}
