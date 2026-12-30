import type { AlertView, Color, InfusionView } from './types'

export const COLOR: Record<Color, { ring: string; bg: string; text: string; bar: string; dot: string; label: string }> = {
  GREEN: { ring: 'border-ok/40', bg: 'bg-ok-soft', text: 'text-ok', bar: 'bg-ok', dot: 'bg-ok', label: '정상' },
  ORANGE: { ring: 'border-warn/40', bg: 'bg-warn-soft', text: 'text-warn', bar: 'bg-warn', dot: 'bg-warn', label: '주의' },
  RED: { ring: 'border-danger/40', bg: 'bg-danger-soft', text: 'text-danger', bar: 'bg-danger', dot: 'bg-danger', label: '응급' },
  GRAY: { ring: 'border-line', bg: 'bg-canvas', text: 'text-sub', bar: 'bg-off', dot: 'bg-off', label: '오프라인' },
  EMPTY: { ring: 'border-line', bg: 'bg-white', text: 'text-sub', bar: 'bg-line', dot: 'bg-off', label: '빈 침상' },
}

// 서버는 미측정 잔량을 null mL, -1%로 보낸다. 실제 0 mL와 구분한다.
export function hasReading(i: InfusionView): i is InfusionView & { remainingMl: number } {
  return i.status === 'RUNNING' && i.phase === 'MONITOR' &&
    i.remainingMl != null && Number.isFinite(i.remainingMl) && i.remainingMl >= 0 &&
    Number.isFinite(i.remainingPct) && i.remainingPct >= 0 && i.remainingPct <= 100
}

/** 유효한 측정 중 종료 예상 시각이 가장 가까운 투여. 10분 안쪽은 초까지 보인다. */
export function eta(...infusions: InfusionView[]) {
  const now = Date.now()
  let soonest = Infinity
  for (const i of infusions) {
    if (!hasReading(i) || !i.etaAt || i.remainingMl <= 0 || (i.flowMlh ?? 0) <= 0) continue
    if (i.fsm !== 'MONITOR' || (i.label && i.label !== 'NORMAL')) continue
    const time = Date.parse(i.etaAt)
    if (time > now && time < soonest) soonest = time
  }
  if (soonest === Infinity) return '—'
  const m = Math.round((soonest - now) / 60000)
  const sec = Math.round((soonest - now) / 1000)
  if (sec <= 0) return '곧 종료'
  if (sec < 600) return `${Math.floor(sec / 60)}분 ${String(sec % 60).padStart(2, '0')}초 후`
  if (m < 60) return `${m}분 후`
  return `${Math.floor(m / 60)}시간 ${m % 60}분 후`
}
export const clock = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : '—')
export function ago(iso?: string) {
  if (!iso) return ''
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return `${Math.max(s, 0)}초 전`
  if (s < 3600) return `${Math.floor(s / 60)}분 전`
  return `${Math.floor(s / 3600)}시간 전`
}
/** 경과 시간: 0:42 · 12:05 · 1:02:10 (알림이 뜬 뒤 흐른 시간처럼 초 단위로 읽어야 하는 값) */
export function elapsed(iso: string | undefined, now = Date.now()) {
  if (!iso) return ''
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000))
  const mm = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`
}
/** 걸린 시간: 32초 · 2분 5초 · 1시간 3분 */
export function took(fromIso?: string, toIso?: string) {
  if (!fromIso || !toIso) return ''
  const s = Math.max(0, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 1000))
  if (s < 60) return `${s}초`
  if (s < 3600) return s % 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${Math.floor(s / 60)}분`
  return `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`
}
export const age = (birth?: string) => (birth ? Math.floor((Date.now() - new Date(birth).getTime()) / 3.15576e10) : undefined)

export const PHASE: Record<string, string> = { IDLE: '수액백 미감지', SETTLING: '안정화 중', CALIB: '기준 유속 측정 중', MONITOR: 'AI 감시 중' }
export const STATUS: Record<string, string> = { PRESCRIBED: '처방됨', RUNNING: '투여 중', PAUSED: '일시중지', COMPLETED: '완료', STOPPED: '중단' }
export function infusionState(i: InfusionView) {
  if (i.status !== 'RUNNING') return STATUS[i.status]
  if (i.phase !== 'MONITOR') return PHASE[i.phase ?? ''] ?? '대기'
  return hasReading(i) ? PHASE.MONITOR : '측정값 없음'
}
export const LABEL: Record<string, string> = { NORMAL: '정상', FREE_FLOW: '급속 의심', OCCLUSION: '폐색 의심' }
/** 알림 종류의 짧은 이름 — 침상 카드의 알림 줄에 쓴다. 서버 WardService.topText 의 말을 따르되 '소진'만 풀어 쓴다. */
export const ALERT_SHORT: Record<string, string> = {
  FREE_FLOW: '급속 의심', OCCLUSION: '폐색 의심', BACKFLOW: '역류·외력 의심', POLE_FALL: '폴대 전도 의심', EMPTY: '수액 소진',
  NURSE_CALL: '환자 호출', LOW: '잔량 부족', CHANGE_SOON: '교체 준비', RATE_DEVIATION: '속도 불일치',
  DEVICE_OFFLINE: '연결 끊김', BATTERY_LOW: '배터리 부족', SENSOR_FAULT: '센서 이상',
}
/** 한 알림의 사유를 짧게. 모르는 종류는 문구의 첫 마디를 쓴다. */
export const alertReason = (a: Pick<AlertView, 'type' | 'message'>) => ALERT_SHORT[a.type] ?? a.message.split(/ — | · /)[0]
/** 폴대 AI 의 판정 단계 (장치가 보내는 값 그대로는 화면에 내지 않는다) */
export const FSM: Record<string, string> = { MONITOR: '감시 중', SUSPECT: '확인 중', ALARM: '경보 중', RECOVER: '회복 확인 중' }
/** 처방 대비 측정 유속을 말로: "처방보다 61% 느림" · "처방보다 180% 빠름 (2.8배)" · "처방과 같음" */
export function versusRx(flowMlh: number, rxMlh: number) {
  const ratio = flowMlh / rxMlh
  const pct = Math.round(Math.abs(ratio - 1) * 100)
  if (pct < 1) return '처방과 같음'
  if (ratio < 1) return flowMlh < 1 ? '흐름 멈춤' : `처방보다 ${pct}% 느림`
  return `처방보다 ${pct}% 빠름${ratio >= 1.5 ? ` (${ratio.toFixed(1)}배)` : ''}`
}
export const RECORD: Record<string, string> = {
  PRESCRIBED: '처방', STARTED: '투여 시작', PAUSED: '일시중지', RESUMED: '재개', STOPPED: '중단', COMPLETED: '완료',
  RATE_CHANGED: '속도 변경', BAG_CHANGED: '백 교체', BAG_REMOVED: '수액백 미감지', MONITOR: 'AI 감시 시작', ALERT: '알림', ACK: '알림 확인',
  HOURLY: '시간별 투여량', NOTE: '메모', SITE_CHECK: '주사부위 확인', FIVE_R: '5R 확인', SIDE_EFFECT: '부작용', RECOVERED: '정상 회복',
}
