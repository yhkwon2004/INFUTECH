package com.infuretro.server.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.repo.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class TelemetryTimeTest {
    private final ObjectMapper mapper = new ObjectMapper();
    private final PoleRepo poles = mock(PoleRepo.class);
    private final InfusionRepo infusions = mock(InfusionRepo.class);
    private final SampleRepo samples = mock(SampleRepo.class);
    private final RecordRepo records = mock(RecordRepo.class);
    private final AlertService alerts = mock(AlertService.class);
    private final Broadcaster bc = mock(Broadcaster.class);
    private final Pole pole = new Pole();
    private final Instant time = Instant.now().minusSeconds(5).truncatedTo(ChronoUnit.MILLIS);
    private DeviceIngestService ingest;
    private Infusion first;

    @BeforeEach void setUp() {
        var props = mock(AppProperties.class);
        when(props.alerts()).thenReturn(new AppProperties.Alerts(120, 300, 30, 15, 25, 120, 15));
        ingest = new DeviceIngestService(poles, infusions, samples, records, alerts, bc, null, null, null, props);
        pole.id = "IVP-01";
        when(poles.findForTelemetry(pole.id)).thenReturn(Optional.of(pole));
        first = channel(1);
    }

    private Infusion channel(int index) {
        Infusion inf = new Infusion();
        inf.id = (long) index; inf.channel = index; inf.poleId = pole.id;
        inf.volumeMl = BigDecimal.valueOf(500);
        inf.prescribedAt = time.minusSeconds(60); inf.status = Infusion.Status.PRESCRIBED;
        when(infusions.findActive(pole.id, index)).thenReturn(Optional.of(inf));
        return inf;
    }

    private ObjectNode frame(Instant ts, int index, String phase) {
        var data = mapper.createObjectNode().put("ts", ts.toEpochMilli()).put("rssi", -50);
        data.putArray("ch").addObject().put("i", index).put("ph", phase).put("fsm", "MONITOR")
                .put("w", 80).put("rem", 50).put("flow", 100).put("eta", 1800);
        return data;
    }

    @Test void delayDoesNotExtendEtaOrRefreshAnOldReading() {
        ingest.onTelemetry(pole.id, frame(time, 1, "MONITOR"));
        ingest.onTelemetry(pole.id, frame(time.minusSeconds(1), 1, "IDLE").put("rssi", -80));
        ingest.onTelemetry(pole.id, frame(time, 1, "IDLE"));
        assertEquals(time, first.updatedAt);
        assertEquals(time, first.startedAt);
        assertEquals(time.plusSeconds(1800), first.etaAt);
        assertEquals("MONITOR", first.phase);
        assertEquals(time, pole.lastSeenAt);
        assertEquals(-50, pole.rssi);
        verify(samples).save(argThat(sample -> sample.ts.equals(time)));
        verify(records).save(any());
        verify(infusions).save(first);
        verify(bc).bedOfPole(pole.id);
    }

    @Test void partialFramesUseEachChannelsOwnLastReading() {
        var other = channel(2);
        ingest.onTelemetry(pole.id, frame(time, 1, "MONITOR"));
        ingest.onTelemetry(pole.id, frame(time.minusSeconds(3), 2, "MONITOR").put("rssi", -70));
        assertEquals(time.minusSeconds(3), other.updatedAt);
        assertEquals(time, pole.lastSeenAt);
        assertEquals(-50, pole.rssi);
        ingest.onTelemetry(pole.id, frame(time.plusMillis(1), 1, "IDLE"));
        ingest.onTelemetry(pole.id, frame(time, 1, "MONITOR"));
        assertNull(first.remainingMl);
        assertNull(first.etaAt);
        assertEquals("IDLE", first.phase);
    }

    @Test void staleInvalidOrFarFutureFramesCannotReconnectThePole() {
        ingest.onTelemetry(pole.id, frame(time.minusSeconds(31), 1, "MONITOR"));
        ingest.onTelemetry(pole.id, frame(time.plusSeconds(120), 1, "MONITOR"));
        ingest.onTelemetry(pole.id, frame(time, 1, "MONITOR").put("ts", "wrong"));
        assertFalse(pole.online);
        assertNull(first.updatedAt);
        verifyNoInteractions(infusions, samples, alerts, records, bc);
    }

    @Test void frameFromPriorPrescriptionCannotStartTheNewBag() {
        first.prescribedAt = time.plusSeconds(1);
        ingest.onTelemetry(pole.id, frame(time, 1, "MONITOR"));
        assertEquals(Infusion.Status.PRESCRIBED, first.status);
        assertNull(first.updatedAt);
        verifyNoInteractions(samples, records);
    }

    @ParameterizedTest
    @ValueSource(strings = {"missing", "zero", "slightlyAhead"})
    void uncalibratedOrSlightlyFastClockUsesReceiveTime(String kind) {
        var data = frame(Instant.now().plusSeconds(10), 1, "MONITOR");
        if (kind.equals("missing")) data.remove("ts");
        if (kind.equals("zero")) data.put("ts", 0);
        Instant before = Instant.now();
        ingest.onTelemetry(pole.id, data);
        assertFalse(first.updatedAt.isBefore(before));
        assertFalse(first.updatedAt.isAfter(Instant.now()));
        assertEquals(first.updatedAt.plusSeconds(1800), first.etaAt);
    }
}
