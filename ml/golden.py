#!/usr/bin/env python3
"""골든 벡터: 같은 입력 z를 Python Channel에 넣은 결과를 텍스트로 저장한다.

firmware/test/host/test_golden.c 가 이 파일을 읽어 C 구현이 같은 값을 내는지 검사한다.
형식
  CASE <이름> <tare_g> <bag_ml> <rx_mlh|0> <drip_set> <n>
  샘플 직전에 명령 삽입 가능: RX <rx_mlh|0> <drip_set> 또는 ACK (n에는 포함 안 함)
  <z> <phase> <fsm> <s> <label|-1> <run> <events_mask> <w> <flow_mlh> <rem_ml> <p0> <p1> <p2> <alarm|-1>   (n줄)
  POLE <이름> <n>
  <z0..z3> <spread0..spread3> <events_mask> <fallen>   (n줄) — 폴대 단위 충격 · 전도
"""
import json
import pathlib

import numpy as np

from infu.core import ALARMS, CLASSES, FSM_STATES, PHASES, Channel, PoleGuard
from infu.signals import ChannelSpec, Event, bump_wave, channel_signal

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parent / "firmware/test/host/golden.txt"
EVENT_BITS = ["BAG_HUNG", "BAG_REMOVED", "BAG_CHANGED", "MONITOR_START", "CALIB_RETRY", "ALARM_FREE_FLOW",
              "ALARM_OCCLUSION", "RECOVERED", "LOW", "EMPTY", "HELD", "ALARM_BACKFLOW"]
POLE_BITS = ["POLE_IMPACT", "POLE_FALL", "POLE_UPRIGHT"]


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
    yield "backflow", ChannelSpec(rate_mlh=120, events=[Event("BACKFLOW", 380, 410, 0.5)]), None, n, None
    yield "backflow_slow_rx", ChannelSpec(rate_mlh=80, events=[Event("BACKFLOW", 380, 440, 0.15)]), 80.0, n, None
    yield "external_force", ChannelSpec(rate_mlh=100, events=[Event("FORCE", 360, 480, 14.0)]), None, n, None
    yield "low_50ml_then_empty", ChannelSpec(bag_ml=250, tare_g=45, rate_mlh=1200, drip_set=10), None, 800, None


def pole_cases(rng):
    """폴대 단위 시나리오: (이름, z[n][4], spread[n][4])."""
    def base(n, loads):
        z = np.tile(np.array(loads, float), (n, 1)) + rng.normal(0, 0.05, (n, 4))
        z[:, [i for i in range(4) if loads[i] > 0]] -= np.linspace(0, 3, n)[:, None]      # 천천히 줄어듦
        return z, np.abs(rng.normal(0, 0.1, (n, 4)))
    n = 120
    z, sp = base(n, [530, 280, 0, 0])                 # 백 2개 걸린 폴대가 넘어짐 → 다시 세워 백을 검
    sp[60] = [80, 60, 25, 30]; z[60] = [300, 90, -4, -6]
    z[61:100] = np.array([-12, -9, -11, -10]) + rng.normal(0, 0.3, (39, 4))
    z[100:] = np.array([520, 270, 0, 0]) + rng.normal(0, 0.05, (20, 4))
    yield "fall_two_bags", z, sp
    z, sp = base(n, [530, 0, 0, 0])                   # 백 1개: 충격 없이 빈 갈고리 영점이 틀어짐
    z[70:] = np.array([-15, -10, -12, -9]) + rng.normal(0, 0.3, (50, 4))
    yield "fall_one_bag_tilt", z, sp
    z, sp = base(n, [530, 0, 0, 0])                   # 간호사가 백 하나를 뗌 → 전도 아님
    z[50] = [200, 0, 0, 0]; sp[50] = [300, 0.4, 0.2, 0.3]; z[51:, 0] = rng.normal(0, 0.05, n - 51)
    yield "nurse_removes_bag", z, sp
    z, sp = base(n, [530, 280, 130, 0])               # 이동 중 흔들림 · 부딪힘 → 충격만 (30초에 한 번)
    for t in (30, 31, 40, 75):
        sp[t] = [40, 25, 18, 3]
    yield "impact_while_moving", z, sp
    z, sp = base(n, [530, 280, 0, 0])                 # 두 백을 차례로(10초 간격) 뗌 → 전도 아님
    z[40:, 0] = rng.normal(0, 0.05, n - 40); sp[40] = [250, 0.5, 0.1, 0.1]
    z[50:, 1] = rng.normal(0, 0.05, n - 50); sp[50] = [0.3, 180, 0.1, 0.1]
    yield "bags_removed_in_turn", z, sp


def sample_row(zt, o):
    mask = sum(1 << EVENT_BITS.index(e) for e in o.events)
    p = o.probs or (-1.0, -1.0, -1.0)
    lab = CLASSES.index(o.label) if o.label else -1
    alm = ALARMS.index(o.alarm) if o.alarm else -1
    return (f"{zt:.17g} {PHASES.index(o.phase)} {FSM_STATES.index(o.fsm)} {o.s} {lab} {o.run} {mask} "
            f"{o.w:.17g} {o.flow_mlh:.17g} {o.remaining_ml:.17g} {p[0]:.9g} {p[1]:.9g} {p[2]:.9g} {alm}")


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
    for name, z, sp in pole_cases(rng):
        g = PoleGuard()
        lines.append(f"POLE {name} {len(z)}")
        seen = []
        for t in range(len(z)):
            ev = g.step([float(x) for x in z[t]], [float(x) for x in sp[t]])
            mask = sum(1 << POLE_BITS.index(e) for e in ev)
            lines.append(" ".join(f"{x:.17g}" for x in list(z[t]) + list(sp[t])) + f" {mask} {int(g.fallen)}")
            seen += [f"{e}@{t}" for e in ev]
        print(f"{name:22s} ok  events: {seen}")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines) + "\n")
    print("wrote", OUT)


if __name__ == "__main__":
    main()
