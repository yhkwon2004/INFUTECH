import type { Color, InfusionView } from './types'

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

/** 유효한 측정 중 종료 예상 시각이 가장 가까운 투여. */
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
  if (m <= 0) return '곧 종료'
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
export const age = (birth?: string) => (birth ? Math.floor((Date.now() - new Date(birth).getTime()) / 3.15576e10) : undefined)

export const PHASE: Record<string, string> = { IDLE: '수액백 미감지', SETTLING: '안정화 중', CALIB: '기준 유속 측정 중', MONITOR: 'AI 감시 중' }
export const STATUS: Record<string, string> = { PRESCRIBED: '처방됨', RUNNING: '투여 중', PAUSED: '일시중지', COMPLETED: '완료', STOPPED: '중단' }
export function infusionState(i: InfusionView) {
  if (i.status !== 'RUNNING') return STATUS[i.status]
  if (i.phase !== 'MONITOR') return PHASE[i.phase ?? ''] ?? '대기'
  return hasReading(i) ? PHASE.MONITOR : '측정값 없음'
}
export const LABEL: Record<string, string> = { NORMAL: '정상', FREE_FLOW: '급속 의심', OCCLUSION: '폐색 의심' }
export const RECORD: Record<string, string> = {
  PRESCRIBED: '처방', STARTED: '투여 시작', PAUSED: '일시중지', RESUMED: '재개', STOPPED: '중단', COMPLETED: '완료',
  RATE_CHANGED: '속도 변경', BAG_CHANGED: '백 교체', BAG_REMOVED: '수액백 미감지', MONITOR: 'AI 감시 시작', ALERT: '알림', ACK: '알림 확인',
  HOURLY: '시간별 투여량', NOTE: '메모', SITE_CHECK: '주사부위 확인', FIVE_R: '5R 확인', SIDE_EFFECT: '부작용', RECOVERED: '정상 회복',
}
