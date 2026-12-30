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
  if (percentage(b) === 0) return '소진'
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

type Alert = { bed:Bed, kind:'pending'|'acked'|'danger'|'warn'|'offline' }

// 체험용 표시 순서. 기본 침상 배열은 바꾸지 않고, 같은 종류의 미확인 호출은 오래된 순으로 둔다.
export function findAlerts(beds:Bed[], history=false):Alert[] {
  const items:Alert[] = []
  for (const bed of beds) {
    if (bed.call?.status === 'OPEN') items.push({kind:'pending',bed})
    if (history) {
      if (bed.call?.status === 'ACKED') items.push({kind:'acked',bed})
    } else {
      const status = tone(bed)
      if (status === 'danger' || status === 'warn') items.push({bed,kind:status})
      if (bed.status === 'OFFLINE') items.push({bed,kind:'offline'})
    }
  }
  const priority = {danger:0,pending:1,offline:2,warn:3,acked:4}
  const sortTime = ({bed,kind}:Alert) => {
    if (kind === 'pending') return bed.call?.createdAt ?? 0
    if (kind === 'acked') return -(bed.call?.ackedAt ?? 0)
    return bed.etaAt ?? 0
  }
  return items.sort((a,b)=>priority[a.kind]-priority[b.kind] || sortTime(a)-sortTime(b) ||
    a.bed.id.localeCompare(b.bed.id))
}

// 같은 침상에 호출과 잔량 경고가 함께 있어도 우선 확인 목록에는 한 번만 표시한다.
export function priorityBeds(alerts:Alert[]) {
  return [...new Map(alerts.map(a=>[a.bed.id, a.bed])).values()]
}

export function waitLabel(createdAt:number, now:number) {
  const minutes = Math.max(0, Math.floor((now-createdAt)/60000))
  if (!minutes) return '방금'
  if (minutes<60) return minutes+'분 대기'
  return Math.floor(minutes/60)+'시간 '+minutes%60+'분 대기'
}

/** 알림을 훑을 때는 현재 시각과 종료 예정 시각을 뺄 필요가 없도록 남은 시간을 보여 준다. */
export function remainingTime(b:Bed, now:number) {
  if (eta(b,now)==='—' || !b.etaAt) return null
  const ms = b.etaAt - now
  if (ms<60_000) return '1분 이내'
  const minutes = Math.ceil(ms/60_000)
  const hours = Math.floor(minutes/60)
  return [hours ? hours+'시간' : '', minutes%60 ? minutes%60+'분' : ''].filter(Boolean).join(' ')
}
