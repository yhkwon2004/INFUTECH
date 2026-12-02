"""4×4 패턴 CNN — 학습(NumPy, 손으로 쓴 역전파) · 온도 보정 · int8 양자화.

구조: Conv2D 3×3×1×8 (same) → ReLU → MaxPool 2×2 → Dense 16 → ReLU → Dense 3 → Softmax
파라미터 659개. 펌웨어 forward는 core.cnn_forward / infu_cnn.c 와 같은 계산이다.
"""
from __future__ import annotations

import numpy as np

SIDE = 4


def init(rng):
    he = lambda shape, fan: rng.normal(0.0, np.sqrt(2.0 / fan), shape)
    return {"Kc": he((3, 3, 1, 8), 9), "bc": np.zeros(8), "W1": he((32, 16), 32), "b1": np.zeros(16),
            "W2": he((16, 3), 16), "b2": np.zeros(3)}


def im2col(S):
    P = np.pad(S.reshape(-1, SIDE, SIDE), ((0, 0), (1, 1), (1, 1)))
    cols = [P[:, a:a + SIDE, b:b + SIDE] for a in range(3) for b in range(3)]
    return np.stack(cols, -1).reshape(len(P), SIDE * SIDE, 9)


def forward(W, S, T=1.0):
    n = len(S)
    X = im2col(np.asarray(S, float))
    H = X @ W["Kc"].reshape(9, 8) + W["bc"]
    A = np.maximum(H, 0)
    f = A.reshape(n, 2, 2, 2, 2, 8).max(axis=(2, 4)).reshape(n, 32)
    G = f @ W["W1"] + W["b1"]
    h = np.maximum(G, 0)
    z = (h @ W["W2"] + W["b2"]) / T
    e = np.exp(z - z.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True), (X, H, A, f, G, h, z)


def loss_grads(W, S, y, sw, l2=1e-4):
    n = len(S)
    p, (X, H, A, f, G, h, _) = forward(W, S)
    loss = -np.sum(sw * np.log(p[np.arange(n), y] + 1e-12)) / sw.sum()
    loss += l2 * sum(np.sum(W[k] ** 2) for k in ("Kc", "W1", "W2"))
    dz = p.copy(); dz[np.arange(n), y] -= 1; dz *= (sw / sw.sum())[:, None]
    g = {"W2": h.T @ dz, "b2": dz.sum(0)}
    dG = (dz @ W["W2"].T) * (G > 0)
    g["W1"], g["b1"] = f.T @ dG, dG.sum(0)
    dM = (dG @ W["W1"].T).reshape(n, 2, 2, 8)
    blk = A.reshape(n, 2, 2, 2, 2, 8).transpose(0, 1, 3, 5, 2, 4).reshape(n, 2, 2, 8, 4)
    oh = np.eye(4)[blk.argmax(-1)]
    dA = (oh * dM[..., None]).reshape(n, 2, 2, 8, 2, 2).transpose(0, 1, 4, 2, 5, 3).reshape(n, 16, 8)
    dH = dA * (H > 0)
    g["Kc"] = (X.reshape(-1, 9).T @ dH.reshape(-1, 8)).reshape(3, 3, 1, 8)
    g["bc"] = dH.sum((0, 1))
    for k in ("Kc", "W1", "W2"):
        g[k] = g[k] + 2 * l2 * W[k]
    return loss, g


def train(W, S, y, Sv, yv, rng, epochs=30, batch=256, lr=1e-3, patience=6, log=print):
    """미니배치 Adam + 클래스 가중치 + 코사인 학습률 + 조기 종료(검증 손실)."""
    counts = np.bincount(y, minlength=3).astype(float)
    cw = counts.sum() / (3 * np.maximum(counts, 1))
    sw_all = cw[y]
    m = {k: np.zeros_like(v) for k, v in W.items()}; u = {k: np.zeros_like(v) for k, v in W.items()}
    best, best_W, bad, it = np.inf, None, 0, 0
    steps_per = int(np.ceil(len(S) / batch)); total = epochs * steps_per
    for ep in range(epochs):
        order = rng.permutation(len(S))
        for b in range(steps_per):
            idx = order[b * batch:(b + 1) * batch]
            _, g = loss_grads(W, S[idx], y[idx], sw_all[idx])
            it += 1
            a = lr * 0.5 * (1 + np.cos(np.pi * it / total))
            for k in W:
                m[k] = 0.9 * m[k] + 0.1 * g[k]; u[k] = 0.999 * u[k] + 0.001 * g[k] ** 2
                W[k] -= a * (m[k] / (1 - 0.9 ** it)) / (np.sqrt(u[k] / (1 - 0.999 ** it)) + 1e-8)
        vl = nll(W, Sv, yv, cw=cw)                     # 학습과 같은 클래스 가중치로 조기 종료 판단
        acc = float((forward(W, Sv)[0].argmax(1) == yv).mean())
        log(f"epoch {ep + 1:2d}  val_nll {vl:.4f}  val_acc {acc:.4f}")
        if vl < best - 1e-4:
            best, best_W, bad = vl, {k: v.copy() for k, v in W.items()}, 0
        else:
            bad += 1
            if bad >= patience:
                break
    return best_W


def nll(W, S, y, T=1.0, cw=None):
    p = forward(W, S, T)[0]
    l = -np.log(p[np.arange(len(y)), y] + 1e-12)
    if cw is None:
        return float(l.mean())
    w = cw[y]
    return float((w * l).sum() / w.sum())


def fast_forward(W, S16):
    """평가용 단일 패턴 forward (행렬곱 버전). 결과는 core.cnn_forward와 float 반올림 수준으로 같다."""
    Wn = {k: np.asarray(v, float) for k, v in W.items() if k != "temperature"}
    return forward(Wn, np.asarray(S16, float).reshape(1, 16), float(W.get("temperature", 1.0)))[0][0]


def fit_temperature(W, S, y):
    """온도 보정(Guo et al. 2017): 검증 NLL을 최소로 하는 T — 확률을 실제 정답률에 맞춘다."""
    grid = np.exp(np.linspace(np.log(0.3), np.log(5), 120))
    return float(grid[int(np.argmin([nll(W, S, y, T) for T in grid]))])


def ece(W, S, y, T=1.0, bins=10):
    p = forward(W, S, T)[0]; conf = p.max(1); ok = p.argmax(1) == y
    e = 0.0
    for lo in np.linspace(0, 1, bins, endpoint=False):
        sel = (conf > lo) & (conf <= lo + 1 / bins)
        if sel.any():
            e += sel.mean() * abs(ok[sel].mean() - conf[sel].mean())
    return float(e)


def quantize(W):
    """가중치 int8 대칭 양자화(텐서별 스케일). 편향은 float로 둔다."""
    q = {}
    for k in ("Kc", "W1", "W2"):
        s = float(np.abs(W[k]).max() / 127.0) or 1.0
        q[k] = {"scale": s, "q": np.clip(np.round(W[k] / s), -127, 127).astype(np.int8)}
    return q


def dequantize(W, q):
    D = {k: v.copy() for k, v in W.items()}
    for k, v in q.items():
        D[k] = v["q"].astype(float) * v["scale"]
    return D


def confusion(W, S, y, T=1.0):
    pred = forward(W, S, T)[0].argmax(1)
    C = np.zeros((3, 3), int)
    np.add.at(C, (y, pred), 1)
    return C
