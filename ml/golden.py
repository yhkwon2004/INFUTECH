#!/usr/bin/env python3
"""골든 벡터: 같은 입력 z를 Python Channel에 넣은 결과를 텍스트로 저장한다.

firmware/test/host/test_golden.c 가 이 파일을 읽어 C 구현이 같은 값을 내는지 검사한다.
형식
  CASE <이름> <tare_g> <bag_ml> <rx_mlh|0> <drip_set> <n>
  샘플 직전에 명령 삽입 가능: RX <rx_mlh|0> <drip_set> 또는 ACK (n에는 포함 안 함)
  <z> <phase> <fsm> <s> <label|-1> <run> <events_mask> <w> <flow_mlh> <rem_ml> <p0> <p1> <p2>   (n줄)
"""
import json
import pathlib

import numpy as np

from infu.core import CLASSES, FSM_STATES, PHASES, Channel
from infu.signals import ChannelSpec, Event, bump_wave, channel_signal

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parent / "firmware/test/host/golden.txt"
EVENT_BITS = ["BAG_HUNG", "BAG_REMOVED", "BAG_CHANGED", "MONITOR_START", "CALIB_RETRY", "ALARM_FREE_FLOW",
              "ALARM_OCCLUSION", "RECOVERED", "LOW", "EMPTY", "HELD"]


def cases(rng):
    n = 480
    yield "normal_20gtt", ChannelSpec(rate_mlh=120), None, n, None
    yield "free_flow", ChannelSpec(rate_mlh=150, events=[Event("FREE_FLOW", 400, 460, 3.0)]), None, n, None
    yield "occlusion", ChannelSpec(rate_mlh=200, events=[Event("OCCLUSION", 400, 470, 0.05)]), None, n, None
    yield "rx_given_touch", ChannelSpec(rate_mlh=90, events=[Event("TOUCH", 200, 203, 45)]), 95.0, n, None
    yield "low_rate_macro", ChannelSpec(rate_mlh=40, drip_set=10), None, n, None
    yield "micro_60gtt_bump", ChannelSpec(rate_mlh=60, drip_set=60), None, n, bump_wave(n, 300, 3.0, 0.4)
    yield "removed_and_rehung", ChannelSpec(rate_mlh=100, events=[Event("REMOVE", 250, 260)]), None, n, None
    yield "small_bag_runs_low", ChannelSpec(bag_ml=40, rate_mlh=300), None, n, None


def sample_row(zt, o):
    mask = sum(1 << EVENT_BITS.index(e) for e in o.events)
    p = o.probs or (-1.0, -1.0, -1.0)
    lab = CLASSES.index(o.label) if o.label else -1
    return (f"{zt:.17g} {PHASES.index(o.phase)} {FSM_STATES.index(o.fsm)} {o.s} {lab} {o.run} {mask} "
            f"{o.w:.17g} {o.flow_mlh:.17g} {o.remaining_ml:.17g} {p[0]:.9g} {p[1]:.9g} {p[2]:.9g}")


def main():
    m = json.loads((ROOT / "artifacts/model.json").read_text())
    W = dict(m["float"])
    rng = np.random.default_rng(2024)
    lines = []
    for name, spec, rx, n, bump in cases(rng):
        z = channel_signal(spec, n, rng, bump)
        z = np.concatenate([np.zeros(3), z])            # 빈 갈고리에서 시작 → BAG_HUNG
        ch = Channel(W, tare_g=spec.tare_g, bag_ml=spec.bag_ml, rx_mlh=rx, drip_set=spec.drip_set)
        lines.append(f"CASE {name} {spec.tare_g:.17g} {spec.bag_ml:.17g} {rx or 0:.17g} {spec.drip_set} {len(z)}")
        alarms = []
        for zt in z:
            o = ch.step(float(zt))
            lines.append(sample_row(zt, o))
            alarms += [e for e in o.events if e.startswith("ALARM") or e in ("EMPTY", "LOW", "BAG_CHANGED", "BAG_REMOVED")]
        print(f"{name:22s} ok  events: {alarms}")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines) + "\n")
    print("wrote", OUT)


if __name__ == "__main__":
    main()
