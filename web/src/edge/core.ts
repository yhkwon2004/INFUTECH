/**
 * 엣지 판정 파이프라인 — 기준 구현 ml/infu/core.py 를 같은 순서 · 같은 상수로 옮긴 브라우저 판.
 * 데모 병동의 가상 폴대가 실제 폴대(펌웨어)와 같은 계산으로 급속 · 폐색을 판정하게 하려고 둔다.
 *
 *   z[g] ─ 이상치 게이트 ─ 칼만 필터 → Ŵ ─ 단계(IDLE → SETTLING → CALIB → MONITOR)
 *   MONITOR: v(t) → s(t) ∈ {-1,0,+1} → 16칸 링버퍼 → 4×4 → CNN → 지속 확인 상태기계 → 이벤트
 *
 * 기준을 바꾸면 여기도 같이 바꾼다. web/test/edge.test.mjs 가 펌웨어와 같은 골든 벡터로 불일치를 잡는다.
 */

export const CLASSES = ['NORMAL', 'FREE_FLOW', 'OCCLUSION'] as const
export const PHASES = ['IDLE', 'SETTLING', 'CALIB', 'MONITOR'] as const
export const FSM_STATES = ['MONITOR', 'SUSPECT', 'ALARM', 'RECOVER'] as const
/** 골든 벡터의 이벤트 비트 순서 (ml/golden.py EVENT_BITS) */
export const EVENT_BITS = ['BAG_HUNG', 'BAG_REMOVED', 'BAG_CHANGED', 'MONITOR_START', 'CALIB_RETRY', 'ALARM_FREE_FLOW',
  'ALARM_OCCLUSION', 'RECOVERED', 'LOW', 'EMPTY', 'HELD'] as const
export type Label = (typeof CLASSES)[number]
export type Phase = (typeof PHASES)[number]
export type Fsm = (typeof FSM_STATES)[number]
export type EdgeEvent = (typeof EVENT_BITS)[number]
export type Probs = [number, number, number]

// ── 상수 (ml/infu/core.py · 펌웨어 infu_config.h 와 같은 값) ─────────────
export const DT = 1.0
export const WINDOW = 16
export const SIDE = 4
export const Q_PROC = 1e-3
export const R_MEAS = 1e-2
export const P_INIT = 1.0
export const T_WARM = 20
export const T_SETTLE = 60
export const T_SETTLE_MAX = 300
export const CALIB_DROPS = 50
export const V_MIN = 0.005
export const V_MAX = 0.5
export const TAU = 0.5
export const K_CONFIRM = 3
export const P_MIN_VOTE = 0.9
export const HIST_LEN = 64
export const GATE_DROPS = 10.0
export const T_WARM_RX = 180
export const MIN_BAG_G = 40.0
export const STEP_G = 25.0
export const STEP_HOLD = 5
export const FLOW_ALPHA = 1.0 / 30.0
export const DENSITY = 1.0
export const EMPTY_ML = 10.0
export const LOW_PCT = 10.0
export const VN_ALPHA = 1.0 / 180.0
export const VN_BOUND = 0.3
export const DROPS_PER_STEP = 4.0
export const M_MAX = 16

/** CNN 가중치 (float32, 펌웨어 infu_weights.h 와 같은 펼친 순서) */
export interface Weights {
  Kc: Float32Array   // (3,3,1,8) → (a*3+b)*8+f
  bc: Float32Array   // 8
  W1: Float32Array   // (32,16) → k*16+j
  b1: Float32Array   // 16
  W2: Float32Array   // (16,3) → k*3+j
  b2: Float32Array   // 3
  temperature: number
}

/** 한 주기의 결과 — 장치가 서버로 보내는 값과 같다. */
export interface Output {
  t: number
  phase: Phase
  w: number            // 칼만 무게 [g]
  v: number            // 순간 유속 [g/s]
  s: number            // 3단계 부호
  probs: Probs | null  // CNN 확률 (정상, 급속, 폐색)
  label: Label | null
  fsm: Fsm
  run: number          // 같은 이상 연속 횟수
  flowMlh: number      // 유속 EMA [mL/h]
  remainingMl: number
  etaS: number         // 종료 예상까지 [s] (-1: 계산 불가)
  events: EdgeEvent[]  // 이번 주기 새로 생긴 이벤트
}

const f32 = Math.fround
const act = new Float32Array(SIDE * SIDE * 8)
const feat = new Float32Array(32)
const hid = new Float32Array(16)

/** S(16칸, 행 우선 4×4) → 확률 3개. 펌웨어 infu_cnn.c 와 같은 순서로 더해 float32 결과를 맞춘다. */
export function cnnForward(W: Weights, S: ArrayLike<number>): Probs {
  for (let r = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++) for (let f = 0; f < 8; f++) {
    let v = W.bc[f]
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const rr = r + a - 1, cc = c + b - 1
      if (rr >= 0 && rr < SIDE && cc >= 0 && cc < SIDE) v = f32(v + f32(S[rr * SIDE + cc] * W.Kc[(a * 3 + b) * 8 + f]))
    }
    act[(r * SIDE + c) * 8 + f] = v > 0 ? v : 0
  }
  let i = 0
  for (let I = 0; I < 2; I++) for (let J = 0; J < 2; J++) for (let ch = 0; ch < 8; ch++) {
    const at = (r: number, c: number) => act[(r * SIDE + c) * 8 + ch]
    feat[i++] = Math.max(at(2 * I, 2 * J), at(2 * I, 2 * J + 1), at(2 * I + 1, 2 * J), at(2 * I + 1, 2 * J + 1))
  }
  for (let j = 0; j < 16; j++) {
    let v = W.b1[j]
    for (let k = 0; k < 32; k++) v = f32(v + f32(feat[k] * W.W1[k * 16 + j]))
    hid[j] = v > 0 ? v : 0
  }
  const temperature = f32(W.temperature)
  const z = [0, 0, 0]
  for (let j = 0; j < 3; j++) {
    let v = W.b2[j]
    for (let k = 0; k < 16; k++) v = f32(v + f32(hid[k] * W.W2[k * 3 + j]))
    z[j] = f32(v / temperature)
  }
  const zmax = Math.max(z[0], z[1], z[2])
  const e = z.map((x) => f32(Math.exp(f32(x - zmax))))
  const sum = f32(f32(e[0] + e[1]) + e[2])
  return [f32(e[0] / sum), f32(e[1] / sum), f32(e[2] / sum)]
}

export interface ChannelOptions {
  tareG?: number; bagMl?: number; rxMlh?: number | null; dripSet?: number
  kConfirm?: number; pMin?: number; gate?: boolean
}

/** 갈고리 1개의 상태. step(z)를 1초마다 부른다. */
export class Channel {
  W: Weights | null
  kFixed?: number
  pMin: number
  gate: boolean
  kConfirm: number
  tareG: number
  bagMl: number
  rxMlh: number | null
  dropG: number
  t = 0
  phase: Phase = 'IDLE'
  w: number | null = null
  p = P_INIT
  wPrev: number | null = null
  hist: number[] = []          // 최근 Ŵ (최대 HIST_LEN개)
  m = 1                        // 차분 창 길이 [s]
  warm = 0
  kPhase = 0
  w0 = 0.0
  vn: number | null = null     // 기준 유속 [g/s]
  vn0: number | null = null
  ring: number[] = new Array<number>(WINDOW).fill(0)
  nStates = 0
  fsm: Fsm = 'MONITOR'
  labelRun: Label | null = null
  run = 0
  flow = 0.0                   // 유속 EMA [g/s]
  big = 0
  lowSent = false
  emptySent = false
  lastProbs: Probs | null = null
  lastLabel: Label | null = null

  constructor(weights: Weights | null, o: ChannelOptions = {}) {
    this.W = weights
    this.kFixed = o.kConfirm; this.pMin = o.pMin ?? P_MIN_VOTE; this.gate = o.gate ?? true
    this.kConfirm = o.kConfirm || K_CONFIRM
    this.tareG = o.tareG ?? 30.0; this.bagMl = o.bagMl ?? 500.0
    this.rxMlh = o.rxMlh != null && o.rxMlh > 0 ? o.rxMlh : null
    this.dropG = DENSITY / (o.dripSet ?? 20)
    this.toIdle()
  }

  // 외부 입력 -------------------------------------------------------
  setPrescription(rxMlh: number | null | undefined, bagMl?: number | null, tareG?: number | null, dripSet?: number | null) {
    const prevRx = this.rxMlh, prevDrop = this.dropG
    this.rxMlh = rxMlh != null && rxMlh > 0 ? rxMlh : null
    if (dripSet != null && dripSet > 0) this.dropG = DENSITY / dripSet
    if (bagMl) this.bagMl = bagMl
    if (tareG != null) this.tareG = tareG
    if (this.rxMlh === prevRx && this.dropG === prevDrop) return   // 재접속으로 같은 설정을 다시 받아도 진행 중 판정을 유지한다.
    if (this.phase === 'CALIB' && this.rxMlh !== null) this.phase = 'SETTLING'   // 백을 건 뒤 남은 안정화 시간만 기다린다.
    if (this.phase === 'SETTLING') this.hist = []
    if (this.phase !== 'MONITOR') return

    // 차분과 투표를 새로 모으되 이미 확정된 경보와 잔량 알림 기록은 유지한다.
    this.hist = []; this.flow = 0.0
    this.ring = new Array<number>(WINDOW).fill(0); this.nStates = 0
    this.lastProbs = null; this.lastLabel = null; this.labelRun = null
    this.run = 0
    if (this.fsm === 'SUSPECT') this.fsm = 'MONITOR'
    if (this.rxMlh !== null) this.startMonitor(this.rxMlh * DENSITY / 3600.0)
    else if (prevRx !== null) { this.phase = 'SETTLING'; this.vn = null; this.vn0 = null }   // 다음 유효 샘플을 자가측정의 시작점으로 쓴다.
    else this.setWindow()   // 자가측정 중 점적 세트만 변경
  }

  /** 간호사 조치 완료 → ALARM/SUSPECT 해제, 패턴이 정상으로 돌아올 때까지 RECOVER. */
  ack() {
    if (this.fsm === 'ALARM' || this.fsm === 'SUSPECT') { this.fsm = 'RECOVER'; this.labelRun = null; this.run = 0 }
  }

  // 내부 ----------------------------------------------------------
  private toIdle() {
    this.phase = 'IDLE'
    this.w = null; this.p = P_INIT; this.wPrev = null
    this.hist = []; this.m = 1
    this.warm = 0; this.kPhase = 0; this.w0 = 0.0; this.vn = null
    this.ring = new Array<number>(WINDOW).fill(0); this.nStates = 0
    this.fsm = 'MONITOR'; this.labelRun = null; this.run = 0
    this.flow = 0.0; this.big = 0
    this.lowSent = false; this.emptySent = false
    this.lastProbs = null; this.lastLabel = null
  }

  private restartSettling(z: number) {
    this.toIdle()
    this.phase = 'SETTLING'; this.w = z; this.wPrev = z; this.p = P_INIT
  }

  step(z: number): Output {
    this.t += 1
    const ev: EdgeEvent[] = []
    let s = 0, v = 0.0, probs: Probs | null = null, label: Label | null = null
    // 변환에 실패한 샘플은 백 분리나 소진으로 해석하지 않는다.
    if (!Number.isFinite(z)) return this.out(ev, s, v, probs, label, true)
    if (z < MIN_BAG_G) {
      if (this.phase !== 'IDLE') { ev.push('BAG_REMOVED'); this.toIdle() }
      return this.out(ev, s, v, probs, label)
    }
    if (this.phase === 'IDLE') {
      this.restartSettling(z); ev.push('BAG_HUNG')
      return this.out(ev, s, v, probs, label)
    }

    // 이상치 게이트: 손이 닿거나 백을 갈면 혁신이 수십 g → 그 샘플은 칼만에 넣지 않는다
    const pPrior = this.p + Q_PROC
    const innov = z - this.w!
    if (Math.abs(innov) > STEP_G) {
      this.big += 1
      if (this.big >= STEP_HOLD) {
        this.restartSettling(z); ev.push('BAG_CHANGED')
        return this.out(ev, s, v, probs, label)
      }
      return this.out(ev, s, v, probs, label, true)
    }
    this.big = 0
    this.wPrev = this.w
    let w: number
    if (!this.hist.length && this.warm) {
      // 급감속 때 이전 칼만 지연분이 급속 주입처럼 보이지 않게 첫 유효값으로 재시작.
      w = z; this.p = P_INIT
    } else {
      const k = pPrior / (pPrior + R_MEAS)
      w = this.w! + k * innov
      this.p = (1.0 - k) * pPrior
    }
    this.w = w
    if (this.warm < T_WARM_RX) this.warm += 1
    this.hist.push(w)
    if (this.hist.length > HIST_LEN) this.hist.shift()

    const monitoring = this.phase === 'MONITOR'
    if (this.phase === 'SETTLING') {
      if (this.warm >= (this.rxMlh ? T_WARM_RX : T_WARM)) {
        if (this.rxMlh) { this.startMonitor(this.rxMlh * DENSITY / 3600.0); ev.push('MONITOR_START') }
        else { this.phase = 'CALIB'; this.w0 = w; this.kPhase = 0 }
      }
    } else if (this.phase === 'CALIB') {
      this.kPhase += 1
      const enough = (this.w0 - w) >= CALIB_DROPS * this.dropG
      if ((this.kPhase >= T_SETTLE && enough) || this.kPhase >= T_SETTLE_MAX) {
        const vn = (this.w0 - w) / (this.kPhase * DT)
        if (V_MIN <= vn && vn <= V_MAX) { this.startMonitor(vn); ev.push('MONITOR_START') }
        else { this.w0 = w; this.kPhase = 0; ev.push('CALIB_RETRY') }
      }
    } else if (monitoring && this.hist.length > 1) {
      const m = Math.min(this.m, this.hist.length - 1)
      const vn = this.vn!
      v = (this.hist[this.hist.length - 1 - m] - w) / (m * DT)          // m초 차분 유속
      const r = (v - vn) / vn
      s = r < -TAU ? -1 : r > TAU ? 1 : 0
      this.ring.shift(); this.ring.push(s)
      this.nStates = Math.min(this.nStates + 1, WINDOW)
      // 짧은 차분의 잡음이 EMA 초기값과 종료 예상에 오래 남지 않도록 온전한 창부터 쓴다.
      if (m === this.m) this.flow = this.flow === 0.0 ? v : this.flow + FLOW_ALPHA * (v - this.flow)
      // 처방 유속이 없을 때만: 정상 구간의 유속으로 기준값을 천천히 갱신
      if (this.rxMlh === null && this.fsm === 'MONITOR' && s === 0)
        this.vn = Math.min(Math.max(vn + VN_ALPHA * (v - vn), this.vn0! * (1 - VN_BOUND)), this.vn0! * (1 + VN_BOUND))
      if (this.nStates >= WINDOW && this.W) {
        probs = cnnForward(this.W, this.ring)
        let ki = 0
        if (probs[1] > probs[ki]) ki = 1
        if (probs[2] > probs[ki]) ki = 2
        label = CLASSES[ki]
        this.lastProbs = probs; this.lastLabel = label
        this.vote(label, probs[ki], ev)
      }
    }
    if (monitoring) {
      const rem = this.remainingMl()
      if (rem <= EMPTY_ML && !this.emptySent) { this.emptySent = true; ev.push('EMPTY') }
      else if (100.0 * rem / this.bagMl < LOW_PCT && !this.lowSent) { this.lowSent = true; ev.push('LOW') }
    }
    return this.out(ev, s, v, probs, label)
  }

  /** 기준 유속 확정 → 감시 시작. 방울이 드문 저유속에서는 차분 창을 늘려 양자화 잡음을 줄인다. */
  private startMonitor(vn: number) {
    this.vn = vn; this.vn0 = vn; this.phase = 'MONITOR'
    this.setWindow()
  }

  private setWindow() {
    this.m = Math.trunc(Math.min(M_MAX, Math.max(1, Math.ceil(DROPS_PER_STEP * this.dropG / this.vn!))))
    this.kConfirm = this.kFixed || (K_CONFIRM + this.m)
  }

  /** 지속 확인: 확률 pMin 이상인 같은 이상이 kConfirm회 연속 → ALARM. */
  private vote(label: Label, pmax: number, ev: EdgeEvent[]) {
    if (this.fsm === 'RECOVER') {
      if (label === 'NORMAL') { this.fsm = 'MONITOR'; ev.push('RECOVERED') }
      return
    }
    if (this.fsm === 'ALARM') return                   // ACK 전까지 유지
    if (label === 'NORMAL') { this.fsm = 'MONITOR'; this.labelRun = null; this.run = 0; return }
    if (pmax < this.pMin) return                       // 불확실 → 세지 않고 유지
    this.run = label === this.labelRun ? this.run + 1 : 1
    this.labelRun = label
    if (this.run >= this.kConfirm && (!this.gate || this.physicallyConfirmed(label))) {
      this.fsm = 'ALARM'; ev.push(label === 'FREE_FLOW' ? 'ALARM_FREE_FLOW' : 'ALARM_OCCLUSION')
    } else this.fsm = 'SUSPECT'
  }

  /** 물리 확인: 확인 구간(k + m초) 전체의 평균 유속이 실제로 허용 범위 밖인가. */
  private physicallyConfirmed(label: Label): boolean {
    const vn = this.vn!
    let L = Math.max(this.kConfirm + this.m, Math.ceil(GATE_DROPS * this.dropG / vn))
    L = Math.min(L, HIST_LEN - 1, this.hist.length - 1)
    const vLong = (this.hist[this.hist.length - 1 - L] - this.w!) / (L * DT)
    return label === 'FREE_FLOW' ? vLong > vn * (1 + TAU) : vLong < vn * (1 - TAU)
  }

  remainingMl(): number {
    if (this.w === null) return 0.0
    return Math.max(0.0, (this.w - this.tareG) / DENSITY)
  }

  private out(ev: EdgeEvent[], s: number, v: number, probs: Probs | null, label: Label | null, held = false): Output {
    const mon = this.phase === 'MONITOR'
    const rem = this.remainingMl()
    if (held) ev.push('HELD')
    return {
      t: this.t, phase: this.phase, w: this.w ?? 0.0, v, s, probs, label, fsm: this.fsm, run: this.run,
      flowMlh: mon ? this.flow * 3600.0 / DENSITY : 0.0, remainingMl: rem,
      etaS: mon && this.flow > 1e-4 ? rem / (this.flow / DENSITY) : -1.0, events: ev,
    }
  }
}
