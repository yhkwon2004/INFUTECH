#!/usr/bin/env python3
"""지속 확인 길이 실험: k를 고정할지, 차분 창 m에 비례해 늘릴지.

차분 창이 m초면 방울 몰림 하나가 최대 m초 동안 같은 부호 상태를 만든다(창 겹침).
실제 이상은 m초보다 훨씬 오래 이어지므로 '연속 확인 횟수 ≥ k0 + a·m'으로 둘을 가를 수 있다.
"""
import json
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from infu.core import Channel  # noqa: E402
from infu.dataset import make_sequence  # noqa: E402
from infu.model import fast_forward  # noqa: E402

W = json.loads((pathlib.Path(__file__).resolve().parents[1] / "artifacts/model.json").read_text())["float"]


def run(k0, a, p_min, gate=True, n_seq=600, seed=11):
    rng = np.random.default_rng(seed)
    hours, fa, det, tot, delays = 0.0, 0, {"FREE_FLOW": 0, "OCCLUSION": 0}, {"FREE_FLOW": 0, "OCCLUSION": 0}, []
    for i in range(n_seq):
        kind = [None, "FREE_FLOW", "OCCLUSION"][i % 3]
        z, spec, rx, ev = make_sequence(rng, n=600 if kind is None else 480, anomaly=kind)
        ch = Channel(W, tare_g=spec.tare_g, bag_ml=spec.bag_ml, rx_mlh=rx, drip_set=spec.drip_set, cnn=fast_forward, p_min=p_min, gate=gate)
        mon = None
        for t, x in enumerate(z):
            o = ch.step(float(x))
            if o.phase == "MONITOR" and mon is None:
                mon = t
                ch.k_confirm = int(k0 + a * ch.m)
            al = [e for e in o.events if e.startswith("ALARM_")]
            if al:
                if ev is None or t < ev.t0:
                    fa += 1; ch.ack()
                else:
                    if al[0][6:] == ev.kind and det[ev.kind] < tot[ev.kind] + 1:
                        det[ev.kind] += 1; delays.append(t - ev.t0)
                    break
        if mon is None:
            continue
        end = len(z) if ev is None else ev.t0
        hours += max(0, end - mon) / 3600
        if ev is not None:
            tot[ev.kind] += 1
    return {"k0": k0, "a": a, "p": p_min, "gate": gate, "fa_h": round(fa / hours, 3),
            "ff": round(det["FREE_FLOW"] / tot["FREE_FLOW"], 3), "oc": round(det["OCCLUSION"] / tot["OCCLUSION"], 3),
            "delay_med": float(np.median(delays)) if delays else None,
            "delay_p90": float(np.percentile(delays, 90)) if delays else None}


if __name__ == "__main__":
    for k0, a, p, g in [(3, 1.0, 0.9, True), (3, 0.5, 0.9, True)]:
        print(run(k0, a, p, g), flush=True)
