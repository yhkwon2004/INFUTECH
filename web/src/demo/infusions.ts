import { resolve, resolveAllFor } from './alerts'
import { DEMO_TARE_G, active, type Infusion, type InfusionStatus, type World } from './world'

/** 처방 · 투여 상태 변경 — 서버 InfusionService 와 같은 규칙 · 같은 문구. 잘못된 요청은 Bad 를 던진다. */
export class Bad extends Error {
  readonly status: number
  constructor(message: string, status = 400) { super(message); this.status = status }
}

export interface PrescribeReq { patientId: number; drugName: string; volumeMl: number; rxRateMlh?: number | null; dripSet?: number | null; channel?: number | null; tareG?: number | null }

const f0 = (x: number) => x.toFixed(0)

export function prescribe(w: World, r: PrescribeReq, nurseId?: number): Infusion {
  const p = w.patient(r.patientId)
  if (!p) throw new Bad('환자 없음', 404)
  const pole = w.poleOfBed(p.bedId)
  if (!pole) throw new Bad('이 침상에 연결된 폴대가 없습니다')
  let ch = r.channel ?? 0
  if (!ch) {
    ch = [1, 2, 3, 4].find((c) => !w.activeOn(pole.id, c)) ?? 0
    if (!ch) throw new Bad('빈 채널이 없습니다')
  }
  if (ch < 1 || ch > 4) throw new Bad('채널은 1~4 입니다')
  if (w.activeOn(pole.id, ch)) throw new Bad(`CH${ch} 은 이미 사용 중입니다`)
  if (!(r.volumeMl > 0 && r.volumeMl <= 3000)) throw new Bad('용량을 확인하세요')
  if (r.rxRateMlh != null && !(r.rxRateMlh >= 1 && r.rxRateMlh <= 1500)) throw new Bad('처방 유속을 확인하세요 (1~1500 mL/h)')
  const i: Infusion = {
    id: w.nextId(), patientId: p.id, poleId: pole.id, channel: ch, drugName: r.drugName, volumeMl: r.volumeMl,
    rxRateMlh: r.rxRateMlh ?? undefined, dripSet: r.dripSet ?? 20, tareG: r.tareG ?? DEMO_TARE_G, status: 'PRESCRIBED',
    prescribedAt: w.now, remainingMl: r.volumeMl, samples: [], records: [],
  }
  w.infusions.push(i)
  w.record(i, 'PRESCRIBED', `${i.drugName} ${f0(r.volumeMl)} mL · ${r.rxRateMlh == null ? '유속 자가측정' : `${f0(r.rxRateMlh)} mL/h`} · ${i.dripSet} gtt/mL · CH${ch}`, nurseId)
  sendConfig(w, i)
  w.touchPatient(p.id)
  return i
}

/** 장치에 처방 정보 전송: 처방 유속이 있으면 자가측정 대신 그 값을 기준으로 감시한다. */
export function sendConfig(w: World, i: Infusion) {
  w.command(i.poleId, { type: 'config', ch: i.channel, rx: i.rxRateMlh ?? 0, bag: i.volumeMl, tare: i.tareG, drip: i.dripSet })
}

const STEP: Record<string, { from: InfusionStatus[]; to: InfusionStatus; kind: string; text: string }> = {
  start: { from: ['PRESCRIBED', 'PAUSED'], to: 'RUNNING', kind: 'STARTED', text: '투여 시작' },
  pause: { from: ['RUNNING'], to: 'PAUSED', kind: 'PAUSED', text: '투여 일시중지' },
  resume: { from: ['PAUSED'], to: 'RUNNING', kind: 'RESUMED', text: '투여 재개' },
  stop: { from: ['PRESCRIBED', 'RUNNING', 'PAUSED'], to: 'STOPPED', kind: 'STOPPED', text: '투여 중단' },
  complete: { from: ['RUNNING', 'PAUSED'], to: 'COMPLETED', kind: 'COMPLETED', text: '투여 완료' },
}

export function transition(w: World, i: Infusion, action: string, nurseId: number): Infusion {
  const s = STEP[action]
  if (!s) throw new Bad(`알 수 없는 동작: ${action}`)
  if (!s.from.includes(i.status)) throw new Bad(`현재 상태(${i.status})에서는 할 수 없습니다`)
  i.status = s.to
  if (action === 'start') i.startedAt ??= w.now
  if (action === 'stop' || action === 'complete') i.endedAt = w.now
  w.record(i, s.kind, `${s.text} — ${w.nurse(nurseId)?.name ?? ''}`, nurseId)
  if (!active(i)) {
    resolveAllFor(w, i.id)
    w.command(i.poleId, { type: 'reset', ch: i.channel })
  }
  w.touchPatient(i.patientId)
  return i
}

export function changeRate(w: World, i: Infusion, rxRateMlh: number, nurseId: number): Infusion {
  if (!active(i)) throw new Bad('종료된 투여입니다')
  if (!(rxRateMlh >= 1 && rxRateMlh <= 1500)) throw new Bad('처방 유속을 확인하세요 (1~1500 mL/h)')
  const before = i.rxRateMlh == null ? '자가측정' : `${i.rxRateMlh} mL/h`
  i.rxRateMlh = rxRateMlh
  w.record(i, 'RATE_CHANGED', `${before} → ${f0(rxRateMlh)} mL/h`, nurseId)
  resolve(w, 'RATE_DEVIATION', i.id, i.poleId)
  i.deviationSince = undefined
  sendConfig(w, i)
  w.touchPatient(i.patientId)
  return i
}

export function note(w: World, i: Infusion, kind: string | undefined, text: string, nurseId: number) {
  const k = kind?.trim() ? kind : 'NOTE'
  if (!/^(NOTE|SITE_CHECK|FIVE_R|SIDE_EFFECT)$/.test(k)) throw new Bad('기록 종류: NOTE, SITE_CHECK, FIVE_R, SIDE_EFFECT')
  return w.record(i, k, text, nurseId)
}
