# INFU RETRO 서비스 아키텍처 (v1)

4채널 수액 모니터링 보드(ESP32-S3 + ADS1232 ×2)를 이용한 병동 서비스.
기존 팀 저장소(Smart_IV_Pole)의 화면 구성과 도메인(환자 · 폴대 · 처방 · 알림)을 이어받고,
그 저장소에서 끊겨 있던 부분(펌웨어 MQTT 미사용, 백엔드 MQTT 핸들러 없음, 인증 없음, 푸시 없음)을 새로 설계했다.

```
 ESP32-S3 보드 ──MQTT/TLS──▶ Mosquitto ──▶ Spring Boot 서버 ──▶ PostgreSQL
 (온디바이스 CNN)  ◀──cmd───            │   (알림 엔진·CNN 재검증)
                                          ├──STOMP/WebSocket──▶ 웹 대시보드 (간호사, React)
                                          ├──REST────────────▶ 앱 (환자·보호자, Flutter)
                                          └──푸시(FCM, 선택)──▶ 앱
 장치 시뮬레이터(Python, 같은 파이프라인·같은 가중치) ──MQTT──▶ (하드웨어 없이 전체 시연)
```

| 디렉터리 | 내용 |
|---|---|
| `ml/` | 기준 파이프라인(`infu/core.py`), 합성 신호, CNN 학습 · 온도 보정 · int8 양자화, 펌웨어용 가중치 · 골든 벡터 생성 |
| `firmware/` | PlatformIO(ESP32-S3, Arduino). `lib/infu_core`는 하드웨어 독립 C 코드로 PC에서 골든 벡터 테스트 |
| `server/` | Spring Boot 3.5 / Java 21 — MQTT 수집, REST, STOMP, 알림 엔진, JWT 인증, Flyway |
| `web/` | React 19 + Vite + TypeScript + Tailwind 4 — 간호사 대시보드 |
| `app/` | Flutter — 환자 · 보호자 앱 INFUTECH (기존 MEDIPOLE 화면 계승) |
| `simulator/` | 폴대 N대 × 4채널 가상 장치 (Python, MQTT) |
| `broker/` | Mosquitto 설정, `docker-compose.yml` |

## 1. 장치 처리 (펌웨어 = `ml/infu/core.py`와 같은 계산)

채널마다 1초에 한 번: 이상치 게이트 → 칼만 필터 → 단계(IDLE · SETTLING · CALIB · MONITOR) →
m초 차분 유속 → 3단계 부호 s(t) → 16칸 링버퍼 → 4×4 CNN(659 파라미터, 온도 보정) →
지속 확인(k회 연속 · 확률 문턱) → 알림. 처방 유속이 내려오면 자가측정 대신 처방값을 기준으로 쓴다.

판정은 두 갈래(이중 트랙)로 한다. 입력은 무게뿐이고, 장치는 판정이 끝난 상태값만 내보낸다.

| 트랙 | 무엇을 보나 | 알리는 것 |
|---|---|---|
| 1. 패턴 (CNN) | 16초 유속 부호 패턴 4×4 | 급속 감소(`FREE_FLOW`) · 투여 중단(`OCCLUSION`) |
| 2. 물리 규칙 | 칼만 무게 자체 | 물리 확인(장기 평균 유속) · **역류·외력**(`BACKFLOW`: 최근 60초 최저보다 5 g 이상 무거운 상태가 5초) · **잔량 부족**(`LOW`: 50 mL 이하, 작은 백은 25 %) · 소진(`EMPTY`: 10 mL 이하) |
| 폴대 단위 | 네 갈고리의 무게 · 1초 내 흔들림 폭 | **폴대 전도**(`POLE_FALL`: 걸려 있던 백이 3초 안에 모두 사라지고, 동시 분리 · 직전 충격 · 빈 갈고리 영점 틀어짐 중 하나) · 충격(`POLE_IMPACT`, 기록만) |

- CNN 가중치는 `infu_weights.h`의 상수 배열로 펌웨어에 들어 있다 (float 659개 ≈ 2.6 kB, int8 판 포함). 가중치 파일 · 파일 시스템 · 다운로드 없이 전원만 넣으면 동작한다.
- 보드에 가속도 센서가 없어 전도는 무게로 추정한다. 문턱값(15 g 흔들림, 8 g 영점 이동)은 설계값이며 실기에서 맞춰야 한다.
- 센서 점검: ADS1232가 5초 동안 변환을 내지 않거나 3초 연속 포화하면 `SENSOR_FAULT` (로드셀 단선 · 커넥터 빠짐).

### 보드 기능 ↔ 펌웨어 (발표 자료 10 · 13쪽 기준)

| 회로 · 기능 | 펌웨어 | 확인 |
|---|---|---|
| ADS1232 ×2, 로드셀 H1~H4 (24비트, 80 SPS, A0 채널 전환) | `ads1232.h` — 전환 후 4변환 버림 + 6변환 평균, 1초 중앙값 | ESP32-S3 빌드 · 실기 미검증 |
| ESP32-S3-WROOM-2-N32R16V (Octal 플래시 · PSRAM) | 핀 1 · 4~15만 사용 (33~37 미사용), `opi` 설정 | 빌드 통과 |
| Wi-Fi | MQTT(TLS 선택) · NTP | 빌드 통과 |
| BLE | **사용하지 않음** — 설정은 USB 시리얼로 한다 | 미구현 |
| USB-C (CDC 시리얼) | 설정 명령 · 로그 | 빌드 통과 |
| 배터리(BQ24074 `/CHG` · `/PGOOD`, 분압 ADC1) | 전압 · 잔량 % · 충전 · 외부 전원 → telemetry `bat`, 15 % 미만은 서버가 알림 | 빌드 통과 |
| 부저 (2N7002) | 채널 경보 · 폴대 전도 · 위치 확인(`identify`) · 확인(ACK) 시 정지 | 빌드 통과 |
| 투여 중단 · 급속 감소 · 역류/외력 · 잔량 부족 · 폴대 전도 | 위 표 | Python ↔ C 골든 일치 |
| 기기 오프라인 | MQTT LWT + 서버 30초 무수신 | 통합 시험 |

## 2. MQTT 계약 (`infu/v1/pole/{poleId}/…`)

| 토픽 | 방향 | QoS · retain | 주기 | 페이로드 |
|---|---|---|---|---|
| `telemetry` | 장치→서버 | 0 | 2 s | `{ts, seq, fw, ai, pole, bat:{pct, mv, chg, usb}, rssi, fault:[ch…], ch:[{i, ph, w, flow, rem, eta, fsm, lab, alm, p:[n,ff,oc]}]}` |
| `event` | 장치→서버 | 1 | 발생 시 | `{id, ts, ch, type, p:[3], pat:[16], w, flow, rem}` (`ch` 0 = 폴대 단위) |
| `status` | 장치→서버 | 1 · retain (LWT) | 접속 · 끊김 | 자기소개 `{online, fw, boot, ip, mac, chip, model, nch, use, tel}` / LWT `{online:false}` / 제거 `{online:false, removed:true}` |
| `cmd` | 서버→장치 | 1 | 명령 시 | `{type:"config", ch, rx, bag, tare, drip}` · `{type:"ack", ch, id}` (`ch` 없음 = 폴대 전도 확인) · `{type:"tare", ch}` · `{type:"buzzer", on}` · `{type:"reset", ch}` · `{type:"identify", sec}` · `{type:"interval", sec}` · `{type:"leave"}` |
| `infu/v1/fleet/cmd` | 서버→모든 장치 | 1 | 명령 시 | `{type:"announce"}` · `{type:"buzzer", on}` · `{type:"interval", sec}` 만 받는다 |

**브로커 중심 구조 (즉시 확장 · 제거)** — 장치는 브로커 주소만 알고 서버를 모른다. 서버도 장치 목록을 미리 갖지 않는다.

- 추가: 폴대가 브로커에 붙으면 `status` 자기소개를 retained로 남긴다 → 서버가 처음 보는 ID를 자동 등록한다 (대시보드에서 침상만 연결).
  서버 · 다른 구독자(기록, 분석)가 나중에 붙어도 retained로 전체 폴대 목록을 바로 받는다. 필요하면 `fleet/cmd`의 `announce`로 다시 받는다.
- 제거: 전원을 끄면 브로커가 LWT를 내보낸다(오프라인 알림). 계획된 제거는 `leave`(시리얼 또는 `cmd`) — `removed`를 알리고 retained를 지운 뒤 정상 종료하므로 오프라인 알림이 생기지 않는다. `join` 또는 재부팅으로 다시 참여한다.
- 서버 교체 · 재시작: 장치는 영향을 받지 않는다. 끊긴 동안의 이벤트는 장치 큐(16건)와 MQTT 송신 큐에 남았다가 재전송된다.
- 장치의 발행은 모두 비차단(`esp_mqtt_client_enqueue`)이라 네트워크가 느려도 1 Hz 측정이 밀리지 않는다.
- `ai`: 판정한 모델 식별자(예 `cnn659-20261202`), `pole`: `OK`/`FALL`, `alm`: ALARM 원인(`FREE_FLOW`/`OCCLUSION`/`BACKFLOW`), `fault`: 센서 이상 채널

- `ph`: IDLE/SETTLING/CALIB/MONITOR, `fsm`: MONITOR/SUSPECT/ALARM/RECOVER, `lab`: NORMAL/FREE_FLOW/OCCLUSION
- `event.type`: `ALARM_FREE_FLOW`, `ALARM_OCCLUSION`, `LOW`, `EMPTY`, `BAG_HUNG`, `BAG_REMOVED`, `BAG_CHANGED`,
  `MONITOR_START`, `RECOVERED`, `CALIB_RETRY`, `BATTERY_LOW`, `CALL_BUTTON`,
  `ALARM_BACKFLOW`, `POLE_FALL`, `POLE_UPRIGHT`, `POLE_IMPACT`, `SENSOR_FAULT`, `SENSOR_OK`
- `event.id` = `{poleId}-{boot}-{seq}` → 서버에서 중복 제거(QoS 1 재전송 대비)
- 무게 g ≈ mL (밀도 1.0), 유속은 **mL/h**로 통일 (기존 저장소의 mL/min 혼용 정리)

## 3. 데이터베이스 (PostgreSQL, Flyway `V1__init.sql`)

`ward` · `room` · `bed` · `nurse`(역할 HEAD/NURSE, bcrypt) · `patient`(침상, PIN bcrypt, 담당 간호사) ·
`pole`(온라인 · 배터리 · 마지막 수신) · `infusion`(환자 · 폴대 · 채널, 약품 · 용량 · 처방 유속 · 점적 세트,
상태, 최신 측정값) · `telemetry_sample`(10초 다운샘플) · `alert`(유형 · 등급 · 상태 · 담당 · 재알림 시각 ·
CNN 확률 · 패턴) · `infusion_record`(간호 기록: 시작/중단/속도 변경/교체/메모) · `device_token`(푸시).

## 4. 서버 API (`/api/v1`, JWT Bearer)

| 영역 | 엔드포인트 |
|---|---|
| 인증 | `POST /auth/login` (간호사 사번/비밀번호) · `POST /auth/patient-login` (전화/PIN) · `GET /auth/me` |
| 병동 | `GET /ward/overview` · `GET /ward/stats` |
| 환자 | `GET/POST /patients` · `GET/PUT /patients/{id}` · `POST /patients/{id}/discharge` |
| 투여 | `POST /infusions` (처방 → 장치 config) · `POST /infusions/{id}/{start,pause,resume,stop,complete}` · `PATCH /infusions/{id}/rate` · `GET /infusions/{id}/series` · `GET /infusions/{id}/records` · `POST /infusions/{id}/records` |
| 알림 | `GET /alerts?status=` · `POST /alerts/{id}/ack` · `POST /alerts/{id}/assign` · `POST /alerts/{id}/snooze` · `POST /alerts/mute-all` |
| 폴대 | `GET /poles` · `POST /poles/{id}/bind` (침상 연결) · `POST /poles/{id}/tare` |
| 간호사 | `GET /nurses` · `GET /nurses/workload` |
| 환자 앱 | `GET /me/status` · `GET /me/alerts` · `POST /me/call-nurse` · `POST /me/device-token` |

WebSocket(STOMP, `/ws`): `/topic/ward/{wardId}` (침상 단위 갱신), `/topic/alerts/{wardId}`, `/topic/patient/{patientId}`.

## 5. 알림 규칙

| 유형 | 출처 | 등급 |
|---|---|---|
| `FREE_FLOW` (급속 · 줄 분리 의심) / `OCCLUSION` (폐색 · 꺾임) | 장치 CNN + 지속 확인, 서버가 같은 가중치로 패턴 재검증 | 응급 |
| `BACKFLOW` (역류 · 외력 — 무게 역증가) | 장치 물리 규칙 | 응급 |
| `POLE_FALL` (폴대 전도) | 장치 (네 갈고리 무게) | 응급 |
| `EMPTY` (소진) | 장치 | 응급 |
| `NURSE_CALL` (환자 앱 · 보드 버튼) | 앱 / 장치 | 주의 |
| `LOW` (잔량 50 mL 이하) · `CHANGE_SOON` (종료 15분 전) | 장치 / 서버 | 주의 |
| `SENSOR_FAULT` (로드셀 · ADC 이상) | 장치 | 주의 |
| `RATE_DEVIATION` (처방 대비 ±25 %가 2분 지속) | 서버 | 주의 |
| `DEVICE_OFFLINE` (LWT 또는 30초 무수신) · `BATTERY_LOW` (15 % 미만) | 서버 | 주의 |
| `RECOVERED` · `COMPLETED` · `BAG_CHANGED` | 장치 / 서버 | 정보 |

- 같은 투여 · 같은 유형의 열린 알림이 있으면 새로 만들지 않고 갱신(알림 폭주 방지)
- 응급 알림이 2분 안에 확인되지 않으면 담당 → 수간호사로 승격, 이후 5분마다 재알림
- 확인(ACK) → 장치에 `cmd ack` → 부저 정지 · FSM RECOVER
- 침상 색: 초록 ≥ 30 % · 주황 10–30 % · 빨강 < 10 % 또는 응급 알림 · 회색 오프라인/데이터 없음
