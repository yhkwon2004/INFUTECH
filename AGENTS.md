# 작업 안내 (사람 · 코딩 도구 공통)

- 코드를 고치기 전에 **코드 지도**로 영향 범위를 먼저 본다: `docs/CODEMAP.md`
  (`graphify explain "<심볼>"`, `graphify path "<A>" "<B>"`, `graphify query "<질문>"`).
  파일을 하나씩 열어 찾기보다 지도에서 범위를 좁힌 뒤 해당 파일만 연다.
- 고친 뒤에는 `./scripts/codemap.sh`로 지도를 갱신한다 (main push 시 CI가 자동 갱신).
- 디자인은 `docs/DESIGN.md`의 토큰만 쓴다 (강조색 1 + 무채색 + 상태색 3, Pretendard 4단계, 4px 격자).
- 구글 로그인 버튼은 Google 브랜딩 가이드 규격을 지킨다 (`web/src/components/GoogleButton.tsx` 주석).
- 데모 병동(`web/src/demo/`)이나 시연 패널을 바꾸면 `cd web && npm test`로 상황별 알림 테스트를 확인한다. 시연 순서 · 단축키는 `docs/DEMO.md`.
- 엣지 알고리즘은 `ml/infu/core.py`가 기준이다. 바꾸면 `ml/golden.py` → `make -C firmware/test/host`로 C 펌웨어와 불일치 0을 확인한다.
- 비밀값(Wi-Fi, JWT, DB, 구글 클라이언트 비밀)은 저장소에 두지 않는다.
