# 코드 지도 (graphify)

코드를 고치기 전에 "이걸 바꾸면 어디가 영향을 받나"를 바로 확인하려고, 저장소 전체를
[graphify](https://github.com/Graphify-Labs/graphify)로 **지식 그래프**로 만들어 `graphify-out/`에 둔다.
코드는 tree-sitter AST로 로컬에서만 읽는다 (LLM 호출 · 외부 전송 없음).

| 파일 | 용도 |
|---|---|
| `graphify-out/GRAPH_REPORT.md` | 요약: 서브시스템(커뮤니티), 가장 많이 연결된 지점(허브), 의외의 연결 |
| `graphify-out/graph.html` | 브라우저로 열어 클릭 · 검색 · 필터 (전체 그래프) |
| `graphify-out/infutech-callflow.html` | 아키텍처 · 호출 흐름 다이어그램 (Mermaid) |
| `graphify-out/graph.json` | 질의용 원본 — 아래 명령이 읽는다 |

## 설치 (한 번)

```bash
uv tool install "graphifyy[sql]"      # 또는: pipx install "graphifyy[sql]"
```

## 수정할 때 쓰는 법

```bash
# 이 함수/클래스는 누가 부르고 무엇을 부르나 (이름이 겹치면 후보와 정확한 ID를 알려 준다)
graphify explain "web/src/components/GoogleButton.tsx::GoogleButton()"
graphify explain "DeviceIngestService"

# 두 지점이 어떻게 이어지나 (예: MQTT 수신 → 화면 브로드캐스트)
graphify path "MqttGateway" "Broadcaster"

# 자연어로 범위 좁히기
graphify query "알림 확인(ack) 처리 흐름" --budget 1500
```

자주 보는 경로:

| 바꾸려는 것 | 먼저 확인 |
|---|---|
| 장치 → 서버 데이터 형식(MQTT) | `explain "DeviceIngestService"`, `path "MqttGateway" "WardService"` |
| 알림 규칙 · 승격 | `explain "AlertService"`, `explain "RuleEngine"` |
| 대시보드 화면 · 상태 | `explain "store.ts"`, `explain "live.ts"`, `explain "BedDrawer.tsx"` |
| 데모 모드 (Vercel) | `explain "web/src/demo/server.ts"` |
| 로그인 · 구글 연결 | `explain "AuthController"`, `explain "GoogleTokenVerifier"` |
| 엣지 알고리즘 (Python ↔ C 일치 필요) | `explain "Channel"`, `ml/infu/core.py` ↔ `firmware/lib/infu_core/infu_core.c` |

## 지도 갱신

- **자동**: `main`에 push하면 GitHub Actions(`.github/workflows/codemap.yml`)가 지도를 다시 만들어 커밋한다.
- **로컬 즉시**: `./scripts/codemap.sh`
- **커밋할 때마다 자동(로컬, 선택)**: `graphify hook install` — `.git/hooks`에 설치되며 저장소에는 올라가지 않는다.

`GRAPH_REPORT.md`의 *Built from commit* 값이 `git rev-parse HEAD`와 다르면 지도가 오래된 것이다.

설정: `.graphifyrc`(`.ino` · `.h` → C++), 제외 목록: `.graphifyignore`(빌드 산출물 · 생성 파일 · 학습 가중치 등).
