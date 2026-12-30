#!/usr/bin/env python3
"""데모의 잔량 · 유속 추정기(web/src/demo/estimator.ts 와 같은 계산)를 데이터셋의 정답과 비교한다.

    python3 tools/demo-data/eval_estimator.py <압축을 푼 폴더> [세션 수=160] [건너뛸 세션 수=0]

test 분할 세션의 10초 간격 무게(basic_10s)를 추정기에 넣고, 30초 요약(full_30s)의 정답
(y_true_volume_ml · y_true_flow_ml_per_h · y_remaining_time_actual_min)과 비교한다. 센서 오류 · 투여 완료 구간은 뺀다.
'이전 방식'은 중앙값 3개 + 지수평균, 유속은 6행 양 끝 차이.
"""
import csv, glob, sys
import numpy as np
import pandas as pd

DT, QR, BOOST, R0, GATE = 10.0, 1.5e-3, 100.0, 1.0, 6.0


def old(meas, rx):
    out, hist, rem, flow = [], [], None, None
    for z in meas:
        if z is not None:
            jump = rem is not None and abs(z - rem) > 20
            hist.append(rem if jump else z); hist = hist[-12:]
            m3 = sorted(hist[-3:])[min(3, len(hist)) // 2]
            rem = m3 if rem is None else rem + 0.5 * (m3 - rem)
            n = min(6, len(hist) - 1)
            if n >= 2:
                f = (hist[-1 - n] - hist[-1]) / (n * DT) * 3600
                flow = f if flow is None else max(0, 0.6 * flow + 0.4 * f)
        out.append((rem, flow))
    return out


def kalman(meas, rx):
    out, k = [], None
    rxs = rx / 3600.0
    for z in meas:
        if k is None:
            if z is None: out.append((None, None)); continue
            k = dict(v=z, r=rxs, p00=25.0, p01=0.0, p11=(0.5 * rxs) ** 2, R=R0 * R0, res=[], bias=0)
            out.append((k["v"], k["r"] * 3600)); continue
        k["v"] -= k["r"] * DT
        k["p00"] += -2 * DT * k["p01"] + DT * DT * k["p11"] + 0.01
        k["p01"] -= DT * k["p11"]
        k["p11"] += (QR * max(k["r"], rxs)) ** 2
        if z is not None:
            y = z - k["v"]; S = k["p00"] + k["R"]
            if abs(y) > GATE * np.sqrt(S) and abs(y) > 3:
                k["bias"] += 1
                if k["bias"] >= 6: k["p00"] += y * y; k["bias"] = 0
            else:
                k["bias"] = 0
                k0, k1, p01 = k["p00"] / S, k["p01"] / S, k["p01"]
                k["v"] += k0 * y; k["r"] = max(0.0, k["r"] + k1 * y)
                k["p00"] -= k0 * k["p00"]; k["p01"] -= k0 * p01; k["p11"] -= k1 * p01
                k["res"] = (k["res"] + [y])[-18:]
                if len(k["res"]) >= 6:
                    a = np.array(k["res"]); mad = np.median(np.abs(a - np.median(a))) * 1.4826
                    k["R"] = 0.8 * k["R"] + 0.2 * max(R0, mad) ** 2
                    last = a[-4:]
                    if abs(last.sum()) > 6 * np.sqrt(k["R"]) and (np.all(last > 0) or np.all(last < 0)):
                        k["p11"] += (BOOST * QR * max(k["r"], rxs)) ** 2 * 50
        k["v"] = max(k["v"], 0.0)
        out.append((k["v"], k["r"] * 3600))
    return out


def main():
    root = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 160; skip = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    info = {}
    with open(f"{root}/human/human_4_sessions.csv", encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            if r["split"] == "test": info[r["session_id"]] = (float(r["nominal_tare_g"]), float(r["density_g_per_ml"]))
    have = set()
    rows = {}
    for f in sorted(glob.glob(f"{root}/human/basic_10s/*.csv")):
        with open(f, encoding="utf-8-sig") as fh:
            rd = csv.reader(fh); next(rd)
            for row in rd:
                if row[0] in info: rows.setdefault(row[0], []).append((int(float(row[1])), None if row[2] == "" else float(row[2])))
    ids = sorted(rows)[skip:skip + n]
    cols = ["session_id", "t_sec", "label", "y_true_volume_ml", "y_remaining_to_target_ml", "y_true_flow_ml_per_h", "y_remaining_time_actual_min", "prescribed_ml_per_h"]
    T = pd.concat([pd.read_csv(f, usecols=cols, encoding="utf-8-sig") for f in glob.glob(f"{root}/human/full_30s/*.csv")])
    T = T[T.session_id.isin(ids)].sort_values(["session_id", "t_sec"])
    print(f"세션 {len(ids)}개 ({ids[0]}~{ids[-1]}), 비교 시점 {len(T):,}개")
    for name, fn in (("이전 방식", old), ("칼만 필터", kalman)):
        fe, ve, te, by = [], [], [], {}
        for sid, tr in T.groupby("session_id"):
            rr = sorted(rows[sid]); tare, dens = info[sid]
            est = fn([None if w is None else (w - tare) / dens for _, w in rr], float(tr.prescribed_ml_per_h.iloc[0]))
            at = {t: i for i, (t, _) in enumerate(rr)}; v0 = None
            for q in tr.itertuples():
                i = at.get(int(q.t_sec))
                if i is None or q.label in ("sensor_error", "complete"): continue
                v, f = est[i]
                if v is None or f is None: continue
                if v0 is None: v0 = (v, q.y_true_volume_ml)
                dv = (v - v0[0]) - (q.y_true_volume_ml - v0[1])            # 처음 대비 줄어든 양의 오차 (용기 무게 오차 제외)
                ve.append(abs(dv)); e = abs(f - q.y_true_flow_ml_per_h); fe.append(e); by.setdefault(q.label, []).append(e)
                if q.y_remaining_time_actual_min > 5 and f > 1: te.append(abs((q.y_remaining_to_target_ml + dv) / f * 60 - q.y_remaining_time_actual_min))
        p = lambda a, q: float(np.percentile(a, q))
        print(f"{name}: 유속 오차 중앙 {p(fe, 50):.1f} · 90% {p(fe, 90):.1f} mL/h | 줄어든 양 오차 중앙 {p(ve, 50):.2f} · 90% {p(ve, 90):.1f} mL | "
              f"남은 시간 오차 중앙 {p(te, 50):.1f} · 90% {p(te, 90):.0f} 분")
        print("   상태별 유속 오차 중앙 [mL/h]:", {k: round(float(np.median(v)), 1) for k, v in sorted(by.items())})


if __name__ == "__main__":
    main()
