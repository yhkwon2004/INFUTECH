import type { AlertView, BedView, Color, InfusionView, NurseView, Overview, PatientView, PoleView, RecordView, SamplePoint, Workload } from '../types'
import { MODEL } from '../edge/weights'
import { hasFutureEta, hasStableFlow, monitoring } from './rules'
import { ALERT, OFFLINE_AFTER_S, WARD_ID, WARD_NAME, active, type Alert, type Bed, type Infusion, type Patient, type Pole, type World } from './world'

/** 병동 상태 → 화면 응답. 색 · 문구 · 가림 규칙은 서버 WardService 와 같다. */
const RANK: Record<Color, number> = { RED: 4, ORANGE: 3, GRAY: 2, GREEN: 1, EMPTY: 0 }   // 한 채널이라도 확인할 수 없으면 정상으로 표시하지 않는다
const SEVERITY = { EMERGENCY: 0, WARNING: 1, INFO: 2 } as const
const opt = (w: World, t?: number) => (t == null ? undefined : w.iso(t))

/** 서버 Patient.maskedName */
export function mask(name: string) {
  if (name.length < 2) return name
  if (name.length === 2) return name[0] + '*'
  return name[0] + '*'.repeat(name.length - 2) + name[name.length - 1]
}

export function patientView(w: World, p: Patient): PatientView {
  const masked = mask(p.name)
  return { id: p.id, name: masked, maskedName: masked, birthDate: p.birthDate, sex: p.sex, nurseId: p.nurseId,
    nurseName: w.nurse(p.nurseId)?.name, bedLabel: w.bed(p.bedId)?.label, admittedAt: w.iso(p.admittedAt) }
}

export function poleView(w: World, p: Pole): PoleView {
  const online = p.online && p.lastSeenAt != null && p.lastSeenAt >= w.now - OFFLINE_AFTER_S * 1000
  return { id: p.id, online, lastSeenAt: opt(w, p.lastSeenAt), batteryPct: p.batteryPct, charging: p.charging, usbPower: p.usbPower, rssi: p.rssi, fw: p.fw }
}

export function alertView(w: World, a: Alert): AlertView {
  const p = w.patient(a.patientId)
  return {
    id: a.id, type: a.type, severity: a.severity, status: a.status, message: a.message, patientId: a.patientId,
    patientName: p && mask(p.name), bedLabel: w.bed(p?.bedId)?.label, infusionId: a.infusionId, channel: a.channel, poleId: a.poleId,
    pFreeFlow: a.pFreeFlow, pOcclusion: a.pOcclusion, serverLabel: a.serverLabel, pattern: a.pattern, createdAt: w.iso(a.createdAt),
    updatedAt: w.iso(a.updatedAt), occurrences: a.occurrences, assignedNurseId: a.assignedNurseId, assignedNurseName: w.nurse(a.assignedNurseId)?.name,
    escalationLevel: a.escalationLevel, ackedAt: opt(w, a.ackedAt), ackedByName: w.nurse(a.ackedBy)?.name, snoozedUntil: opt(w, a.snoozedUntil),
  }
}

const remainingPct = (i: Infusion) => (i.remainingMl == null || !i.volumeMl ? -1 : Math.max(0, Math.min(100, (100 * i.remainingMl) / i.volumeMl)))

export function infusionView(w: World, i: Infusion, pole?: PoleView, open: Alert[] = openAlertsOf(w, i.patientId)): InfusionView {
  const now = w.now
  if (!active(i)) { pole = undefined; open = [] }
  else pole ??= (() => { const p = w.poleOfBed(w.patient(i.patientId)?.bedId); return p && poleView(w, p) })()
  const current = !!pole && pole.online && pole.id === i.poleId && monitoring(i, now)
  // 진행 중인 투여의 측정값만 가린다. 종료된 투여의 기록은 유지한다.
  const show = current || !active(i)
  const pct = show ? remainingPct(i) : -1
  const emergency = open.some((a) => a.infusionId === i.id && a.severity === 'EMERGENCY')
  const deviation = open.some((a) => a.infusionId === i.id && a.type === 'RATE_DEVIATION')
  let color: Color
  if (emergency || (current && i.fsm === 'ALARM')) color = 'RED'
  else if (!current || pct < 0) color = 'GRAY'
  else if (pct < 10) color = 'RED'
  else if (deviation || pct < 30) color = 'ORANGE'
  else color = hasStableFlow(i) ? 'GREEN' : 'GRAY'
  return {
    id: i.id, channel: i.channel, drugName: i.drugName, volumeMl: i.volumeMl, rxRateMlh: i.rxRateMlh, dripSet: i.dripSet, status: i.status,
    startedAt: opt(w, i.startedAt), remainingMl: show ? i.remainingMl : undefined, remainingPct: pct, flowMlh: show ? i.flowMlh : undefined,
    etaAt: current && !emergency && !deviation && hasFutureEta(i, now) ? w.iso(i.etaAt!) : undefined,
    phase: i.phase, fsm: show ? i.fsm : undefined, label: show ? i.label : undefined, probs: show ? i.probs : undefined, color,
    updatedAt: opt(w, i.updatedAt),
  }
}

/** 그 환자의 미확인 알림 (최신 순) */
export const openAlertsOf = (w: World, patientId?: number) => w.alerts.filter((a) => a.status === 'OPEN' && a.patientId != null && a.patientId === patientId)

function topText(al: Alert[]) {
  let top = al[0]
  for (const a of al) if (SEVERITY[a.severity] < SEVERITY[top.severity]) top = a
  return ALERT[top.type].short
}

export function bedView(w: World, b: Bed): BedView {
  const p = w.patientOnBed(b.id)
  const pole = w.poleOfBed(b.id)
  const pv = pole && poleView(w, pole)
  const al = p ? openAlertsOf(w, p.id) : []
  const infusions = p ? w.infusions.filter((i) => i.patientId === p.id && active(i)).map((i) => infusionView(w, i, pv, al)) : []
  let color: Color, statusText: string
  if (!p) { color = 'EMPTY'; statusText = '비어있음' }
  else if (al.some((a) => a.severity === 'EMERGENCY')) { color = 'RED'; statusText = topText(al) }
  else if (!infusions.length) { color = 'GRAY'; statusText = '투여 없음' }
  else if (!pv?.online) { color = 'GRAY'; statusText = '오프라인' }
  else {
    color = infusions.reduce<Color>((c, i) => (RANK[i.color] > RANK[c] ? i.color : c), 'EMPTY')
    statusText = color === 'RED' ? '응급' : color === 'ORANGE' ? '주의' : color === 'GREEN' ? '정상' : '확인 중'
    if (al.some((a) => a.severity === 'WARNING') && color !== 'RED') { color = 'ORANGE'; statusText = topText(al) }
  }
  return { bedId: b.id, label: b.label, room: b.room, position: b.position, patient: p && patientView(w, p), pole: pv, infusions, color, statusText,
    openAlerts: al.map((a) => alertView(w, a)) }
}

/** 미확인 알림: 등급 순, 같은 등급은 최신 순 (서버 AlertRepo.findOpenInWard) */
export const openAlerts = (w: World) =>
  w.alerts.filter((a) => a.status === 'OPEN').sort((a, b) => SEVERITY[a.severity] - SEVERITY[b.severity] || b.createdAt - a.createdAt)

export function overview(w: World): Overview {
  const beds = w.beds.map((b) => bedView(w, b))
  const n = (c: Color) => beds.filter((b) => b.color === c).length
  const empty = n('EMPTY'), total = beds.length
  return {
    wardId: WARD_ID, wardName: WARD_NAME, beds, openAlerts: openAlerts(w).map((a) => alertView(w, a)), mqttConnected: true, serverTime: w.iso(w.now),
    counts: { total: total - empty, normal: n('GREEN'), warning: n('ORANGE'), emergency: n('RED'), offline: n('GRAY'), empty,
      occupancyPct: total ? Math.round((100 * (total - empty)) / total) : 0 },
  }
}

export const sampleView = (w: World, i: Infusion, minutes: number): SamplePoint[] =>
  i.samples.filter((s) => s.ts >= w.now - Math.min(minutes, 24 * 60) * 60_000).map((s) => ({ ...s, ts: w.iso(s.ts) }))

export const recordView = (w: World, i: Infusion): RecordView[] =>
  i.records.map((r) => ({ id: r.id, ts: w.iso(r.ts), kind: r.kind, detail: r.detail, nurseName: w.nurse(r.nurseId)?.name }))

export const nurseViews = (w: World): NurseView[] => w.nurses.map((n) => ({ id: n.id, name: n.name, role: n.role, onDuty: true }))

/** 간호사별 업무량: 담당 환자 · 긴급 · 30분 내 교체 · 정상 · 미확인 알림 (서버 NurseController.workload) */
export function workload(w: World): Workload[] {
  const o = overview(w)
  const soon = w.now + 30 * 60_000
  return w.nurses.map((n) => {
    let patients = 0, urgent = 0, within30 = 0, normal = 0
    const upcoming: string[] = []
    for (const bed of o.beds) {
      if (!bed.patient || bed.patient.nurseId !== n.id) continue
      patients++
      let due = false
      for (const i of bed.infusions) {
        const eta = i.etaAt ? Date.parse(i.etaAt) + w.offset : undefined
        if (eta != null && eta > w.now && eta < soon) { due = true; upcoming.push(`${bed.label} ${bed.patient.maskedName} · ${i.drugName}`) }
      }
      if (bed.color === 'RED') urgent++
      else if (due) within30++
      else if (bed.color === 'GREEN') normal++
    }
    return { nurseId: n.id, name: n.name, role: n.role, patients, urgent, within30, normal,
      openAlerts: o.openAlerts.filter((a) => a.assignedNurseId === n.id).length, upcoming }
  })
}

/** 오늘 통계 (서버 WardController.stats). 데모 병동의 하루는 화면 시각 기준 오늘 0시부터다. */
export function stats(w: World) {
  const midnight = new Date(w.now - w.offset); midnight.setHours(0, 0, 0, 0)
  const since = midnight.getTime() + w.offset
  const list = w.alerts.filter((a) => a.createdAt >= since)
  const alertsByType: Record<string, number> = {}
  for (const a of list) alertsByType[a.type] = (alertsByType[a.type] ?? 0) + 1
  const acked = list.filter((a) => a.ackedAt != null && a.severity !== 'INFO')
  return {
    since: w.iso(since), alertsByType: Object.fromEntries(Object.entries(alertsByType).sort(([a], [b]) => a.localeCompare(b))),
    emergencies: list.filter((a) => a.severity === 'EMERGENCY').length, openAlerts: list.filter((a) => a.status === 'OPEN').length,
    avgAckSeconds: acked.length ? Math.round(acked.reduce((s, a) => s + Math.floor((a.ackedAt! - a.createdAt) / 1000), 0) / acked.length) : null,
    completedInfusions: w.infusions.filter((i) => i.status === 'COMPLETED' && (i.endedAt ?? 0) >= since).length,
    model: { trainedAt: MODEL.trainedAt, testAccuracy: MODEL.testAccuracy, params: MODEL.params },
  }
}
