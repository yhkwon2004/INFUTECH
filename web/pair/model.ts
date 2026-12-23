export type Role = 'nurse' | 'mobile' | 'guardian'
export type Tone = 'ok' | 'warn' | 'danger' | 'off'
export interface Call {
  id: string
  status: 'OPEN' | 'ACKED'
  createdAt: number
  ackedAt: number | null
  count: number
}
export interface Bed {
  id: string
  name: string
  drug: string
  volumeMl: number
  remainingMl: number | null
  flowMlh: number | null
  etaAt: number | null
  status: 'RUNNING' | 'OFFLINE' | 'PAUSED'
  call: Call | null
}
export interface Issued {
  inviteId:string
  bedId: string
  code: string
  expiresAt: number
}
export interface State {
  issued?: Issued
  activeInvites?: string[]
  pairingCode?: string | null
  pairingExpiresAt?: number | null
  role: Role
  beds: Bed[]
  now: number
  revision: number
  sharedUntil: number | null
}
export type Action = {type:'demo'|'unlink'|'leave'} | {type:'link'|'pair',code:string} | {type: 'issue'|'pause'|'resume'|'ack', id: string} | {type: 'share', enabled: boolean} | {type: 'call'|'reset'}
export const label = {ok: '정상', warn: '주의', danger: '위험', off: '미연결'}
export function percentage(b: Bed) {
  if (b.status !== 'RUNNING' || b.remainingMl == null || !Number.isFinite(b.remainingMl) ||
    b.remainingMl < 0 || !Number.isFinite(b.volumeMl) || !(b.volumeMl > 0) || b.remainingMl > b.volumeMl) return null
  return b.remainingMl / b.volumeMl * 100
}
export function tone(b: Bed): Tone {
  const p = percentage(b)
  return p == null ? 'off' : p < 10 ? 'danger' : p < 30 ? 'warn' : 'ok'
}
export function statusText(b: Bed) {
  return b.status === 'PAUSED' ? '일시 중지' : b.status === 'RUNNING' && percentage(b) === null ? '측정 대기' : label[tone(b)]
}
export function percentText(b: Bed) {
  const p = percentage(b)
  if (p === null) return '—'
  if (p > 0 && p < 1) return '<1'
  // 반올림 때문에 경계 아래에서 '위험 10%' 또는 '주의 30%'가 되지 않게 한다.
  const ceiling = p < 10 ? 9 : p < 30 ? 29 : 100
  return String(Math.min(Math.round(p), ceiling))
}
export function amount(ml: number | null) {
  if (ml == null || !Number.isFinite(ml) || ml < 0) return '—'
  return ml > 0 && ml < 1 ? '<1' : Math.round(ml).toLocaleString('ko-KR')
}

const clock = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const precise = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const day = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul', month:'numeric', day:'numeric'})
export const time = (date:number, seconds=false) => (seconds ? precise : clock).format(date)
export function eta(b: Bed, now: number) {
  if (!b.etaAt || !Number.isFinite(b.etaAt) || !(b.etaAt > now) || !percentage(b) ||
      (b.flowMlh != null && (!Number.isFinite(b.flowMlh) || b.flowMlh <= 0))) return '—'
  const date = day.format(b.etaAt)
  const prefix = date === day.format(now) ? '' : date === day.format(now+86400000) ? '내일 ' : date+' '
  return prefix + time(b.etaAt)
}
export function locationText(id: string) {
  const [room, unit] = id.split('-')
  return room+'호 · '+unit+'번 침상'
}
