package com.infuretro.server.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.infuretro.server.config.AppProperties;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** HTTPS로 붙는 장치용 명령 대기열 (MQTT 대신). 장치가 데이터를 보낼 때 응답으로 쌓인 명령을 가져간다. */
@Service
public class DeviceCommandQueue {
    private final JdbcTemplate db; private final ObjectMapper json; private final AppProperties props;

    public DeviceCommandQueue(JdbcTemplate db, ObjectMapper json, AppProperties props) { this.db = db; this.json = json; this.props = props; }

    public boolean ingestOpen() { return props.device() != null && props.device().ingestEnabled(); }

    public void push(String poleId, Map<String, Object> cmd) {
        try { db.update("INSERT INTO device_command (pole_id, payload) VALUES (?, ?)", poleId, json.writeValueAsString(cmd)); }
        catch (Exception e) { throw new IllegalStateException(e); }
    }

    /** 대기 중인 명령을 꺼내고 전달 완료로 표시 (오래된 순, 최대 20개) */
    @Transactional
    public List<Object> take(String poleId) {
        List<Object> out = new ArrayList<>();
        db.query("UPDATE device_command SET delivered_at = now() WHERE id IN (SELECT id FROM device_command WHERE pole_id = ? AND delivered_at IS NULL ORDER BY id LIMIT 20 FOR UPDATE SKIP LOCKED) RETURNING payload",
                rs -> { try { out.add(json.readTree(rs.getString(1))); } catch (Exception ignored) { } }, poleId);
        return out;
    }
}
