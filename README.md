# INFUTECH — 4채널 스마트 수액 폴대 서비스 (INFU RETRO)

기존 수액 폴대에 다는 4채널 로드셀 보드(ESP32-S3 + ADS1232 ×2)와
**온디바이스 CNN 이상 탐지(급속 주입 · 폐색)**, 서버 · DB · 간호사 웹 대시보드 · 환자 앱으로 이루어진 병동 서비스입니다.
설계 문서: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · 운영 배포: [`docs/DEPLOY.md`](docs/DEPLOY.md) · 디자인 규칙: [`docs/DESIGN.md`](docs/DESIGN.md) · 코드 지도: [`docs/CODEMAP.md`](docs/CODEMAP.md)

## INFUTECH 웹 체험

[간호사 태블릿과 환자·보호자 모바일 연동 방법](docs/WEB_PREVIEW.md)에서 가상 병동의 침상 연결, 호출·확인, 보호자 공유와 철회를 확인할 수 있습니다. Node.js 24에서 `cd web && npm ci && npm run pair:build && npm run pair:start`로 실행합니다. 아래 기존 대시보드와 분리된 체험판입니다.

**제품 소개 영상 (1분 52초)**: [`docs/media/infutech-intro.mp4`](docs/media/infutech-intro.mp4)

[![소개 영상](docs/media/infutech-intro-poster.jpg)](docs/media/infutech-intro.mp4)

- **데모 대시보드** (서버 없이 브라우저 안 가상 병동): https://infutech-demo.vercel.app — 사번 `N1001` / `infu1234`
  데모의 무게와 상태는 수액 무게 시뮬레이션 데이터셋(10초 간격 CSV)에서 뽑은 구간을 재생합니다 (기본 10배속, `web/src/demo/traces.json`, 추출: `tools/demo-data/build_traces.py`). 데이터셋은 전부 가상 데이터입니다.
  - **잔량 · 유속 추정**: 10초 간격 무게를 2상태 칼만 필터(`web/src/demo/estimator.ts`)로 걸러 잔량과 소모 속도를 함께 추정하고, 측정 사이에는 그 속도로 이어 그려 0.1 mL 단위로 내려갑니다. 남은 시간은 10분 안쪽이면 초까지 표시합니다.
    데이터셋 정답과 비교(조정에 쓰지 않은 test 세션 160개, `tools/demo-data/eval_estimator.py`): 유속 오차 중앙값 12.7 → 3.8 mL/h, 줄어든 양 오차 90% 314 → 4.2 mL, 남은 시간 오차 중앙값 24.6 → 15.5분 (이전 방식 → 칼만 필터). 과속이 시작된 직후에는 이전 방식보다 따라가는 것이 느립니다(오차 중앙값 16.6 → 28.3 mL/h).
  - **시연 패널** (화면 아래, 접어 둘 수 있음): 병동 환경 4종 — 내과 병동(성인 · 고령) · 소아 병동(60 gtt 저유속) · 응급실(고유속) · 중환자실(한 폴대 3~4줄) — 을 바꾸고,
    과속 · 막힘 · 저속 · 라인 당김 · 흔들림 · 센서 오류 · 잔량 부족 · 환자 호출을 버튼으로 바로 냅니다 (누른 뒤 약 6초). 재생 속도는 실시간 · 5 · 10 · 30배속.
    데이터셋에 없는 장치 상황(폴대 전도 · 연결 끊김 · 배터리 부족)도 버튼으로 내고, 숫자 키 단축키로도 냅니다. 확인하지 않은 응급 알림은 2분 뒤(10배속에서 12초) 승격됩니다.
    시연 순서 · 단축키 · 알림별 걸리는 시간: [`docs/DEMO.md`](docs/DEMO.md)
  - 자동 재생(5분 주기): 호출 12초 → 과속 25초 → 막힘 70초 → 흔들림 120초 → 라인 당김 160초 → 저속 195초 → 센서 오류 250초. 접힌 패널에 다음 상황과 남은 시간이 보입니다.
- **실데이터 대시보드**: https://infutech-dashboard.vercel.app → 서버 https://infutech-server.vercel.app (Supabase DB). 계정 · 설정은 [`docs/DEPLOY.md`](docs/DEPLOY.md)
- `main`에 push하면 바뀐 폴더의 Vercel 프로젝트만 자동으로 다시 배포됩니다.

| 폴더 | 내용 | 상태 |
|---|---|---|
| `ml/` | 기준 파이프라인 `infu/core.py`, 합성 신호, CNN 학습(NumPy, Adam · 온도 보정 · int8) | 학습 · 평가 완료 |
| `firmware/` | ESP32-S3 Arduino 스케치 + 하드웨어 독립 C 코어 `lib/infu_core` | ESP32-S3 컴파일 통과 · 코어 골든 테스트 통과 · 실기 미검증 |
| `server/` | Spring Boot 3.5 · Java 21 · PostgreSQL(Flyway) · MQTT · STOMP · JWT | 실행 검증 |
| `web/` | React 19 · Vite · TypeScript · Tailwind 4 — 간호사 대시보드 | 실행 검증 |
| `app/` | Flutter — 환자 · 보호자 앱 INFUTECH (iOS · Android · Web) | [빌드·테스트](app/README.md) · [Play 출시 준비](docs/PLAY_STORE.md) |
| `simulator/` | 폴대 N대 × 4채널 가상 장치 (같은 파이프라인 · 같은 가중치) | 실행 검증 |

## 간호사 화면 설계 원칙

- **첫 화면은 판단에 필요한 것만**: 침상 카드에는 이름 · 상태 · 채널별 잔량 막대 · 남은 mL · 종료 시각.
- **알림의 AI 근거는 한 줄**: "AI 급속 98% | 서버 일치". 4×4 패턴은 '근거'를 눌렀을 때만 펼칩니다.
- 색 · 글자 · 간격은 [`docs/DESIGN.md`](docs/DESIGN.md)의 토큰만 씁니다: 강조색 하나(brand) + 무채색 + 상태색 3개, Pretendard 4단계, 4 px 격자.

## AI 이상 탐지 요약

1초마다 채널별로: 이상치 게이트 → 칼만 필터 → 적응 차분 창(방울 4개 분량) 유속 → 3단계 부호화 →
16초 링버퍼(4×4) → **CNN (Conv3×3×8 → MaxPool → Dense16 → Dense3, 659 파라미터)** →
지속 확인(3 + m회 연속 · 확률 ≥ 0.9) + 물리 확인(평균 유속이 기준의 ±50 % 밖) → 경보.
무게 규칙으로 **역류 · 외력(무게 역증가)**, **잔량 부족(50 mL 이하)**, 네 갈고리를 함께 보아 **폴대 전도**도 알립니다.
CNN 가중치는 펌웨어 안의 상수 배열이라 가중치 파일 없이 동작합니다.
서버는 같은 가중치로 경보 패턴을 **재검증**해 함께 기록합니다.

기존 합성 데이터 평가(`ml/artifacts/report.md`)와 현재 Python·C 구현 비교 결과입니다.

| 지표 | 값 |
|---|---|
| 정상 유속 오경보 | 0.137 회/h (채널당, 73 h) |
| 급속 주입 재현율 · 지연 중앙값 | 0.98 · 13 s |
| 폐색 재현율 · 지연 중앙값 | 0.98 · 15 s |
| 역류 · 외력 재현율 · 지연 중앙값 (300건) | 0.98 · 5~11 s, 정상 15 h 오경보 0 |
| Python ↔ C 펌웨어 일치 | 17 시나리오 6,716 스텝 + 처방·센서 회귀 7개 2,368 스텝, 불일치 0 |

> 모델 성능은 기존 합성 신호 평가 결과입니다. 이번 변경에서 모델을 재학습하지 않았습니다. Python과 C의 일치는 구현 간 비교 결과입니다. 소형 수액백에서는 소진 전에 백 미감지로 전환되는 사례가 있어 [실기 검증](docs/PLAY_STORE.md)이 필요합니다.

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

## PC에서 쓰기 (간호사 대시보드)

- PC 브라우저(Chrome · Edge · 웨일 · Safari · Firefox)로 대시보드 주소에 접속하면 됩니다. 1366×768 노트북부터 2560×1440 모니터까지 맞춰 두었고, 큰 모니터에서는 침상 카드가 4~5열로 늘어나 한 화면에 더 많이 보입니다.
- **바탕화면 앱으로 설치:** Chrome · Edge · 웨일에서는 상단 바의 **PC에 설치** 버튼(또는 주소창의 설치 아이콘)으로 설치합니다. 주소창 없는 별도 창으로 열리고 바탕화면 · 시작 메뉴 · 작업 표시줄에 아이콘이 생깁니다. 작업 표시줄 아이콘을 오른쪽 클릭하면 병동 · 알림 · 환자 목록으로 바로 갈 수 있습니다.
- **바탕화면 알림:** 계정 · 설정 → PC에서 사용 → 알림 켜기. 다른 프로그램을 보고 있어도 응급 · 주의 알림이 화면 구석에 뜨고, 응급 알림은 누를 때까지 남습니다. 미확인 알림 수는 탭 · 창 제목에 `(2) INFUTECH`처럼 표시됩니다.

## Android 앱 설치 (APK 2종)

| 앱 | 대상 | 설치 페이지 | 파일 |
|---|---|---|---|
| **INFUTECH 대시보드** (간호사 대시보드) | 간호사 태블릿·휴대폰 | 대시보드 주소 + `/app/dashboard` | `web/public/download/infu-dashboard.apk` (3 MB) |
| **INFUTECH** (환자 · 보호자 앱) | 환자 휴대폰 | 대시보드 주소 + `/app` | `web/public/download/medipole.apk` (19 MB) |

대시보드 **계정 · 설정 → Android 앱 설치**에 두 앱의 QR이 있습니다.

### 간호사 대시보드 앱 (`dashboard-app/`)

- 웹 대시보드(`https://infutech-dashboard.vercel.app`)를 그대로 여는 Capacitor 셸입니다. 화면을 고치면 웹 배포만으로 앱에도 반영되고, APK를 다시 배포할 필요가 없습니다.
- 네트워크가 끊기면 '연결할 수 없습니다 · 다시 시도' 화면이 나옵니다.
- 앱 안에서는 사번으로 로그인합니다. Google은 앱 내부 웹뷰에서 구글 로그인을 막기 때문에 구글 버튼 대신 안내 문구가 나옵니다.
- 직접 빌드: `cd dashboard-app && npm ci && npx cap sync android && cd android && ./gradlew assembleRelease`
- 다른 주소를 열려면 `dashboard-app/capacitor.config.json`의 `server.url`을 바꿉니다.

### 환자 바로 보기 QR (설치 없이)

- 대시보드 **환자 목록 → 바로 보기 QR**을 환자 휴대폰 카메라로 찍으면 앱 설치 · 로그인 없이 자기 수액 화면이 열립니다 (남은 양 · 끝나는 시간 · 간호사 호출).
- 72시간 동안, 입원 중에만 열립니다. 인쇄해서 침상에 둘 수도 있습니다. 자세한 내용은 [`docs/DEPLOY.md`](docs/DEPLOY.md#환자-바로-보기-qr).

### 환자 · 보호자 앱 (INFUTECH)

- 설치 페이지: 대시보드 주소 뒤에 `/app` (예: https://infutech-demo.vercel.app/app). 로그인 없이 열립니다.
- 간호사가 환자를 등록할 때 휴대폰·PIN을 넣으면 등록 직후 **설치 QR과 로그인 정보**가 뜹니다. 환자 목록의 **앱 설치 QR** 버튼으로도 열 수 있습니다.
- 내려받는 파일은 `web/public/download/medipole.apk`(arm64, Android 7.0 이상)이고, 크기·SHA-256은 `medipole.json`에 있습니다.
- 앱은 기본으로 운영 서버(`https://infutech-server.vercel.app`)에 붙습니다. 로컬 서버로 바꾸려면 빌드할 때 `--dart-define=API_BASE=...`를 줍니다.
- ‘내 계정’에서 휴대폰 알림을 켤 수 있습니다. 앱이 동작 중일 때 주의·응급 상태 변화와 간호사의 호출 확인을 알립니다. 앱이 종료되면 수신이 보장되지 않습니다.
- [환자 앱 개발 및 빌드](app/README.md) · [서명 설정](docs/DEPLOY.md) · [Play 스토어 등록 자료와 점검표](docs/PLAY_STORE.md)
- 설치 페이지 파일은 수동 배포 때만 교체됩니다. 별도 브랜치의 Actions 결과물은 테스트 서명을 사용합니다.

## 테스트

저장소 루트에서 각 명령을 실행합니다. Python 환경에는 NumPy, 서버에는 Java 21과 Gradle 8, 간호사 웹에는 Node 22.13 이상이 필요합니다.

```bash
(cd ml && python golden.py && python -m unittest -v test_prescription)
make -C firmware/test/host
(cd ml && python -m experiments.bag_boundary)
(cd server && gradle test bootJar)
(cd app && flutter pub get --enforce-lockfile && flutter analyze --no-pub && flutter test --no-pub)
(cd web && npm ci && npm test && npm run build)
```

## 펌웨어

- 보드 핀: `firmware/infu_pole/board.h` (회로도와 같음)
- 빌드: `arduino-cli compile --fqbn esp32:esp32:esp32s3:CDCOnBoot=cdc,FlashMode=opi,FlashSize=32M,PSRAM=opi,PartitionScheme=app5M_fat24M_32MB --library firmware/lib/infu_core firmware/infu_pole`
  또는 PlatformIO (`firmware/platformio.ini`)
- 처음 설정 (시리얼 115200): `wifi <ssid> <pw>`, `id IVP-3A-01`, `mqtt mqtt://<브로커>:1883` (TLS는 `mqtts://…:8883`, 계정은 `mqttauth <user> <pw>`),
  빈 갈고리에서 `tare <ch>`, 알려진 무게를 걸고 `cal <ch> <g>`. 로드셀을 일부만 연결했으면 `use 1,2`.
  브로커에 붙으면 서버에 자동 등록됩니다. 빼낼 때는 `leave`, 다시 넣을 때는 `join`. 점검은 `status` · `buzz`.
  (브로커 없이 서버리스 서버에 직접 붙일 때만 `server https://infutech-server.vercel.app` + `key <장치 키>`)
  — 자세한 절차: [`docs/DEPLOY.md`](docs/DEPLOY.md#실제-보드-연결-https)
- Wi-Fi 비밀번호 등은 `secrets.h`(git 제외) 또는 NVS에만 저장합니다.

## 로그인 (아이디 + 구글)

- 간호사는 사번 · 비밀번호, 환자는 휴대폰 번호 · PIN으로 로그인합니다. 여기에 **구글 계정을 연결**하면 다음부터 구글 버튼만으로 같은 계정에 들어갑니다.
- 처음 구글로 로그인하면 "아직 연결 안 됨" 안내가 나오고, 그 화면에서 사번(또는 휴대폰+PIN)으로 한 번 로그인하면 두 계정이 묶입니다.
  로그인 후 웹은 **계정 · 설정**, 앱은 **내 계정**에서 연결 · 해제할 수 있습니다. 구글 계정 하나는 한 사람에게만 연결됩니다.
- 서버는 구글 ID 토큰의 서명(구글 공개키) · 발급자 · 대상(클라이언트 ID) · 만료 · 이메일 인증을 검증합니다.

설정 방법:
1. Google Cloud 콘솔 → API 및 서비스 → 사용자 인증 정보 → **OAuth 클라이언트 ID(웹 애플리케이션)** 만들기
2. 승인된 JavaScript 원본에 대시보드 · 앱 웹 주소 추가 (예: `http://localhost:5173`, `http://localhost:3000`)
3. 서버 환경변수 `GOOGLE_CLIENT_ID=<클라이언트 ID>` — 비워 두면 구글 버튼이 나타나지 않습니다
4. 모바일 앱: Android는 위 웹 클라이언트 ID를 그대로 쓰고(앱 서명 SHA-1로 Android 클라이언트도 등록),
   iOS는 iOS 클라이언트를 만들어 `--dart-define=GOOGLE_IOS_CLIENT_ID=...` 와 Info.plist URL 스킴을 추가합니다.

## 보안 메모

- 비밀값(JWT 키, DB 비밀번호, Wi-Fi)은 환경변수 · `.env` · NVS로만 넣고 저장소에 두지 않습니다.
- 운영에서는 MQTT TLS(8883) + 장치별 계정 · ACL, HTTPS 리버스 프록시를 사용하세요 (`broker/mosquitto.conf` 주석).
- 화면의 환자 이름은 마스킹(김*희)해 표시하고, 환자 앱은 자기 정보만 조회할 수 있습니다.
