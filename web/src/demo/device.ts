import { Channel, type Output } from '../edge/core'
import { WEIGHTS } from '../edge/weights'
import { Bag } from './bag'
import type { Rng } from './rng'

/**
 * 가상 폴대 — 실제 장치(펌웨어)와 simulator/sim.py 의 Pole 이 하는 일을 브라우저 안에서 한다.
 * 채널마다 1초에 한 번 무게를 읽어 엣지 코어(web/src/edge/core.ts)에 넣고, 서버로 보낼 메시지를 만든다.
 * 메시지 모양은 docs/ARCHITECTURE.md 의 telemetry · event · status · cmd 계약과 같다.
 */
export interface DeviceEvent { id: string; ts: number; ch: number; type: string; p?: number[]; pat?: number[]; w?: number; flow?: number; rem?: number }
export interface TelemetryChannel { i: number; ph: string; w: number; flow: number; rem: number; eta: number; fsm: string; lab: string; p?: number[] }
export interface Telemetry {
  ts: number; seq: number; fw: string; rssi: number; ch: TelemetryChannel[]
  bat: { pct: number; mv: number; chg: boolean; usb: boolean }
}
export type DeviceCmd =
  | { type: 'config'; ch: number; rx: number; bag: number; tare: number; drip: number }
  | { type: 'ack'; ch: number; id?: string }
  | { type: 'reset'; ch: number }
  | { type: 'tare'; ch: number }
  | { type: 'buzzer'; on: boolean }

export const FW = 'demo-1.0.0'
const r1 = (x: number) => Math.round(x * 10) / 10
const r2 = (x: number) => Math.round(x * 100) / 100
const r4 = (x: number) => Math.round(x * 1e4) / 1e4

export class VirtualPole {
  readonly ch: Channel[] = [0, 1, 2, 3].map(() => new Channel(WEIGHTS))
  readonly bags: (Bag | null)[] = [null, null, null, null]
  readonly last: (Output | null)[] = [null, null, null, null]
  /** 다음에 걸 백의 처음 상태 (채널별). 없으면 가득 찬 백을 처방 유속으로 건다 */
  readonly plan: ({ fill: number; rate?: number } | undefined)[] = []
  seq = 0
  linkUp = true                         // Wi-Fi 연결 — 끊기면 보내지 못한 메시지를 쌓아 둔다
  private pending: DeviceEvent[] = []
  private held: DeviceCmd[] = []

  constructor(readonly id: string, private rng: Rng, public bat: number, public usb: boolean, public rssi: number,
              readonly boot = String(10000 + Math.floor(rng.next() * 89999))) {}

  /** 서버 → 장치 명령. 연결이 끊긴 동안 온 명령은 재접속 때 전달된다 (MQTT QoS 1). */
  receive(cmd: DeviceCmd) {
    if (this.linkUp) this.onCmd(cmd)
    else this.held.push(cmd)
  }

  private onCmd(cmd: DeviceCmd) {
    if (cmd.type === 'buzzer') return
    const i = cmd.ch - 1
    if (i < 0 || i > 3) return
    if (cmd.type === 'config') {
      const rx = cmd.rx > 0 ? cmd.rx : null
      this.ch[i].setPrescription(rx, cmd.bag, cmd.tare, cmd.drip)
      const bag = this.bags[i]
      if (!bag) this.hang(i, cmd.bag, cmd.tare, cmd.drip, rx)         // 간호사가 백을 건다
      else if (rx && rx !== bag.rate) { bag.rate = rx; bag.mult = 1 } // 처방이 바뀌면 조절기를 새 유속에 맞춘다
    } else if (cmd.type === 'ack') {
      this.ch[i].ack()
      const bag = this.bags[i]
      if (bag) bag.mult = 1                                           // 간호사가 원인을 처치했다고 본다
    } else if (cmd.type === 'reset') this.bags[i] = null             // 투여 종료 · 백 제거
  }

  /** 백을 건다. 다시 걸면(교체) 무게가 한 번에 뛰어 장치가 교체를 감지한다. */
  hang(i: number, bagMl: number, tareG: number, dripSet: number, rx: number | null) {
    const plan = this.plan[i]
    this.plan[i] = undefined
    this.bags[i] = new Bag(this.rng.fork(), bagMl, tareG, rx ?? plan?.rate ?? 100, dripSet, plan?.fill ?? 1)
  }

  /**
   * 수액만 빨리 감기 — 백과 채널의 무게 기준을 같은 양만큼 옮긴다.
   * 차분(유속) · 판정 창 · 기준 유속은 그대로라서 장치는 '시간이 흘러 수액이 줄었다'고만 본다.
   */
  drain(i: number, toMl: number) {
    const bag = this.bags[i], ch = this.ch[i]
    if (!bag || bag.liquid <= toMl) return
    const d = bag.liquid - toMl
    bag.liquid = toMl
    if (ch.w !== null) ch.w -= d
    if (ch.wPrev !== null) ch.wPrev -= d
    ch.hist = ch.hist.map((x) => x - d)
    ch.w0 -= d
  }

  /** 침상 호출 버튼 */
  call(now: number) { this.push(this.event(now, -1, 'CALL_BUTTON')) }

  private event(now: number, i: number, type: string, o?: Output): DeviceEvent {
    this.seq += 1
    const e: DeviceEvent = { id: `${this.id}-${this.boot}-${this.seq}`, ts: now, ch: i + 1, type }
    if (o) {
      const ch = this.ch[i]
      if (ch.lastProbs) e.p = ch.lastProbs.map(r4)
      e.pat = [...ch.ring]
      e.w = r2(o.w); e.flow = r1(o.flowMlh); e.rem = r1(o.remainingMl)
    }
    return e
  }

  private push(e: DeviceEvent) {
    this.pending.push(e)
    if (this.pending.length > 50) this.pending.shift()
  }

  /** 1초 주기: 채널 4개를 한 번씩 계산한다. 보낼 수 있는 이벤트를 돌려준다. */
  tick(now: number): DeviceEvent[] {
    for (let i = 0; i < 4; i++) {
      const o = this.ch[i].step(this.bags[i]?.step() ?? 0)
      this.last[i] = o
      for (const ev of o.events) if (ev !== 'HELD' && ev !== 'CALIB_RETRY') this.push(this.event(now, i, ev, o))
    }
    this.bat = this.usb ? Math.min(100, this.bat + 0.004) : Math.max(0, this.bat - 0.0015)
    this.seq += 1
    return this.linkUp ? this.pending.splice(0) : []
  }

  /** 2초 주기 상태 보고. 연결이 끊겼으면 보내지 못한다. */
  telemetry(now: number): Telemetry | null {
    if (!this.linkUp) return null
    const ch: TelemetryChannel[] = []
    this.last.forEach((o, i) => {
      if (!o || o.events.includes('HELD')) return
      const d: TelemetryChannel = {
        i: i + 1, ph: o.phase, w: r2(o.w), flow: r1(o.flowMlh), rem: r1(Math.max(o.remainingMl, 0)),
        eta: o.etaS < 0 ? -1 : Math.round(o.etaS), fsm: o.fsm, lab: o.label ?? '',
      }
      if (o.probs) d.p = o.probs.map(r4)
      ch.push(d)
    })
    return {
      ts: now, seq: this.seq, fw: FW, rssi: this.rssi + Math.round(this.rng.uniform(-3, 3)), ch,
      bat: { pct: Math.floor(this.bat), mv: Math.floor(3300 + 9 * this.bat), chg: this.usb && this.bat < 99, usb: this.usb },
    }
  }

  /** 연결 복구: 밀린 명령을 받는다. (밀린 이벤트는 다음 tick 에 나간다) */
  reconnect() {
    this.linkUp = true
    for (const c of this.held.splice(0)) this.onCmd(c)
  }
}
