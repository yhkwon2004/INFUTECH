import { Channel } from '../edge/core'
import { ack } from './alerts'
import type { Bag } from './bag'
import { onStatus } from './ingest'
import { mask } from './views'
import { ALERT, RATE_DEVIATION_PCT, RATE_DEVIATION_S, OFFLINE_AFTER_S, type Alert, type AlertEvent, type Infusion, type Pole, type World } from './world'

/**
 * 시연 진행기 — 발표자가 고른 침상 · 채널에 '원인'을 넣는다. 알림 자체는 만들지 않는다.
 * 원인(줄 빠짐, 라인 꺾임, 백 소진, 호출 버튼, Wi-Fi 끊김 …)이 가상 장치에 생기면
 * 장치 판정 → 서버 규칙 → 알림이 실제 제품과 같은 경로 · 같은 시간으로 따라온다.
 */
export type TriggerKind = 'FREE_FLOW' | 'OCCLUSION' | 'EMPTY' | 'CALL' | 'LOW' | 'SOON' | 'RATE' | 'OFFLINE' | 'BATTERY' | 'TOUCH' | 'BUMP' | 'NEW_BAG'
type CauseKind = 'FREE_FLOW' | 'OCCLUSION' | 'RATE' | 'EMPTY' | 'OFFLINE' | 'BATTERY'
export type Tone = 'info' | 'warn' | 'danger' | 'ok'
export interface LogEntry { id: number; at: string; text: string; tone: Tone }
export interface CauseView { id: number; kind: CauseKind; where: string; title: string; text: string; progress?: number; action: string }
export interface ChannelView { ch: number; drug: string; rx?: number; state: string; pct?: number }
export interface TargetView { bedId: number; label: string; patient: string; channels: ChannelView[] }
export interface Snapshot {
  auto: boolean; autoNext?: string; natural?: string; patients: number
  targets: TargetView[]; causes: CauseView[]; log: LogEntry[]
}

interface Cause { id: number; kind: CauseKind; poleId: string; ch: number; since: number; expectAt?: number; note?: string }
interface Target { pole?: Pole; inf?: Infusion; label: string }

const FREE_FLOW_X = 3        // 줄이 빠지거나 조절기가 풀림: 유속 3배
const OCCLUSION_X = 0.03     // 라인이 꺾이거나 막힘: 거의 멈춤
/**
 * 조절기가 처방보다 느리게 맞춰진 정도. 서버 규칙은 25% 넘는 편차가 2분 이어질 때 알리고, 장치 AI 는 40% 안팎부터 폐색으로 본다.
 * 그 사이가 좁아서 측정 흔들림에 따라 알림이 저절로 풀리거나 폐색 경보가 먼저 날 수 있다 → 넣기 전에 그 채널의 앞날을 돌려 보고
 * '속도 불일치만, 4분 동안 그대로' 나오는 값을 고른다.
 */
const RATE_X = [0.72, 0.7, 0.68, 0.66, 0.64, 0.62, 0.6, 0.58]
const RATE_WITHIN_S = 300    // 이 안에 알림이 나야 한다
const RATE_HOLD_S = [240, 150]   // 알림이 난 뒤 이만큼은 저절로 풀리거나 폐색 경보로 바뀌지 않아야 한다 (4분이 안 되면 2분 30초라도)
const TOUCH_G = 40           // 손이 닿는 무게 · 시간, 충격 진폭 — simulator/sim.py 의 기본값
const TOUCH_S = 4
const BUMP_G = 8
const TITLE: Record<CauseKind, string> = { FREE_FLOW: '급속 주입', OCCLUSION: '폐색', RATE: '유속 편차', EMPTY: '수액 소진', OFFLINE: '연결 끊김', BATTERY: '배터리 부족' }
const ACTION: Record<CauseKind, string> = { FREE_FLOW: '줄 다시 연결', OCCLUSION: '꺾임 풀기', RATE: '조절기 바로잡기', EMPTY: '새 백 걸기', OFFLINE: '다시 연결', BATTERY: '충전기 연결' }
const PHASE: Record<string, string> = { IDLE: '백 없음', SETTLING: '안정화 중', CALIB: '기준 유속 측정 중', MONITOR: '감시 중' }
const FSM: Record<string, string> = { SUSPECT: 'AI 확인 중', ALARM: '경보 중', RECOVER: '회복 확인 중' }

/** 자동 시연: 4분마다 호출 → 급속 → 폐색. 경보는 45초 뒤 담당 간호사가 확인한 것으로 친다. */
const SCRIPT: { at: number; kind: TriggerKind; bedId: number; ch: number; name: string }[] = [
  { at: 15, kind: 'CALL', bedId: 2, ch: 1, name: '환자 호출' },
  { at: 40, kind: 'FREE_FLOW', bedId: 1, ch: 1, name: '급속 주입' },
  { at: 130, kind: 'OCCLUSION', bedId: 2, ch: 1, name: '폐색' },
]
const CYCLE_S = 240
const AUTO_ACK_S = 45
const AUTO_BAG_S = 90
const sec = (ms: number) => Math.max(0, Math.round(ms / 1000))
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export class Director {
  auto: boolean
  private causes: Cause[] = []
  private log: { id: number; at: number; text: string; tone: Tone }[] = []
  private cycleAt: number
  private fired = new Set<number>()
  private emptySince = new Map<number, number>()
  private seq = 0
  private w: World
  private patients: number

  constructor(w: World, auto: boolean, patients: number) {
    this.w = w; this.auto = auto; this.patients = patients
    this.cycleAt = w.now
    w.onAlert = (a, ev) => this.onAlert(a, ev)
    w.onDevice = (pole, type, ch) => this.onDevice(pole, type, ch)
  }

  // ── 대상 ─────────────────────────────────────────────────────────
  private target(bedId: number, ch: number): Target {
    const bed = this.w.bed(bedId)
    const pole = this.w.poleOfBed(bedId)
    return { pole, inf: pole && this.w.activeOn(pole.id, ch), label: `${bed?.label ?? '?'} CH${ch}` }
  }
  private where(poleId: string, ch: number) {
    const label = this.w.bed(this.w.pole(poleId)?.bedId)?.label ?? poleId
    return ch >= 1 ? `${label} CH${ch}` : label
  }
  /** 진행 기록에 한 줄 남긴다 */
  note(text: string, tone: Tone = 'info') { this.say(text, tone) }
  private say(text: string, tone: Tone = 'info') {
    this.log.push({ id: ++this.seq, at: this.w.now, text, tone })
    if (this.log.length > 80) this.log.splice(0, this.log.length - 80)
  }

  /** 지금 이 원인을 넣을 수 없는 이유 (넣을 수 있으면 undefined) */
  can(kind: TriggerKind, bedId: number, ch: number): string | undefined {
    const w = this.w
    const { pole, inf } = this.target(bedId, ch)
    if (!w.patientOnBed(bedId) || !pole) return '환자와 폴대가 있는 침상을 고르세요'
    const dev = pole.device
    if (kind === 'CALL') return dev.linkUp ? undefined : '폴대 연결이 끊겨 있어 호출이 전달되지 않습니다'
    if (kind === 'OFFLINE') return dev.linkUp ? undefined : '이미 연결이 끊겨 있습니다'
    if (kind === 'BATTERY') return dev.bat < 15 && !dev.usb ? '이미 배터리 부족 상태입니다' : dev.linkUp ? undefined : '폴대 연결이 끊겨 있습니다'
    if (!inf) return '이 채널에는 진행 중인 처방이 없습니다'
    const i = ch - 1, bag = dev.bags[i], chan = dev.ch[i]
    if (kind === 'NEW_BAG') return undefined
    if (!bag) return '이 채널에 걸린 백이 없습니다'
    if (kind === 'TOUCH' || kind === 'BUMP') {
      if (chan.phase !== 'MONITOR' || chan.fsm !== 'MONITOR' || bag.mult !== 1) return '감시 중인 정상 채널에서 보여 줄 수 있습니다'
      return undefined
    }
    if (!dev.linkUp) return '폴대 연결이 끊겨 있습니다'
    if (inf.status !== 'RUNNING' || chan.phase !== 'MONITOR')
      return `아직 ${PHASE[chan.phase] ?? chan.phase} — 감시가 시작된 뒤에 넣을 수 있습니다 (시간 건너뛰기로 당길 수 있음)`
    if (bag.mult !== 1 || chan.fsm !== 'MONITOR') return '이 채널에서 이미 진행 중인 원인이 있습니다'
    const rate = bag.rate
    switch (kind) {
      case 'RATE': return inf.rxRateMlh == null ? '처방 유속이 있는 채널에서만 납니다 (자가측정 채널은 측정값이 기준입니다)' : undefined
      case 'EMPTY': return chan.emptySent ? '이미 소진을 알린 백입니다 — 새 백을 걸면 다시 가능합니다' : undefined
      case 'LOW':
        if (inf.volumeMl * 0.1 <= 10.5) return '100 mL 이하 백은 잔량 10%가 소진 기준(10 mL)과 같아 소진 알림으로 나옵니다'
        return chan.lowSent ? '이미 잔량 부족을 알린 백입니다 — 새 백을 걸면 다시 가능합니다' : undefined
      case 'SOON':
        if (rate * 0.22 < 11.5) return '유속이 느려 종료 15분 전 잔량이 소진 기준(10 mL)보다 적습니다 — 소진으로 나옵니다'
        if (w.alerts.some((a) => a.type === 'CHANGE_SOON' && a.infusionId === inf.id && (a.status === 'OPEN' || a.latched))) return '이미 교체 임박을 알린 백입니다'
        return bag.liquid <= rate * 0.25 ? '이미 종료 15분 이내입니다' : undefined
    }
    return undefined
  }

  /** 원인을 넣는다. 넣지 못하면 이유를 돌려준다. */
  trigger(kind: TriggerKind, bedId: number, ch: number, by: 'manual' | 'auto' = 'manual'): string | undefined {
    const why = this.can(kind, bedId, ch)
    if (why) return why
    const w = this.w
    const { pole, inf, label } = this.target(bedId, ch)
    const dev = pole!.device, i = ch - 1, bag = dev.bags[i], chan = dev.ch[i]
    const tag = by === 'auto' ? '자동 시연 · ' : ''
    const cause = (c: Omit<Cause, 'id' | 'poleId' | 'since'>) => this.causes.push({ id: ++this.seq, poleId: pole!.id, since: w.now, ...c })
    switch (kind) {
      case 'FREE_FLOW': case 'OCCLUSION': {
        const x = kind === 'FREE_FLOW' ? FREE_FLOW_X : OCCLUSION_X
        const ahead = this.preview(pole!, inf!, (b) => { b.mult = x }, 90)
        bag!.mult = x
        cause({ kind, ch, expectAt: ahead.edgeAt && w.now + ahead.edgeAt * 1000 })
        this.say(`${tag}${label} ${kind === 'FREE_FLOW' ? '줄이 빠져 유속이 3배로 빨라짐' : '라인이 꺾여 흐름이 멈춤'}`, 'info')
        break
      }
      case 'RATE': {
        const ahead = RATE_X.map((x) => ({ x, ...this.preview(pole!, inf!, (b) => { b.mult = x }, RATE_WITHIN_S + RATE_HOLD_S[0]) }))
        let pick: { x: number; ruleAt: number } | undefined
        for (const hold of RATE_HOLD_S) {
          for (const r of ahead) {
            if (r.ruleAt == null || r.ruleAt > RATE_WITHIN_S || r.changedAt != null) continue
            const until = r.ruleAt + hold
            if ((r.edgeAt != null && r.edgeAt <= until) || (r.clearAt != null && r.clearAt <= until)) continue
            if (!pick || r.ruleAt < pick.ruleAt) pick = { x: r.x, ruleAt: r.ruleAt }
          }
          if (pick) break
        }
        if (!pick) return '지금은 이 채널에서 속도 불일치만 깨끗하게 재현되지 않습니다 — 30초쯤 뒤에 다시 눌러 주세요'
        bag!.mult = pick.x
        cause({ kind, ch, expectAt: w.now + pick.ruleAt * 1000, note: `${Math.round((1 - pick.x) * 100)}% 느림` })
        this.say(`${tag}${label} 조절기가 처방보다 ${Math.round((1 - pick.x) * 100)}% 느리게 맞춰짐 — 2분 넘게 지속되면 알림 (약 ${mmss(pick.ruleAt)} 뒤)`, 'info')
        break
      }
      case 'EMPTY': {
        const perS = rateOf(bag!) / 3600
        dev.drain(i, 10 + perS * 12)
        cause({ kind, ch, expectAt: w.now + 12_000 })
        this.say(`${tag}${label} 수액을 소진 직전까지 빨리 감기 — 약 12초 뒤 소진`, 'info')
        break
      }
      case 'LOW':
        dev.drain(i, inf!.volumeMl * 0.096)
        this.say(`${tag}${label} 수액을 잔량 10% 아래까지 빨리 감기`, 'info')
        break
      case 'SOON': {
        const to = bag!.rate * 0.22
        dev.drain(i, to)
        this.say(`${tag}${label} 수액을 종료 13분 전까지 빨리 감기${to < inf!.volumeMl * 0.1 && !chan.lowSent ? ' — 이 백은 잔량 10%보다 아래라 잔량 부족도 함께 뜹니다' : ''}`, 'info')
        break
      }
      case 'CALL':
        dev.call(w.now)
        this.say(`${tag}${this.where(pole!.id, 0)} 환자가 침상 호출 버튼을 누름`, 'info')
        break
      case 'OFFLINE':
        dev.linkUp = false
        cause({ kind, ch: 0, expectAt: this.offlineAt(pole!) })
        this.say(`${tag}${this.where(pole!.id, 0)} 폴대 Wi-Fi 끊김 — ${OFFLINE_AFTER_S}초 동안 수신이 없으면 알림`, 'info')
        break
      case 'BATTERY':
        dev.bat = 12.5; dev.usb = false
        cause({ kind, ch: 0 })
        this.say(`${tag}${this.where(pole!.id, 0)} 충전기가 빠지고 배터리 12%`, 'info')
        break
      case 'TOUCH': case 'BUMP': {
        const apply = kind === 'TOUCH' ? (b: Bag) => b.touchFor(TOUCH_G, TOUCH_S) : (b: Bag) => b.bumpNow(BUMP_G)
        // 오경보 억제를 보여 주는 버튼이다 — 드물게 경보까지 가는 순간이면 넣지 않는다
        const ahead = this.preview(pole!, inf!, apply, 120)
        if (ahead.edgeAt != null || ahead.changedAt != null) return '지금은 이 채널의 유속이 흔들리는 순간입니다 — 10초쯤 뒤에 다시 눌러 주세요'
        apply(bag!)
        this.say(kind === 'TOUCH'
          ? `${label} 백에 손이 닿음 (+${TOUCH_G} g · ${TOUCH_S}초) — 장치가 그 구간의 측정값을 버립니다. 알림이 나지 않아야 정상`
          : `${label} 폴대를 치고 지나감 (±${BUMP_G} g 흔들림) — 잠깐의 흔들림은 연속 확인에 걸려 경보가 되지 않습니다. 알림이 나지 않아야 정상`, 'ok')
        break
      }
      case 'NEW_BAG': {
        // 간호사가 남은 잔량 알림을 확인하고 백을 바꾼다 (서버는 백을 바꿔도 잔량 · 교체 알림을 스스로 닫지 않는다)
        const stale = w.alerts.filter((a) => a.status === 'OPEN' && a.infusionId === inf!.id && (a.type === 'LOW' || a.type === 'EMPTY' || a.type === 'CHANGE_SOON'))
        const nurseId = w.patient(inf!.patientId)?.nurseId ?? 1
        for (const a of stale) ack(w, a, a.assignedNurseId ?? nurseId)
        dev.plan[i] = { fill: 1, rate: bag?.rate ?? inf!.rxRateMlh ?? 100 }
        dev.hang(i, inf!.volumeMl, inf!.tareG, inf!.dripSet, inf!.rxRateMlh ?? null)
        this.say(`${tag}${label} ${stale.length ? `잔량 알림 ${stale.length}건을 확인하고 ` : ''}새 백을 걸었음 — 안정화 뒤 감시 재개 (${inf!.rxRateMlh ? '약 3분' : '약 2~3분'})`, 'ok')
        break
      }
    }
    return undefined
  }

  /** 원인 제거 (간호사의 처치) */
  release(id: number) {
    const c = this.causes.find((x) => x.id === id)
    const pole = c && this.w.pole(c.poleId)
    if (!c || !pole) return
    const dev = pole.device, bag = dev.bags[c.ch - 1]
    const where = this.where(c.poleId, c.ch)
    switch (c.kind) {
      case 'FREE_FLOW': case 'OCCLUSION': case 'RATE':
        if (bag) bag.mult = 1
        this.say(`${where} ${ACTION[c.kind]} — 유속이 원래대로 돌아옴`, 'ok')
        break
      case 'EMPTY': {
        const inf = this.w.activeOn(c.poleId, c.ch)
        if (inf) this.trigger('NEW_BAG', pole.bedId!, c.ch)
        this.causes = this.causes.filter((x) => x !== c)
        break
      }
      case 'OFFLINE':
        dev.reconnect()
        onStatus(this.w, pole, true, dev.boot)
        this.say(`${where} 폴대가 다시 연결됨`, 'ok')
        break
      case 'BATTERY':
        dev.usb = true
        this.say(`${where} 충전기를 연결함`, 'ok')
        break
    }
  }

  setAuto(on: boolean, why = '') {
    if (this.auto === on) return
    this.auto = on
    this.restartCycle()
    this.say(on ? '자동 시연 켬 — 4분마다 호출 → 급속 → 폐색이 저절로 일어나고, 45초 뒤 확인됩니다' : `${why}자동 시연 끔 — 지금부터는 직접 일으킨 알림만 납니다`, 'info')
  }
  restartCycle() { this.cycleAt = this.w.now; this.fired.clear() }

  /** 1초마다: 끝난 원인을 정리하고, 자동 시연이면 대본을 진행한다 */
  tick() {
    const w = this.w
    this.causes = this.causes.filter((c) => {
      const pole = w.pole(c.poleId)
      if (!pole) return false
      const dev = pole.device, bag = dev.bags[c.ch - 1], chan = dev.ch[c.ch - 1]
      switch (c.kind) {
        case 'FREE_FLOW': case 'OCCLUSION': return !!bag && w.activeOn(c.poleId, c.ch) != null && (bag.mult !== 1 || chan.fsm !== 'MONITOR')
        case 'RATE': return !!bag && bag.mult !== 1 && w.activeOn(c.poleId, c.ch) != null
        case 'EMPTY': return w.activeOn(c.poleId, c.ch) != null && (!bag || bag.liquid < 20)
        case 'OFFLINE': return !dev.linkUp
        case 'BATTERY': return !dev.usb && dev.bat < 20
      }
    })
    if (!this.auto) return
    const t = (w.now - this.cycleAt) / 1000
    SCRIPT.forEach((s, k) => {
      if (t < s.at || this.fired.has(k)) return
      this.fired.add(k)
      this.trigger(s.kind, s.bedId, s.ch, 'auto')
    })
    if (t >= CYCLE_S) this.restartCycle()
    // 보는 사람이 직접 확인하지 않으면 담당 간호사가 확인한 것으로 진행한다
    for (const a of w.alerts) {
      if (a.status === 'OPEN' && w.now - a.createdAt >= AUTO_ACK_S * 1000) ack(w, a, a.assignedNurseId ?? 1)
    }
    // 오래 켜 두어도 병동이 비지 않게: 다 쓴 백은 90초 뒤 새 백으로 바꾼다
    for (const inf of w.infusions) {
      if (inf.status !== 'RUNNING' && inf.status !== 'PRESCRIBED') continue
      const dev = w.pole(inf.poleId)?.device
      const chan = dev?.ch[inf.channel - 1]
      if (!dev || !chan || !(chan.emptySent || chan.phase === 'IDLE')) { this.emptySince.delete(inf.id); continue }
      const since = this.emptySince.get(inf.id) ?? w.now
      this.emptySince.set(inf.id, since)
      if (w.now - since >= AUTO_BAG_S * 1000) {
        this.emptySince.delete(inf.id)
        const bedId = w.pole(inf.poleId)?.bedId
        if (bedId != null) this.trigger('NEW_BAG', bedId, inf.channel, 'auto')
      }
    }
  }

  // ── 미리 돌려 보기 ────────────────────────────────────────────────
  /**
   * 그 채널의 장치 상태와 백을 복제해 원인을 넣은 앞날을 돌려 본다 (같은 난수라 실제 진행과 똑같이 나온다).
   * 초 단위로 돌려준다: edgeAt 장치 경보, ruleAt 서버의 속도 불일치 알림, clearAt 그 알림이 저절로 풀리는 때,
   * changedAt 장치가 백 교체 · 분리로 본 때.
   */
  private preview(pole: Pole, inf: Infusion, apply: (bag: Bag) => void, horizonS: number) {
    const i = inf.channel - 1
    const src = pole.device.ch[i]
    const chan = Object.assign(Object.create(Channel.prototype) as Channel, src)
    chan.hist = [...src.hist]; chan.ring = [...src.ring]
    const bag = pole.device.bags[i]!.clone()
    apply(bag)
    let now = this.w.now, tick = this.w.tickNo, flow = inf.flowMlh, since = inf.deviationSince
    let edgeAt: number | undefined, ruleAt: number | undefined, clearAt: number | undefined, changedAt: number | undefined
    for (let t = 1; t <= horizonS; t++) {
      now += 1000; tick++
      const o = chan.step(bag.step())
      if (edgeAt == null && o.events.some((e) => e === 'ALARM_FREE_FLOW' || e === 'ALARM_OCCLUSION')) edgeAt = t
      if (changedAt == null && o.events.some((e) => e === 'BAG_CHANGED' || e === 'BAG_REMOVED')) changedAt = t
      // 2초마다 상태 보고, 5초마다 서버 규칙 (sim.ts · ingest.ts · rules.ts 와 같은 순서)
      if (tick % 2 === 0 && !o.events.includes('HELD')) flow = o.phase === 'MONITOR' ? Math.round(o.flowMlh * 10) / 10 : undefined
      if (tick % 5 === 0 && inf.rxRateMlh != null) {
        if (flow == null) since = undefined
        else if (Math.abs((100 * (flow - inf.rxRateMlh)) / inf.rxRateMlh) > RATE_DEVIATION_PCT) {
          since ??= now
          if (ruleAt == null && now - since >= RATE_DEVIATION_S * 1000) ruleAt = t
        } else {
          since = undefined
          if (ruleAt != null && clearAt == null) clearAt = t
        }
      }
    }
    return { edgeAt, ruleAt, clearAt, changedAt }
  }

  /** 수신이 끊긴 폴대를 서버 규칙(5초 주기)이 오프라인으로 판정하는 시각 */
  private offlineAt(pole: Pole) {
    let now = this.w.now, tick = this.w.tickNo
    const last = pole.lastSeenAt ?? now
    for (let t = 0; t < OFFLINE_AFTER_S + 10; t++) {
      now += 1000; tick++
      if (tick % 5 === 0 && last < now - OFFLINE_AFTER_S * 1000) return now
    }
    return undefined
  }

  // ── 진행 기록 ────────────────────────────────────────────────────
  private onAlert(a: Alert, ev: AlertEvent) {
    const w = this.w
    const bed = w.bed(w.patient(a.patientId)?.bedId)?.label ?? this.where(a.poleId ?? '', 0)
    const name = ALERT[a.type].short
    if (ev === 'created') {
      const c = this.causes.find((x) => x.poleId === a.poleId && (x.ch === (a.channel ?? 0)))
      const took = c && (a.type === 'FREE_FLOW' || a.type === 'OCCLUSION') ? ` — 원인 발생 ${sec(a.createdAt - c.since)}초 만에 AI 경보` : ''
      this.say(`${bed} '${name}' 알림 발생${took}`, a.severity === 'EMERGENCY' ? 'danger' : 'warn')
    } else if (ev === 'repeat') this.say(`${bed} '${name}' 다시 발생 (${a.occurrences}회째)`, 'warn')
    else if (ev === 'acked') {
      this.say(`${bed} '${name}' 확인 — ${w.nurse(a.ackedBy)?.name ?? ''} 간호사 · 발생 ${sec((a.ackedAt ?? w.now) - a.createdAt)}초 만에`, 'info')
      // 급속 · 폐색은 서버가 장치에 확인을 보내면서 원인이 처치된다. 속도 불일치는 간호사가 조절기를 다시 맞춘 것으로 본다.
      const c = a.type === 'RATE_DEVIATION' && this.causes.find((x) => x.kind === 'RATE' && x.poleId === a.poleId && x.ch === a.channel)
      if (c) this.release(c.id)
    }
    else if (ev === 'resolved') this.say(`${bed} '${name}' 해제 — 조건이 사라짐`, 'ok')
    else if (ev === 'escalated')
      this.say(`${bed} '${name}' 미확인 ${Math.round((w.now - a.createdAt) / 60_000)}분 — ${a.escalationLevel === 1 ? '수간호사에게 승격 · 재알림' : `재알림 (${a.escalationLevel}번째)`}`, 'danger')
  }

  private onDevice(pole: Pole, type: string, ch: number) {
    const where = this.where(pole.id, ch)
    if (type === 'MONITOR_START') this.say(`${where} 기준 유속 확정 — AI 감시 시작`, 'ok')
    else if (type === 'BAG_REMOVED') this.say(`${where} 수액백 미감지 (다 썼거나 분리됨)`, 'warn')
    else if (type === 'BAG_CHANGED' || type === 'BAG_HUNG') this.say(`${where} 새 백 감지 — 안정화 시작`, 'info')
    else if (type === 'RECOVERED') this.say(`${where} 유속 패턴 정상 회복`, 'ok')
  }

  // ── 패널에 보여 줄 현재 상태 ──────────────────────────────────────
  snapshot(): Snapshot {
    const w = this.w
    const targets: TargetView[] = []
    for (const b of w.beds) {
      const p = w.patientOnBed(b.id), pole = w.poleOfBed(b.id)
      if (!p || !pole) continue
      const channels: ChannelView[] = []
      for (let ch = 1; ch <= 4; ch++) {
        const inf = w.activeOn(pole.id, ch)
        if (!inf) continue
        const chan = pole.device.ch[ch - 1], bag = pole.device.bags[ch - 1]
        const state = !pole.device.linkUp ? '연결 끊김' : inf.status === 'PAUSED' ? '일시중지'
          : chan.phase !== 'MONITOR' ? PHASE[chan.phase] : FSM[chan.fsm] ?? '감시 중'
        channels.push({ ch, drug: inf.drugName, rx: inf.rxRateMlh, state, pct: bag ? Math.round((100 * bag.liquid) / inf.volumeMl) : undefined })
      }
      targets.push({ bedId: b.id, label: b.label, patient: mask(p.name), channels })
    }
    return {
      auto: this.auto, autoNext: this.autoNext(), natural: this.auto ? undefined : this.natural(), patients: this.patients, targets,
      causes: this.causes.map((c) => this.causeView(c)),
      log: this.log.slice(-40).reverse().map((l) => ({ id: l.id, at: w.iso(l.at), text: l.text, tone: l.tone })),
    }
  }

  private causeView(c: Cause): CauseView {
    const w = this.w
    const pole = w.pole(c.poleId)!
    const dev = pole.device, chan = dev.ch[c.ch - 1], bag = dev.bags[c.ch - 1]
    const inf = w.activeOn(c.poleId, c.ch)
    const open = (type: string) => w.alerts.find((a) => a.status === 'OPEN' && a.type === type && a.poleId === c.poleId && (a.infusionId ?? undefined) === (c.ch ? inf?.id : undefined))
    const left = c.expectAt != null && c.expectAt > w.now ? sec(c.expectAt - w.now) : undefined
    let text = '', progress: number | undefined
    switch (c.kind) {
      case 'FREE_FLOW': case 'OCCLUSION':
        if (chan.fsm === 'ALARM') text = bag?.mult === 1 ? '원인은 없어졌지만 경보는 확인할 때까지 유지' : '경보 중 — 알림에서 확인 · 조치를 누르세요'
        else if (chan.fsm === 'RECOVER') text = '확인됨 — 유속 패턴이 정상으로 돌아오는지 확인 중'
        else if (chan.fsm === 'SUSPECT') { text = `AI 확인 중 ${chan.run}/${chan.kConfirm}${left != null ? ` · 경보까지 약 ${left}초` : ''}`; progress = chan.run / chan.kConfirm }
        else text = bag?.mult === 1 ? '유속 정상화 대기' : `유속 변화 감지 중${left != null ? ` · 경보까지 약 ${left}초` : ''}`
        break
      case 'RATE':
        if (open('RATE_DEVIATION')) text = `속도 불일치 알림 중 (${c.note})`
        else if (w.alerts.some((a) => a.type === 'RATE_DEVIATION' && a.infusionId === inf?.id && a.latched)) text = `확인됨 — 편차는 계속됨 (${c.note})`
        else {
          const held = inf?.deviationSince != null ? sec(w.now - inf.deviationSince) : 0
          text = `${c.note} · 편차 지속 ${mmss(Math.min(held, RATE_DEVIATION_S))} / ${mmss(RATE_DEVIATION_S)}${left != null ? ` · 알림까지 약 ${mmss(left)}` : ''}`
          progress = Math.min(1, held / RATE_DEVIATION_S)
        }
        break
      case 'EMPTY':
        if (!bag || chan.phase === 'IDLE') text = '수액백 미감지 — 새 백을 걸어야 감시가 다시 시작됩니다'
        else if (chan.emptySent) text = '소진 알림 중 — 남은 수액이 다 빠지면 백 미감지로 바뀝니다'
        else text = `소진 직전${left != null ? ` · 약 ${left}초 뒤 소진` : ''}`
        break
      case 'OFFLINE': {
        const quiet = sec(w.now - (pole.lastSeenAt ?? w.now))
        if (!pole.online) text = `연결 끊김 알림 중 · 무수신 ${mmss(quiet)}`
        else { text = `무수신 ${mmss(Math.min(quiet, OFFLINE_AFTER_S))} / ${mmss(OFFLINE_AFTER_S)}${left != null ? ` · 알림까지 약 ${left}초` : ''}`; progress = Math.min(1, quiet / OFFLINE_AFTER_S) }
        break
      }
      case 'BATTERY':
        text = open('BATTERY_LOW') ? `배터리 부족 알림 중 · ${Math.floor(dev.bat)}%` : `배터리 ${Math.floor(dev.bat)}% · 충전기 분리`
        break
    }
    return { id: c.id, kind: c.kind, where: this.where(c.poleId, c.ch), title: TITLE[c.kind], text, progress, action: ACTION[c.kind] }
  }

  private autoNext() {
    if (!this.auto) return undefined
    const t = (this.w.now - this.cycleAt) / 1000
    const next = SCRIPT.find((s, k) => !this.fired.has(k) && s.at > t)
    const wait = Math.ceil((next ? next.at : CYCLE_S + SCRIPT[0].at) - t)
    const s = next ?? SCRIPT[0]
    return `${wait}초 뒤 ${this.w.bed(s.bedId)?.label ?? ''} ${s.name}`
  }

  /** 아무것도 하지 않을 때 가장 먼저 저절로 날 알림 */
  private natural() {
    const w = this.w
    let best: { h: number; text: string } | undefined
    for (const inf of w.infusions) {
      if (inf.status !== 'RUNNING') continue
      const pole = w.pole(inf.poleId)
      const bag = pole?.device.bags[inf.channel - 1], chan = pole?.device.ch[inf.channel - 1]
      if (!pole || !bag || !chan || chan.phase !== 'MONITOR') continue
      const rate = rateOf(bag)
      if (rate <= 1) continue
      const offer = (h: number, name: string) => { if (h > 0 && (!best || h < best.h)) best = { h, text: `${this.where(pole.id, inf.channel)} ${name}` } }
      if (!chan.lowSent && inf.volumeMl * 0.1 > 10.5) offer((bag.liquid - inf.volumeMl * 0.1) / rate, '잔량 부족')
      if (!chan.emptySent) offer((bag.liquid - 10) / rate, '소진')
      if (!w.alerts.some((a) => a.type === 'CHANGE_SOON' && a.infusionId === inf.id && a.status !== 'RESOLVED')) offer(bag.liquid / rate - 0.25, '교체 임박')
    }
    if (!best) return undefined
    const m = Math.round(best.h * 60)
    return `${best.text} · ${m >= 60 ? `약 ${Math.floor(m / 60)}시간 ${m % 60}분` : `약 ${Math.max(1, m)}분`} 뒤`
  }
}

/** 지금 실제로 흐르는 유속 [mL/h] */
const rateOf = (bag: { rate: number; mult: number }) => bag.rate * Math.max(bag.mult, 0)
