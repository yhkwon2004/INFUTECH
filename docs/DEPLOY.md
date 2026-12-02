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
| `DEVICE_INGEST_ENABLED` | false | **보드 연결 전까지 장치 수신 닫힘 (503)** |
| `CORS_ORIGINS` | 대시보드 · 로컬 주소 | |

## 보드를 연결할 때 (요청 시 열기)

1. `infutech-server`에 `DEVICE_KEY`(Sensitive, 16자 이상 무작위)를 넣고 `DEVICE_INGEST_ENABLED=true` 로 바꾼 뒤 다시 배포.
2. 장치는 `POST https://infutech-server.vercel.app/api/v1/device/{폴대ID}/telemetry|event|status`
   (헤더 `X-Device-Key`, 본문은 MQTT 계약과 같은 JSON). 응답 `{"cmds":[...]}` 에 처방 · 확인 등 명령이 온다.
3. 하드웨어 없이 확인: `python simulator/sim.py --http https://infutech-server.vercel.app --key <DEVICE_KEY> --speed 5`

## 서버리스에서 달라지는 점

- 대시보드 실시간 갱신: WebSocket 대신 **3초 자동 갱신**(새 알림 알림음 유지). 상단 표시 '자동 갱신 · 3초'.
- 첫 요청이 차가운 시작이면 Java 기동으로 수 초 걸릴 수 있다.
- 무응답 장치의 오프라인 판정 · 미확인 알림 승격 같은 주기 작업은 서버 인스턴스가 떠 있는 동안 돈다.
