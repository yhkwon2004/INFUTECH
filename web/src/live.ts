import { Client } from '@stomp/stompjs'
import { useAuth, useWard } from './store'
import { api, DEMO } from './api'
import { startDemo } from './demo/server'
import type { AlertView, BedView, Overview } from './types'
import { alarm } from './sound'

/** STOMP(WebSocket) 실시간 연결. 끊기면 자동 재접속하고, 다시 붙으면 전체 상태를 새로 받는다. */
let client: Client | undefined

export async function refresh() {
  useWard.getState().setOverview(await api<Overview>('/ward/overview'))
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
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  client = new Client({
    brokerURL: `${proto}://${location.host}/ws`,
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 3000, heartbeatIncoming: 10000, heartbeatOutgoing: 10000,
    onConnect: () => {
      useWard.getState().setLive(true)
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
    onWebSocketClose: () => useWard.getState().setLive(false),
    onStompError: () => useWard.getState().setLive(false),
  })
  client.activate()
}

export function disconnectLive() {
  client?.deactivate(); client = undefined
  useWard.getState().setLive(false)
}
