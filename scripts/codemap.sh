#!/usr/bin/env bash
# 코드 지도(graphify-out/) 갱신 — 코드만 로컬 AST로 읽는다 (LLM · 네트워크 전송 없음)
# 처음 한 번: uv tool install "graphifyy[sql]"   (또는 pipx install "graphifyy[sql]")
set -euo pipefail
cd "$(dirname "$0")/.."
export GRAPHIFY_BACKEND=none GRAPHIFY_QUERY_LOG_DISABLE=1
graphify extract . --code-only     # 전체 재생성 (수 초) — 캐시가 없는 CI에서도 같은 결과
graphify cluster-only .
graphify export callflow-html >/dev/null
echo "코드 지도 갱신: graphify-out/GRAPH_REPORT.md · graph.html · infutech-callflow.html"
