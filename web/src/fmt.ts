import type { Color } from './types'

export const COLOR: Record<Color, { ring: string; bg: string; text: string; bar: string; dot: string; label: string }> = {
  GREEN: { ring: 'border-emerald-300', bg: 'bg-emerald-50', text: 'text-emerald-700', bar: 'bg-emerald-500', dot: 'bg-emerald-500', label: '정상' },
  ORANGE: { ring: 'border-amber-300', bg: 'bg-amber-50', text: 'text-amber-700', bar: 'bg-amber-500', dot: 'bg-amber-500', label: '주의' },
  RED: { ring: 'border-red-400', bg: 'bg-red-50', text: 'text-red-700', bar: 'bg-red-500', dot: 'bg-red-500', label: '응급' },
  GRAY: { ring: 'border-slate-300', bg: 'bg-slate-50', text: 'text-slate-500', bar: 'bg-slate-400', dot: 'bg-slate-400', label: '오프라인' },
  EMPTY: { ring: 'border-slate-200', bg: 'bg-white', text: 'text-slate-400', bar: 'bg-slate-200', dot: 'bg-slate-300', label: '빈 침상' },
}

export function eta(iso?: string) {
  if (!iso) return '—'
  const m = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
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

export const PHASE: Record<string, string> = { IDLE: '백 없음', SETTLING: '안정화 중', CALIB: '기준 유속 측정 중', MONITOR: 'AI 감시 중' }
export const STATUS: Record<string, string> = { PRESCRIBED: '처방됨', RUNNING: '투여 중', PAUSED: '일시중지', COMPLETED: '완료', STOPPED: '중단' }
export const LABEL: Record<string, string> = { NORMAL: '정상', FREE_FLOW: '급속 의심', OCCLUSION: '폐색 의심' }
export const RECORD: Record<string, string> = {
  PRESCRIBED: '처방', STARTED: '투여 시작', PAUSED: '일시중지', RESUMED: '재개', STOPPED: '중단', COMPLETED: '완료',
  RATE_CHANGED: '속도 변경', BAG_CHANGED: '백 교체', BAG_REMOVED: '백 분리', MONITOR: 'AI 감시 시작', ALERT: '알림', ACK: '알림 확인',
  HOURLY: '시간별 투여량', NOTE: '메모', SITE_CHECK: '주사부위 확인', FIVE_R: '5R 확인', SIDE_EFFECT: '부작용', RECOVERED: '정상 회복',
}
