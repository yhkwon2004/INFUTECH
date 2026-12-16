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

## 서버리스에서 달라지는 점

- 대시보드 실시간 갱신: WebSocket 대신 **3초 자동 갱신**(새 알림 알림음 유지). 상단 표시 '자동 갱신 · 3초'.
- 첫 요청이 차가운 시작이면 Java 기동으로 수 초 걸릴 수 있다.
- 무응답 장치의 오프라인 판정 · 미확인 알림 승격 같은 주기 작업은 서버 인스턴스가 떠 있는 동안 돈다.

## Android 앱 서명 키 (한 번만, 두 앱 공통)

Android는 **처음 설치한 APK와 같은 키로 서명된 APK만 업데이트로 받아들입니다.** 지금 설치 페이지의 APK(1.0.0)는 디버그 키로 서명되어 있으므로, 릴리스 키를 만든 뒤에는 환자 폰에서 한 번 지우고 새로 설치해야 합니다. 그 뒤로는 계속 업데이트됩니다.

1. 내 PC에서 키를 만듭니다 (비밀번호는 직접 정하고 잃어버리지 않게 보관):
   ```bash
   keytool -genkeypair -keystore medipole-release.jks -storetype PKCS12 -alias medipole -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=MEDIPOLE, O=INFU RETRO, C=KR"
   ```
2. GitHub 저장소 → Settings → Secrets and variables → Actions에 추가합니다:
   - `ANDROID_KEYSTORE_B64`: `base64 -w0 medipole-release.jks` 출력 (macOS는 `base64 -i medipole-release.jks`)
   - `ANDROID_KEYSTORE_PASSWORD`: 1번에서 정한 비밀번호
   - `ANDROID_KEY_ALIAS`: `medipole`
3. Actions → **app-apk**(환자 앱) / **dashboard-apk**(대시보드 앱) → Run workflow → `publish` 체크. 빌드가 끝나면 `web/public/download/`의 APK가 교체되고 대시보드가 다시 배포됩니다.
4. 버전을 올릴 때는 환자 앱은 `app/pubspec.yaml`의 `version: 1.0.1+2`처럼 `+` 뒤 숫자를, 대시보드 앱은 `dashboard-app/android/app/build.gradle`의 `versionCode`를 반드시 올립니다.

`.jks` 파일과 비밀번호는 저장소에 올리지 않습니다. 키를 잃어버리면 이미 설치한 앱을 업데이트할 수 없습니다.
