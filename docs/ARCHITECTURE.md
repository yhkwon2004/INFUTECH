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
| `app/` | Flutter — 환자 · 보호자 앱 (기존 MEDIPOLE 화면 계승) |
| `simulator/` | 폴대 N대 × 4채널 가상 장치 (Python, MQTT) |
| `broker/` | Mosquitto 설정, `docker-compose.yml` |

## 1. 장치 처리 (펌웨어 = `ml/infu/core.py`와 같은 계산)

채널마다 1초에 한 번: 이상치 게이트 → 칼만 필터 → 단계(IDLE · SETTLING · CALIB · MONITOR) →
m초 차분 유속 → 3단계 부호 s(t) → 16칸 링버퍼 → 4×4 CNN(659 파라미터, 온도 보정) →
지속 확인(k회 연속 · 확률 문턱) → 알림. 처방 유속이 내려오면 자가측정 대신 처방값을 기준으로 쓴다.

## 2. MQTT 계약 (`infu/v1/pole/{poleId}/…`)

| 토픽 | 방향 | QoS · retain | 주기 | 페이로드 |
|---|---|---|---|---|
| `telemetry` | 장치→서버 | 0 | 2 s | `{ts, seq, fw, bat:{pct, mv, chg, usb}, rssi, ch:[{i, ph, w, flow, rem, eta, fsm, lab, p:[n,ff,oc]}]}` |
| `event` | 장치→서버 | 1 | 발생 시 | `{id, ts, ch, type, p:[3], pat:[16], w, flow, rem}` |
| `status` | 장치→서버 | 1 · retain (LWT) | 접속 · 끊김 | `{online, fw, boot, ip}` / LWT `{online:false}` |
| `cmd` | 서버→장치 | 1 | 명령 시 | `{type:"config", ch, rx, bag, tare, drip}` · `{type:"ack", ch, id}` · `{type:"tare", ch}` · `{type:"buzzer", on}` · `{type:"reset", ch}` |

- `ph`: IDLE/SETTLING/CALIB/MONITOR, `fsm`: MONITOR/SUSPECT/ALARM/RECOVER, `lab`: NORMAL/FREE_FLOW/OCCLUSION
- `event.type`: `ALARM_FREE_FLOW`, `ALARM_OCCLUSION`, `LOW`, `EMPTY`, `BAG_HUNG`, `BAG_REMOVED`, `BAG_CHANGED`,
  `MONITOR_START`, `RECOVERED`, `CALIB_RETRY`, `BATTERY_LOW`, `CALL_BUTTON`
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
| `EMPTY` (소진) | 장치 | 응급 |
| `NURSE_CALL` (환자 앱 · 보드 버튼) | 앱 / 장치 | 주의 |
| `LOW` (잔량 10 % 미만) · `CHANGE_SOON` (종료 15분 전) | 장치 / 서버 | 주의 |
| `RATE_DEVIATION` (처방 대비 ±25 %가 2분 지속) | 서버 | 주의 |
| `DEVICE_OFFLINE` (LWT 또는 30초 무수신) · `BATTERY_LOW` (15 % 미만) | 서버 | 주의 |
| `RECOVERED` · `COMPLETED` · `BAG_CHANGED` | 장치 / 서버 | 정보 |

- 같은 투여 · 같은 유형의 열린 알림이 있으면 새로 만들지 않고 갱신(알림 폭주 방지)
- 응급 알림이 2분 안에 확인되지 않으면 담당 → 수간호사로 승격, 이후 5분마다 재알림
- 확인(ACK) → 장치에 `cmd ack` → 부저 정지 · FSM RECOVER
- 침상 색: 초록 ≥ 30 % · 주황 10–30 % · 빨강 < 10 % 또는 응급 알림 · 회색 오프라인/데이터 없음
