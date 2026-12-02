"""학습용 4×4 패턴 데이터 — 장치와 같은 Channel 파이프라인으로 만든다.

시퀀스 하나 = 백을 건 순간부터 ~250초. 자가측정(또는 처방 유속) 뒤 감시 구간에
이상 1개(확률 60 %)와 손 닿음 · 폴대 충격 같은 교란을 섞는다. 감시 중 매 초의
16칸 링버퍼를 패턴으로 쓰고, 라벨은 창이 이상 구간과 겹친 칸 수로 정한다.
  겹침 ≥ 4칸이고 그 부호(+1 급속 / −1 폐색)가 4칸 이상 드러남 → 그 이상
  창(+차분 지연)이 이상과 전혀 안 겹침 → 정상 / 그 밖(아직 드러나지 않은 초기 구간 등) → 버림
"""
from __future__ import annotations

import numpy as np

from .core import Channel, WINDOW, CLASSES
from .signals import Event, bump_wave, channel_signal, random_spec

LABEL = {c: i for i, c in enumerate(CLASSES)}


def make_sequence(rng, n: int = 480, anomaly: str | None = None):
    """한 채널 시퀀스 → (z, spec, rx_mlh, 이상 이벤트 또는 None)."""
    spec = random_spec(rng)
    rx = spec.rate_mlh * rng.uniform(0.9, 1.1) if rng.random() < 0.3 else None
    ev = None
    if anomaly:
        t0 = int(rng.integers(330, n - 30))           # 자가측정(최대 20+300 s)이 끝난 뒤
        t1 = int(min(n, t0 + rng.integers(20, 90)))
        mag = rng.uniform(1.8, 4.0) if anomaly == "FREE_FLOW" else rng.uniform(0.0, 0.3)
        ev = Event(anomaly, t0, t1, float(mag)); spec.events.append(ev)
    bump = None
    if rng.random() < 0.45:                       # 폴대 충격 1~2회
        bump = np.zeros(n)
        for _ in range(int(rng.integers(1, 3))):
            bump += bump_wave(n, int(rng.integers(80, n - 5)), rng.uniform(0.5, 4.0), rng.uniform(0.15, 0.6))
    if rng.random() < 0.3:                        # 손 닿음
        t0 = int(rng.integers(80, n - 8))
        spec.events.append(Event("TOUCH", t0, t0 + int(rng.integers(1, 4)), float(rng.uniform(30, 60))))
    z = channel_signal(spec, n, rng, bump)
    return z, spec, rx, ev


def windows(z, spec, rx, ev, stride: int = 2):
    """Channel(W=None)로 링버퍼를 모아 (패턴, 라벨) 목록을 만든다."""
    ch = Channel(None, tare_g=spec.tare_g, bag_ml=spec.bag_ml, rx_mlh=rx, drip_set=spec.drip_set)
    X, y = [], []
    for t, zt in enumerate(z):
        out = ch.step(float(zt))
        if out.phase != "MONITOR" or ch.n_states < WINDOW or "HELD" in out.events or t % stride:
            continue
        lo, hi = t - WINDOW + 1, t + 1                 # 창이 덮는 샘플 [lo, hi)
        if ev is None:
            X.append(list(ch.ring)); y.append(0); continue
        cover = max(0, min(hi, ev.t1) - max(lo, ev.t0))
        sign = 1 if ev.kind == "FREE_FLOW" else -1
        shown = sum(1 for x in ch.ring if x == sign)          # 이상이 상태열에 실제로 드러난 칸 수
        if cover >= 4 and shown >= 4:
            X.append(list(ch.ring)); y.append(LABEL[ev.kind])
        elif hi + ch.m <= ev.t0 or lo - ch.m >= ev.t1 + 2:
            X.append(list(ch.ring)); y.append(0)
    return X, y


def build(n_seq: int, seed: int):
    """n_seq 시퀀스 → X (N,16) int8, y (N,), g (N,) 시퀀스 번호."""
    rng = np.random.default_rng(seed)
    X, y, g = [], [], []
    for i in range(n_seq):
        kind = rng.choice([None, "FREE_FLOW", "OCCLUSION"], p=[0.4, 0.3, 0.3])
        xs, ys = windows(*make_sequence(rng, anomaly=kind))
        X += xs; y += ys; g += [i] * len(ys)
    return np.array(X, np.int8), np.array(y, np.int64), np.array(g)
