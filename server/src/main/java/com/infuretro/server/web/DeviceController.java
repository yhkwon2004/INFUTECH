package com.infuretro.server.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.infuretro.server.config.AppProperties;
import com.infuretro.server.repo.PoleRepo;
import com.infuretro.server.service.DeviceCommandQueue;
import com.infuretro.server.service.DeviceIngestService;
import com.infuretro.server.service.DeviceKeyService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * 보드 → 서버 HTTPS 수신 (MQTT 브로커 없이 서버리스로 운영).
 *   POST /api/v1/device/{poleId}/telemetry | event | status   본문은 MQTT 계약과 같은 JSON
 *   헤더 X-Device-Key: 대시보드 [IV 폴대 → 장치 키 발급]에서 받은 폴대별 키 (또는 공용 DEVICE_KEY)
 *   응답 {"cmds":[...], "interval": 텔레메트리 간격(초), "time": 서버 시각(ms)}
 * 폴대는 대시보드에 먼저 등록돼 있어야 한다 (모르는 ID는 거절).
 */
@RestController
@RequestMapping("/api/v1/device")
public class DeviceController {
    private final AppProperties props; private final DeviceIngestService ingest; private final DeviceCommandQueue queue;
    private final PoleRepo poles; private final DeviceKeyService keys;

    public DeviceController(AppProperties props, DeviceIngestService ingest, DeviceCommandQueue queue, PoleRepo poles, DeviceKeyService keys) {
        this.props = props; this.ingest = ingest; this.queue = queue; this.poles = poles; this.keys = keys;
    }

    @PostMapping("/{poleId}/{kind:telemetry|event|status}")
    public Map<String, Object> receive(@PathVariable String poleId, @PathVariable String kind,
                                       @RequestHeader(value = "X-Device-Key", required = false) String key, @RequestBody JsonNode body) {
        AppProperties.Device d = props.device();
        if (d == null || !d.ingestEnabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "장치 수신이 아직 열리지 않았습니다");
        if (!poleId.matches("[A-Za-z0-9-]{3,32}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "폴대 ID 형식");
        var pole = poles.findById(poleId).orElse(null);
        if (pole == null || !keys.verify(pole, key)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "등록되지 않은 폴대이거나 장치 키가 맞지 않습니다");
        switch (kind) {
            case "telemetry" -> ingest.onTelemetry(poleId, body);
            case "event" -> ingest.onEvent(poleId, body);
            default -> ingest.onStatus(poleId, body);
        }
        return Map.of("cmds", queue.take(poleId), "interval", Math.max(2, d.telemetrySec()), "time", System.currentTimeMillis());
    }
}
