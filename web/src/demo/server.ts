/**
 * 데모 모드 — 서버 없이 브라우저 안에서 병동을 흉내 낸다 (Vercel 미리보기용).
 * VITE_DEMO=1 로 빌드하면 api()가 실제 서버 대신 여기로 온다. 실서비스 빌드에는 영향 없음.
 *
 * 시연 환자 2명. 시나리오(반복): 20초 환자 호출(301A-2) → 40초 급속 의심(301A-1) → 90초 폐색 의심(301A-2).
 * 경보는 '확인 · 조치'를 누르면 회복으로 넘어가고, 약 4분 뒤 다시 일어난다.
 */
import TRACES from './traces.json'
import { DT, kfInit, kfStep, type Kf } from './estimator'
import type { AlertView, BedView, Color, InfusionView, NurseView, Overview, PatientView, PoleView, RecordView, SamplePoint, Workload } from '../types'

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
const CALL_AT = 12
const EVENT_TIMES: [number, Kind][] = [
  [25, 'fast_flow'],       //  25~ 62초  과속 (조절기 풀림)
  [70, 'occlusion'],       //  70~115초  막힘
  [120, 'sway'],           // 120~154초  흔들림 (알림 없음, 보정 표시)
  [160, 'line_pull'],      // 160~183초  라인 당김
  [195, 'slow_flow'],      // 195~238초  저속
  [250, 'sensor_error'],   // 250~278초  센서 오류
]
let speed = 10                         // 배속: 1초에 데이터 speed 초가 흐른다 (10 = 1초에 한 행). 시연 패널에서 바꾼다
let rowNo = 0                          // 지금까지 재생한 행 수 (시점표 기준)
let frac = 0                           // 다음 행까지 진행한 비율 0~1 — 행 사이에는 추정한 속도로 잔량을 이어 그린다
let auto = true                        // 꺼 두면 시점표가 멈추고, 시연 패널에서 누른 상황만 나온다
const CONFIRM = 3                      // 같은 라벨이 3행(데이터 30초) 이어지면 알림 · 해제
const SPEED = 10                       // 잔량이 실제보다 10배 빨리 줄어 화면 변화가 보이게
const now = () => Date.now()
const iso = (t = now()) => new Date(t).toISOString()
/** 데이터 시각 [s]: 환경을 불러온 뒤 재생한 양. 서버 규칙의 기다림(승격 2분 · 끊김 30초 · 종료 15분 전)은 이 시각으로 재므로 배속을 따라간다. */
const dataNow = () => (rowNo + frac) * DT
/** 실제 서버와 같은 기준 (server application.yml infu.alerts) */
const RULES = { escalateAfterSec: 120, renotifyEverySec: 300, offlineAfterSec: 30, changeSoonMin: 15, batteryLowPct: 15 }
/** 데이터셋에 없는 장치 상황(전도 · 끊김 · 배터리)은 이만큼(벽시계) 이어진 뒤 저절로 풀려 시연이 다음으로 넘어간다 */
const DEVICE_HOLD_MS = 30e3
/** 승격 · 재알림까지 남은 데이터 시간. 배속이 높아도 발표자가 반응할 틈이 있도록 벽시계로 최소 10초 · 30초는 둔다 */
const escalateIn = () => Math.max(RULES.escalateAfterSec, 10 * speed)
const renotifyIn = () => Math.max(RULES.renotifyEverySec, 30 * speed)

// ── 데이터 ─────────────────────────────────────────────────────────────
interface Nurse { id: number; employeeNo: string; name: string; role: 'HEAD' | 'NURSE' }
interface Patient { id: number; name: string; birthDate: string; sex: string; phone: string; nurseId: number; bedId?: number; admittedAt: number; note?: string }
interface Inf {
  id: number; patientId: number; poleId: string; channel: number; drugName: string; volumeMl: number; rxRateMlh?: number; dripSet: number
  status: InfusionView['status']; startedAt?: number; remainingMl: number; baseRate: number; flow: number
  anomaly?: Anomaly; fsm: string; play?: Play; hist: number[]; kf?: Kf; csvLabel: string; labelRun: number; normalRun: number; sway?: boolean; label: string; probs: number[]; recovering?: number; emptySince?: number
  series: SamplePoint[]; records: RecordView[]
}
interface Bed { id: number; label: string; room: string; position: number }
interface Pole {
  id: string; bedId?: number; battery: number; usb: boolean; rssi: number; keyIssuedAt?: string
  fallenUntil?: number                                          // 폴대 전도: 다시 세우는 시각
  offlineSince?: number; offlineData?: number; onlineAt?: number  // 연결 끊김: 끊긴 시각(벽시계 · 데이터 시각), 다시 붙는 시각
  chargeAt?: number                                             // 배터리 부족: 충전기를 꽂는 시각
}
/** notifyAt: 응급 알림의 다음 승격 · 재알림 시각 [데이터 초] (서버 Alert.nextNotifyAt) */
interface Alert extends AlertView { infusionPk?: number; notifyAt?: number }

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
// ── 시연 환경 ──────────────────────────────────────────────────────────
// 병동 구성을 통째로 바꿔 가며 보여 준다. 정상 구간은 데이터셋에서 그 장소 · 환자군의 세션을 쓴다 (filler).
type InfDef = [drug: string, volumeMl: number, rxMlh: number | undefined, dripSet: number, frac: number]
interface EnvDef {
  name: string; desc: string; rooms: [string, string]; filler: Kind
  patients: { name: string; birth: string; sex: 'F' | 'M'; nurse: number; filler?: Kind; infs: InfDef[] }[]
}
const ENVS: Record<string, EnvDef> = {
  ward: {
    name: '내과 병동', desc: '성인 · 고령 환자, 20 gtt 세트, 60~150 mL/h', rooms: ['301A', '302A'], filler: 'normal_120',
    patients: [
      { name: '김영희', birth: '1948-03-02', sex: 'F', nurse: 2, filler: 'normal_ward_elderly', infs: [['생리식염수 0.9%', 500, 120, 20, 0.62], ['세프트리악손 1g (생리식염수 100mL)', 100, undefined, 20, 0.45]] },
      { name: '이철수', birth: '1955-11-21', sex: 'M', nurse: 2, filler: 'normal_80', infs: [['5% 포도당', 1000, 80, 20, 0.71]] },
      { name: '최지은', birth: '1990-01-09', sex: 'F', nurse: 3, infs: [['하트만 용액', 1000, 150, 20, 0.47]] },
      { name: '한소윤', birth: '1939-12-25', sex: 'F', nurse: 1, filler: 'normal_ward_elderly', infs: [['아미노산 영양수액', 500, 60, 20, 0.33]] },
    ],
  },
  peds: {
    name: '소아 병동', desc: '소아 환자, 60 gtt 미세 점적 세트, 30~60 mL/h 저유속', rooms: ['501A', '502A'], filler: 'normal_ward_pediatric',
    patients: [
      { name: '박민준', birth: '2016-07-14', sex: 'M', nurse: 3, infs: [['하트만 용액 (소아)', 250, 40, 60, 0.55]] },
      { name: '윤서아', birth: '2019-04-22', sex: 'F', nurse: 2, infs: [['5% 포도당 생리식염수', 500, 30, 60, 0.8]] },
      { name: '강지호', birth: '2014-10-05', sex: 'M', nurse: 3, infs: [['생리식염수 0.9%', 250, 35, 60, 0.6], ['세프트리악손 500mg (생리식염수 100mL)', 100, 60, 60, 0.5]] },
    ],
  },
  er: {
    name: '응급실', desc: '급속 수액, 250~500 mL/h 고유속, 이동이 잦아 흔들림이 많음', rooms: ['101A', '102A'], filler: 'normal_er_adult',
    patients: [
      { name: '정우성', birth: '1972-05-30', sex: 'M', nurse: 3, infs: [['생리식염수 0.9%', 1000, 500, 20, 0.9]] },
      { name: '오세훈', birth: '1983-08-08', sex: 'M', nurse: 2, infs: [['하트만 용액', 1000, 300, 20, 0.6]] },
      { name: '강도현', birth: '1966-10-03', sex: 'M', nurse: 3, infs: [['생리식염수 0.9%', 500, 250, 20, 0.5], ['만니톨 20%', 250, 125, 20, 0.7]] },
    ],
  },
  icu: {
    name: '중환자실', desc: '한 폴대에 수액 3~4줄 동시 감시', rooms: ['201A', '202A'], filler: 'normal_icu_adult',
    patients: [
      { name: '서정호', birth: '1958-02-11', sex: 'M', nurse: 1, infs: [['생리식염수 0.9%', 1000, 80, 20, 0.66], ['반코마이신 1g', 250, 125, 20, 0.58], ['영양수액 (TPN)', 1000, 60, 20, 0.82], ['5% 포도당', 500, 40, 60, 0.4]] },
      { name: '문영자', birth: '1944-09-19', sex: 'F', nurse: 2, infs: [['하트만 용액', 1000, 100, 20, 0.52], ['알부민 20%', 100, 50, 20, 0.6], ['세프트리악손 1g (생리식염수 100mL)', 100, 100, 20, 0.75]] },
    ],
  },
}
const ENV_KEY = 'infu-demo-env'
let envKey = ENVS[localStorage.getItem(ENV_KEY) ?? ''] ? (localStorage.getItem(ENV_KEY) as string) : 'ward'
const patients: Patient[] = []
let seq = 1000
const infs: Inf[] = []
const fillerOf = new Map<number, Kind>()
let SCHEDULE: { at: number; inf: number; kind: Kind }[] = []
let callPatient = 0

/** 환경을 불러온다: 환자 · 투여 · 알림을 새로 만들고, 모의 상황 시점표를 그 환경의 수액에 나눠 맡긴다. */
function loadEnv(key: string) {
  const env = ENVS[key]; envKey = key; localStorage.setItem(ENV_KEY, key)
  patients.length = 0; infs.length = 0; alerts.length = 0; fillerOf.clear()
  poles.forEach((x, i) => {
    x.fallenUntil = x.offlineSince = x.offlineData = x.onlineAt = x.chargeAt = undefined
    if (i < 10) { x.battery = 40 + ((i * 37) % 60); x.usb = i % 3 === 0 }
  })
  beds.forEach((b, i) => { b.room = env.rooms[Math.floor(i / 6)]; b.label = `${b.room}-${b.position}` })
  env.patients.forEach((d, pi) => {
    patients.push({ id: pi + 1, name: d.name, birthDate: d.birth, sex: d.sex, nurseId: d.nurse, bedId: pi + 1, phone: `010-1000-${String(pi + 1).padStart(4, '0')}`, admittedAt: now() - (2 + pi) * 86400e3 })
    d.infs.forEach(([drugName, volumeMl, rxRateMlh, dripSet, frac], c) => {
      const baseRate = rxRateMlh ?? 70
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
        { id: ++seq, ts: iso(now() - 3.2 * 3600e3), kind: 'PRESCRIBED', detail: `${drugName} ${volumeMl} mL`, nurseName: nurses[d.nurse - 1].name },
        { id: ++seq, ts: iso(now() - 3 * 3600e3), kind: 'STARTED', detail: '장치 감시 시작 — 투여 시작' },
        { id: ++seq, ts: iso(now() - 2.95 * 3600e3), kind: 'MONITOR', detail: '기준 유속 확정 · 이상 감시 시작' },
      )
      fillerOf.set(inf.id, d.filler ?? env.filler)
      infs.push(inf)
    })
  })
  // 모의 상황 시점 (5분 주기): 큰 백(200 mL 이상)에 차례로 나눠 맡긴다 — 한 수액에 상황이 겹치지 않고, 끝나 정상으로 돌아온 뒤 다음이 시작한다
  const big = infs.filter((i) => i.volumeMl >= 200)
  SCHEDULE = EVENT_TIMES.map(([at, kind], n) => ({ at, kind, inf: big[n % big.length].id }))
  callPatient = patients[Math.min(1, patients.length - 1)].id
  rowNo = 0; frac = 0
}
const alerts: Alert[] = []
// 가상 계정의 연결 정보는 데모 실행 중에만 사용한다.
const links = new Map<string, number>()
let muteUntil = 0

// ── 뷰 변환 (서버 WardService 와 같은 규칙) ─────────────────────────────
const pct = (i: Inf) => (100 * i.remainingMl) / i.volumeMl
function infColor(i: Inf): Color {
  if (i.fsm === 'ALARM' || alerts.some((a) => a.infusionId === i.id && a.severity === 'EMERGENCY' && a.status === 'OPEN')) return 'RED'
  if (i.status !== 'RUNNING' || poleOf(i)?.offlineSince) return 'GRAY'
  if (i.remainingMl <= 10) return 'RED'
  const p = pct(i)
  if (p < 30) return p < 10 ? 'RED' : 'ORANGE'
  if (alerts.some((a) => a.infusionId === i.id && a.type === 'RATE_DEVIATION' && a.status === 'OPEN')) return 'ORANGE'
  return i.fsm === 'MONITOR' && i.label === 'NORMAL' && i.flow > 0 ? 'GREEN' : 'GRAY'
}
const active = (i: Inf) => ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(i.status)
const mask = (n: string) => (n.length <= 2 ? n[0] + '*' : n[0] + '*'.repeat(n.length - 2) + n[n.length - 1])
const bedOf = (id?: number) => beds.find((b) => b.id === id)
const patientOnBed = (bedId: number) => patients.find((p) => p.bedId === bedId)
const poleOf = (i: Inf) => poles.find((x) => x.id === i.poleId)

function patientView(p: Patient): PatientView {
  const n = nurses.find((x) => x.id === p.nurseId)
  return { id: p.id, name: p.name, maskedName: mask(p.name), birthDate: p.birthDate, sex: p.sex, phone: p.phone, nurseId: p.nurseId,
    nurseName: n?.name, bedLabel: bedOf(p.bedId)?.label, admittedAt: iso(p.admittedAt) }
}
function infView(i: Inf): InfusionView {
  const running = i.status === 'RUNNING' && !poleOf(i)?.offlineSince
  const flowing = running && i.flow > 1
  // 행 사이(다음 측정까지)는 추정한 속도로 줄어드는 양을 이어 그린다 → 잔량이 0.1 mL 단위로 끊김 없이 내려간다
  const held = !!poleOf(i)?.fallenUntil          // 넘어진 폴대의 채널은 재생이 멈춰 있다 → 이어 그리지도 않는다
  const rem = Math.max(0, i.remainingMl - (flowing && !held && i.csvLabel !== 'sensor_error' ? (i.flow / 3600) * DT * frac : 0))
  // 실제 서버와 같이, 투여 중이 아니거나 폴대 연결이 끊긴 수액은 측정값 없음(null mL, -1 %)으로 보낸다
  return { id: i.id, channel: i.channel, drugName: i.drugName, volumeMl: i.volumeMl, rxRateMlh: i.rxRateMlh, dripSet: i.dripSet, status: i.status,
    startedAt: i.startedAt ? iso(i.startedAt) : undefined, remainingMl: running ? Math.round(rem * 10) / 10 : undefined,
    remainingPct: running ? Math.round((1000 * rem) / i.volumeMl) / 10 : -1,
    flowMlh: running ? Math.round(i.flow * 10) / 10 : undefined,
    etaAt: flowing ? iso(now() + ((rem / i.flow) * 3600e3) / speed) : undefined,
    phase: 'MONITOR', fsm: running ? i.fsm : undefined, label: running ? i.label : undefined, probs: running ? i.probs : undefined,
    color: infColor(i), updatedAt: iso() }
}
const poleView = (x: Pole): PoleView => ({ id: x.id, online: !x.offlineSince, lastSeenAt: iso(x.offlineSince ?? now()), batteryPct: Math.round(x.battery),
  charging: x.usb && x.battery < 99, usbPower: x.usb, rssi: x.rssi, fw: 'demo-1.0' })
function alertView(a: Alert): AlertView { const v: Alert = { ...a }; delete v.notifyAt; return v }
function bedView(b: Bed): BedView {
  const p = patientOnBed(b.id)
  const pole = poles.find((x) => x.bedId === b.id)
  const list = p ? infs.filter((i) => i.patientId === p.id && i.status !== 'COMPLETED' && i.status !== 'STOPPED') : []
  const open = p ? alerts.filter((a) => a.patientId === p.id && a.status === 'OPEN') : []
  let color: Color = !p ? 'EMPTY' : list.length ? 'GREEN' : 'GRAY'
  const rank: Record<Color, number> = { EMPTY: -1, GREEN: 0, GRAY: 1, ORANGE: 2, RED: 3 }
  const infusions = list.map(infView)
  for (const i of infusions) if (rank[i.color] > rank[color]) color = i.color
  const offline = !!pole?.offlineSince
  if (open.some((a) => a.severity === 'EMERGENCY')) color = 'RED'
  else if (p && offline && list.length) color = 'GRAY'          // 서버 규칙: 응급이 없으면 끊긴 폴대의 침상은 회색 '오프라인'
  else if (p && open.some((a) => a.severity === 'WARNING') && rank[color] < 2) color = 'ORANGE'
  let statusText = '정상'
  if (!p) statusText = '빈 침상'
  else if (open.some((a) => a.type === 'POLE_FALL')) statusText = '폴대 전도 의심'
  else if (list.some((i) => i.anomaly === 'FREE_FLOW' && i.fsm === 'ALARM')) statusText = '급속 의심'
  else if (list.some((i) => i.anomaly === 'BACKFLOW' && i.fsm === 'ALARM')) statusText = '역류·외력 의심'
  else if (list.some((i) => i.anomaly === 'OCCLUSION' && i.fsm === 'ALARM')) statusText = '폐색 의심'
  else if (offline && list.length) statusText = '오프라인'
  else if (list.some((i) => i.anomaly === 'SENSOR_FAULT')) statusText = '센서 이상'
  else if (list.some((i) => i.anomaly === 'RATE_DEVIATION')) statusText = '속도 느림'
  else if (list.some((i) => i.status === 'RUNNING' && i.remainingMl <= 10) || open.some((a) => a.type === 'EMPTY')) statusText = '소진 — 교체 필요'
  else if (color === 'RED') statusText = '곧 교체 (잔량 부족)'
  else if (open.some((a) => a.type === 'NURSE_CALL')) statusText = '환자 호출'
  else if (open.some((a) => a.type === 'BATTERY_LOW') && !infusions.some((i) => i.color === 'ORANGE')) statusText = '배터리 부족'
  else if (color === 'ORANGE') statusText = '교체 준비'
  else if (list.some((i) => i.sway)) statusText = '흔들림 감지 · 보정 중'
  else if (list.length === 0) statusText = '투여 없음'
  else if (color === 'GRAY') statusText = '확인 중'
  return {
    bedId: b.id, label: b.label, room: b.room, position: b.position, patient: p ? patientView(p) : undefined,
    pole: pole ? poleView(pole) : undefined,
    infusions, color, statusText, openAlerts: open.map(alertView),
  }
}
function overview(): Overview {
  const bs = beds.map(bedView)
  const occ = bs.filter((b) => b.patient)
  const c = (k: Color) => occ.filter((b) => b.color === k).length
  return {
    wardId: '3A', wardName: `${ENVS[envKey].name} (데모)`, serverTime: iso(), mqttConnected: true, beds: bs,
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
  CHANGE_SOON: ['WARNING', '곧 투여 종료 — 교체 준비'], DEVICE_OFFLINE: ['WARNING', '폴대 연결 끊김 — 감시 중단'], BATTERY_LOW: ['WARNING', '폴대 배터리 부족'],
}
const STICKY = ['LOW', 'CHANGE_SOON', 'EMPTY', 'BATTERY_LOW']
function raise(type: string, p: Patient, inf?: Inf, extra: Partial<AlertView> = {}) {
  // 잔량 · 배터리처럼 조건이 이어지는 동안 계속 판정되는 알림은, 간호사가 확인한 뒤에도 같은 조건으로 다시 만들지 않는다
  const sticky = STICKY.includes(type)
  const open = alerts.find((a) => a.type === type && a.patientId === p.id && (a.status === 'OPEN' || (sticky && a.status === 'ACKED')) && (!inf || a.infusionId === inf.id))
  if (open?.status === 'ACKED') return
  if (open) {
    // 실제 서버와 같다: 다시 온 호출은 횟수를 올려 다시 알리고, 문구가 달라진 알림(남은 시간 등)은 내용만 고친다
    if (type === 'NURSE_CALL') { open.occurrences++; open.updatedAt = iso(); emit.alert(open, 'repeat') }
    else if (extra.message && extra.message !== open.message) { open.message = extra.message; open.updatedAt = iso(); emit.alert(open, 'updated') }
    return
  }
  const [severity, text] = TEXT[type]
  const n = nurses.find((x) => x.id === p.nurseId)
  const a: Alert = {
    id: ++seq, type, severity, status: 'OPEN', message: text + (inf ? ` · CH${inf.channel}` : ''), patientId: p.id, patientName: mask(p.name),
    bedLabel: bedOf(p.bedId)?.label, infusionId: inf?.id, channel: inf?.channel, poleId: inf?.poleId ?? poles.find((x) => x.bedId === p.bedId)?.id, createdAt: iso(), updatedAt: iso(),
    occurrences: 1, escalationLevel: 0, assignedNurseId: n?.id, assignedNurseName: n?.name, ...extra,
  }
  if (severity === 'EMERGENCY') a.notifyAt = dataNow() + escalateIn()    // 이때까지 확인이 없으면 승격
  alerts.unshift(a)
  inf?.records.push({ id: ++seq, ts: iso(), kind: 'ALERT', detail: a.message })
  emit.alert(a, 'created')
}

// ── 시뮬레이션 (2초마다) ────────────────────────────────────────────────
type Emit = { bed(b: BedView): void; alert(a: AlertView, ev: string): void }
const emit: Emit = { bed: () => undefined, alert: () => undefined }

let running = false
loadEnv(envKey)
function startSeg(inf: Inf, kind: Kind, abs?: number, skip = 0) {
  const seg = SEG[kind]
  inf.play = { seg, i: skip, w0: seg.w[skip] ?? seg.w.find((x) => x != null) ?? 0, base: inf.remainingMl, abs }
}
const resolveFor = (inf: Inf, types: string[]) =>
  alerts.filter((a) => a.infusionId === inf.id && a.status !== 'RESOLVED' && types.includes(a.type)).forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })

function stepRow() {
  const cyc = rowNo++ % CYCLE
  if (auto && cyc === CALL_AT) { const p = patients.find((x) => x.id === callPatient); if (p) raise('NURSE_CALL', p) }
  // 아무도 확인하지 않은 호출은 40초 뒤 간호사가 다녀간 것으로 보고 닫는다 (데모가 다음 상황으로 넘어가게)
  alerts.filter((a) => a.type === 'NURSE_CALL' && a.status !== 'RESOLVED' && now() - Date.parse(a.createdAt) > 40e3)
    .forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })
  // 모의 상황: 정해진 시점에 그 채널이 정상 구간을 재생 중이면 사건 구간으로 바꾼다
  for (const sc of SCHEDULE) {
    if (!auto || cyc !== sc.at) continue
    const inf = infs.find((i) => i.id === sc.inf && i.status === 'RUNNING')
    if (inf && inf.remainingMl > 60 && (!inf.play || inf.play.seg.kind === 'normal') && !inf.anomaly) startSeg(inf, sc.kind)
  }
  for (const inf of infs) {
    // 데모가 오래 켜져 있어도 병동이 비지 않게: 소진 60초 뒤 간호사가 새 백으로 교체
    if (inf.status === 'RUNNING' && inf.remainingMl <= 10) {
      inf.emptySince ??= now()
      if (now() - inf.emptySince > 60e3) {
        inf.remainingMl = inf.volumeMl; inf.emptySince = undefined; inf.fsm = 'MONITOR'; inf.play = undefined; inf.hist = []; inf.kf = undefined
        inf.records.push({ id: ++seq, ts: iso(), kind: 'BAG_CHANGED', detail: `새 백 교체 (CH${inf.channel})` })
        alerts.filter((a) => a.infusionId === inf.id && a.status !== 'RESOLVED').forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })
      }
    }
    if (inf.status !== 'RUNNING') continue
    // 폴대가 끊겼거나 넘어져 있는 동안에는 쓸 수 있는 측정이 들어오지 않는다 → 그 채널은 재생을 멈춘다
    const pole = poleOf(inf)
    if (pole?.offlineSince || pole?.fallenUntil) continue
    const rx = inf.rxRateMlh ?? inf.baseRate
    // 재생할 구간 고르기: 끝나면 정상 구간으로, 잔량이 적어지면 '잔량 부족 → 투여 완료' 구간으로 (이 구간은 무게를 그대로 잔량으로 쓴다)
    const end = SEG.low_then_complete
    const empty = end.w[end.w.length - 1] ?? 0, startMl = ((end.w[0] ?? 0) - empty) / end.density
    const idle = !inf.play || inf.play.i >= inf.play.seg.w.length
    if (inf.play?.seg !== end && inf.remainingMl <= startMl && inf.remainingMl > 0.5 && (idle || inf.play?.seg.kind === 'normal')) startSeg(inf, 'low_then_complete', empty)
    else if (idle) {
      if (inf.remainingMl > 0.5) startSeg(inf, fillerOf.get(inf.id) ?? (rx >= 100 ? 'normal_120' : 'normal_80'))
      else { inf.flow = 0; continue }
    }
    const pl = inf.play!, w = pl.seg.w[pl.i], lab = pl.seg.label[pl.i]; pl.i++
    // 무게 → 잔량: 구간 시작 무게 대비 줄어든 양을 이 처방 속도에 맞춰 환산. 1초(1행) 값은 흔들림이 섞여 있어 중앙값 3개 + 지수평균으로 거른다.
    // 무게 → 잔량 측정값: 구간 시작 무게 대비 줄어든 양을 이 처방 속도에 맞춰 환산한다. 측정값에는 흔들림 · 당김이 그대로 섞여 있다.
    const meas = w == null ? null : pl.abs != null ? Math.max(0, (w - pl.abs) / pl.seg.density) : pl.base - ((pl.w0 - w) / pl.seg.density) * (rx / pl.seg.rxMlh)
    // 잔량 · 유속 추정: 2상태 칼만 필터 (estimator.ts). 값이 없으면(센서 오류) 예측만 이어 간다.
    if (!inf.kf || (pl.abs != null && pl.i === 1)) { if (meas != null) inf.kf = kfInit(meas, rx) }
    else kfStep(inf.kf, meas, rx)
    if (inf.kf) { inf.remainingMl = Math.min(inf.volumeMl, inf.kf.v); inf.flow = inf.kf.r * 3600 }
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
    // 종료 임박 (서버 RuleEngine): 흐름이 안정적이고 종료 예상이 15분 안쪽이면 교체 준비 알림. 남은 분이 바뀌면 문구만 고친다
    // 흔들림 직후에는 유속 추정이 한두 행 크게 튄다 → 정상 행이 이어지고 유속이 처방의 절반~1.5배 안일 때만 믿는다
    const stable = inf.fsm === 'MONITOR' && inf.label === 'NORMAL' && !inf.sway && inf.normalRun >= CONFIRM && Math.abs(inf.flow - rx) <= 0.5 * rx
    const etaMin = inf.flow > 1 ? (inf.remainingMl / inf.flow) * 60 : Infinity
    if (stable && inf.remainingMl > 0.5 && etaMin <= RULES.changeSoonMin)
      raise('CHANGE_SOON', pt, inf, { message: `${TEXT.CHANGE_SOON[1]} · CH${inf.channel} · 약 ${Math.max(1, Math.floor(etaMin))}분 남음` })
    else if (stable && etaMin > RULES.changeSoonMin + 5) resolveFor(inf, ['CHANGE_SOON'])     // 속도를 늦추는 등으로 예상이 다시 멀어짐
    const last = inf.series[inf.series.length - 1]
    if (!last || now() - Date.parse(last.ts) > 10e3) {
      inf.series.push({ ts: iso(), remainingMl: inf.remainingMl, flowMlh: inf.flow, pFreeFlow: inf.probs[1], pOcclusion: inf.probs[2], label: inf.label })
      if (inf.series.length > 400) inf.series.shift()
    }
  }
  for (const p of poles) p.battery = p.usb ? Math.min(100, p.battery + 0.005) : Math.max(5, p.battery - 0.0015)
}

// ── 장치 상태 · 서버 규칙 ───────────────────────────────────────────────
// 폴대 전도 · 연결 끊김 · 배터리 부족은 데이터셋에 없는 상황이라 시연 패널에서 낼 때 일어난다 (알림 흐름만 재현).
// 미확인 승격 · 재알림은 실제 서버(AlertService.escalateDue)와 같은 기준으로, 데이터 시각에 맞춰 돈다.
/** 장치 알림은 폴대 기준으로 닫는다 — 상황 도중 폴대를 침상에서 떼거나 옮겨도 남지 않게 (서버 AlertService.resolve(type, null, poleId)) */
const resolvePole = (pole: Pole, type: string) =>
  alerts.filter((a) => a.type === type && a.poleId === pole.id && !a.infusionId && a.status !== 'RESOLVED').forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })

function rules() {
  const t = dataNow()
  for (const pole of poles) {
    const p = pole.bedId ? patientOnBed(pole.bedId) : undefined
    // 폴대 전도: 30초 뒤 다시 세운 것으로 보고 해제 (장치의 POLE_UPRIGHT)
    if (pole.fallenUntil && now() >= pole.fallenUntil) { pole.fallenUntil = undefined; resolvePole(pole, 'POLE_FALL') }
    // 연결 끊김: 마지막 수신 뒤 30초(데이터 시각)가 지나면 오프라인 알림, 그 뒤 30초(벽시계)에 다시 붙는다
    if (pole.offlineSince) {
      if (!pole.onlineAt && t - (pole.offlineData ?? t) >= RULES.offlineAfterSec) {
        pole.onlineAt = now() + DEVICE_HOLD_MS
        if (p) raise('DEVICE_OFFLINE', p, undefined, { message: `${TEXT.DEVICE_OFFLINE[1]} · 마지막 수신 ${Math.round(t - (pole.offlineData ?? t))}초 전` })
      }
      if (pole.onlineAt && now() >= pole.onlineAt) {
        pole.offlineSince = pole.offlineData = pole.onlineAt = undefined
        resolvePole(pole, 'DEVICE_OFFLINE')
      }
    }
    // 배터리 부족 (서버 RuleEngine: 15 % 미만이고 전원이 없을 때). 30초 뒤 충전기를 꽂은 것으로 보고 해제
    if (p && !pole.offlineSince && !pole.usb && pole.battery < RULES.batteryLowPct) {
      pole.chargeAt ??= now() + DEVICE_HOLD_MS
      raise('BATTERY_LOW', p, undefined, { message: `${TEXT.BATTERY_LOW[1]} · ${Math.round(pole.battery)}%` })
    }
    if (pole.chargeAt && now() >= pole.chargeAt) {
      pole.chargeAt = undefined; pole.usb = true; pole.battery = Math.max(pole.battery, RULES.batteryLowPct + 5)
      resolvePole(pole, 'BATTERY_LOW')
    }
  }
  // 확인되지 않은 응급 알림: 2분 뒤 수간호사에게 승격, 이후 5분마다 다시 알림
  for (const a of alerts) {
    if (a.status !== 'OPEN' || a.notifyAt == null || a.notifyAt > t) continue
    if (a.snoozedUntil && Date.parse(a.snoozedUntil) > now()) continue
    a.escalationLevel++; a.notifyAt = t + renotifyIn(); a.updatedAt = iso()
    emit.alert(a, 'escalated')
  }
}

/** 0.25초마다: 배속만큼 데이터 시간을 흘려 행을 재생하고, 행 사이에서도 화면을 갱신한다. */
const TICK_MS = 250
function tick() {
  frac += (TICK_MS / 1000) * (speed / DT)
  let n = 0
  while (frac >= 1 && n++ < 20) { frac -= 1; stepRow() }
  if (frac >= 1) frac = 0
  rules()
  for (const b of beds) if (patientOnBed(b.id)) emit.bed(bedView(b))
}

// ── 시연 제어 (DemoPanel) ──────────────────────────────────────────────
/** group: data = 데이터셋 구간을 재생, device = 데이터셋에 없는 장치 상황(알림 흐름만 재현) */
export const DEMO_KINDS: { key: string; label: string; hint: string; group: 'data' | 'device' }[] = [
  { key: 'fast_flow', label: '과속', hint: '조절기 풀림', group: 'data' }, { key: 'occlusion', label: '막힘', hint: '라인 꺾임', group: 'data' },
  { key: 'slow_flow', label: '저속', hint: '처방보다 느림', group: 'data' }, { key: 'line_pull', label: '라인 당김', hint: '외력', group: 'data' },
  { key: 'sway', label: '흔들림', hint: '이동 · 보행', group: 'data' }, { key: 'sensor_error', label: '센서 오류', hint: '값 누락', group: 'data' },
  { key: 'low_volume', label: '잔량 부족', hint: '교체 임박 → 소진', group: 'data' }, { key: 'call', label: '환자 호출', hint: '앱 · QR 화면', group: 'data' },
  { key: 'pole_fall', label: '폴대 전도', hint: '넘어짐 감지', group: 'device' }, { key: 'offline', label: '연결 끊김', hint: 'Wi-Fi · 전원', group: 'device' },
  { key: 'battery', label: '배터리 부족', hint: '충전 필요', group: 'device' },
]
export const demoControl = {
  envs: Object.entries(ENVS).map(([key, e]) => ({ key, name: e.name, desc: e.desc })),
  get() {
    const cyc = rowNo % CYCLE
    const nx = [...SCHEDULE].sort((a, b) => ((a.at - cyc + CYCLE) % CYCLE) - ((b.at - cyc + CYCLE) % CYCLE))[0]
    const ni = nx && infs.find((i) => i.id === nx.inf), np = ni && patients.find((p) => p.id === ni.patientId)
    return {
      env: envKey, auto, speed, cyc, cycle: CYCLE,
      next: nx && { label: DEMO_KINDS.find((k) => k.key === nx.kind)?.label ?? nx.kind, bed: bedOf(np?.bedId)?.label ?? '', inSec: Math.round((((nx.at - cyc + CYCLE) % CYCLE) * DT) / speed) },
      beds: patients.map((p) => ({ label: bedOf(p.bedId)?.label ?? '', name: mask(p.name) })),
    }
  },
  setEnv(key: string) { if (ENVS[key]) { loadEnv(key); for (const b of beds) emit.bed(bedView(b)) } },
  setAuto(v: boolean) { auto = v },
  /** 배속: 1 = 실시간(10초에 한 번 측정), 10 = 기본, 30 = 빠르게 */
  setSpeed(v: number) {
    if (![1, 5, 10, 30].includes(v)) return
    speed = v
    // 이미 열려 있는 알림도 새 배속에서 승격까지 최소 10초, 재알림까지 최소 30초(벽시계)는 남게 한다
    const t = dataNow()
    for (const a of alerts) if (a.status === 'OPEN' && a.notifyAt != null) a.notifyAt = Math.max(a.notifyAt, t + (a.escalationLevel ? 30 : 10) * v)
  },
  restart() { loadEnv(envKey); for (const b of beds) emit.bed(bedView(b)) },
  /** 지금 바로 상황을 낸다. bed 를 주지 않으면 정상으로 돌고 있는 수액 중 잔량이 가장 많은 것에 낸다. 앞의 정상 구간은 3행만 남기고 건너뛴다. */
  trigger(kind: string, bed?: string): string {
    const pt = bed ? patients.find((p) => bedOf(p.bedId)?.label === bed) : undefined
    if (kind === 'call') { const p = pt ?? patients.find((x) => x.id === callPatient)!; raise('NURSE_CALL', p); return `${bedOf(p.bedId)?.label} 환자 호출` }
    if (kind === 'pole_fall' || kind === 'offline' || kind === 'battery') {
      // 장치 상황: 침상을 고르지 않으면 열린 알림도 진행 중인 장치 상황도 없는 첫 침상에 낸다
      const poleFor = (x: Patient) => poles.find((q) => q.bedId === x.bedId)
      const idle = (x: Patient) => { const q = poleFor(x); return !!q && !q.fallenUntil && !q.offlineSince && !q.chargeAt }
      const target = pt ?? patients.find((x) => idle(x) && !alerts.some((a) => a.patientId === x.id && a.status === 'OPEN')) ?? patients.find(idle)
      const pole = target && poleFor(target)
      if (!target || !pole || !idle(target)) return '지금 그 상황을 낼 수 있는 폴대가 없습니다 (진행 중인 장치 상황이 끝난 뒤 다시)'
      const where = bedOf(target.bedId)?.label
      if (kind === 'pole_fall') { pole.fallenUntil = now() + DEVICE_HOLD_MS; raise('POLE_FALL', target); return `${where} 폴대 전도 (30초 뒤 다시 세움)` }
      if (kind === 'offline') { pole.offlineSince = now(); pole.offlineData = dataNow(); return `${where} 연결 끊김 (30초 무수신 뒤 알림)` }
      pole.usb = false; pole.battery = 12
      return `${where} 배터리 12% (30초 뒤 충전기 연결)`
    }
    const free = infs.filter((i) => i.status === 'RUNNING' && !i.anomaly && (!i.play || i.play.seg.kind === 'normal') && (!pt || i.patientId === pt.id) && i.remainingMl > 20)
      .sort((a, b) => b.remainingMl - a.remainingMl)
    const inf = kind === 'low_volume' ? free[free.length - 1] : free.find((i) => i.remainingMl > 60)
    if (!inf) return '지금 상황을 낼 수 있는 수액이 없습니다 (진행 중인 상황이 끝난 뒤 다시)'
    const where = `${bedOf(patients.find((p) => p.id === inf.patientId)?.bedId)?.label} CH${inf.channel}`
    if (kind === 'low_volume') {
      const end = SEG.low_then_complete, empty = end.w[end.w.length - 1] ?? 0
      inf.remainingMl = ((end.w[0] ?? 0) - empty) / end.density; inf.hist = []; inf.kf = undefined; startSeg(inf, 'low_then_complete', empty)
      return `${where} 잔량 부족 → 완료`
    }
    if (!(kind in SEG)) return '알 수 없는 상황'
    startSeg(inf, kind as Kind, undefined, TRACES.meta.pre - 3)
    return `${where} ${DEMO_KINDS.find((k) => k.key === kind)?.label}`
  },
}

export function startDemo(e: Emit) {
  // 알림은 복사본으로 내보낸다 — 화면이 가진 값이 여기서 상태를 바꿀 때 함께 바뀌면 '열림 → 확인' 같은 변화를 화면이 알아채지 못한다
  emit.bed = e.bed; emit.alert = (a, ev) => e.alert(alertView(a), ev)
  if (!running) { running = true; setInterval(tick, TICK_MS) }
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
    if (g) { if (links.has(g) && links.get(g) !== n.id) throw new DemoError(409, '이 구글 계정은 다른 사용자에게 연결되어 있습니다'); for (const [k, v] of links) if (v === n.id) links.delete(k); links.set(g, n.id) }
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
      const online = !poles.find((x) => x.bedId === pt.bedId)?.offlineSince
      // 실제 서버(WardService.patientStatus)와 같은 말: 간호사가 온다고 약속하지 않고, 지금 상태만 알린다
      const friendlyText = color === 'RED' ? '수액 상태를 간호사에게 확인해 주세요'
        : open.some((a) => a.type === 'RATE_DEVIATION') ? '수액 속도 확인이 필요해요'
        : color === 'ORANGE' ? '수액이 얼마 남지 않았어요'
        : open.some((a) => a.type === 'NURSE_CALL') ? '간호사 호출을 보냈어요'
        : list.length === 0 ? '처방 대기 중'
        : !online ? '기기 연결이 끊겼어요'
        : color === 'GREEN' ? '수액 투여 중이에요'
        : list.every((i) => i.status === 'PAUSED') ? '투여가 일시 중지됐어요'
        : list.every((i) => i.status === 'PRESCRIBED') ? '투여 준비 중이에요' : '수액 상태를 확인하고 있어요'
      return { patient: { ...patientView(pt), name: mask(pt.name) }, infusions: list.map(infView), color, friendlyText, deviceOnline: online, serverTime: iso() }
    }
    if (p === '/me/alerts') {
      // 실제 서버(MeController)와 같다: 장치 상태 알림은 환자에게 보이지 않고, 나머지는 환자용 문구로 바꾼다
      const nice: Record<string, string> = { FREE_FLOW: '수액 흐름에 이상이 감지됐어요', OCCLUSION: '수액 흐름에 이상이 감지됐어요', BACKFLOW: '수액 흐름에 이상이 감지됐어요',
        POLE_FALL: '폴대가 넘어진 것으로 감지됐어요', EMPTY: '수액 소진 알림이 발생했어요', LOW: '수액이 거의 다 들어갔어요', CHANGE_SOON: '수액이 거의 다 들어갔어요',
        NURSE_CALL: '간호사를 호출했어요', RATE_DEVIATION: '수액 속도 확인이 필요해요' }
      return alerts.filter((a) => a.patientId === pt.id && !['DEVICE_OFFLINE', 'BATTERY_LOW', 'SENSOR_FAULT'].includes(a.type)).slice(0, 30)
        .map((a) => ({ id: a.id, type: a.type, message: nice[a.type] ?? TEXT[a.type]?.[1] ?? a.message, status: a.status, createdAt: a.createdAt }))
    }
    if (p === '/me/call-nurse' && method === 'POST') { raise('NURSE_CALL', pt); return { message: '간호사에게 호출을 보냈어요.' } }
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
  if (p === '/auth/links/google' && method === 'POST') { const g = String(body?.credential); for (const [k, v] of links) if (v === uid) links.delete(k); links.set(g, uid); return { provider: 'GOOGLE', email: g } }
  if (p === '/auth/links/google' && method === 'DELETE') { for (const [k, v] of links) if (v === uid) links.delete(k); return undefined }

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
      const bed = bedView(bedOf(pt.bedId)!)
      const due = bed.infusions.filter((i) => i.etaAt && Date.parse(i.etaAt) < now() + 30 * 60000)
      due.forEach((i) => upcoming.push(`${bed.label} ${mask(pt.name)} · ${i.drugName}`))
      if (bed.color === 'RED') urgent++; else if (due.length) within30++; else if (bed.color === 'GREEN') normal++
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
      alerts.filter((a) => a.infusionId === inf.id && a.status !== 'RESOLVED').forEach((a) => { a.status = 'RESOLVED'; a.updatedAt = iso(); emit.alert(a, 'resolved') })
      return done()
    }
    if (act === 'rate') { inf.rxRateMlh = Number(body?.rxRateMlh); inf.baseRate = inf.rxRateMlh; rec(inf, 'RATE_CHANGED', `처방 유속 ${inf.rxRateMlh} mL/h`, uid); return done() }
    if (act === 'notes') { rec(inf, String(body?.kind ?? 'NOTE'), String(body?.text ?? ''), uid); return inf.records[inf.records.length - 1] }
  }

  if (p === '/poles' && method === 'GET') return poles.map((x) => ({
    pole: poleView(x),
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
