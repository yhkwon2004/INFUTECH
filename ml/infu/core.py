"""INFU RETRO 채널 처리 파이프라인 — 펌웨어 C 코드와 1:1로 맞춘 기준 구현.

한 채널(갈고리 1개)에 1초마다 무게 z[g] 하나가 들어오면 다음을 갱신한다.

    z ─ 이상치 게이트 ─ 칼만 필터 → Ŵ ─ 단계(phase) 관리
      IDLE      갈고리에 수액백이 없음 (z < MIN_BAG_G)
      SETTLING  백을 건 직후 흔들림이 가라앉기를 기다림 (T_WARM 초)
      CALIB     기준 유속 v_n 자가측정 (T_SETTLE 초, 범위 밖이면 재측정)
                처방 유속이 설정돼 있으면 그 값을 v_n으로 바로 쓴다
      MONITOR   트랙 1 (패턴): v(t) → r(t) → s(t) ∈ {-1,0,+1} → 16칸 링버퍼 → 4×4 → CNN
                                → 지속 확인 상태기계(k회 연속) → 급속 · 폐색 알림
                트랙 2 (물리): 칼만 무게 자체의 규칙 — 물리 확인(장기 유속), 무게 역증가(역류 · 외력),
                                잔량 부족(50 mL 이하) · 소진
    부가 산출: 유속 EMA [mL/h], 잔량 [mL], 종료 예상 [s]

폴대 단위(PoleGuard): 네 갈고리의 무게를 함께 보고 폴대 충격 · 전도를 판단한다 (가속도 센서 없이 무게만 사용).

펌웨어(firmware/lib/infu_core)는 이 파일과 같은 순서 · 같은 상수로 계산하며,
ml/golden.py가 만든 입력 · 기대 출력으로 두 구현이 같은지 검사한다.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np

# ── 상수 (펌웨어 infu_config.h와 같은 값) ──────────────────────────────
DT = 1.0                 # 처리 주기 [s]
WINDOW, SIDE = 16, 4
CLASSES = ("NORMAL", "FREE_FLOW", "OCCLUSION")       # 정상 · 급속 · 폐색
CLASSES_KO = ("정상", "급속", "폐색")

Q_PROC, R_MEAS, P_INIT = 1e-3, 1e-2, 1.0
T_WARM, T_SETTLE = 20, 60          # T_SETTLE: 자가측정 최소 시간
T_SETTLE_MAX = 300                  # 방울이 드물면 최대 이 시간까지 측정을 늘린다
CALIB_DROPS = 50                    # 자가측정 동안 이만큼의 방울이 떨어지면 충분 (기준 유속 오차 ≈ 0.5/√50 ≈ 7 %)
V_MIN, V_MAX = 0.005, 0.5        # 허용 기준 유속 [g/s] (18 ~ 1800 mL/h)
TAU = 0.5                        # 허용 상대 편차
K_CONFIRM = 3                    # 같은 이상 (K_CONFIRM + m)회 연속 → ALARM. m: 차분 창 길이 —
                                 #   창이 겹쳐 방울 몰림 하나가 최대 m초 같은 부호를 만들기 때문에 m만큼 더 지켜본다
P_MIN_VOTE = 0.9                 # 판정 확률이 이보다 낮으면 '불확실' — 연속 횟수에 넣지 않음
HIST_LEN = 64                    # 칼만 무게 기록 길이 [s] — 물리 확인용 장기 유속 계산
GATE_DROPS = 10.0                # 물리 확인 구간은 기대 방울이 이만큼 들어가도록 늘린다 (최대 HIST_LEN−1초)
T_WARM_RX = 180                  # 처방 유속이 있을 때도 백을 건 직후 크리프가 가라앉도록 기다리는 시간 [s]
MIN_BAG_G = 40.0                 # 이보다 가벼우면 빈 갈고리
STEP_G = 25.0                    # 혁신 |z − Ŵ⁻|이 이보다 크면 손 닿음/교체 의심 → 그 샘플은 버림
STEP_HOLD = 5                    # 큰 혁신이 이만큼 이어지면 백 교체로 보고 SETTLING부터 다시
FLOW_ALPHA = 1.0 / 30.0          # 유속 EMA 계수
DENSITY = 1.0                    # g/mL (생리식염수·포도당 ≈ 1.0~1.04)
EMPTY_ML = 10.0                  # 잔량이 이 이하 → EMPTY
LOW_ML = 50.0                    # 잔량이 이 이하 → LOW (주의). 작은 백은 용량의 LOW_FRAC 이하일 때
LOW_FRAC = 0.25
REV_G = 5.0                      # 무게 역증가: 최근 REV_WIN초 최저 무게보다 이만큼 무거운 상태가
REV_WIN = 60                     #   REV_HOLD초 이어지면 역류 · 외력(줄 당김 · 기댐)으로 본다
REV_HOLD = 5
VN_ALPHA = 1.0 / 180.0           # 자가측정 기준 유속을 정상 구간에서 천천히 따라가는 계수 (크리프 · 느린 표류 보정)
VN_BOUND = 0.3                   # 자가측정값 대비 ±30 % 안에서만 따라간다
DROPS_PER_STEP = 4.0             # 차분 창 m초 안에 기대 방울 수가 이만큼 되도록 m을 고른다
M_MAX = 16                       # 차분 창 최대 길이 [s]

PHASES = ("IDLE", "SETTLING", "CALIB", "MONITOR")
FSM_STATES = ("MONITOR", "SUSPECT", "ALARM", "RECOVER")
ALARMS = ("FREE_FLOW", "OCCLUSION", "BACKFLOW")      # ALARM 상태의 원인 (급속 · 폐색 · 역류/외력)

# 폴대 단위 판단 (PoleGuard)
N_CH = 4
SHOCK_G = 15.0                   # 1초 안의 무게 흔들림 폭(최대−최소)이 이 이상이면 그 채널은 '충격'
TILT_G = 8.0                     # 빈 갈고리 영점이 평소보다 이만큼 벗어나면 '기울어짐' (갈고리 자중이 축에서 빠짐)
FALL_WIN = 3                     # 이 시간[s] 안에 걸려 있던 백이 모두 사라지고 충격 · 기울어짐 · 동시 분리가 겹치면 전도
FALL_CLEAR = 3                   # 다시 백이 걸린 상태가 이만큼 이어지면 전도 해제
IDLE_STABLE = 10                 # 백을 뗀 뒤 이 시간이 지나야 빈 갈고리 영점으로 쓴다
BASE_ALPHA = 1.0 / 60.0          # 빈 갈고리 영점 EMA 계수
IMPACT_COOLDOWN = 30             # 충격 이벤트 최소 간격 [s]


# ── CNN forward (단일 패턴, 펌웨어와 같은 루프 순서) ────────────────────
def cnn_forward(W: dict, S: np.ndarray) -> np.ndarray:
    """S (16,) int8 행 우선 4×4 → 확률 (3,). W: Kc(3,3,1,8) bc(8) W1(32,16) b1 W2(16,3) b2.

    펌웨어 infu_cnn.c와 같은 순서로 더해 float32 오차를 최소화한다.
    """
    S = np.asarray(S, dtype=np.float32).reshape(SIDE, SIDE)
    Kc = np.asarray(W["Kc"], np.float32).reshape(3, 3, 8)
    A = np.zeros((SIDE, SIDE, 8), np.float32)
    for r in range(SIDE):
        for c in range(SIDE):
            for f in range(8):
                v = np.float32(W["bc"][f])
                for a in range(3):
                    for b in range(3):
                        rr, cc = r + a - 1, c + b - 1
                        if 0 <= rr < SIDE and 0 <= cc < SIDE:
                            v = np.float32(v + S[rr, cc] * Kc[a, b, f])
                A[r, c, f] = max(v, np.float32(0))
    f32 = np.zeros(32, np.float32)
    i = 0
    for I in range(2):
        for J in range(2):
            for ch in range(8):
                f32[i] = max(A[2 * I, 2 * J, ch], A[2 * I, 2 * J + 1, ch],
                             A[2 * I + 1, 2 * J, ch], A[2 * I + 1, 2 * J + 1, ch])
                i += 1
    h = np.maximum(f32 @ np.asarray(W["W1"], np.float32) + np.asarray(W["b1"], np.float32), 0)
    z = h @ np.asarray(W["W2"], np.float32) + np.asarray(W["b2"], np.float32)
    z = z / np.float32(W.get("temperature", 1.0))
    e = np.exp(z - z.max())
    return (e / e.sum()).astype(np.float32)


# ── 채널 처리기 ──────────────────────────────────────────────────────────
@dataclass
class Output:
    """한 주기의 결과 — 펌웨어가 MQTT state 메시지로 보내는 값과 같다."""
    t: int
    phase: str
    w: float                 # 칼만 무게 [g]
    v: float                 # 순간 유속 [g/s]
    s: int                   # 3단계 부호
    probs: tuple | None      # CNN 확률 (정상, 급속, 폐색)
    label: str | None        # CNN 판정
    fsm: str                 # MONITOR / SUSPECT / ALARM / RECOVER
    run: int                 # 같은 이상 연속 횟수
    flow_mlh: float          # 유속 EMA [mL/h]
    remaining_ml: float
    eta_s: float             # 종료 예상까지 [s] (-1: 계산 불가)
    events: list = field(default_factory=list)   # 이번 주기 새로 생긴 이벤트
    alarm: str | None = None  # ALARM 원인: FREE_FLOW / OCCLUSION / BACKFLOW


class Channel:
    """갈고리 1개의 상태. step(z)를 1초마다 부른다."""

    def __init__(self, weights: dict, *, tare_g: float = 30.0, bag_ml: float = 500.0,
                 rx_mlh: float | None = None, drip_set: int = 20,
                 k_confirm: int | None = None, p_min: float = P_MIN_VOTE, cnn=None, gate: bool = True):
        self.W = weights
        self.cnn = cnn or cnn_forward          # 평가 속도용으로 벡터화된 forward를 넣을 수 있음
        self.k_fixed, self.p_min, self.gate = k_confirm, p_min, gate
        self.k_confirm = k_confirm or K_CONFIRM
        self.tare_g, self.bag_ml = tare_g, bag_ml
        self.rx_mlh = rx_mlh if rx_mlh is not None and rx_mlh > 0 else None
        self.drop_g = DENSITY / drip_set
        self.t = 0
        self._to_idle()

    # 외부 입력 -------------------------------------------------------
    def set_prescription(self, rx_mlh: float | None, bag_ml: float | None = None, tare_g: float | None = None,
                         drip_set: int | None = None):
        prev_rx, prev_drop = self.rx_mlh, self.drop_g
        self.rx_mlh = rx_mlh if rx_mlh is not None and rx_mlh > 0 else None
        if drip_set is not None and drip_set > 0: self.drop_g = DENSITY / drip_set
        if bag_ml: self.bag_ml = bag_ml
        if tare_g is not None: self.tare_g = tare_g
        if (self.rx_mlh, self.drop_g) == (prev_rx, prev_drop):
            return  # 재접속으로 같은 설정을 다시 받아도 진행 중 판정을 유지한다.
        if self.phase == "CALIB" and self.rx_mlh is not None:
            self.phase = "SETTLING"  # 백을 건 뒤 남은 안정화 시간만 기다린다.
        if self.phase == "SETTLING":
            self.hist = []
        if self.phase != "MONITOR":
            return

        # 차분과 투표를 새로 모으되 이미 확정된 경보와 잔량 알림 기록은 유지한다.
        self.hist = []; self.flow = 0.0
        self.ring = [0] * WINDOW; self.n_states = 0
        self.last_probs = self.last_label = self.label_run = None
        self.run = 0
        if self.fsm == "SUSPECT": self.fsm = "MONITOR"
        if self.rx_mlh is not None:
            self._start_monitor(self.rx_mlh * DENSITY / 3600.0)
        elif prev_rx is not None:
            self.phase = "SETTLING"  # 다음 유효 샘플을 자가측정의 시작점으로 쓴다.
            self.vn = self.vn0 = None
        else:
            self._set_window()  # 자가측정 중 점적 세트만 변경

    def ack(self):
        """간호사 조치 완료 → ALARM/SUSPECT 해제, 패턴이 정상으로 돌아올 때까지 RECOVER."""
        if self.fsm in ("ALARM", "SUSPECT"):
            self.fsm, self.label_run, self.run = "RECOVER", None, 0
            self.alarm = None; self.rev_run = 0; self.rev_mute = REV_WIN   # 조치 직후의 무게 변화로 다시 울리지 않게

    # 내부 ----------------------------------------------------------
    def _to_idle(self):
        self.phase = "IDLE"
        self.w = None; self.p = P_INIT; self.w_prev = None
        self.hist = []; self.m = 1          # 최근 Ŵ (최대 M_MAX+1개), 차분 창 길이
        self.warm = self.k_phase = 0; self.w0 = 0.0; self.vn = None
        self.ring = [0] * WINDOW; self.n_states = 0
        self.fsm, self.label_run, self.run = "MONITOR", None, 0
        self.alarm = None; self.rev_run = 0; self.rev_mute = 0
        self.flow = 0.0; self.big = 0
        self.low_sent = self.empty_sent = False
        self.last_probs = None; self.last_label = None

    def _restart_settling(self, z):
        self._to_idle()
        self.phase = "SETTLING"; self.w = z; self.w_prev = z; self.p = P_INIT

    def step(self, z: float) -> Output:
        self.t += 1
        ev = []
        s, v, probs, label = 0, 0.0, None, None
        # 변환에 실패한 샘플은 백 분리나 소진으로 해석하지 않는다.
        if not math.isfinite(z):
            return self._out(ev, s, v, probs, label, held=True)
        if z < MIN_BAG_G:
            if self.phase != "IDLE":
                ev.append("BAG_REMOVED")
                self._to_idle()
            return self._out(ev, s, v, probs, label)
        if self.phase == "IDLE":
            self._restart_settling(z); ev.append("BAG_HUNG")
            return self._out(ev, s, v, probs, label)

        # 이상치 게이트: 손이 닿거나 백을 갈면 혁신이 수십 g → 그 샘플은 칼만에 넣지 않는다
        p_prior = self.p + Q_PROC
        innov = z - self.w
        if abs(innov) > STEP_G:
            self.big += 1
            if self.big >= STEP_HOLD:
                self._restart_settling(z); ev.append("BAG_CHANGED")
                return self._out(ev, s, v, probs, label)
            return self._out(ev, s, v, probs, label, held=True)
        self.big = 0
        self.w_prev = self.w
        if not self.hist and self.warm:
            # 급감속 때 이전 칼만 지연분이 급속 주입처럼 보이지 않게 첫 유효값으로 재시작.
            self.w = z; self.p = P_INIT
        else:
            k = p_prior / (p_prior + R_MEAS)
            self.w = self.w + k * innov
            self.p = (1.0 - k) * p_prior
        if self.warm < T_WARM_RX: self.warm += 1
        self.hist = (self.hist + [self.w])[-HIST_LEN:]

        monitoring = self.phase == "MONITOR"
        if self.phase == "SETTLING":
            if self.warm >= (T_WARM_RX if self.rx_mlh else T_WARM):
                if self.rx_mlh:
                    self._start_monitor(self.rx_mlh * DENSITY / 3600.0); ev.append("MONITOR_START")
                else:
                    self.phase = "CALIB"; self.w0 = self.w; self.k_phase = 0
        elif self.phase == "CALIB":
            self.k_phase += 1
            enough = (self.w0 - self.w) >= CALIB_DROPS * self.drop_g
            if (self.k_phase >= T_SETTLE and enough) or self.k_phase >= T_SETTLE_MAX:
                vn = (self.w0 - self.w) / (self.k_phase * DT)
                if V_MIN <= vn <= V_MAX:
                    self._start_monitor(vn); ev.append("MONITOR_START")
                else:
                    self.w0 = self.w; self.k_phase = 0; ev.append("CALIB_RETRY")
        elif monitoring and len(self.hist) > 1:
            m = min(self.m, len(self.hist) - 1)
            v = (self.hist[-1 - m] - self.w) / (m * DT)          # m초 차분 유속
            r = (v - self.vn) / self.vn
            s = -1 if r < -TAU else (1 if r > TAU else 0)
            self.ring = self.ring[1:] + [s]
            self.n_states = min(self.n_states + 1, WINDOW)
            # 짧은 차분의 잡음이 EMA 초기값과 종료 예상에 오래 남지 않도록 온전한 창부터 쓴다.
            if m == self.m:
                self.flow = v if self.flow == 0.0 else self.flow + FLOW_ALPHA * (v - self.flow)
            if self.rx_mlh is None and self.fsm == "MONITOR" and s == 0:
                # 처방 유속이 없을 때만: 정상 구간의 유속으로 기준값을 천천히 갱신 (처방이 있으면 처방 대비 편차 자체가 알릴 일)
                self.vn = min(max(self.vn + VN_ALPHA * (v - self.vn), self.vn0 * (1 - VN_BOUND)), self.vn0 * (1 + VN_BOUND))
            # 트랙 2: 무게 역증가 (역류 · 외력). 수액은 줄기만 하므로 무게가 늘어난 채 유지되면 이상이다.
            if self.rev_mute > 0:
                self.rev_mute -= 1; self.rev_run = 0
            elif self._rise() >= REV_G:
                self.rev_run += 1
            else:
                self.rev_run = 0
            if self.rev_run >= REV_HOLD and (self.fsm in ("MONITOR", "SUSPECT") or self.alarm == "OCCLUSION"):
                # 폐색으로 먼저 알린 뒤라도 무게가 도로 늘면 역류 · 외력으로 바꿔 알린다
                self.fsm, self.label_run, self.run = "ALARM", None, 0
                self.alarm = "BACKFLOW"; ev.append("ALARM_BACKFLOW")
            if self.n_states >= WINDOW and self.W is not None:   # W=None: 패턴만 모을 때(학습 데이터)
                probs = self.cnn(self.W, np.array(self.ring, np.int8))
                ki = int(np.argmax(probs)); label = CLASSES[ki]
                self.last_probs, self.last_label = probs, label
                ev += self._fsm(label, float(probs[ki]))
        if monitoring:
            rem = self.remaining_ml()
            if rem <= EMPTY_ML and not self.empty_sent:
                self.empty_sent = True; ev.append("EMPTY")
            elif rem <= min(LOW_ML, LOW_FRAC * self.bag_ml) and not self.low_sent:
                self.low_sent = True; ev.append("LOW")
        return self._out(ev, s, v, probs, label)

    def _start_monitor(self, vn: float):
        """기준 유속 확정 → 감시 시작. 방울이 드문 저유속에서는 차분 창을 늘려 양자화 잡음을 줄인다."""
        self.vn = vn; self.vn0 = vn; self.phase = "MONITOR"
        self._set_window()

    def _set_window(self):
        self.m = int(min(M_MAX, max(1, math.ceil(DROPS_PER_STEP * self.drop_g / self.vn))))
        self.k_confirm = self.k_fixed or (K_CONFIRM + self.m)

    def _fsm(self, label: str, pmax: float) -> list:
        """지속 확인: 확률 P_MIN_VOTE 이상인 같은 이상이 K_CONFIRM회 연속 → ALARM."""
        ev = []
        if self.fsm == "RECOVER":
            if label == "NORMAL":
                self.fsm = "MONITOR"; ev.append("RECOVERED")
            return ev
        if self.fsm == "ALARM":
            return ev                             # ACK 전까지 유지
        if label == "NORMAL":
            self.fsm, self.label_run, self.run = "MONITOR", None, 0
            return ev
        if pmax < self.p_min:                     # 불확실 → 세지 않고 유지
            return ev
        self.run = self.run + 1 if label == self.label_run else 1
        self.label_run = label
        if self.run >= self.k_confirm and (not self.gate or self._physically_confirmed(label)):
            # 느려진 것이 아니라 무게가 도로 늘고 있으면 폐색이 아니라 역류 · 외력으로 구분한다
            self.alarm = "BACKFLOW" if label == "OCCLUSION" and self._rise() >= REV_G / 2 else label
            self.fsm = "ALARM"; ev.append("ALARM_" + self.alarm)
        else:
            self.fsm = "SUSPECT"
        return ev

    def _physically_confirmed(self, label: str) -> bool:
        """물리 확인: 확인 구간(k + m초) 전체의 평균 유속이 실제로 허용 범위 밖인가.
        짧은 방울 몰림은 이 긴 구간에서 평균이 돌아오지만, 진짜 급속 · 폐색은 그대로 남는다."""
        L = max(self.k_confirm + self.m, math.ceil(GATE_DROPS * self.drop_g / self.vn))
        L = min(L, HIST_LEN - 1, len(self.hist) - 1)
        v_long = (self.hist[-1 - L] - self.w) / (L * DT)
        if label == "FREE_FLOW":
            return v_long > self.vn * (1 + TAU)
        return v_long < self.vn * (1 - TAU)

    def _rise(self) -> float:
        """최근 REV_WIN초의 최저 칼만 무게 대비 현재 무게 증가량 [g]."""
        L = min(REV_WIN, len(self.hist) - 1)
        return self.w - min(self.hist[-1 - L:])

    def remaining_ml(self) -> float:
        if self.w is None: return 0.0
        return max(0.0, (self.w - self.tare_g) / DENSITY)

    def _out(self, ev, s, v, probs, label, held=False) -> Output:
        flow_mlh = self.flow * 3600.0 / DENSITY if self.phase == "MONITOR" else 0.0
        rem = self.remaining_ml()
        eta = rem / (self.flow / DENSITY) if self.phase == "MONITOR" and self.flow > 1e-4 else -1.0
        return Output(self.t, self.phase, float(self.w or 0.0), float(v), int(s),
                      None if probs is None else tuple(float(x) for x in probs), label,
                      self.fsm, self.run, float(flow_mlh), float(rem), float(eta),
                      ev + (["HELD"] if held else []), self.alarm)


class PoleGuard:
    """폴대 한 대(갈고리 4개)의 충격 · 전도 판단. 채널 처리보다 먼저 1초마다 step(z, spread)를 부른다.

    보드에는 가속도 센서가 없으므로 무게만으로 추정한다.
      · 충격(POLE_IMPACT): 같은 1초 안에 두 채널 이상에서 무게가 크게 흔들림 (정보 — 이동 중에도 생긴다)
      · 전도(POLE_FALL): 걸려 있던 백이 FALL_WIN초 안에 모두 '사라지고'(로드셀 축이 눕는다),
          동시에 ① 두 채널 이상이 함께 사라졌거나 ② 직전에 충격이 있었거나 ③ 빈 갈고리 영점이 틀어졌을 때.
          간호사가 백 하나를 떼는 동작은 ①②③에 해당하지 않는다.
      · 해제(POLE_UPRIGHT): 다시 백이 걸린 상태가 FALL_CLEAR초 이어지거나 ack().
    z: 채널별 무게 [g], spread: 채널별 1초 내 흔들림 폭 [g].
    """

    def __init__(self):
        self.t = 0
        self.loaded = [False] * N_CH
        self.lost_t = [-1000000] * N_CH       # 백이 사라진 시각
        self.base = [0.0] * N_CH              # 빈 갈고리 영점
        self.shock_t = -1000000; self.impact_t = -1000000
        self.fallen = False; self.up_run = 0

    def ack(self):
        self.fallen = False; self.up_run = 0

    def step(self, z, spread) -> list:
        self.t += 1
        ev = []
        n_shock = sum(1 for s in spread if s >= SHOCK_G)
        if n_shock >= 2: self.shock_t = self.t
        n_loaded = n_tilt = 0
        for i in range(N_CH):
            now = z[i] >= MIN_BAG_G
            if self.loaded[i] and not now: self.lost_t[i] = self.t
            self.loaded[i] = now
            if now:
                n_loaded += 1
            elif self.t - self.lost_t[i] > IDLE_STABLE:        # 한동안 비어 있던 갈고리만 영점 비교
                if abs(z[i] - self.base[i]) >= TILT_G: n_tilt += 1
                self.base[i] += BASE_ALPHA * (z[i] - self.base[i])
        if self.fallen:
            self.up_run = self.up_run + 1 if n_loaded > 0 else 0
            if self.up_run >= FALL_CLEAR:
                self.fallen = False; self.up_run = 0; ev.append("POLE_UPRIGHT")
            return ev
        n_lost = sum(1 for lt in self.lost_t if self.t - lt <= FALL_WIN)
        if n_loaded == 0 and n_lost >= 1 and (n_lost >= 2 or self.t - self.shock_t <= FALL_WIN or n_tilt >= 1):
            self.fallen = True; self.up_run = 0; ev.append("POLE_FALL")
        elif n_shock >= 2 and self.t - self.impact_t > IMPACT_COOLDOWN:
            self.impact_t = self.t; ev.append("POLE_IMPACT")
        return ev
