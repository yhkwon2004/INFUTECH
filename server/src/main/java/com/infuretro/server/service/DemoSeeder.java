package com.infuretro.server.service;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.repo.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 시연용 데이터 (DB가 비어 있고 infu.seed-demo=true 일 때만).
 * 병동 3A · 병실 301A/302A 각 6침상 · 간호사 3명 · 환자 9명 · 폴대 10대(IVP-3A-01~10).
 * 시뮬레이터(simulator/)가 같은 폴대 ID로 접속하면 바로 화면에 값이 들어온다.
 *
 * 로그인: 간호사 N1001(수간호사) / N1002 / N1003, 비밀번호 infu1234
 *         환자 앱 010-1000-0001 ~ 0009, PIN 123456
 */
@Component
public class DemoSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoSeeder.class);
    private final AppProperties props; private final WardRepo wards; private final RoomRepo rooms; private final BedRepo beds;
    private final NurseRepo nurses; private final PatientRepo patients; private final PoleRepo poles;
    private final InfusionRepo infusions; private final RecordRepo records; private final PasswordEncoder enc;

    public DemoSeeder(AppProperties props, WardRepo wards, RoomRepo rooms, BedRepo beds, NurseRepo nurses,
                      PatientRepo patients, PoleRepo poles, InfusionRepo infusions, RecordRepo records, PasswordEncoder enc) {
        this.props = props; this.wards = wards; this.rooms = rooms; this.beds = beds; this.nurses = nurses;
        this.patients = patients; this.poles = poles; this.infusions = infusions; this.records = records; this.enc = enc;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (wards.count() == 0) {
            if (props.seedDemo()) seedDemo();
            else seedStructure();
        }
        seedAdmin();
    }

    /** 운영 기본 구조: 병동 · 병실 · 침상 · 폴대만 (환자 · 처방은 간호사가 등록) */
    private Bed[] seedStructure() {
        Ward w = new Ward(); w.id = "3A"; w.name = "내과 3A병동"; wards.save(w);
        Bed[] bs = new Bed[12];
        for (int r = 0; r < 2; r++) {
            Room room = new Room(); room.wardId = "3A"; room.name = (301 + r) + "A"; rooms.save(room);
            for (int b = 1; b <= 6; b++) {
                Bed bed = new Bed(); bed.room = room; bed.label = room.name + "-" + b; bed.position = b; beds.save(bed);
                bs[r * 6 + b - 1] = bed;
            }
        }
        for (int i = 0; i < 10; i++) {
            Pole p = new Pole(); p.id = String.format("IVP-3A-%02d", i + 1); p.wardId = "3A"; p.bed = bs[i]; poles.save(p);
        }
        log.info("기본 구조 생성: 병동 3A, 침상 12, 폴대 10");
        return bs;
    }

    /** 간호사 계정이 하나도 없으면 ADMIN_PASSWORD 로 수간호사(관리자) N1001 을 만든다. 비밀번호는 환경변수에만 있다. */
    private void seedAdmin() {
        if (nurses.count() > 0) return;
        String pw = props.adminPassword();
        if (pw == null || pw.length() < 8) { log.warn("간호사 계정 없음 — ADMIN_PASSWORD(8자 이상)를 설정하면 관리자 N1001 이 만들어집니다"); return; }
        nurse("N1001", "관리자", Nurse.Role.HEAD, pw);
        log.info("관리자 계정 N1001 생성 (로그인 후 [계정 · 설정]에서 비밀번호 변경)");
    }

    private void seedDemo() {
        Bed[] bs = seedStructure();
        Nurse head = nurse("N1001", "김수연", Nurse.Role.HEAD, "infu1234"), n2 = nurse("N1002", "이하늘", Nurse.Role.NURSE, "infu1234"),
              n3 = nurse("N1003", "박지민", Nurse.Role.NURSE, "infu1234");
        String[][] people = {
            {"김영희", "1948-03-02", "F"}, {"이철수", "1955-11-21", "M"}, {"박민준", "2016-07-14", "M"},
            {"최지은", "1990-01-09", "F"}, {"정우성", "1972-05-30", "M"}, {"한소윤", "1939-12-25", "F"},
            {"오세훈", "1983-08-08", "M"}, {"윤하린", "2001-02-17", "F"}, {"강도현", "1966-10-03", "M"}};
        Nurse[] assign = {n2, n2, n3, n2, n3, head, n3, n2, n3};
        // 투여: [약품, 용량, 처방 유속(0=자가측정), 점적 세트]
        Object[][][] rx = {
            {{"생리식염수 0.9%", 500, 120, 20}, {"세프트리악손 1g (생리식염수 100mL)", 100, 0, 20}},
            {{"5% 포도당", 1000, 80, 20}},
            {{"하트만 용액 (소아)", 250, 40, 60}},
            {{"생리식염수 0.9%", 500, 0, 20}, {"반코마이신 1g", 250, 125, 20}},
            {{"5% 포도당 생리식염수", 1000, 100, 15}},
            {{"알부민 20%", 100, 50, 20}},
            {{"하트만 용액", 1000, 150, 20}},
            {{"생리식염수 0.9%", 250, 0, 20}},
            {{"아미노산 영양수액", 500, 60, 20}}};
        int[] bedIdx = {0, 1, 2, 3, 4, 5, 6, 7, 8};
        int count = Math.max(1, Math.min(people.length, props.seedPatients() > 0 ? props.seedPatients() : people.length));
        for (int i = 0; i < count; i++) {
            Patient p = new Patient();
            p.name = people[i][0]; p.birthDate = LocalDate.parse(people[i][1]); p.sex = people[i][2];
            p.phone = String.format("010-1000-%04d", i + 1); p.pinHash = enc.encode("123456");
            p.bed = bs[bedIdx[i]]; p.nurse = assign[i];
            patients.save(p);
            int ch = 1;
            for (Object[] d : rx[i]) {
                Infusion inf = new Infusion();
                inf.patient = p; inf.poleId = String.format("IVP-3A-%02d", bedIdx[i] + 1); inf.channel = ch++;
                inf.drugName = (String) d[0]; inf.volumeMl = BigDecimal.valueOf((Integer) d[1]);
                int rate = (Integer) d[2]; inf.rxRateMlh = rate == 0 ? null : BigDecimal.valueOf(rate);
                inf.dripSet = (Integer) d[3]; inf.status = Infusion.Status.PRESCRIBED; inf.prescribedBy = "내과 김민수";
                inf.remainingMl = inf.volumeMl;
                infusions.save(inf);
                records.save(InfusionRecord.of(inf.id, "PRESCRIBED", inf.drugName + " " + d[1] + " mL", assign[i].id));
            }
        }
        log.info("시연 데이터 생성: 병동 3A, 침상 12, 환자 {}, 폴대 10", count);
    }

    private Nurse nurse(String no, String name, Nurse.Role role, String password) {
        Nurse n = new Nurse(); n.employeeNo = no; n.name = name; n.role = role; n.wardId = "3A";
        n.passwordHash = enc.encode(password);
        return nurses.save(n);
    }
}
