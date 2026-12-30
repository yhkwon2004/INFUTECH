#!/usr/bin/env python3
"""시연용 구간 추출: 수액 무게 시뮬레이션 데이터셋(iv_dataset_by_state_vol*.zip)의 10초 간격 CSV에서
상태별로 한 구간씩 골라 web/src/demo/traces.json 으로 만든다. 웹 데모는 이 무게 · 상태 라벨을 그대로 재생한다.

    python3 tools/demo-data/build_traces.py <압축을 푼 폴더>      # human/basic_10s/*.csv · human/human_4_sessions.csv 가 있는 곳

고르는 기준
  · 처방 속도가 한 번도 바뀌지 않은 세션, 처방 속도가 시연 처방과 가까운 것
  · 사건 앞 PRE 행과 뒤 POST 행이 모두 '정상'인 구간 (사건이 언제 시작하고 끝나는지 화면에서 보이게)
  · 사건 길이가 시연에 맞는 것 (10초 1행 → 시연 1초, 20~30행이면 화면에서 20~30초)
같은 데이터로 실행하면 같은 구간이 나온다. 데이터셋은 전부 물리 모델로 만든 가상 데이터다 (데이터셋 README).
"""
import csv, glob, json, math, pathlib, statistics, sys

PRE, POST = 10, 8
# 이름: (라벨 코드, 최소 · 최대 길이[행], 시연 처방 mL/h)
KINDS = {
    "fast_flow":    (4, 18, 30, 120),
    "slow_flow":    (2, 18, 30, 120),
    "occlusion":    (3, 18, 30, 80),
    "line_pull":    (6, 5, 10, 80),
    "sensor_error": (7, 8, 14, 80),
    "sway":         (1, 14, 30, 80),
}
LABELS = ["normal", "sway", "slow_flow", "occlusion", "fast_flow", "low_volume", "line_pull", "sensor_error", "complete"]


def load(root):
    info = {}
    with open(root / "human/human_4_sessions.csv", encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            ph = r["rate_phases_min_mlh"].split(";")
            if len(ph) != 1 or ":" not in ph[0]: continue
            info[r["session_id"]] = dict(rate=float(ph[0].split(":")[1]), tare=float(r["actual_tare_g"]), density=float(r["actual_density_g_per_ml"]),
                                         fluid=r["fluid_type"], bag=float(r["bag_volume_ml"]), drop=int(float(r["drop_factor_gtt_per_ml"])),
                                         setting=r["care_setting"], group=r["patient_group"])
    S = {}
    for f in sorted(glob.glob(str(root / "human/basic_10s/*.csv"))):
        with open(f, encoding="utf-8-sig") as fh:
            rd = csv.reader(fh); next(rd)
            for row in rd:
                if row[0] in info:
                    S.setdefault(row[0], []).append((int(float(row[1])), None if row[2] == "" else float(row[2]), int(row[6])))
    for k in S: S[k].sort()
    return info, S


def runs(rows):
    i = 0
    while i < len(rows):
        j = i
        while j < len(rows) and rows[j][2] == rows[i][2]: j += 1
        yield i, j, rows[i][2]
        i = j


def segment(sid, rows, a, b, info, kind):
    w = [r[1] for r in rows[a:b]]
    return dict(kind=kind, session=sid, setting=info["setting"], group=info["group"], dropFactor=info["drop"], t0=rows[a][0], rxMlh=info["rate"], tareG=info["tare"], density=info["density"], fluid=info["fluid"],
                bagMl=info["bag"], w=[None if x is None else round(x, 2) for x in w], label=[LABELS[r[2]] for r in rows[a:b]])


def roughness(rows, a, b):
    """정상 구간의 흔들림 크기: 10초 변화량의 표준편차 (작을수록 깨끗한 구간)."""
    d = [rows[i + 1][1] - rows[i][1] for i in range(a, b - 1) if rows[i][1] is not None and rows[i + 1][1] is not None]
    return statistics.pstdev(d) if len(d) > 2 else 99.0


def main():
    root = pathlib.Path(sys.argv[1])
    info, S = load(root)
    out = {}
    for kind, (code, lo, hi, rx) in KINDS.items():
        best = None
        for sid in sorted(S):
            rows = S[sid]
            for a, b, c in runs(rows):
                n = b - a
                if c != code or not lo <= n <= hi or a < PRE or b + POST > len(rows): continue
                if any(r[2] != 0 for r in rows[a - PRE:a]) or any(r[2] != 0 for r in rows[b:b + POST]): continue
                if any(r[1] is None for r in rows[a - PRE:a] + rows[b:b + POST]): continue
                score = abs(math.log(info[sid]["rate"] / rx)) + 0.5 * roughness(rows, a - PRE, a) + 0.5 * roughness(rows, b, b + POST)
                if best is None or score < best[0]: best = (score, sid, a - PRE, b + POST)
        _, sid, a, b = best
        out[kind] = segment(sid, S[sid], a, b, info[sid], kind)
    # 잔량 부족 → 투여 완료: 작은 백이 끝나는 마지막 부분
    best = None
    for sid in sorted(S):
        rows = S[sid]; rr = list(runs(rows))
        if len(rr) < 3 or rr[-1][2] != 8 or rr[-2][2] != 5 or rr[-3][2] != 0: continue
        (a0, b0, _), (a1, b1, _), (a2, b2, _) = rr[-3], rr[-2], rr[-1]
        if not 20 <= b1 - a1 <= 40 or b2 - a2 < 12 or b0 - a0 < PRE or info[sid]["bag"] > 150: continue
        score = roughness(rows, a1, b1)
        if best is None or score < best[0]: best = (score, sid, a1 - PRE, a2 + 12)
    _, sid, a, b = best
    out["low_then_complete"] = segment(sid, S[sid], a, b, info[sid], "low_then_complete")
    # 사건 사이를 채우는 정상 구간 (90행 = 15분). 시연 환경마다 그 환경 · 환자군 세션에서, 처방 속도가 가까운 것을 고른다
    #   이름: (장소, 환자군, 처방 mL/h)
    fillers = {"normal_120": (None, None, 120), "normal_80": (None, None, 80),
               "normal_ward_elderly": ("ward", "elderly", 60), "normal_ward_pediatric": ("ward", "pediatric", 40),
               "normal_er_adult": ("er", "adult", 300), "normal_icu_adult": ("icu", "adult", 100)}
    for name, (setting, group, rx) in fillers.items():
        best = None
        for sid in sorted(S):
            if setting and (info[sid]["setting"] != setting or info[sid]["group"] != group): continue
            rows = S[sid]
            for a, b, c in runs(rows):
                if c != 0 or b - a < 100: continue
                score = abs(math.log(info[sid]["rate"] / rx)) + roughness(rows, a + 5, a + 95)
                if best is None or score < best[0]: best = (score, sid, a + 5, a + 95)
        _, sid, a, b = best
        out[name] = segment(sid, S[sid], a, b, info[sid], "normal")
    for k, s in out.items():
        ws = [x for x in s["w"] if x is not None]
        print(f"{k:18s} {s['session']} t0={s['t0']:6d}s rows={len(s['w']):3d} rx={s['rxMlh']:6.1f} mL/h {s['fluid']:14s} w {ws[0]:.1f}→{ws[-1]:.1f} g  "
              + " ".join(f"{l}×{n}" for l, n in _rle(s["label"])))
    meta = dict(source="iv_dataset_by_state (수액 무게-흔들림 시뮬레이션 데이터셋, 사람 병원 10초 간격 basic_10s)",
                note="전부 물리 모델로 만든 가상 데이터 — 실제 환자 · 병원 측정값이 아니다", rowSec=10, pre=PRE, post=POST)
    dst = pathlib.Path(__file__).resolve().parents[2] / "web/src/demo/traces.json"
    dst.write_text(json.dumps(dict(meta=meta, segments=out), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("wrote", dst, dst.stat().st_size, "bytes")


def _rle(xs):
    o = []
    for x in xs:
        if o and o[-1][0] == x: o[-1][1] += 1
        else: o.append([x, 1])
    return o


if __name__ == "__main__":
    main()
