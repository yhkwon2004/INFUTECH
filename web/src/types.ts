export type Color = 'GREEN' | 'ORANGE' | 'RED' | 'GRAY' | 'EMPTY'

export interface PatientView {
  id: number; name: string; maskedName: string; birthDate?: string; sex?: string; phone?: string
  nurseId?: number; nurseName?: string; bedLabel?: string; admittedAt: string
}
export interface PoleView {
  id: string; online: boolean; lastSeenAt?: string; batteryPct?: number; charging?: boolean
  usbPower?: boolean; rssi?: number; fw?: string
}
export interface InfusionView {
  id: number; channel: number; drugName: string; volumeMl: number; rxRateMlh?: number; dripSet: number
  status: 'PRESCRIBED' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'STOPPED'; startedAt?: string
  remainingMl?: number; remainingPct: number; flowMlh?: number; etaAt?: string
  phase?: string; fsm?: string; label?: string; probs?: number[]; color: Color; updatedAt?: string
}
export interface AlertView {
  id: number; type: string; severity: 'EMERGENCY' | 'WARNING' | 'INFO'; status: 'OPEN' | 'ACKED' | 'RESOLVED'
  message: string; patientId?: number; patientName?: string; bedLabel?: string; infusionId?: number
  channel?: number; poleId?: string; pFreeFlow?: number; pOcclusion?: number; serverLabel?: string
  pattern?: string; createdAt: string; updatedAt: string; occurrences: number; assignedNurseId?: number
  assignedNurseName?: string; escalationLevel: number; ackedAt?: string; ackedByName?: string; snoozedUntil?: string
}
export interface BedView {
  bedId: number; label: string; room: string; position: number; patient?: PatientView; pole?: PoleView
  infusions: InfusionView[]; color: Color; statusText: string; openAlerts: AlertView[]
}
export interface Counts { total: number; normal: number; warning: number; emergency: number; offline: number; empty: number; occupancyPct: number }
export interface Overview {
  wardId: string; wardName: string; counts: Counts; beds: BedView[]; openAlerts: AlertView[]
  mqttConnected: boolean; serverTime: string
}
export interface SamplePoint { ts: string; weightG?: number; flowMlh?: number; remainingMl?: number; label?: string; pFreeFlow?: number; pOcclusion?: number }
export interface RecordView { id: number; ts: string; kind: string; detail?: string; nurseName?: string }
export interface NurseView { id: number; employeeNo?: string; name: string; role: 'HEAD' | 'NURSE'; onDuty: boolean }
export interface Workload { nurseId: number; name: string; role: string; patients: number; urgent: number; within30: number; normal: number; openAlerts: number; upcoming: string[] }
export interface User { id: number; name: string; role: 'HEAD' | 'NURSE'; wardId: string; employeeNo: string }
