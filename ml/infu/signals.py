"""합성 로드셀 신호 — 학습 데이터와 장치 시뮬레이터가 같이 쓴다.

실측 데이터가 아니라 물리적으로 그럴듯한 가정으로 만든 신호다. 들어 있는 효과:
  · 방울 이산성: 누적 유량이 Gamma 갱신 과정의 문턱을 넘을 때마다 방울 1개 (점적 세트별 방울 무게)
  · 유속 느린 흔들림(높이·정맥압 변화)을 흉내 낸 랜덤워크 ±15 % 안팎
  · 로드셀 크리프: 백을 건 직후 지수적으로 가라앉는 수 g
  · ADC 잡음 0.02~0.06 g
  · 폴대 충격: 같은 폴대의 네 채널에 동시에 들어가는 감쇠 진동
  · 손 닿음: 한 채널에 수 초 동안 +20~60 g
  · 이상: 급속(유속 ×1.8~4), 폐색(×0~0.3)
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

DROP_G = {10: 0.1, 15: 1 / 15, 20: 0.05, 60: 1 / 60}     # 점적 세트 [gtt/mL] → 한 방울 [g]


@dataclass
class Event:
    kind: str            # FREE_FLOW / OCCLUSION / TOUCH / BUMP / REMOVE / BACKFLOW / FORCE
    t0: int
    t1: int              # 끝(포함 안 함)
    mag: float = 1.0     # 유속 배율 · 손 무게 · 진폭 · 역류 속도[g/s] · 외력[g]


@dataclass
class ChannelSpec:
    bag_ml: float = 500.0
    tare_g: float = 30.0
    rate_mlh: float = 100.0
    drip_set: int = 20
    noise_g: float = 0.03
    creep_g: float = 1.5
    creep_tau: float = 300.0
    drift: float = 0.15
    events: list = field(default_factory=list)


def rate_profile(spec: ChannelSpec, n: int, rng) -> np.ndarray:
    """초당 유속 [g/s] — 기준 유속 × 느린 흔들림 × 이상 배율."""
    base = spec.rate_mlh / 3600.0
    walk = np.cumsum(rng.normal(0, 1, n)) / np.sqrt(np.arange(1, n + 1)) * 0.25
    slow = np.convolve(walk, np.ones(60) / 60, mode="same")
    mult = 1.0 + np.clip(slow, -1, 1) * spec.drift
    for e in spec.events:
        if e.kind in ("FREE_FLOW", "OCCLUSION"):
            mult[e.t0:e.t1] = e.mag
        elif e.kind == "BACKFLOW":                 # 역류 중에는 수액이 내려가지 않는다
            mult[e.t0:e.t1] = 0.0
    return base * np.clip(mult, 0.0, None)


def drops(rate: np.ndarray, drop_g: float, rng, shape_k: float = 4.0) -> np.ndarray:
    """초당 유속 → 누적 낙하 무게 [g] (방울 단위로 계단)."""
    vol = np.concatenate([[0.0], np.cumsum(rate[1:])]) / drop_g
    m = int(vol[-1] * 1.3) + 50
    marks = np.cumsum(rng.gamma(shape_k, 1.0 / shape_k, m))
    return np.searchsorted(marks, vol, side="right") * drop_g


def channel_signal(spec: ChannelSpec, n: int, rng, bump: np.ndarray | None = None) -> np.ndarray:
    """한 채널의 1초 간격 무게 z [g] (길이 n). 백이 이미 걸린 상태에서 시작."""
    rate = rate_profile(spec, n, rng)
    full = spec.bag_ml + spec.tare_g
    fallen = drops(rate, DROP_G[spec.drip_set], rng)
    w = np.maximum(full - fallen, spec.tare_g)
    t = np.arange(n)
    w = w + spec.creep_g * np.exp(-t / spec.creep_tau)
    for e in spec.events:
        if e.kind == "TOUCH":
            w[e.t0:e.t1] += e.mag
        elif e.kind == "REMOVE":
            w[e.t0:e.t1] = 0.0
        elif e.kind == "BACKFLOW":                 # 무게가 mag [g/s]로 도로 늘어난 뒤 유지
            w += e.mag * np.clip(t - e.t0, 0, e.t1 - e.t0)
        elif e.kind == "FORCE":                    # 줄 당김 · 기댐: 게이트(25 g)보다 작은 힘이 계속 걸림
            w[e.t0:e.t1] += e.mag
    if bump is not None:
        w = w + bump
    return w + rng.normal(0, spec.noise_g, n)


def bump_wave(n: int, t0: int, amp: float, freq: float, decay: float = 2.5) -> np.ndarray:
    t = np.arange(n) - t0
    return amp * np.exp(-np.clip(t, 0, None) / decay) * (t >= 0) * np.sin(2 * np.pi * freq * t)


def random_spec(rng, n_events: int = 0, t_min: int = 0, n: int = 0) -> ChannelSpec:
    spec = ChannelSpec(
        bag_ml=float(rng.choice([100, 250, 500, 1000], p=[.15, .25, .45, .15])),
        rate_mlh=float(rng.uniform(30, 400)),
        drip_set=int(rng.choice([10, 15, 20, 60], p=[.15, .15, .5, .2])),
        noise_g=float(rng.uniform(0.02, 0.06)),
        creep_g=float(rng.uniform(0, 1.5)),
        creep_tau=float(rng.uniform(120, 600)),
        drift=float(rng.uniform(0.05, 0.2)),
    )
    spec.tare_g = float(rng.uniform(20, 45))
    return spec
