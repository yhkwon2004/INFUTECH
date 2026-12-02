package com.infuretro.server.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.infuretro.server.config.AppProperties;
import com.infuretro.server.service.DeviceCommandQueue;
import com.infuretro.server.service.DeviceIngestService;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * 장치 HTTPS 수신 — MQTT 브로커 없이 서버리스로 운영할 때.
 *   POST /api/v1/device/{poleId}/telemetry | event | status   (본문은 MQTT 계약과 같은 JSON)
 *   헤더 X-Device-Key: 장치 공용 키 (환경변수 DEVICE_KEY)
 *   응답 {"cmds":[...]} : 그동안 쌓인 명령 (config · ack · tare · reset · buzzer)
 * DEVICE_INGEST_ENABLED=true 로 열기 전까지는 503 — 보드 연결 전에는 닫아 둔다.
 */
@RestController
@RequestMapping("/api/v1/device")
public class DeviceController {
    private final AppProperties props; private final DeviceIngestService ingest; private final DeviceCommandQueue queue;

    public DeviceController(AppProperties props, DeviceIngestService ingest, DeviceCommandQueue queue) {
        this.props = props; this.ingest = ingest; this.queue = queue;
    }

    @PostMapping("/{poleId}/{kind:telemetry|event|status}")
    public Map<String, Object> receive(@PathVariable String poleId, @PathVariable String kind,
                                       @RequestHeader(value = "X-Device-Key", required = false) String key, @RequestBody JsonNode body) {
        AppProperties.Device d = props.device();
        if (d == null || !d.ingestEnabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "장치 수신이 아직 열리지 않았습니다");
        if (d.key() == null || d.key().length() < 16 || key == null
                || !MessageDigest.isEqual(d.key().getBytes(StandardCharsets.UTF_8), key.getBytes(StandardCharsets.UTF_8)))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "장치 키가 맞지 않습니다");
        if (!poleId.matches("[A-Za-z0-9-]{3,32}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "폴대 ID 형식");
        switch (kind) {
            case "telemetry" -> ingest.onTelemetry(poleId, body);
            case "event" -> ingest.onEvent(poleId, body);
            default -> ingest.onStatus(poleId, body);
        }
        return Map.of("cmds", queue.take(poleId));
    }
}
