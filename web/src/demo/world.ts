import { VirtualPole, type DeviceCmd } from './device'
import { Rng } from './rng'

/**
 * 데모 병동의 상태 — 실제 서버의 DB 에 해당한다.
 * 장치(VirtualPole)가 만든 메시지를 ingest · rules · alerts 가 서버와 같은 규칙으로 처리해 이 상태를 바꾸고,
 * views 가 화면용 응답으로 바꾼다. 시각은 모두 '가상 시각'[ms] 이며 화면에 낼 때 iso() 로 바꾼다.
 */
export const WARD_ID = '3A'
export const WARD_NAME = '내과 3A병동 (데모)'
// server/src/main/resources/application.yml 의 infu.alerts 와 같은 값
export const OFFLINE_AFTER_S = 30
export const ESCALATE_AFTER_S = 120
export const RENOTIFY_EVERY_S = 300
export const CHANGE_SOON_MIN = 15
export const RATE_DEVIATION_PCT = 25
export const RATE_DEVIATION_S = 120
export const BATTERY_LOW_PCT = 15
export const SAMPLE_EVERY_MS = 10_000
/** 빈 백 + 수액 세트 무게 [g]. 서버 기본값은 30 g 이지만 그 값에서는 '소진'보다 '백 미감지'가 먼저 나온다 (docs/DEMO.md). */
export const DEMO_TARE_G = 36

export type Severity = 'EMERGENCY' | 'WARNING' | 'INFO'
export type AlertType = 'FREE_FLOW' | 'OCCLUSION' | 'EMPTY' | 'NURSE_CALL' | 'LOW' | 'CHANGE_SOON' | 'RATE_DEVIATION' | 'DEVICE_OFFLINE' | 'BATTERY_LOW'
export type AlertEvent = 'created' | 'repeat' | 'updated' | 'acked' | 'resolved' | 'escalated'
/** 서버 Alert.Type 의 등급 · 문구, WardService.topText 의 침상 요약 */
export const ALERT: Record<AlertType, { severity: Severity; text: string; short: string }> = {
  FREE_FLOW: { severity: 'EMERGENCY', text: '급속 주입 의심 — 줄 분리·클램프 풀림 확인', short: '급속 의심' },
  OCCLUSION: { severity: 'EMERGENCY', text: '폐색 의심 — 라인 꺾임·막힘 확인', short: '폐색 의심' },
  EMPTY: { severity: 'EMERGENCY', text: '수액 소진 — 즉시 교체·중단', short: '소진' },
  NURSE_CALL: { severity: 'WARNING', text: '환자 호출', short: '환자 호출' },
  LOW: { severity: 'WARNING', text: '잔량 10% 미만 — 교체 준비', short: '잔량 부족' },
  CHANGE_SOON: { severity: 'WARNING', text: '곧 투여 종료 — 교체 준비', short: '교체 준비' },
  RATE_DEVIATION: { severity: 'WARNING', text: '처방 대비 투여 속도 불일치', short: '속도 불일치' },
  DEVICE_OFFLINE: { severity: 'WARNING', text: '폴대 연결 끊김 — 감시 중단', short: '연결 끊김' },
  BATTERY_LOW: { severity: 'WARNING', text: '폴대 배터리 부족', short: '배터리 부족' },
}

export interface Nurse { id: number; employeeNo: string; name: string; role: 'HEAD' | 'NURSE' }
export interface Bed { id: number; label: string; room: string; position: number }
export interface Patient { id: number; name: string; birthDate?: string; sex?: string; phone?: string; nurseId?: number; bedId?: number; admittedAt: number; note?: string }
/** 서버가 아는 폴대 상태 + 그 폴대의 가상 장치 */
export interface Pole {
  id: string; bedId?: number; online: boolean; lastSeenAt?: number; batteryPct?: number; batteryMv?: number
  charging?: boolean; usbPower?: boolean; rssi?: number; fw?: string; bootId?: string; keyIssuedAt?: number
  device: VirtualPole
}
export interface Sample { ts: number; weightG: number; flowMlh?: number; remainingMl?: number; label?: string; pFreeFlow?: number; pOcclusion?: number }
export interface Rec { id: number; ts: number; kind: string; detail: string; nurseId?: number }
export type InfusionStatus = 'PRESCRIBED' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'STOPPED'
export interface Infusion {
  id: number; patientId: number; poleId: string; channel: number; drugName: string; volumeMl: number; rxRateMlh?: number
  dripSet: number; tareG: number; status: InfusionStatus; prescribedAt: number; startedAt?: number; endedAt?: number
  // 장치가 마지막으로 보고한 값
  phase?: string; fsm?: string; label?: string; probs?: number[]; weightG?: number; remainingMl?: number; flowMlh?: number
  etaAt?: number; updatedAt?: number
  // 규칙 엔진 · 기록용
  deviationSince?: number; lastSampleAt?: number; lastHourlyAt?: number; hourlyBaseMl?: number
  samples: Sample[]; records: Rec[]
}
export interface Alert {
  id: number; type: AlertType; severity: Severity; status: 'OPEN' | 'ACKED' | 'RESOLVED'; message: string
  patientId?: number; infusionId?: number; poleId?: string; channel?: number; deviceEventId?: string
  pFreeFlow?: number; pOcclusion?: number; serverLabel?: string; pattern?: string
  assignedNurseId?: number; ackedBy?: number; ackedAt?: number; resolvedAt?: number; snoozedUntil?: number; nextNotifyAt?: number
  createdAt: number; updatedAt: number; occurrences: number; escalationLevel: number
  /** 데모 전용: 확인한 규칙 알림은 조건이 풀릴 때까지 다시 만들지 않는다 (alerts.ts) */
  latched?: boolean
}
export const active = (i: Infusion) => i.status === 'PRESCRIBED' || i.status === 'RUNNING' || i.status === 'PAUSED'

export class World {
  now: number
  /** 건너뛴 시간의 합 [ms]. 화면 시각 = 가상 시각 − offset 이라서 '지금'은 늘 실제 시계와 같다. */
  offset = 0
  tickNo = 0
  readonly rng: Rng
  readonly nurses: Nurse[] = [
    { id: 1, employeeNo: 'N1001', name: '김수연', role: 'HEAD' },
    { id: 2, employeeNo: 'N1002', name: '이하늘', role: 'NURSE' },
    { id: 3, employeeNo: 'N1003', name: '박지민', role: 'NURSE' },
  ]
  readonly beds: Bed[] = []
  readonly poles: Pole[] = []
  readonly patients: Patient[] = []
  readonly infusions: Infusion[] = []
  /** 최신 순 */
  readonly alerts: Alert[] = []
  /** 가상 계정의 구글 연결 정보는 데모 실행 중에만 쓴다 */
  readonly links = new Map<string, number>()
  muteUntil = 0
  // 다음 방송 때 내보낼 것
  readonly dirty = new Set<number>()
  readonly outbox: { alert: Alert; ev: AlertEvent }[] = []
  /** 장치 이벤트 · 알림 변화를 시연 진행 기록(director)으로 넘기는 통로 */
  onDevice: (pole: Pole, type: string, ch: number) => void = () => undefined
  onAlert: (a: Alert, ev: AlertEvent) => void = () => undefined
  private seq = 1000

  constructor(startAt: number, seed: number) {
    this.now = startAt
    this.rng = new Rng(seed)
    ;['301A', '302A'].forEach((room, r) => {
      for (let b = 1; b <= 6; b++) this.beds.push({ id: r * 6 + b, label: `${room}-${b}`, room, position: b })
    })
    for (let i = 0; i < 10; i++) this.addPole(`IVP-3A-${String(i + 1).padStart(2, '0')}`, i + 1, 40 + ((i * 37) % 60), i % 3 === 0, -50 - ((i * 7) % 20))
  }

  nextId() { return ++this.seq }
  iso(t: number) { return new Date(t - this.offset).toISOString() }

  addPole(id: string, bedId: number | undefined, battery: number, usb: boolean, rssi: number) {
    const pole: Pole = { id, bedId, online: false, device: new VirtualPole(id, this.rng.fork(), battery, usb, rssi) }
    this.poles.push(pole)
    return pole
  }

  bed(id?: number) { return this.beds.find((b) => b.id === id) }
  pole(id?: string) { return this.poles.find((p) => p.id === id) }
  poleOfBed(bedId?: number) { return bedId == null ? undefined : this.poles.find((p) => p.bedId === bedId) }
  patient(id?: number) { return this.patients.find((p) => p.id === id) }
  patientOnBed(bedId?: number) { return bedId == null ? undefined : this.patients.find((p) => p.bedId === bedId) }
  nurse(id?: number) { return this.nurses.find((n) => n.id === id) }
  infusion(id?: number) { return this.infusions.find((i) => i.id === id) }
  /** 서버 InfusionRepo.findActive: 그 폴대 · 채널에서 진행 중인 처방 */
  activeOn(poleId: string, channel: number) { return this.infusions.find((i) => i.poleId === poleId && i.channel === channel && active(i)) }

  record(inf: Infusion, kind: string, detail: string, nurseId?: number) {
    const r: Rec = { id: this.nextId(), ts: this.now, kind, detail, nurseId }
    inf.records.push(r)
    return r
  }

  /** 서버 MqttGateway.command */
  command(poleId: string | undefined, cmd: DeviceCmd) { this.pole(poleId)?.device.receive(cmd) }

  touchBed(bedId?: number) { if (bedId != null) this.dirty.add(bedId) }
  touchPole(poleId?: string) { this.touchBed(this.pole(poleId)?.bedId) }
  touchPatient(patientId?: number) { this.touchBed(this.patient(patientId)?.bedId) }
  /** 알림이 바뀌면 그 침상의 색 · 상태 문구도 바뀐다 → 침상도 함께 내보낸다 */
  emit(alert: Alert, ev: AlertEvent) {
    this.outbox.push({ alert, ev })
    this.touchPatient(alert.patientId); this.touchPole(alert.poleId)
    this.onAlert(alert, ev)
  }
}
