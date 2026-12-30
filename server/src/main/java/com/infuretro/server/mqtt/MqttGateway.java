package com.infuretro.server.mqtt;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.infuretro.server.config.AppProperties;
import com.infuretro.server.service.DeviceCommandQueue;
import com.infuretro.server.service.DeviceIngestService;
import jakarta.annotation.PreDestroy;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.eclipse.paho.client.mqttv3.*;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Lazy;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * 장치 ↔ 서버 MQTT 연결.
 *   구독: infu/v1/pole/+/telemetry · event · status
 *   발행: infu/v1/pole/{poleId}/cmd (QoS 1)
 * 수신 처리는 단일 스레드 실행기로 넘겨 같은 폴대의 메시지 순서를 지킨다.
 */
@Component
public class MqttGateway implements MqttCallbackExtended {
    private static final Logger log = LoggerFactory.getLogger(MqttGateway.class);
    private final AppProperties.Mqtt cfg;
    private final ObjectMapper json;
    private final DeviceIngestService ingest;
    private final DeviceCommandQueue queue;
    private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> new Thread(r, "mqtt-ingest"));
    private EmbeddedBroker broker;
    private MqttClient client;

    public MqttGateway(AppProperties props, ObjectMapper json, @Lazy DeviceIngestService ingest, @Lazy DeviceCommandQueue queue) {
        this.cfg = props.mqtt(); this.json = json; this.ingest = ingest; this.queue = queue;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() throws Exception {
        if (!cfg.enabled()) { log.info("MQTT 꺼짐 — 장치는 HTTPS(/api/v1/device)로 연결, 명령은 대기열로 전달"); return; }
        if (cfg.embeddedBroker()) broker = new EmbeddedBroker(cfg);
        client = new MqttClient(cfg.url(), cfg.clientId(), new MemoryPersistence());
        client.setCallback(this);
        MqttConnectOptions o = new MqttConnectOptions();
        o.setAutomaticReconnect(true);
        o.setCleanSession(true);
        o.setKeepAliveInterval(30);
        o.setMaxInflight(200);
        if (cfg.username() != null && !cfg.username().isBlank()) {
            o.setUserName(cfg.username());
            o.setPassword(cfg.password() == null ? new char[0] : cfg.password().toCharArray());
        }
        try {
            client.connect(o);
        } catch (MqttException e) {
            // 브로커가 늦게 뜨는 경우: 자동 재연결은 첫 연결 성공 후에만 동작하므로 백그라운드로 재시도
            log.warn("MQTT 연결 실패({}) — 5초 간격으로 재시도합니다", e.getMessage());
            Thread t = new Thread(() -> {
                while (!client.isConnected()) {
                    try { Thread.sleep(5000); client.connect(o); } catch (Exception ignored) { }
                }
            }, "mqtt-connect");
            t.setDaemon(true); t.start();
        }
    }

    @Override
    public void connectComplete(boolean reconnect, String serverURI) {
        String p = cfg.topicPrefix();
        try {
            client.subscribe(new String[]{p + "/+/telemetry", p + "/+/event", p + "/+/status"}, new int[]{0, 1, 1});
            log.info("MQTT 연결 · 구독 완료 ({}, reconnect={})", serverURI, reconnect);
        } catch (MqttException e) {
            log.error("MQTT 구독 실패", e);
        }
    }

    @Override
    public void messageArrived(String topic, MqttMessage msg) {
        // infu/v1/pole/{poleId}/{kind}
        String[] parts = topic.split("/");
        if (parts.length < 5) return;
        String poleId = parts[parts.length - 2], kind = parts[parts.length - 1];
        byte[] body = msg.getPayload();
        if (body.length == 0) return;                       // retained 지우기(빈 페이로드) — 장치 제거 때 온다
        worker.submit(() -> {
            try {
                JsonNode n = json.readTree(body);
                switch (kind) {
                    case "telemetry" -> ingest.onTelemetry(poleId, n);
                    case "event" -> ingest.onEvent(poleId, n);
                    case "status" -> ingest.onStatus(poleId, n);
                    default -> { }
                }
            } catch (Exception e) {
                log.warn("MQTT 메시지 처리 실패 {} : {}", topic, e.toString());
            }
        });
    }

    /** 장치 명령 전달. MQTT가 연결돼 있으면 발행, 아니면 HTTPS 장치용 대기열에 넣는다. */
    public boolean command(String poleId, Map<String, Object> cmd) {
        try {
            if (client == null || !client.isConnected()) { queue.push(poleId, cmd); return true; }
            MqttMessage m = new MqttMessage(json.writeValueAsString(cmd).getBytes(StandardCharsets.UTF_8));
            m.setQos(1);
            client.publish(cfg.topicPrefix() + "/" + poleId + "/cmd", m);
            return true;
        } catch (Exception e) {
            log.warn("명령 발행 실패 {} {}", poleId, e.toString());
            return false;
        }
    }

    /** 장치 경로가 살아 있나: MQTT 연결 또는 HTTPS 수신이 열려 있으면 true */
    public boolean connected() { return (client != null && client.isConnected()) || queue.ingestOpen(); }

    @Override public void connectionLost(Throwable cause) { log.warn("MQTT 연결 끊김: {}", cause.toString()); }
    @Override public void deliveryComplete(IMqttDeliveryToken token) { }

    @PreDestroy
    public void stop() {
        worker.shutdown();
        try { if (client != null && client.isConnected()) client.disconnect(); } catch (MqttException ignored) { }
        if (broker != null) broker.close();
    }
}
