import { Client } from '@stomp/stompjs'
import { useAuth, useWard } from './store'
import { api, DEMO } from './api'
import { startDemo } from './demo/server'
import type { AlertView, BedView, Overview } from './types'
import { alarm } from './sound'

/**
 * 실시간 갱신: STOMP(WebSocket)가 붙으면 그것으로, 안 붙으면(서버리스 배포 등) 3초 폴링으로 대신한다.
 * 폴링에서도 새 알림이 생기면 알림음을 울린다.
 */
let client: Client | undefined
let poller: ReturnType<typeof setInterval> | undefined
let wsUp = false

export async function refresh() {
  useWard.getState().setOverview(await api<Overview>('/ward/overview'))
}

async function poll() {
  if (wsUp) return
  const before = new Set(useWard.getState().alerts.map((a) => a.id))
  try {
    await refresh()
    const st = useWard.getState()
    st.setLive(true); st.setMode('poll')
    st.alerts.filter((a) => a.status === 'OPEN' && !before.has(a.id)).forEach((a) => alarm(a))
  } catch {
    useWard.getState().setLive(false)
  }
}

export function connectLive() {
  const { token, user } = useAuth.getState()
  if (!token || !user || client) return
  if (DEMO) {
    useWard.getState().setLive(true)
    refresh().catch(() => undefined)
    startDemo({
      bed: (b) => useWard.getState().upsertBed(b),
      alert: (a, ev) => { useWard.getState().upsertAlert(a); if (ev === 'created' && a.status === 'OPEN') alarm(a) },
    })
    return
  }
  poller = setInterval(poll, 3000)
  poll()
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  client = new Client({
    brokerURL: `${proto}://${location.host}/ws`,
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 3000, heartbeatIncoming: 10000, heartbeatOutgoing: 10000,
    onConnect: () => {
      wsUp = true
      useWard.getState().setLive(true); useWard.getState().setMode('ws')
      refresh().catch(() => undefined)
      client!.subscribe(`/topic/ward/${user.wardId}`, (m) => {
        const d = JSON.parse(m.body) as { type: string; bed: BedView }
        if (d.type === 'bed') useWard.getState().upsertBed(d.bed)
      })
      client!.subscribe(`/topic/alerts/${user.wardId}`, (m) => {
        const d = JSON.parse(m.body) as { type: string; alert: AlertView }
        const isNew = !useWard.getState().alerts.some((a) => a.id === d.alert.id)
        useWard.getState().upsertAlert(d.alert)
        if (d.alert.status === 'OPEN' && (isNew || d.type === 'renotify' || d.type === 'escalated' || d.type === 'repeat')) alarm(d.alert)
      })
    },
    onWebSocketClose: () => { wsUp = false },
    onStompError: () => { wsUp = false },
  })
  client.activate()
}

export function disconnectLive() {
  client?.deactivate(); client = undefined
  if (poller) clearInterval(poller)
  poller = undefined; wsUp = false
  useWard.getState().setLive(false)
}
