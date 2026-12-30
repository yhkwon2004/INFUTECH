/**
 * 잔량 · 유속 추정기 — 2상태 칼만 필터 (잔량 v [mL], 소모 속도 r [mL/s]).
 *
 * 10초마다 들어오는 무게 측정값은 흔들림 · 당김 · ADC 튐이 섞여 있다. 양 끝 차이로 유속을 구하면 그 잡음이 그대로 유속과
 * 남은 시간에 들어가므로, 잔량과 속도를 함께 추정한다.
 *   · 측정 잡음 R 은 최근 혁신(측정 − 예측)의 중앙절대편차로 계속 다시 잡는다 → 흔들릴 때는 측정을 덜 믿는다
 *   · 혁신이 예상의 GATE 배를 넘으면 그 측정은 버린다 (당김 · 큰 튐). 여섯 번 이어지면 실제 변화로 보고 받아들인다
 *   · 혁신이 네 번 연속 같은 쪽으로 쏠리면 속도가 바뀐 것이므로 속도 불확실도를 키워 빨리 따라간다 (과속 · 막힘)
 * 같은 계산의 Python 판과 정답 대비 평가: tools/demo-data/eval_estimator.py
 */
export const DT = 10            // 측정 간격 [s]
const QR = 1.5e-3               // 한 간격에 속도가 변할 수 있는 비율
const BOOST = 100
const R0 = 1.0                  // 측정 잡음 하한 [mL]
const GATE = 6.0

export interface Kf { v: number; r: number; p00: number; p01: number; p11: number; R: number; res: number[]; bias: number }

export function kfInit(z: number, rxMlh: number): Kf {
  const r = rxMlh / 3600
  return { v: z, r, p00: 25, p01: 0, p11: (0.5 * r) ** 2, R: R0 * R0, res: [], bias: 0 }
}

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }

/** 한 간격 진행. z 가 없으면(센서 값 누락) 예측만 한다. */
export function kfStep(k: Kf, z: number | null, rxMlh: number) {
  const rx = rxMlh / 3600
  // 예측: v ← v − r·DT
  k.v -= k.r * DT
  k.p00 += -2 * DT * k.p01 + DT * DT * k.p11 + 0.01
  k.p01 -= DT * k.p11
  k.p11 += (QR * Math.max(k.r, rx)) ** 2
  if (z == null) { k.v = Math.max(k.v, 0); return }
  const y = z - k.v, S = k.p00 + k.R
  if (Math.abs(y) > GATE * Math.sqrt(S) && Math.abs(y) > 3) {
    if (++k.bias >= 6) { k.p00 += y * y; k.bias = 0 }
  } else {
    k.bias = 0
    const k0 = k.p00 / S, k1 = k.p01 / S, p01 = k.p01
    k.v += k0 * y; k.r = Math.max(0, k.r + k1 * y)
    k.p00 -= k0 * k.p00; k.p01 -= k0 * p01; k.p11 -= k1 * p01
    k.res.push(y); if (k.res.length > 18) k.res.shift()
    if (k.res.length >= 6) {
      const med = median(k.res), mad = median(k.res.map((x) => Math.abs(x - med))) * 1.4826
      k.R = 0.8 * k.R + 0.2 * Math.max(R0, mad) ** 2
      const last = k.res.slice(-4), sum = last.reduce((a, b) => a + b, 0)
      if (Math.abs(sum) > 6 * Math.sqrt(k.R) && (last.every((x) => x > 0) || last.every((x) => x < 0))) k.p11 += (BOOST * QR * Math.max(k.r, rx)) ** 2 * 50
    }
  }
  k.v = Math.max(k.v, 0)
}
