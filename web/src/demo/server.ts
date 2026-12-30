/**
 * 데모 모드 — 서버 없이 브라우저 안에서 병동을 흉내 낸다 (Vercel 미리보기용).
 * VITE_DEMO=1 로 빌드하면 api()가 실제 서버 대신 여기로 온다. 실서비스 빌드에는 영향 없음.
 *
 * 시연 환자 2명. 시나리오(반복): 20초 환자 호출(301A-2) → 40초 급속 의심(301A-1) → 90초 폐색 의심(301A-2).
 * 경보는 '확인 · 조치'를 누르면 회복으로 넘어가고, 약 4분 뒤 다시 일어난다.
 */
import TRACES from './traces.json'
import type { AlertView, BedView, Color, InfusionView, NurseView, Overview, PatientView, RecordView, SamplePoint, Workload } from '../types'

export class DemoError extends Error {
  constructor(public status: number, message: string, public body?: Record<string, unknown>) { super(message) }
}

// ── CSV 재생 ───────────────────────────────────────────────────────────
// 데모의 무게 · 상태는 수액 무게 시뮬레이션 데이터셋(10초 간격 CSV)에서 뽑은 구간(traces.json)을 그대로 재생한다.
// 1초에 한 행(= 데이터 10초)씩 읽으므로 화면은 실제의 10배속이다. 구간을 다시 뽑으려면 tools/demo-data/build_traces.py.
type Kind = keyof typeof TRACES.segments
interface Seg { kind: string; session: string; rxMlh: number; density: number; w: (number | null)[]; label: string[] }
interface Play { seg: Seg; i: number; w0: number; base: number; abs?: number }
type Anomaly = 'FREE_FLOW' | 'OCCLUSION' | 'BACKFLOW' | 'RATE_DEVIATION' | 'SENSOR_FAULT'
const SEG = TRACES.segments as unknown as Record<Kind, Seg>
/** 데이터셋 상태 라벨 → 데모 알림 유형 (흔들림은 알림 없이 '보정 중' 표시, 잔량 부족 · 완료는 잔량 규칙이 처리) */
const LABEL_ALERT: Record<string, Anomaly | undefined> = {
  fast_flow: 'FREE_FLOW', occlusion: 'OCCLUSION', line_pull: 'BACKFLOW', slow_flow: 'RATE_DEVIATION', sensor_error: 'SENSOR_FAULT',
}
/** 모의 상황 시점 (5분 주기, 초). 침상 · 채널마다 겹치지 않게 놓고, 한 상황이 끝나 정상으로 돌아온 뒤 다음 상황이 시작한다. */
const CYCLE = 300
const SCHEDULE: { at: number; bed: string; ch: number; kind: Kind }[] = [
  { at: 30, bed: '301A-1', ch: 1, kind: 'fast_flow' },       //  30~ 67초  과속 (조절기 풀림)
  { at: 80, bed: '301A-2', ch: 1, kind: 'occlusion' },       //  80~125초  막힘
  { at: 135, bed: '301A-1', ch: 1, kind: 'sway' },           // 135~169초  흔들림 (알림 없음, 보정 표시)
  { at: 175, bed: '301A-2', ch: 1, kind: 'line_pull' },      // 175~198초  라인 당김
  { at: 205, bed: '301A-1', ch: 1, kind: 'slow_flow' },      // 205~248초  저속
  { at: 255, bed: '301A-2', ch: 1, kind: 'sensor_error' },   // 255~283초  센서 오류
]
const GATE_ML = 20                     // 한 행에 잔량이 이만큼 튀면(당김 · 큰 흔들림) 그 값은 버린다 — 장치의 이상치 게이트와 같은 역할
const CONFIRM = 3                      // 같은 라벨이 3행(데이터 30초) 이어지면 알림 · 해제
const SPEED = 10                       // 잔량이 실제보다 10배 빨리 줄어 화면 변화가 보이게
const now = () => Date.now()
const iso = (t = now()) => new Date(t).toISOString()

// ── 데이터 ─────────────────────────────────────────────────────────────
interface Nurse { id: number; employeeNo: string; name: string; role: 'HEAD' | 'NURSE' }
interface Patient { id: number; name: string; birthDate: string; sex: string; phone: string; nurseId: number; bedId?: number; admittedAt: number; note?: string }
interface Inf {
  id: number; patientId: number; poleId: string; channel: number; drugName: string; volumeMl: number; rxRateMlh?: number; dripSet: number
  status: InfusionView['status']; startedAt?: number; remainingMl: number; baseRate: number; flow: number
  anomaly?: Anomaly; fsm: string; play?: Play; hist: number[]; csvLabel: string; labelRun: number; normalRun: number; sway?: boolean; label: string; probs: number[]; recovering?: number; emptySince?: number
  series: SamplePoint[]; records: RecordView[]
}
interface Bed { id: number; label: string; room: string; position: number }
interface Pole { id: string; bedId?: number; battery: number; usb: boolean; rssi: number; keyIssuedAt?: string; fallenUntil?: number }
interface Alert extends AlertView { infusionPk?: number }

const nurses: Nurse[] = [
  { id: 1, employeeNo: 'N1001', name: '김수연', role: 'HEAD' },
  { id: 2, employeeNo: 'N1002', name: '이하늘', role: 'NURSE' },
  { id: 3, employeeNo: 'N1003', name: '박지민', role: 'NURSE' },
]
const beds: Bed[] = []
;['301A', '302A'].forEach((room, r) => { for (let b = 1; b <= 6; b++) beds.push({ id: r * 6 + b, label: `${room}-${b}`, room, position: b }) })
const poles: Pole[] = Array.from({ length: 10 }, (_, i) => ({
  id: `IVP-3A-${String(i + 1).padStart(2, '0')}`, bedId: i + 1, battery: 40 + ((i * 37) % 60), usb: i % 3 === 0, rssi: -50 - ((i * 7) % 20),
}))
/** 시연 환자 수 — 소개 영상 · 데모는 2명으로 간결하게 (늘리려면 이 값만 바꾼다) */
const DEMO_PATIENTS = 2
const people: [string, string, string, number][] = ([
  ['김영희', '1948-03-02', 'F', 2], ['이철수', '1955-11-21', 'M', 2], ['박민준', '2016-07-14', 'M', 3], ['최지은', '1990-01-09', 'F', 2],
  ['정우성', '1972-05-30', 'M', 3], ['한소윤', '1939-12-25', 'F', 1], ['오세훈', '1983-08-08', 'M', 3], ['윤하린', '2001-02-17', 'F', 2], ['강도현', '1966-10-03', 'M', 3],
] as [string, string, string, number][]).slice(0, DEMO_PATIENTS)
const patients: Patient[] = people.map(([name, birthDate, sex, nurseId], i) => ({
  id: i + 1, name, birthDate, sex, nurseId, bedId: i + 1, phone: `010-1000-${String(i + 1).padStart(4, '0')}`, admittedAt: now() - (2 + i) * 86400e3,
}))
const rx: [string, number, number | undefined, number, number][][] = [   // 약품, 용량, 처방 유속, 점적, 남은 비율
  [['생리식염수 0.9%', 500, 120, 20, 0.62], ['세프트리악손 1g (생리식염수 100mL)', 100, undefined, 20, 0.24]],
  [['5% 포도당', 1000, 80, 20, 0.71]],
  [['하트만 용액 (소아)', 250, 40, 60, 0.55]],
  [['생리식염수 0.9%', 500, undefined, 20, 0.38], ['반코마이신 1g', 250, 125, 20, 0.12]],
  [['5% 포도당 생리식염수', 1000, 100, 15, 0.83]],
  [['알부민 20%', 100, 50, 20, 0.07]],
  [['하트만 용액', 1000, 150, 20, 0.47]],
  [['생리식염수 0.9%', 250, undefined, 20, 0.92]],
  [['아미노산 영양수액', 500, 60, 20, 0.29]],
].slice(0, DEMO_PATIENTS) as [string, number, number | undefined, number, number][][]
let seq = 1000
const infs: Inf[] = []
rx.forEach((list: [string, number, number | undefined, number, number][], pi: number) => list.forEach(([drugName, volumeMl, rxRateMlh, dripSet, frac], c) => {
  const baseRate = rxRateMlh ?? 70 + ((pi * 29) % 90)
  const inf: Inf = {
    id: infs.length + 1, patientId: pi + 1, poleId: poles[pi].id, channel: c + 1, drugName, volumeMl, rxRateMlh, dripSet,
    status: 'RUNNING', startedAt: now() - 3 * 3600e3, remainingMl: volumeMl * frac, baseRate, flow: baseRate,
    fsm: 'MONITOR', label: 'NORMAL', probs: [0.98, 0.01, 0.01], series: [], records: [], hist: [], csvLabel: 'normal', labelRun: 0, normalRun: 0,
  }
  // 지난 90분 기록 (1분 간격)
  for (let m = 90; m >= 1; m--) {
    const rem = inf.remainingMl + (baseRate * SPEED * m) / 60
    if (rem > volumeMl) continue
    inf.series.push({ ts: iso(now() - m * 60e3), remainingMl: rem, flowMlh: baseRate * (1 + Math.sin(m / 5) * 0.05), pFreeFlow: 0.01, pOcclusion: 0.01, label: 'NORMAL' })
  }
  inf.records.push(
    { id: ++seq, ts: iso(now() - 3.2 * 3600e3), kind: 'PRESCRIBED', detail: `${drugName} ${volumeMl} mL`, nurseName: nurses[people[pi][3] - 1].name },
    { id: ++seq, ts: iso(now() - 3 * 3600e3), kind: 'STARTED', detail: '장치 감시 시작 — 투여 시작' },
    { id: ++seq, ts: iso(now() - 2.95 * 3600e3), kind: 'MONITOR', detail: '기준 유속 확정 · 이상 감시 시작' },
  )
  infs.push(inf)
}))
const alerts: Alert[] = []
// 데모 구글 이메일 → 간호사 id (새로고침해도 유지되도록 localStorage)
const LINKS_KEY = 'infu-demo-links'
const links = new Map<string, number>(JSON.parse(localStorage.getItem(LINKS_KEY) ?? '[]'))
const saveLinks = () => localStorage.setItem(LINKS_KEY, JSON.stringify([...links]))
let muteUntil = 0

// ── 뷰 변환 (서버 WardService 와 같은 규칙) ─────────────────────────────
const pct = (i: Inf) => (100 * i.remainingMl) / i.volumeMl
function infColor(i: Inf): Color {
  if (i.fsm === 'ALARM' || i.remainingMl <= 10) return 'RED'
  const p = pct(i)
  return p >= 30 ? 'GREEN' : p >= 10 ? 'ORANGE' : 'RED'
}
const active = (i: Inf) => ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(i.status)
const mask = (n: string) => (n.length <= 2 ? n[0] + '*' : n[0] + '*'.repeat(n.length - 2) + n[n.length - 1])
const bedOf = (id?: number) => beds.find((b) => b.id === id)
const patientOnBed = (bedId: number) => patients.find((p) => p.bedId === bedId)

function patientView(p: Patient): PatientView {
  const n = nurses.find((x) => x.id === p.nurseId)
  return { id: p.id, name: p.name, maskedName: mask(p.name), birthDate: p.birthDate, sex: p.sex, phone: p.phone, nurseId: p.nurseId,
    nurseName: n?.name, bedLabel: bedOf(p.bedId)?.label, admittedAt: iso(p.admittedAt) }
}
function infView(i: Inf): InfusionView {
  const running = i.status === 'RUNNING' && i.flow > 1
  return { id: i.id, channel: i.channel, drugName: i.drugName, volumeMl: i.volumeMl, rxRateMlh: i.rxRateMlh, dripSet: i.dripSet, status: i.status,
    startedAt: i.startedAt ? iso(i.startedAt) : undefined, remainingMl: Math.round(i.remainingMl * 10) / 10, remainingPct: pct(i),
    flowMlh: i.status === 'RUNNING' ? Math.round(i.flow) : undefined,
    etaAt: running ? iso(now() + (i.remainingMl / (i.flow * SPEED)) * 3600e3) : undefined,
    phase: 'MONITOR', fsm: i.fsm, label: i.label, probs: i.probs, color: infColor(i), updatedAt: iso() }
}
function alertView(a: Alert): AlertView { return { ...a } }
function bedView(b: Bed): BedView {
  const p = patientOnBed(b.id)
  const pole = poles.find((x) => x.bedId === b.id)
  const list = p ? infs.filter((i) => i.patientId === p.id && i.status !== 'COMPLETED' && i.status !== 'STOPPED') : []
  const open = p ? alerts.filter((a) => a.patientId === p.id && a.status === 'OPEN') : []
  let color: Color = !p ? 'EMPTY' : 'GREEN'
  const rank: Record<Color, number> = { EMPTY: -1, GREEN: 0, GRAY: 1, ORANGE: 2, RED: 3 }
  for (const i of list.filter(active)) if (rank[infColor(i)] > rank[color]) color = infColor(i)
  if (open.some((a) => a.severity === 'EMERGENCY')) color = 'RED'
  else if (p && open.some((a) => a.severity === 'WARNING') && rank[color] < 2) color = 'ORANGE'
  let statusText = '정상'
  if (!p) statusText = '빈 침상'
  else if (open.some((a) => a.type === 'POLE_FALL')) statusText = '폴대 전도 의심'
  else if (list.some((i) => i.anomaly === 'FREE_FLOW' && i.fsm === 'ALARM')) statusText = '급속 의심'
  else if (list.some((i) => i.anomaly === 'BACKFLOW' && i.fsm === 'ALARM')) statusText = '역류·외력 의심'
  else if (list.some((i) => i.anomaly === 'OCCLUSION' && i.fsm === 'ALARM')) statusText = '폐색 의심'
  else if (list.some((i) => i.anomaly === 'SENSOR_FAULT')) statusText = '센서 이상'
  else if (list.some((i) => i.anomaly === 'RATE_DEVIATION')) statusText = '속도 느림'
  else if (open.some((a) => a.type === 'NURSE_CALL')) statusText = '환자 호출'
  else if (list.some((i) => i.remainingMl <= 10)) statusText = '소진 — 교체 필요'
  else if (color === 'RED') statusText = '곧 교체 (잔량 부족)'
  else if (color === 'ORANGE') statusText = '교체 준비'
  else if (list.some((i) => i.sway)) statusText = '흔들림 감지 · 보정 중'
  else if (list.length === 0) statusText = '투여 없음'
  return {
    bedId: b.id, label: b.label, room: b.room, position: b.position, patient: p ? patientView(p) : undefined,
    pole: pole ? { id: pole.id, online: true, lastSeenAt: iso(), batteryPct: Math.round(pole.battery), charging: pole.usb && pole.battery < 99, usbPower: pole.usb, rssi: pole.rssi, fw: 'demo-1.0' } : undefined,
    infusions: list.map(infView), color, statusText, openAlerts: open.map(alertView),
  }
}
function overview(): Overview {
  const bs = beds.map(bedView)
  const occ = bs.filter((b) => b.patient)
  const c = (k: Color) => occ.filter((b) => b.color === k).length
  return {
    wardId: '3A', wardName: '내과 3A병동 (데모)', serverTime: iso(), mqttConnected: true, beds: bs,
    openAlerts: alerts.filter((a) => a.status === 'OPEN').map(alertView),
    counts: { total: occ.length, normal: c('GREEN'), warning: c('ORANGE'), emergency: c('RED'), offline: c('GRAY'), empty: bs.length - occ.length,
      occupancyPct: Math.round((100 * occ.length) / bs.length) },
  }
}

// ── 알림 ───────────────────────────────────────────────────────────────
const TEXT: Record<string, [AlertView['severity'], string]> = {
  FREE_FLOW: ['EMERGENCY', '급속 주입 의심 — 줄 분리·클램프 풀림 확인'], OCCLUSION: ['EMERGENCY', '폐색 의심 — 라인 꺾임·막힘 확인'],
  BACKFLOW: ['EMERGENCY', '역류·외력 의심 — 무게가 도로 늘어남, 수액백 높이·라인 당김 확인'],
  POLE_FALL: ['EMERGENCY', '폴대 전도 의심 — 환자·폴대 확인'],
  RATE_DEVIATION: ['WARNING', '처방 대비 투여 속도 불일치 (느림)'], SENSOR_FAULT: ['WARNING', '로드셀 센서 이상 — 감시 중단, 장치 점검'],
  EMPTY: ['EMERGENCY', '수액 소진 — 즉시 교체·중단'], NURSE_CALL: ['WARNING', '환자 호출'], LOW: ['WARNING', '잔량 부족 (50 mL 이하) — 교체 준비'],
}
function raise(type: string, p: Patient, inf?: Inf, extra: Partial<AlertView> = {}) {
  if (alerts.some((a) => a.type === type && a.patientId === p.id && a.status === 'OPEN' && (!inf || a.infusionId === inf.id))) return
  const [severity, text] = TEXT[type]
  const n = nurses.find((x) => x.id === p.nurseId)
  const a: Alert = {
    id: ++seq, type, severity, status: 'OPEN', message: text + (inf ? ` · CH${inf.channel}` : ''), patientId: p.id, patientName: mask(p.name),
    bedLabel: bedOf(p.bedId)?.label, infusionId: inf?.id, channel: inf?.channel, poleId: inf?.poleId ?? poles.find((x) => x.bedId === p.bedId)?.id, createdAt: iso(), updatedAt: iso(),
    occurrences: 1, escalationLevel: 0, assignedNurseId: n?.id, assignedNurseName: n?.name, ...extra,
  }
  alerts.unshift(a)
  inf?.records.push({ id: ++seq, ts: iso(), kind: 'ALERT', detail: a.message })
  emit.alert(a, 'created')
}

// ── 시뮬레이션 (2초마다) ────────────────────────────────────────────────
type Emit = { bed(b: BedView): void; alert(a: AlertView, ev: string): void }
const emit: Emit = { bed: () => undefined, alert: () => undefined }
let started = 0
function startSeg(inf: Inf, kind: Kind, abs?: number) {
  const seg = SEG[kind]
  inf.play = { seg, i: 0, w0: seg.w.find((x) => x != null) ?? 0, base: inf.remainingMl, abs }
}
const resolveFor = (inf: Inf, types: string[]) =>
  alerts.filter((a) => a.infusionId === inf.id && a.status !== 'RESOLVED' && types.includes(a.type)).forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })

function tick() {
  const cyc = Math.floor((now() - started) / 1000) % CYCLE
  const byBed = (label: string) => patients.find((p) => bedOf(p.bedId)?.label === label)
  if (cyc === 20) { const p = byBed('301A-2'); if (p) raise('NURSE_CALL', p) }
  // 아무도 확인하지 않은 호출은 40초 뒤 간호사가 다녀간 것으로 보고 닫는다 (데모가 다음 상황으로 넘어가게)
  alerts.filter((a) => a.type === 'NURSE_CALL' && a.status !== 'RESOLVED' && now() - Date.parse(a.createdAt) > 40e3)
    .forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })
  // 모의 상황: 정해진 시점에 그 채널이 정상 구간을 재생 중이면 사건 구간으로 바꾼다
  for (const sc of SCHEDULE) {
    if (cyc !== sc.at) continue
    const p = byBed(sc.bed); const inf = p && infs.find((i) => i.patientId === p.id && i.channel === sc.ch && i.status === 'RUNNING')
    if (inf && inf.remainingMl > 60 && (!inf.play || inf.play.seg.kind === 'normal') && !inf.anomaly) startSeg(inf, sc.kind)
  }
  for (const inf of infs) {
    // 데모가 오래 켜져 있어도 병동이 비지 않게: 소진 60초 뒤 간호사가 새 백으로 교체
    if (inf.status === 'RUNNING' && inf.remainingMl <= 10) {
      inf.emptySince ??= now()
      if (now() - inf.emptySince > 60e3) {
        inf.remainingMl = inf.volumeMl; inf.emptySince = undefined; inf.fsm = 'MONITOR'; inf.play = undefined; inf.hist = []
        inf.records.push({ id: ++seq, ts: iso(), kind: 'BAG_CHANGED', detail: `새 백 교체 (CH${inf.channel})` })
        alerts.filter((a) => a.infusionId === inf.id && a.status === 'OPEN').forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })
      }
    }
    if (inf.status !== 'RUNNING') continue
    const rx = inf.rxRateMlh ?? inf.baseRate
    // 재생할 구간 고르기: 끝나면 정상 구간으로, 잔량이 적어지면 '잔량 부족 → 투여 완료' 구간으로 (이 구간은 무게를 그대로 잔량으로 쓴다)
    const end = SEG.low_then_complete
    const empty = end.w[end.w.length - 1] ?? 0, startMl = ((end.w[0] ?? 0) - empty) / end.density
    const idle = !inf.play || inf.play.i >= inf.play.seg.w.length
    if (inf.play?.seg !== end && inf.remainingMl <= startMl && inf.remainingMl > 0.5 && (idle || inf.play?.seg.kind === 'normal')) startSeg(inf, 'low_then_complete', empty)
    else if (idle) {
      if (inf.remainingMl > 0.5) startSeg(inf, rx >= 100 ? 'normal_120' : 'normal_80')
      else { inf.flow = 0; continue }
    }
    const pl = inf.play!, w = pl.seg.w[pl.i], lab = pl.seg.label[pl.i]; pl.i++
    // 무게 → 잔량: 구간 시작 무게 대비 줄어든 양을 이 처방 속도에 맞춰 환산. 1초(1행) 값은 흔들림이 섞여 있어 중앙값 3개 + 지수평균으로 거른다.
    if (w != null) {
      const meas = pl.abs != null ? Math.max(0, (w - pl.abs) / pl.seg.density) : pl.base - ((pl.w0 - w) / pl.seg.density) * (rx / pl.seg.rxMlh)
      const jump = pl.abs == null && pl.i > 1 && Math.abs(meas - inf.remainingMl) > GATE_ML
      inf.hist.push(jump ? inf.remainingMl : meas); if (inf.hist.length > 12) inf.hist.shift()
      const m3 = inf.hist.slice(-3).sort((x, y) => x - y)[Math.floor(Math.min(3, inf.hist.length) / 2)]
      const prev = inf.remainingMl
      inf.remainingMl = Math.max(0, Math.min(inf.volumeMl, pl.i === 1 || pl.abs != null && pl.i <= 3 ? m3 : prev + 0.5 * (m3 - prev)))
      // 유속: 최근 6행(데이터 1분)의 잔량 기울기 [mL/h]
      const n = Math.min(6, inf.hist.length - 1)
      if (n >= 2 && lab !== 'sway' && lab !== 'line_pull') { const f = ((inf.hist[inf.hist.length - 1 - n] - inf.hist[inf.hist.length - 1]) / (n * TRACES.meta.rowSec)) * 3600; inf.flow = Math.max(0, 0.6 * inf.flow + 0.4 * f) }
    }
    // 상태: 데이터셋의 상태 라벨을 따른다. 같은 라벨이 CONFIRM 행 이어지면 알림, 정상이 CONFIRM 행 이어지면 해제
    inf.labelRun = lab === inf.csvLabel ? inf.labelRun + 1 : 1; inf.csvLabel = lab
    inf.normalRun = lab === 'normal' ? inf.normalRun + 1 : 0
    const want = LABEL_ALERT[lab]
    const pt = patients.find((x) => x.id === inf.patientId)!
    inf.sway = lab === 'sway'
    if (want && inf.labelRun >= CONFIRM && inf.anomaly !== want) {
      inf.anomaly = want
      const ratio = Math.round((100 * inf.flow) / rx)
      const emergency = want === 'FREE_FLOW' || want === 'OCCLUSION' || want === 'BACKFLOW'
      if (emergency) inf.fsm = 'ALARM'
      raise(want, pt, inf, want === 'FREE_FLOW' || want === 'OCCLUSION' || want === 'RATE_DEVIATION' ? { message: `${TEXT[want][1]} · CH${inf.channel} · 유속 처방의 ${ratio}%` } : {})
    } else if (want && inf.fsm !== 'ALARM' && inf.anomaly !== want) inf.fsm = 'SUSPECT'
    if (inf.normalRun >= CONFIRM && (inf.anomaly || inf.fsm !== 'MONITOR')) {
      if (inf.anomaly) inf.records.push({ id: ++seq, ts: iso(), kind: 'RECOVERED', detail: '무게 변화가 정상으로 돌아옴' })
      resolveFor(inf, ['FREE_FLOW', 'OCCLUSION', 'BACKFLOW', 'RATE_DEVIATION', 'SENSOR_FAULT'])
      inf.anomaly = undefined; inf.fsm = 'MONITOR'
    }
    // 화면의 AI 표시: 라벨이 이어진 정도 (CNN 확률이 아니라 데이터셋 라벨의 지속 비율)
    const p = want === 'FREE_FLOW' || want === 'OCCLUSION' ? Math.min(0.99, inf.labelRun / CONFIRM) : 0
    inf.probs = want === 'FREE_FLOW' ? [1 - p, p, 0] : want === 'OCCLUSION' ? [1 - p, 0, p] : [0.98, 0.01, 0.01]
    inf.label = p >= 0.99 ? (want as string) : 'NORMAL'
    if (inf.remainingMl <= Math.min(50, 0.25 * inf.volumeMl) && inf.remainingMl > 10) raise('LOW', pt, inf)
    if (inf.remainingMl <= 10) { raise('EMPTY', pt, inf); if (lab === 'complete') inf.flow = 0 }
    const last = inf.series[inf.series.length - 1]
    if (!last || now() - Date.parse(last.ts) > 10e3) {
      inf.series.push({ ts: iso(), remainingMl: inf.remainingMl, flowMlh: inf.flow, pFreeFlow: inf.probs[1], pOcclusion: inf.probs[2], label: inf.label })
      if (inf.series.length > 400) inf.series.shift()
    }
  }
  for (const p of poles) p.battery = p.usb ? Math.min(100, p.battery + 0.005) : Math.max(5, p.battery - 0.0015)
  for (const b of beds) emit.bed(bedView(b))
}

export function startDemo(e: Emit) {
  emit.bed = e.bed; emit.alert = e.alert
  if (!started) { started = now(); setInterval(tick, 1000) }
}

// ── REST 흉내 ──────────────────────────────────────────────────────────
type Ctx = { user?: { id: number } }
const session = (n: Nurse) => ({ token: `demo.${n.id}`, user: { id: n.id, name: n.name, role: n.role, wardId: '3A', employeeNo: n.employeeNo } })
const notFound = () => { throw new DemoError(404, '찾을 수 없음') }
const inf404 = (id: number) => infs.find((i) => i.id === id) ?? notFound()
const rec = (inf: Inf, kind: string, detail: string, nurse?: number) =>
  inf.records.push({ id: ++seq, ts: iso(), kind, detail, nurseName: nurses.find((n) => n.id === nurse)?.name })

export function demoApi(method: string, path: string, body: Record<string, unknown> | undefined, token?: string): unknown {
  const me = token?.startsWith('demo.') ? nurses.find((n) => n.id === Number(token.slice(5))) : undefined
  const ctx: Ctx = { user: me }
  const [p, q] = path.split('?')
  const params = new URLSearchParams(q)
  const m = (re: RegExp) => p.match(re)
  const need = () => { if (!ctx.user) throw new DemoError(401, '로그인이 필요합니다') }

  if (p === '/auth/providers') return { google: { enabled: true, clientId: 'demo' } }
  if (p === '/auth/login' && method === 'POST') {
    const n = nurses.find((x) => x.employeeNo === String(body?.employeeNo ?? '').trim())
    if (!n || body?.password !== 'infu1234') throw new DemoError(401, '사번 또는 비밀번호가 맞지 않습니다')
    const g = body?.googleCredential as string | undefined
    if (g) { if (links.has(g) && links.get(g) !== n.id) throw new DemoError(409, '이 구글 계정은 다른 사용자에게 연결되어 있습니다'); for (const [k, v] of links) if (v === n.id) links.delete(k); links.set(g, n.id); saveLinks() }
    return session(n)
  }
  if (p === '/auth/google' && method === 'POST') {
    const g = String(body?.credential)
    const id = links.get(g)
    if (!id) throw new DemoError(409, '이 구글 계정은 아직 연결되지 않았습니다', { error: 'NOT_LINKED', email: g })
    return session(nurses.find((n) => n.id === id)!)
  }
  // 환자 바로 보기 (QR): 토큰 demo.p.{환자 id} — 그 환자의 상태 조회 · 간호사 호출만
  if (p.startsWith('/me/')) {
    const pt = token?.startsWith('demo.p.') ? patients.find((x) => x.id === Number(token.slice(7)) && x.bedId) : undefined
    if (!pt) throw new DemoError(401, '링크가 만료되었거나 올바르지 않습니다')
    if (p === '/me/status') {
      const list = infs.filter((i) => i.patientId === pt.id && i.status !== 'COMPLETED' && i.status !== 'STOPPED')
      const open = alerts.filter((a) => a.patientId === pt.id && a.status === 'OPEN')
      const rank: Record<Color, number> = { EMPTY: -1, GRAY: 0, GREEN: 1, ORANGE: 2, RED: 3 }
      let color: Color = 'GRAY'
      for (const i of list) if (rank[infColor(i)] > rank[color]) color = infColor(i)
      if (open.some((a) => a.severity === 'EMERGENCY')) color = 'RED'
      const friendlyText = list.length === 0 ? '처방 대기 중' : open.some((a) => a.type === 'NURSE_CALL') || color === 'RED' ? '간호사가 곧 방문합니다'
        : color === 'ORANGE' ? '곧 교체 시간입니다' : '순조롭게 투여 중 ✓'
      return { patient: { ...patientView(pt), name: mask(pt.name) }, infusions: list.map(infView), color, friendlyText, deviceOnline: true, serverTime: iso() }
    }
    if (p === '/me/alerts') {
      const nice: Record<string, string> = { FREE_FLOW: '수액 흐름에 이상이 감지되어 간호사에게 알렸어요', OCCLUSION: '수액 흐름에 이상이 감지되어 간호사에게 알렸어요',
        BACKFLOW: '수액 흐름에 이상이 감지되어 간호사에게 알렸어요', POLE_FALL: '폴대가 넘어진 것 같아 간호사에게 알렸어요', EMPTY: '수액이 다 들어갔어요. 간호사가 곧 옵니다',
        LOW: '수액이 거의 다 들어갔어요', NURSE_CALL: '간호사를 호출했어요' }
      return alerts.filter((a) => a.patientId === pt.id).slice(0, 30).map((a) => ({ id: a.id, type: a.type, message: nice[a.type] ?? a.message, status: a.status, createdAt: a.createdAt }))
    }
    if (p === '/me/call-nurse' && method === 'POST') { raise('NURSE_CALL', pt); return { message: '간호사에게 알렸어요. 곧 방문합니다.' } }
    return notFound()
  }
  need()
  const uid = ctx.user!.id
  let ql = m(/^\/patients\/(\d+)\/quick-link$/)
  if (ql && method === 'POST') {
    const pt = patients.find((x) => x.id === Number(ql![1]) && x.bedId) ?? notFound()
    return { token: `demo.p.${pt!.id}`, path: '/p', expiresAt: iso(now() + 72 * 3600e3), hours: 72 }
  }
  if (p === '/auth/links') return [...links].filter(([, v]) => v === uid).map(([email]) => ({ provider: 'GOOGLE', email, linkedAt: iso() }))
  if (p === '/auth/links/google' && method === 'POST') { const g = String(body?.credential); for (const [k, v] of links) if (v === uid) links.delete(k); links.set(g, uid); saveLinks(); return { provider: 'GOOGLE', email: g } }
  if (p === '/auth/links/google' && method === 'DELETE') { for (const [k, v] of links) if (v === uid) links.delete(k); saveLinks(); return undefined }

  if (p === '/ward/overview') return overview()
  if (p === '/ward/stats') {
    const byType: Record<string, number> = {}
    alerts.forEach((a) => { byType[a.type] = (byType[a.type] ?? 0) + 1 })
    const acked = alerts.filter((a) => a.ackedAt)
    return { since: iso(now() - 86400e3), alertsByType: byType, emergencies: alerts.filter((a) => a.severity === 'EMERGENCY').length,
      openAlerts: alerts.filter((a) => a.status === 'OPEN').length,
      avgAckSeconds: acked.length ? Math.round(acked.reduce((s, a) => s + (Date.parse(a.ackedAt!) - Date.parse(a.createdAt)) / 1000, 0) / acked.length) : null,
      completedInfusions: infs.filter((i) => i.status === 'COMPLETED').length, model: { trainedAt: '2026-12-02T13:00:06', testAccuracy: 0.9889, params: 659 } }
  }
  if (p === '/nurses') return nurses.map<NurseView>((n) => ({ ...n, onDuty: true }))
  if (p === '/nurses/workload') return nurses.map<Workload>((n) => {
    const ps = patients.filter((x) => x.nurseId === n.id && x.bedId)
    let urgent = 0, within30 = 0, normal = 0; const upcoming: string[] = []
    for (const pt of ps) {
      const li = infs.filter((i) => i.patientId === pt.id && i.status === 'RUNNING')
      const u = li.some((i) => infColor(i) === 'RED')
      const s = li.filter((i) => i.flow > 1 && i.remainingMl / (i.flow * SPEED) < 0.5)
      s.forEach((i) => upcoming.push(`${bedOf(pt.bedId)?.label} ${mask(pt.name)} · ${i.drugName}`))
      if (u) urgent++; else if (s.length) within30++; else normal++
    }
    return { nurseId: n.id, name: n.name, role: n.role, patients: ps.length, urgent, within30, normal,
      openAlerts: alerts.filter((a) => a.status === 'OPEN' && a.assignedNurseId === n.id).length, upcoming }
  })

  if (p === '/alerts') {
    const open = params.get('open') !== 'false'
    return (open ? alerts.filter((a) => a.status === 'OPEN') : alerts).map(alertView)
  }
  if (p === '/alerts/mute-all') { muteUntil = now() + Number(body?.minutes ?? 3) * 60e3; return { muted: alerts.filter((a) => a.status === 'OPEN' && a.severity !== 'EMERGENCY').length, until: muteUntil } }
  let r = m(/^\/alerts\/(\d+)\/(ack|assign|snooze)$/)
  if (r) {
    const a = alerts.find((x) => x.id === Number(r![1])) ?? notFound()
    const n = nurses.find((x) => x.id === uid)!
    if (r[2] === 'ack') {
      a.status = 'ACKED'; a.ackedAt = iso(); a.ackedByName = n.name
      const inf = infs.find((i) => i.id === a.infusionId)
      if (inf && ['FREE_FLOW', 'OCCLUSION', 'BACKFLOW', 'RATE_DEVIATION', 'SENSOR_FAULT'].includes(a.type)) { if (inf.fsm === 'ALARM') inf.fsm = 'RECOVER'; rec(inf, 'ACK', `${a.message} — 확인 · 조치`, uid) }
    }
    if (r[2] === 'assign') { a.assignedNurseId = n.id; a.assignedNurseName = n.name }
    if (r[2] === 'snooze') a.snoozedUntil = iso(now() + Number(body?.minutes ?? 5) * 60e3)
    a.updatedAt = iso(); emit.alert(a, 'updated')
    return alertView(a)
  }

  if (p === '/patients' && method === 'GET') return patients.filter((x) => x.bedId).map(patientView)
  if (p === '/patients' && method === 'POST') {
    const bedId = body?.bedId ? Number(body.bedId) : undefined
    if (bedId && patientOnBed(bedId)) throw new DemoError(409, '이미 환자가 있는 침상입니다')
    const pt: Patient = { id: ++seq, name: String(body?.name ?? '').trim(), birthDate: String(body?.birthDate ?? '1970-01-01'), sex: String(body?.sex ?? 'F'),
      phone: String(body?.phone ?? ''), nurseId: Number(body?.nurseId ?? uid), bedId, admittedAt: now(), note: body?.note as string }
    patients.push(pt)
    if (bedId) { const pole = poles.find((x) => !x.bedId); if (pole && !poles.some((x) => x.bedId === bedId)) pole.bedId = bedId; emit.bed(bedView(bedOf(bedId)!)) }
    return patientView(pt)
  }
  if (p === '/infusions' && method === 'POST') {
    const pt = patients.find((x) => x.id === Number(body?.patientId)) ?? notFound()
    const pole = poles.find((x) => x.bedId === pt.bedId)
    const used = infs.filter((i) => i.patientId === pt.id && active(i)).map((i) => i.channel)
    const ch = Number(body?.channel) || [1, 2, 3, 4].find((c) => !used.includes(c))
    if (!ch) throw new DemoError(400, '빈 채널이 없습니다')
    const vol = Number(body?.volumeMl ?? 500), rate = body?.rxRateMlh ? Number(body.rxRateMlh) : undefined
    const inf: Inf = { id: ++seq, patientId: pt.id, poleId: pole?.id ?? '', channel: ch, drugName: String(body?.drugName), volumeMl: vol, rxRateMlh: rate,
      dripSet: Number(body?.dripSet ?? 20), status: 'PRESCRIBED', remainingMl: vol, baseRate: rate ?? 100, flow: 0, hist: [], csvLabel: 'normal', labelRun: 0, normalRun: 0, fsm: 'MONITOR', label: 'NORMAL',
      probs: [0.98, 0.01, 0.01], series: [], records: [] }
    rec(inf, 'PRESCRIBED', `${inf.drugName} ${vol} mL`, uid)
    infs.push(inf); emit.bed(bedView(bedOf(pt.bedId)!))
    return infView(inf)
  }
  r = m(/^\/infusions\/(\d+)(?:\/(\w+))?$/)
  if (r) {
    const inf = inf404(Number(r[1]))
    const act = r[2]
    const pt = patients.find((x) => x.id === inf.patientId)!
    const done = () => { emit.bed(bedView(bedOf(pt.bedId)!)); return infView(inf) }
    if (!act) return infView(inf)
    if (act === 'series') { const mins = Number(params.get('minutes') ?? 120); return inf.series.filter((s) => Date.parse(s.ts) > now() - mins * 60e3) }
    if (act === 'records') return inf.records
    if (act === 'start' || act === 'resume') { inf.status = 'RUNNING'; inf.startedAt ??= now(); rec(inf, act === 'start' ? 'STARTED' : 'RESUMED', act === 'start' ? '투여 시작' : '재개', uid); return done() }
    if (act === 'pause') { inf.status = 'PAUSED'; inf.flow = 0; rec(inf, 'PAUSED', '일시중지', uid); return done() }
    if (act === 'stop' || act === 'complete') {
      inf.status = act === 'stop' ? 'STOPPED' : 'COMPLETED'; inf.flow = 0; rec(inf, act === 'stop' ? 'STOPPED' : 'COMPLETED', act === 'stop' ? '투여 중단' : '투여 완료', uid)
      alerts.filter((a) => a.infusionId === inf.id && a.status === 'OPEN').forEach((a) => { a.status = 'RESOLVED'; emit.alert(a, 'resolved') })
      return done()
    }
    if (act === 'rate') { inf.rxRateMlh = Number(body?.rxRateMlh); inf.baseRate = inf.rxRateMlh; rec(inf, 'RATE_CHANGED', `처방 유속 ${inf.rxRateMlh} mL/h`, uid); return done() }
    if (act === 'notes') { rec(inf, String(body?.kind ?? 'NOTE'), String(body?.text ?? ''), uid); return inf.records[inf.records.length - 1] }
  }

  if (p === '/poles' && method === 'GET') return poles.map((x) => ({
    pole: { id: x.id, online: true, lastSeenAt: iso(), batteryPct: Math.round(x.battery), charging: x.usb && x.battery < 99, usbPower: x.usb, rssi: x.rssi, fw: 'demo-1.0' },
    bed: bedOf(x.bedId)?.label ?? '', keyIssuedAt: x.keyIssuedAt ?? '',
  }))
  if (p === '/poles' && method === 'POST') {
    const id = String(body?.id ?? '').trim().toUpperCase()
    if (!/^[A-Z0-9-]{3,32}$/.test(id)) throw new DemoError(400, '폴대 ID는 영문 대문자 · 숫자 · \'-\' 3~32자')
    if (poles.some((x) => x.id === id)) throw new DemoError(409, '이미 있는 폴대 ID')
    poles.push({ id, battery: 100, usb: true, rssi: -55 })
    return { id, online: false }
  }
  r = m(/^\/poles\/([\w-]+)\/key$/)
  if (r) {
    const pole = poles.find((x) => x.id === r![1]) ?? notFound()
    pole.keyIssuedAt = iso()
    return { poleId: pole.id, key: 'ivp_demo_' + Math.random().toString(36).slice(2, 14), issuedAt: pole.keyIssuedAt }
  }
  r = m(/^\/poles\/([\w-]+)\/(bind|buzzer)$/)
  if (r) {
    const pole = poles.find((x) => x.id === r![1]) ?? notFound()
    if (r[2] === 'bind') {
      const bedId = body?.bedId ? Number(body.bedId) : undefined
      if (bedId && poles.some((x) => x.bedId === bedId && x.id !== pole.id)) throw new DemoError(409, '이미 다른 폴대가 연결된 침상')
      const prev = pole.bedId; pole.bedId = bedId
      ;[prev, bedId].forEach((b) => b && emit.bed(bedView(bedOf(b)!)))
    }
    return { sent: true }
  }
  throw new DemoError(404, `데모에서 지원하지 않는 요청: ${method} ${p}`)
}

export const demoMutedUntil = () => muteUntil
