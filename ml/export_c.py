#!/usr/bin/env python3
"""artifacts/model.json → firmware/lib/infu_core/infu_weights.h (float32 배열 + int8 참고용)."""
import json
import pathlib

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parent / "firmware/lib/infu_core/infu_weights.h"


def cfloat(x):
    """C float 리터럴: 0 → 0.0f, 1e-05 → 1e-05f (정수 모양에 f를 붙이면 C에서 오류)."""
    t = f"{float(x):.9g}"
    if not any(ch in t for ch in ".en"):
        t += ".0"
    return t + "f"


def arr(name, a, ctype="float"):
    a = np.asarray(a).ravel()
    body = ", ".join(cfloat(x) if ctype == "float" else str(int(x)) for x in a)
    return f"static const {ctype} {name}[{a.size}] = {{{body}}};\n"


def main():
    m = json.loads((ROOT / "artifacts/model.json").read_text())
    F = {k: np.asarray(v, np.float32) for k, v in m["float"].items() if k != "temperature"}
    s = ["/* 자동 생성: ml/export_c.py — 직접 고치지 말 것 */\n", "#pragma once\n", '#include "infu_core.h"\n\n',
         f"/* {m['arch']} · 파라미터 {m['params']} · 학습 {m['trained_at']} · 테스트 정확도 {m['metrics']['test_acc']:.4f} */\n"]
    # 장치가 status · telemetry 로 알리는 모델 식별자 (서버가 어떤 가중치로 판정했는지 기록할 수 있다)
    s.append(f'#define INFU_MODEL_ID "cnn{m["params"]}-{m["trained_at"][:10].replace("-", "")}"\n')
    for k in ("Kc", "bc", "W1", "b1", "W2", "b2"):
        s.append(arr("INFU_" + k, F[k]))
    s.append(f"\nstatic const infu_weights_t INFU_WEIGHTS = {{INFU_Kc, INFU_bc, INFU_W1, INFU_b1, INFU_W2, INFU_b2, {m['temperature']:.9g}f}};\n")
    s.append("\n/* int8 대칭 양자화 가중치 (텐서별 scale) — 메모리 절약용 선택지 */\n")
    for k, v in m["int8"].items():
        s.append(arr("INFU_Q_" + k, v["q"], "int8_t"))
        s.append(f"static const float INFU_Q_{k}_SCALE = {v['scale']:.9g}f;\n")
    OUT.write_text("".join(s))
    print("wrote", OUT)
    # 서버(CNN 재검증)도 같은 가중치를 쓰도록 복사
    srv = ROOT.parent / "server/src/main/resources/model.json"
    srv.write_text((ROOT / "artifacts/model.json").read_text())
    print("wrote", srv)


if __name__ == "__main__":
    main()
