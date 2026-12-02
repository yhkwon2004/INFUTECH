#!/usr/bin/env python3
"""CNN 학습 → 온도 보정 → int8 양자화 → 시나리오 평가 → artifacts/ 내보내기.

    python3 train.py                 # 기본 (수 분)
    python3 train.py --quick         # 빠른 확인용

산출물
  artifacts/model.json   가중치(float · int8+scale) · 온도 · 지표 — 서버 · 시뮬레이터가 읽음
  artifacts/report.md    지표 요약
  ../firmware/lib/infu_core/infu_weights.h   펌웨어용 가중치 (export_c.py가 생성)
"""
import argparse
import json
import pathlib
import time

import numpy as np

from infu import model as M
from infu.core import CLASSES, Channel
from infu.dataset import build, make_sequence

ART = pathlib.Path(__file__).parent / "artifacts"


def scenario_eval(W, n_seq, seed):
    """장치와 똑같이 Channel 파이프라인 + 지속 확인을 돌려 실제 알림 기준으로 평가한다."""
    rng = np.random.default_rng(seed)
    res = {"normal_hours": 0.0, "false_alarms": 0, "detect": {c: [0, 0] for c in CLASSES[1:]},
           "delay": {c: [] for c in CLASSES[1:]}}
    for i in range(n_seq):
        kind = [None, "FREE_FLOW", "OCCLUSION"][i % 3]
        z, spec, rx, ev = make_sequence(rng, n=480, anomaly=kind)
        ch = Channel(W, tare_g=spec.tare_g, bag_ml=spec.bag_ml, rx_mlh=rx, drip_set=spec.drip_set, cnn=M.fast_forward)
        alarm_t, alarm_kind, mon_t = None, None, None
        for t, zt in enumerate(z):
            out = ch.step(float(zt))
            if out.phase == "MONITOR" and mon_t is None:
                mon_t = t
            al = [e for e in out.events if e.startswith("ALARM_")]
            if al and alarm_t is None:
                alarm_t, alarm_kind = t, al[0][6:]
        if mon_t is None:
            continue
        if ev is None:
            res["normal_hours"] += (len(z) - mon_t) / 3600
            res["false_alarms"] += alarm_t is not None
        else:
            pre = alarm_t is not None and alarm_t < ev.t0          # 이상 전 경보 = 오경보
            res["false_alarms"] += pre
            res["normal_hours"] += (ev.t0 - mon_t) / 3600
            res["detect"][ev.kind][1] += 1
            if alarm_t is not None and not pre and alarm_kind == ev.kind:
                res["detect"][ev.kind][0] += 1
                res["delay"][ev.kind].append(alarm_t - ev.t0)
    out = {"false_alarms_per_hour": res["false_alarms"] / max(res["normal_hours"], 1e-9),
           "false_alarms": res["false_alarms"], "normal_hours": round(res["normal_hours"], 2)}
    for c in CLASSES[1:]:
        d, n = res["detect"][c]
        dl = res["delay"][c]
        out[c] = {"detected": d, "total": n, "recall": d / max(n, 1),
                  "delay_median_s": float(np.median(dl)) if dl else None,
                  "delay_p90_s": float(np.percentile(dl, 90)) if dl else None}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--seed", type=int, default=7)
    a = ap.parse_args()
    n_tr, n_va, n_te, n_sc = (300, 100, 100, 60) if a.quick else (3000, 600, 600, 450)
    t0 = time.time()
    Xtr, ytr, _ = build(n_tr, a.seed)
    Xva, yva, _ = build(n_va, a.seed + 1)
    Xte, yte, _ = build(n_te, a.seed + 2)
    print(f"data  train {len(ytr)} {np.bincount(ytr)}  val {len(yva)}  test {len(yte)}  ({time.time() - t0:.0f}s)")

    rng = np.random.default_rng(a.seed)
    W = M.train(M.init(rng), Xtr.astype(float), ytr, Xva.astype(float), yva, rng,
                epochs=8 if a.quick else 30)
    T = M.fit_temperature(W, Xva.astype(float), yva)
    q = M.quantize(W)
    Wq = M.dequantize(W, q)
    Xte_f = Xte.astype(float)
    acc = float((M.forward(W, Xte_f, T)[0].argmax(1) == yte).mean())
    acc_q = float((M.forward(Wq, Xte_f, T)[0].argmax(1) == yte).mean())
    agree = float((M.forward(W, Xte_f, T)[0].argmax(1) == M.forward(Wq, Xte_f, T)[0].argmax(1)).mean())
    C = M.confusion(W, Xte_f, yte, T)
    print(f"test acc {acc:.4f}  int8 acc {acc_q:.4f}  float/int8 agreement {agree:.4f}  T={T:.3f}")
    print(f"ECE  raw {M.ece(W, Xte_f, yte):.4f}  calibrated {M.ece(W, Xte_f, yte, T):.4f}")
    print("confusion (rows=true NORMAL/FREE_FLOW/OCCLUSION)\n", C)

    Wexp = {k: v.tolist() for k, v in W.items()}
    Wexp["temperature"] = T
    sc = scenario_eval(Wexp, n_sc, a.seed + 3)
    print("scenario (full pipeline, k = K + m, p ≥ 0.9, 물리 확인):", json.dumps(sc, indent=1))

    ART.mkdir(exist_ok=True)
    meta = {"classes": list(CLASSES), "arch": "Conv3x3x8-MaxPool2-Dense16-Dense3", "params": 659,
            "temperature": T, "float": Wexp,
            "int8": {k: {"scale": v["scale"], "q": v["q"].astype(int).tolist()} for k, v in q.items()},
            "metrics": {"test_acc": acc, "test_acc_int8": acc_q, "float_int8_agreement": agree,
                        "confusion": C.tolist(), "ece_raw": M.ece(W, Xte_f, yte), "ece_cal": M.ece(W, Xte_f, yte, T),
                        "n_train": int(len(ytr)), "n_test": int(len(yte)), "scenario": sc},
            "seed": a.seed, "trained_at": time.strftime("%Y-%m-%dT%H:%M:%S")}
    (ART / "model.json").write_text(json.dumps(meta))
    (ART / "report.md").write_text(report(meta))
    print("saved", ART / "model.json", f"({time.time() - t0:.0f}s)")


def report(m):
    x = m["metrics"]; sc = x["scenario"]
    lines = ["# CNN 이상탐지 모델 리포트", "",
             f"- 구조: {m['arch']} · 파라미터 {m['params']}개 · 온도 T = {m['temperature']:.3f}",
             f"- 패턴 정확도(테스트 {x['n_test']}개): float {x['test_acc']:.4f} · int8 {x['test_acc_int8']:.4f} · 일치율 {x['float_int8_agreement']:.4f}",
             f"- 보정 오차 ECE: 보정 전 {x['ece_raw']:.4f} → 온도 보정 후 {x['ece_cal']:.4f}", "",
             "## 혼동행렬 (행 = 실제, 열 = 예측)", "", "| | NORMAL | FREE_FLOW | OCCLUSION |", "|---|---|---|---|"]
    for name, row in zip(m["classes"], x["confusion"]):
        lines.append(f"| {name} | " + " | ".join(map(str, row)) + " |")
    lines += ["", "## 전체 파이프라인 시나리오 평가 (지속 확인 K+m · 확률 ≥ 0.9 · 물리 확인, 합성 데이터)", "",
              f"- 정상 감시 {sc['normal_hours']} h 동안 오경보 {sc['false_alarms']}회 → {sc['false_alarms_per_hour']:.3f} 회/h"]
    for c in ("FREE_FLOW", "OCCLUSION"):
        d = sc[c]
        lines.append(f"- {c}: 감지 {d['detected']}/{d['total']} (재현율 {d['recall']:.3f}), 지연 중앙값 {d['delay_median_s']} s, 90백분위 {d['delay_p90_s']} s")
    lines += ["", "합성 데이터 결과이며 실제 병동 데이터로 재학습 · 검증이 필요하다."]
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    main()
