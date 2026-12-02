# INFUTECH — 4채널 스마트 수액 폴대 서비스 (INFU RETRO)

기존 수액 폴대에 다는 4채널 로드셀 보드(ESP32-S3 + ADS1232 ×2)와
**온디바이스 CNN 이상 탐지(급속 주입 · 폐색)**, 서버 · DB · 간호사 웹 대시보드 · 환자 앱으로 이루어진 병동 서비스입니다.
설계 문서: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

| 폴더 | 내용 | 상태 |
|---|---|---|
| `ml/` | 기준 파이프라인 `infu/core.py`, 합성 신호, CNN 학습(NumPy, Adam · 온도 보정 · int8) | 학습 · 평가 완료 |
| `firmware/` | ESP32-S3 Arduino 스케치 + 하드웨어 독립 C 코어 `lib/infu_core` | ESP32-S3 컴파일 통과 · 코어 골든 테스트 통과 · 실기 미검증 |
| `server/` | Spring Boot 3.5 · Java 21 · PostgreSQL(Flyway) · MQTT · STOMP · JWT | 실행 검증 |
| `web/` | React 19 · Vite · TypeScript · Tailwind 4 — 간호사 대시보드 | 실행 검증 |
| `app/` | Flutter — 환자 앱 MEDIPOLE (iOS · Android · Web) | 웹 빌드 실행 검증 |
| `simulator/` | 폴대 N대 × 4채널 가상 장치 (같은 파이프라인 · 같은 가중치) | 실행 검증 |

## 간호사 화면 설계 원칙

- **첫 화면은 판단에 필요한 것만**: 침상 카드에는 이름 · 상태 한 줄 · 채널별 잔량 막대 · 종료 시각만 보여 줍니다. 축 · 격자 있는 그래프는 두지 않습니다.
- **침상을 누르면 요약**: 잔량 %, 남은 mL, 유속 한 줄, 축 없는 추세선 하나, 바로 쓰는 버튼, 최근 기록 3건.
- **상세보기를 눌러야 분석**: 잔량 · 유속 그래프, AI 확률, 전체 간호 기록. 알림의 AI 근거(4×4 패턴)도 'AI 근거'를 눌렀을 때만 펼칩니다.
- 색은 상태를 나타낼 때만 씁니다 (초록 30%↑ · 주황 10–30% · 빨강 10%↓ 또는 AI 이상 · 회색 오프라인).

## AI 이상 탐지 요약

1초마다 채널별로: 이상치 게이트 → 칼만 필터 → 적응 차분 창(방울 4개 분량) 유속 → 3단계 부호화 →
16초 링버퍼(4×4) → **CNN (Conv3×3×8 → MaxPool → Dense16 → Dense3, 659 파라미터)** →
지속 확인(3 + m회 연속 · 확률 ≥ 0.9) + 물리 확인(평균 유속이 기준의 ±50 % 밖) → 경보.
서버는 같은 가중치로 경보 패턴을 **재검증**해 함께 기록합니다.

합성 데이터 시나리오 평가 (`ml/artifacts/report.md`):

| 지표 | 값 |
|---|---|
| 정상 유속 오경보 | 0.137 회/h (채널당, 73 h) |
| 급속 주입 재현율 · 지연 중앙값 | 0.98 · 13 s |
| 폐색 재현율 · 지연 중앙값 | 0.98 · 15 s |
| Python ↔ C 펌웨어 일치 | 8 시나리오 3,864 스텝 불일치 0 |

> 합성 신호로 학습 · 평가한 수치입니다. 실제 병동 데이터로 재학습 · 검증해야 합니다.

## 빠르게 실행 (Docker 없이)

PostgreSQL 16, Java 21, Node 22, Python 3.11+ 가 필요합니다.

```bash
# 1) DB
createuser infu -P   # 비밀번호 infu
createdb infu -O infu

# 2) 서버 (내장 MQTT 브로커 포함, 시연 데이터 자동 생성)
cd server && MQTT_EMBEDDED=true gradle bootRun

# 3) 가상 폴대 9대 (5배속, 시연 시나리오: 호출 · 급속 · 폐색 · 충격 · 손 닿음)
cd simulator && pip install -r requirements.txt && python sim.py --speed 5

# 4) 간호사 대시보드 → http://localhost:5173  (N1001 / infu1234)
cd web && npm install && npm run dev

# 5) 환자 앱 (웹으로 확인) → 010-1000-0001 / PIN 123456
cd app && flutter run -d chrome --dart-define=API_BASE=http://localhost:8081
```

실행 중인 시뮬레이터에 이상을 넣어 볼 수 있습니다:

```bash
python simulator/sim.py inject IVP-3A-04 1 FREE_FLOW --dur 300
python simulator/sim.py inject IVP-3A-02 0 CALL
```

Docker를 쓸 때는 `.env`에 `JWT_SECRET`(32자 이상)을 넣고 `docker compose up --build` → http://localhost:8080

## 테스트

```bash
make -C firmware/test/host            # C 코어 ↔ Python 골든 벡터
cd ml && python train.py              # 재학습 → export_c.py → golden.py 로 펌웨어 갱신
cd app && flutter test
cd web && npm run build
```

## 펌웨어

- 보드 핀: `firmware/infu_pole/board.h` (회로도와 같음)
- 빌드: `arduino-cli compile --fqbn esp32:esp32:esp32s3:CDCOnBoot=cdc,FlashMode=opi,FlashSize=32M,PSRAM=opi,PartitionScheme=app5M_fat24M_32MB --library firmware/lib/infu_core firmware/infu_pole`
  또는 PlatformIO (`firmware/platformio.ini`)
- 처음 설정 (시리얼 115200): `wifi <ssid> <pw>`, `mqtt mqtt://<브로커>:1883`, `id IVP-3A-01`,
  빈 갈고리에서 `tare <ch>`, 알려진 무게를 걸고 `cal <ch> <g>`
- Wi-Fi 비밀번호 등은 `secrets.h`(git 제외) 또는 NVS에만 저장합니다.

## 보안 메모

- 비밀값(JWT 키, DB 비밀번호, Wi-Fi)은 환경변수 · `.env` · NVS로만 넣고 저장소에 두지 않습니다.
- 운영에서는 MQTT TLS(8883) + 장치별 계정 · ACL, HTTPS 리버스 프록시를 사용하세요 (`broker/mosquitto.conf` 주석).
- 화면의 환자 이름은 마스킹(김*희)해 표시하고, 환자 앱은 자기 정보만 조회할 수 있습니다.
