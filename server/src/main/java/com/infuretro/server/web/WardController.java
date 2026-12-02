package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.domain.Alert;
import com.infuretro.server.domain.Infusion;
import com.infuretro.server.repo.AlertRepo;
import com.infuretro.server.repo.InfusionRepo;
import com.infuretro.server.repo.RecordRepo;
import com.infuretro.server.service.CnnModel;
import com.infuretro.server.service.WardService;
import java.time.*;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ward")
public class WardController {
    private final WardService ward; private final AlertRepo alerts; private final RecordRepo records;
    private final InfusionRepo infusions; private final CnnModel cnn;

    public WardController(WardService ward, AlertRepo alerts, RecordRepo records, InfusionRepo infusions, CnnModel cnn) {
        this.ward = ward; this.alerts = alerts; this.records = records; this.infusions = infusions; this.cnn = cnn;
    }

    @GetMapping("/overview")
    public Views.Overview overview(Authentication auth) { return ward.overview(CurrentUser.of(auth).wardId()); }

    /** 오늘 통계: 알림 유형별 건수 · 평균 확인 시간 · 완료 투여 · 모델 정보 */
    @GetMapping("/stats")
    public Map<String, Object> stats(Authentication auth, @RequestParam(defaultValue = "1") int days) {
        String wardId = CurrentUser.of(auth).wardId();
        Instant since = LocalDate.now(ZoneId.of("Asia/Seoul")).minusDays(days - 1L).atStartOfDay(ZoneId.of("Asia/Seoul")).toInstant();
        List<Alert> list = alerts.findSince(wardId, since);
        Map<String, Long> byType = list.stream().collect(Collectors.groupingBy(a -> a.type.name(), TreeMap::new, Collectors.counting()));
        OptionalDouble ackSec = list.stream().filter(a -> a.ackedAt != null && a.severity != Alert.Severity.INFO)
                .mapToLong(a -> Duration.between(a.createdAt, a.ackedAt).toSeconds()).average();
        long emergencies = list.stream().filter(a -> a.severity == Alert.Severity.EMERGENCY).count();
        long unacked = list.stream().filter(a -> a.status == Alert.Status.OPEN).count();
        long completed = infusions.findAll().stream().filter(i -> i.status == Infusion.Status.COMPLETED && i.endedAt != null
                && i.endedAt.isAfter(since)).count();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("since", since); out.put("alertsByType", byType); out.put("emergencies", emergencies);
        out.put("openAlerts", unacked); out.put("avgAckSeconds", ackSec.isPresent() ? Math.round(ackSec.getAsDouble()) : null);
        out.put("completedInfusions", completed);
        out.put("model", Map.of("trainedAt", cnn.trainedAt(), "testAccuracy", cnn.testAcc(), "params", 659));
        return out;
    }
}
