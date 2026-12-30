import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { Client } from '@stomp/stompjs'
import { createServer } from 'vite'

// 실제 Spring과 WebSocket에 연결하지 않고 대시보드 모듈과 저장소를 함께 실행한다.
const saved = new Map()
const persistent = new Map([['infu-auth','old']])
const storage = values => ({
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: key => values.delete(key),
})
Object.defineProperty(globalThis, 'localStorage', { value: storage(persistent), configurable: true })
Object.defineProperty(globalThis, 'sessionStorage', { value: storage(saved), configurable: true })
globalThis.window = { localStorage, sessionStorage }
globalThis.location = { protocol: 'https:', host: 'ward.test' }
globalThis.document = new EventTarget()
const createModules = demo => createServer({
  optimizeDeps: { noDiscovery: true, include: [] },
  configFile: false, envFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify(demo ? '1' : '0') },
})
const server = await createModules(false)
after(() => server.close())
const { useAuth, useWard } = await server.ssrLoadModule('/src/store.ts')
const { connectLive, disconnectLive, refresh } = await server.ssrLoadModule('/src/live.ts')
const user = { id: 42, wardId: '3A' }
const overview = { wardId: '3A', beds: [], openAlerts: [{ id: 7, severity: 'INFO', status: 'OPEN' }] }

test('이전 영구 로그인을 지우고 현재 탭의 세션 저장소에만 로그인한다', () => {
  assert.equal(persistent.has('infu-auth'), false)
  useAuth.getState().login('tab-session', user)
  assert.equal(JSON.parse(saved.get('infu-auth')).state.token,'tab-session')
  assert.equal(persistent.has('infu-auth'), false)
  useAuth.getState().logout()
  assert.equal(JSON.parse(saved.get('infu-auth')).state.token,undefined)
})

test('계정 전환 시 병동·알림을 비우고 이전 요청의 응답과 401을 무시한다', async t => {
  useAuth.getState().login('first', user)
  useWard.getState().setOverview(overview)
  useWard.getState().setMuted(123)
  let complete
  t.mock.method(globalThis, 'fetch', () => new Promise(resolve => { complete = resolve }))
  for (const status of [200, 401]) {
    const stale = refresh()
    useAuth.getState().logout()
    assert.equal(useWard.getState().overview, undefined)
    assert.deepEqual(useWard.getState().alerts, [])
    assert.equal(useWard.getState().mutedUntil, 0)
    useAuth.getState().login('next', { id: 15, wardId: '3B' })
    complete(Response.json(overview, { status }))
    await assert.rejects(stale, { name: 'AbortError' })
    assert.equal(useAuth.getState().token, 'next')
    assert.equal(useWard.getState().overview, undefined)
  }
})

test('WebSocket 연결 중에도 권한을 확인하고 만료 후 지연된 알림을 버린다', async t => {
  let socket, poll, now = 0, expired = false
  const callbacks = {}
  t.mock.method(Client.prototype, 'activate', function () { socket = this })
  t.mock.method(Client.prototype, 'subscribe', (url, callback) => { callbacks[url] = callback })
  t.mock.method(Date, 'now', () => now)
  t.mock.method(globalThis, 'setInterval', fn => { poll = fn })
  t.mock.method(globalThis, 'fetch', async () => Response.json(overview, {status: expired ? 401 : 200}))
  useAuth.getState().login('nurse', user)
  connectLive()
  t.after(disconnectLive)
  socket.onConnect()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(useWard.getState().mode, 'ws')
  assert.equal(useWard.getState().live, true)
  assert.equal(useWard.getState().alerts.length, 1)
  expired = true
  now += 15000
  await poll()
  assert.equal(useAuth.getState().token, undefined)
  assert.equal(useWard.getState().live, false)
  callbacks['/topic/alerts/3A']({body: JSON.stringify({ alert: overview.openAlerts[0] })})
  assert.deepEqual(useWard.getState().alerts, [])
})


test('데모에서는 실제 서버 없이 조회하고 로그아웃 뒤 시뮬레이션 결과를 표시하지 않는다', async t => {
  const demo = await createModules(true)
  t.after(() => demo.close())
  const { useWard, useAuth } = await demo.ssrLoadModule('/src/store.ts')
  const live = await demo.ssrLoadModule('/src/live.ts')
  const request = t.mock.method(globalThis, 'fetch', () => assert.fail('데모에서 외부 요청 발생'))
  let tick
  t.mock.method(globalThis, 'setInterval', fn => { tick = fn })
  useAuth.getState().login('demo.1', { ...user, id: 1 })
  live.connectLive()
  await live.refresh()
  assert.equal(useWard.getState().overview.wardId, '3A')
  useAuth.getState().logout()
  live.disconnectLive()
  tick()
  assert.equal(useWard.getState().overview, undefined)
  assert.deepEqual(useWard.getState().alerts, [])
  assert.equal(request.mock.callCount(), 0)
})
