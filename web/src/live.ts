import { Client } from '@stomp/stompjs'
import { clearWard, useAuth, useWard } from './store'
import { api, DEMO, loadDemo } from './api'
import type { AlertView, BedView, Overview } from './types'
import { alarm } from './sound'

let stop: (() => void) | undefined
let generation = 0

export async function refresh() {
  const auth = useAuth.getState()
  if (!auth.token || !auth.user) return
  const initial = useWard.getState()
  const epoch = generation
  const overview = await api<Overview>('/ward/overview', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
  if (epoch !== generation || useAuth.getState() !== auth) return
  if (overview.wardId !== auth.user.wardId) {
    auth.logout()
    throw new Error('병동이 변경되었습니다. 다시 로그인해 주세요.')
  }
  // 조회 도중 실시간으로 갱신된 데이터는 이전 스냅샷으로 덮어쓰지 않는다.
  const latest = useWard.getState()
  if (latest.overview && (latest.overview !== initial.overview || latest.alerts !== initial.alerts)) return
  latest.setOverview(overview)
}

export function connectLive() {
  if (stop) disconnectLive()
  const auth = useAuth.getState()
  const { token, user } = auth
  if (!token || !user) return
  const epoch = generation
  const current = () => generation === epoch && useAuth.getState() === auth
  if (DEMO) {
    useWard.getState().setLive(true)
    refresh().catch(() => undefined)
    let stopDemo: (() => void) | undefined
    let cancelled = false
    void loadDemo().then((demo) => {
      if (cancelled || !current()) return
      stopDemo = demo.startDemo({
        bed: (b) => { if (current()) useWard.getState().upsertBed(b) },
        alert: (a, ev) => {
          if (!current()) return
          useWard.getState().upsertAlert(a)
          // 실제 연결과 같다: 새 알림 · 반복 발생 · 미확인 승격(재알림) 때 소리가 난다
          if (a.status === 'OPEN' && (ev === 'created' || ev === 'repeat' || ev === 'escalated')) alarm(a)
        },
        sync: (o, change) => { if (current()) useWard.getState().resync(o, change) },
      })
    })
    stop = () => { cancelled = true; stopDemo?.() }
    return
  }

  // STOMP 하트비트만으로는 토큰 만료·소속 변경·이벤트 누락을 확인할 수 없다.
  // 연결 중에도 15초마다 서버와 대조하고, 연결이 끊기면 3초마다 조회한다.
  let wsUp = false
  let syncing = false
  let nextCheck = 0
  async function poll() {
    if (!current() || syncing || (wsUp && Date.now() < nextCheck)) return
    syncing = true
    const started = Date.now()
    const before = new Set(useWard.getState().alerts.map((a) => a.id))
    try {
      await refresh()
      if (!current()) return
      const st = useWard.getState()
      st.setLive(true); st.setMode(wsUp ? 'ws' : 'poll')
      nextCheck = started + 15000
      if (!wsUp) st.alerts.filter((a) => a.status === 'OPEN' && !before.has(a.id)).forEach((a) => alarm(a))
    } catch {
      if (current()) useWard.getState().setLive(false)
    } finally {
      syncing = false
    }
  }
  const recheck = () => { nextCheck = 0; void poll() }
  const visible = () => { if (!document.hidden) recheck() }
  const down = () => {
    if (!current()) return
    wsUp = false
    useWard.getState().setLive(false)
  }
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  const client = new Client({
    brokerURL: `${proto}://${location.host}/ws`,
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 3000, heartbeatIncoming: 10000, heartbeatOutgoing: 10000,
    onConnect: () => {
      if (!current()) return
      wsUp = true
      client.subscribe(`/topic/ward/${user.wardId}`, (m) => {
        if (!current()) return
        const d = JSON.parse(m.body) as { type: string; bed: BedView }
        if (d.type === 'bed') useWard.getState().upsertBed(d.bed)
      })
      client.subscribe(`/topic/alerts/${user.wardId}`, (m) => {
        if (!current()) return
        const d = JSON.parse(m.body) as { type: string; alert: AlertView }
        const isNew = !useWard.getState().alerts.some((a) => a.id === d.alert.id)
        useWard.getState().upsertAlert(d.alert)
        if (d.alert.status === 'OPEN' && (isNew || d.type === 'renotify' || d.type === 'escalated' || d.type === 'repeat')) alarm(d.alert)
      })
      recheck()
    },
    onWebSocketClose: down,
    onStompError: down,
  })
  const poller = setInterval(poll, 3000)
  document.addEventListener('visibilitychange', visible)
  stop = () => {
    clearInterval(poller)
    document.removeEventListener('visibilitychange', visible)
    void client.deactivate()
  }
  void poll()
  client.activate()
}

export function disconnectLive() {
  generation++
  stop?.()
  stop = undefined
  clearWard()
}
