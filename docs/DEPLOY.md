# 운영 배포 (무료 구성)

| 구성 | 위치 | 주소 |
|---|---|---|
| 서버 (Spring Boot 컨테이너) | Vercel 프로젝트 `infutech-server` (리전 icn1 서울), 루트 `server/` | https://infutech-server.vercel.app |
| DB (PostgreSQL) | Supabase 프로젝트 `infutech` (ap-northeast-2 서울, 무료) · 스키마 `infu` | — |
| 대시보드 (실데이터) | Vercel 프로젝트 `infutech-dashboard`, 루트 `web/`, `/api` → 서버로 프록시 | https://infutech-dashboard.vercel.app |
| 대시보드 (데모) | Vercel 프로젝트 `infutech-demo` (`VITE_DEMO=1`, 서버 없음) | https://infutech-demo.vercel.app |

`main`에 push하면 바뀐 폴더의 프로젝트만 다시 배포된다 (`vercel.json`의 `ignoreCommand`).

## 처음 한 번 — 비밀값 넣기 (Vercel 대시보드에서 직접)

비밀값은 저장소 · 대화 · 로그에 남기지 않는다.

1. **DB 연결**: Vercel → Storage → Supabase `infutech` → **Connect Project** → `infutech-server` (Production · Preview)
   → `POSTGRES_URL_NON_POOLING` 등이 자동으로 들어가고, 서버가 이를 JDBC 설정으로 바꿔 쓴다 (`DatabaseUrlEnvironment`).
2. **관리자 비밀번호**: `infutech-server` → Settings → Environment Variables → `ADMIN_PASSWORD` (Sensitive, 8자 이상)
   → 첫 실행 때 관리자 계정 **N1001** 이 이 비밀번호로 만들어진다. 로그인 후 [계정 · 설정]에서 바꾼다.
3. 다시 배포 (Deployments → Redeploy). 첫 실행에 Flyway가 `infu` 스키마를 만들고 병동 구조(3A, 침상 12, 폴대 10)를 넣는다.

JWT 서명 키는 따로 넣지 않아도 된다 — 서버가 DB(`app_secret`)에 한 번 만들어 모든 인스턴스가 같이 쓴다.

## 서버 환경변수 (비밀 아님, 이미 설정됨)

| 변수 | 값 | 뜻 |
|---|---|---|
| `MQTT_ENABLED` | false | 서버리스라 MQTT 대신 HTTPS 장치 수신 |
| `SEED_DEMO` | false | 가짜 환자 없이 병동 구조 + 관리자만 |
| `DB_SCHEMA` | infu | Supabase 공개 API(public 스키마)와 분리 |
| `DB_POOL` | 3 | 인스턴스당 DB 연결 수 |
| `DEVICE_INGEST_ENABLED` | true | 장치 수신 열림 — 폴대별 장치 키가 있어야만 받음 |
| `CORS_ORIGINS` | 대시보드 · 로컬 주소 | |

## 실제 보드 연결 (HTTPS)

장치 수신은 **폴대별 장치 키**로 보호된다 (`DEVICE_INGEST_ENABLED=true`, 키 없는 요청 · 등록 안 된 폴대는 401).

1. 대시보드 **IV 폴대** → (새 보드면) **폴대 등록** → 해당 폴대의 **키 발급**. 키는 그 화면에서 한 번만 보인다 (DB에는 SHA-256만 저장).
2. 보드를 USB로 연결하고 시리얼 모니터(115200)에서 차례로 입력 — 각 명령은 저장 후 재부팅한다.
   ```
   wifi <SSID> <비밀번호>
   id IVP-3A-01
   server https://infutech-server.vercel.app
   key ivp_…(발급받은 키)
   ```
3. 빈 갈고리에서 `tare <ch>`, 알려진 무게를 걸고 `cal <ch> <g>` 로 채널마다 보정.
4. `status` 로 확인: `link=HTTPS(OK)` 이면 연결 완료. 대시보드에서 폴대가 '온라인'이 되고 침상에 연결하면 처방이 보드로 내려간다.

동작:
- 보드 → 서버: `POST /api/v1/device/{id}/telemetry|event|status` (헤더 `X-Device-Key`). 텔레메트리 10초(서버가 응답의 `interval`로 정함), 경보 · 백 교체 등 이벤트는 즉시.
- 서버 → 보드: 처방(config) · 알림 확인(ack) · 영점(tare) · 투여 종료(reset) · 부저 명령이 응답 `cmds`로 내려간다.
- 네트워크가 끊겨도 측정 · CNN 판정 · 부저는 보드에서 계속되고, 이벤트는 쌓아 두었다가 다시 연결되면 순서대로 보낸다.
- 키를 잃어버리면 **재발급** — 이전 키는 즉시 무효.

하드웨어 없이 같은 경로 확인: `python simulator/sim.py --http https://infutech-server.vercel.app --key <발급 키> --poles IVP-3A-01`

## 서버가 응답하지 않을 때 (500 · 배포 "Resource provisioning failed")

가장 흔한 원인은 **Supabase 무료 DB 일시정지**다 (일주일 동안 요청이 없으면 자동 정지).
DB가 멈추면 서버가 시작하면서 DB 연결에 실패해 종료되고(`FUNCTION_INVOCATION_FAILED`), 새 배포도 자원 준비 단계에서 실패한다.

1. Supabase 대시보드 → 프로젝트 `infutech` → **Restore project** (몇 분 걸린다).
2. Vercel `infutech-server` → Deployments → 마지막 배포 **Redeploy**.
3. `.github/workflows/keepalive.yml` 이 이틀에 한 번 서버에 요청을 보내 정지를 막는다. 이 작업이 실패로 표시되면 위 1번부터 확인한다.

## 환자 바로 보기 QR

대시보드 **환자 목록 → 바로 보기 QR** (환자 등록 직후에도 뜬다). 환자가 휴대폰 카메라로 찍으면 앱 설치 · 로그인 없이
`/p` 화면이 열려 남은 양 · 끝나는 시간을 보고 간호사를 부를 수 있다.

- 서버: `POST /api/v1/patients/{id}/quick-link` → 그 환자 전용 토큰 (72시간, 퇴원하면 즉시 무효). 조회 · 호출(`/api/v1/me/**`)만 된다.
- 토큰은 주소의 `#` 뒤에 실어 서버 접속 기록에 남지 않고, 화면이 열리면 주소에서 지운다.
- QR을 가진 사람은 그 환자의 수액 상태를 볼 수 있으므로 환자 · 보호자에게만 보여 준다. 잘못 노출됐으면 **새로 만들기**는 새 토큰을 만들 뿐 이전 것을 막지 못한다 — 72시간 뒤 만료되거나 퇴원 처리로 닫힌다.

## 서버리스에서 달라지는 점

- 대시보드 실시간 갱신: WebSocket 대신 **3초 자동 갱신**(새 알림 알림음 유지). 상단 표시 '자동 갱신 · 3초'.
- 첫 요청이 차가운 시작이면 Java 기동으로 수 초 걸릴 수 있다.
- 무응답 장치의 오프라인 판정 · 미확인 알림 승격 같은 주기 작업은 서버 인스턴스가 떠 있는 동안 돈다.

## Android 앱 서명 키 (한 번만, 두 앱 공통)

Android는 **처음 설치한 APK와 같은 키로 서명된 APK만 업데이트로 받아들입니다.** 지금 설치 페이지의 APK(1.0.0)는 디버그 키로 서명되어 있으므로, 릴리스 키를 만든 뒤에는 환자 폰에서 한 번 지우고 새로 설치해야 합니다. 그 뒤로는 계속 업데이트됩니다.

1. 내 PC에서 키를 만듭니다 (비밀번호는 직접 정하고 잃어버리지 않게 보관):
   ```bash
   keytool -genkeypair -keystore medipole-release.jks -storetype PKCS12 -alias medipole -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=INFUTECH, O=INFUTECH, C=KR"
   ```
2. GitHub 저장소 → Settings → Secrets and variables → Actions에 추가합니다:
   - `ANDROID_KEYSTORE_B64`: `base64 -w0 medipole-release.jks` 출력 (macOS는 `base64 -i medipole-release.jks`)
   - `ANDROID_KEYSTORE_PASSWORD`: 1번에서 정한 비밀번호
   - `ANDROID_KEY_ALIAS`: `medipole`
3. Actions → **app-apk**(환자 앱) / **dashboard-apk**(대시보드 앱) → Run workflow → `publish` 체크. 빌드가 끝나면 `web/public/download/`의 APK가 교체되고 대시보드가 다시 배포됩니다.
4. 버전을 올릴 때는 환자 앱은 `app/pubspec.yaml`의 `version: 1.0.1+2`처럼 `+` 뒤 숫자를, 대시보드 앱은 `dashboard-app/android/app/build.gradle`의 `versionCode`를 반드시 올립니다.

`.jks` 파일과 비밀번호는 저장소에 올리지 않습니다. 키를 잃어버리면 이미 설치한 앱을 업데이트할 수 없습니다.

## INFUTECH 테스트와 Play 출시 구분

- 별도 브랜치에서 `app/`을 변경하면 `INFUTECH Android check`가 실행됩니다. 테스트 전용 키로 AAB와 범용 APK를 만들어 7일간 보관합니다. APK 서명과 16KB ZIP 정렬을 확인합니다. 실제 기기의 네이티브 라이브러리 호환성은 별도로 시험하세요.
- 테스트 빌드도 기본 API 주소는 `https://infutech-server.vercel.app`입니다. 서명이 테스트용이어도 서버에는 실제 요청이 전송됩니다. 병동과 분리된 환경에서만 시험하고 별도 서버를 쓰려면 [앱 빌드 안내](../app/README.md)에 따라 `API_BASE`를 지정하세요.
- 운영용 `app-apk`는 main에 앱 변경이 들어오거나 수동 실행할 때 동작합니다. 서명 키가 있어야 AAB가 생성되며, 키가 없는 경우 APK는 시험용입니다. 수동 실행에서 `publish`를 켜면 서명된 APK를 대시보드에 배포합니다. Google Play 제출은 별도입니다.
- GitHub Settings → Secrets and variables → Actions → Variables에 `OPERATOR_NAME`, `PRIVACY_URL`, `SUPPORT_EMAIL`을 설정하면 운영용 AAB와 APK에 반영됩니다. 미정인 동안에는 해당 항목을 숨깁니다. 제출 전에는 세 항목 모두 실제 공개 정보로 채우고 열리는지 확인하세요.
- Android 패키지 이름은 `com.infuretro.medipole`입니다. Play의 업로드 키와 앱 서명 키가 다를 수 있습니다. 설치된 APK와 새 APK의 서명 인증서를 대조하고 Google 로그인에는 실제 배포 인증서의 SHA-1을 등록하세요. ABI별 APK는 버전 코드에 가산값이 붙을 수 있으므로 기존 배포본과 Play Console 양쪽의 최대 버전 코드를 확인하세요.
- [Play 출시 준비](PLAY_STORE.md)에서 운영 정보, 의료기기 해당 여부, 앱 접근 권한 및 실기 시험 기록을 확인한 후 내부 테스트를 진행하세요.
