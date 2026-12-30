"""작은 수액백 소진과 분리 신호를 구분하는지 재현한다. 임상 성능 평가가 아니다.

ml/에서 python -m experiments.bag_boundary
같은 잡음이 있는 40 mL 백에서 자연 소진과 약 절반 남았을 때 들어 올리는 경우를 비교한다.
기준값을 바꿀 때 소진 누락, 분리 시 소진 오경보를 함께 확인한다.
"""
import json
from pathlib import Path

import numpy as np

from infu.core import Channel
from infu.signals import ChannelSpec, channel_signal

ROOT = Path(__file__).resolve().parents[1]
TRIALS = 20


def empty_before_removal(weights, spec, readings):
    ch = Channel(weights, tare_g=spec.tare_g, bag_ml=spec.bag_ml, drip_set=spec.drip_set)
    for z in readings:
        events = ch.step(float(z)).events
        if "EMPTY" in events:
            return True
        if "BAG_REMOVED" in events:
            break
    return False


def main():
    weights = json.loads((ROOT / "artifacts/model.json").read_text())["float"]
    print(f"조건별 {TRIALS}회 | 빈 백 무게 | 자연 소진 시 EMPTY 누락 | 들어 올릴 때 EMPTY 오경보")
    for tare in (25, 30, 35, 40):
        spec = ChannelSpec(bag_ml=40, rate_mlh=300, tare_g=tare)
        missed = false_empty = 0
        for seed in range(TRIALS):
            readings = channel_signal(spec, 600, np.random.default_rng(seed))
            # 같은 신호에서 240초까지는 동일하게 유지하고, 10초간 하중을 0으로 낮춘다.
            lifted = readings[:260].copy()
            lifted[240:250] *= np.linspace(1, 0, 10)
            lifted[250:] = 0
            missed += not empty_before_removal(weights, spec, readings)
            false_empty += empty_before_removal(weights, spec, lifted)
        print(f"{tare} g | {missed}/{TRIALS} | {false_empty}/{TRIALS}")


if __name__ == "__main__":
    main()
