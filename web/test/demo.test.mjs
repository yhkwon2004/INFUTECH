import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

// 데모 병동(web/src/demo/server.ts): 시연 패널에서 낸 상황마다 설계대로 알림이 뜨고 풀리는지 본다.
// 화면 없이 모듈만 불러 시간과 0.25초 주기를 손으로 돌린다.
const store = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }, configurable: true,
})

const T0 = Date.UTC(2026, 11, 30, 3, 0, 0)

/** 새 데모 병동 하나. 자동 재생은 꺼 둔다(auto: true 로 켠다). */
async function ward(t, { env = 'ward', auto = false, speed = 10 } = {}) {
  store.clear(); store.set('infu-demo-env', env)
  const vite = await createServer({
    optimizeDeps: { noDiscovery: true, include: [] },
    configFile: false, envFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  })
  t.after(() => vite.close())
  let now = T0, loop
  t.mock.method(Date, 'now', () => now)
  const m = await vite.ssrLoadModule('/src/demo/server.ts')
  t.mock.method(globalThis, 'setInterval', (fn) => { loop = fn; return 0 })
  const events = []
  // 받은 알림을 복사하지 않고 그대로 둔다 — 엔진이 나중에 상태를 바꿔도 이미 내보낸 값은 달라지면 안 된다
  m.startDemo({ bed: () => undefined, alert: (a, ev) => events.push({ t: (now - T0) / 1000, ev, type: a.type, alert: a }) })
  m.demoControl.setAuto(auto); m.demoControl.setSpeed(speed)
  const token = m.demoApi('POST', '/auth/login', { employeeNo: 'N1001', password: 'infu1234' }).token
  const api = (method, path, body) => m.demoApi(method, path, body, token)
  return {
    m, events, api, control: m.demoControl,
    get t() { return (now - T0) / 1000 },
    /** 벽시계 s초 진행. until 이 참이 되면 멈춘다. */
    run(s, until) { for (let k = 0; k < s * 4; k++) { now += 250; loop(); if (until?.()) return true } return false },
    bed: (label) => api('GET', '/ward/overview').beds.find((b) => b.label === label),
    open: (type) => api('GET', '/alerts').find((a) => a.type === type),
    first: (type, ev = 'created') => events.find((e) => e.type === type && e.ev === ev),
    count: (type, ev) => events.filter((e) => e.type === type && e.ev === ev).length,
  }
}

test('병동 환경 4종: 환자 · 수액 수가 설계대로이고 처음에는 열린 알림이 없다', async (t) => {
  const w = await ward(t)
  for (const [key, patients, infusions] of [['ward', 4, 5], ['peds', 3, 4], ['er', 3, 4], ['icu', 2, 7]]) {
    w.control.setEnv(key)
    const o = w.api('GET', '/ward/overview')
    assert.equal(o.counts.total, patients, key)
    assert.equal(o.beds.flatMap((b) => b.infusions).length, infusions, key)
    assert.equal(o.openAlerts.length, 0, key)
    assert.ok(o.beds.filter((b) => b.patient).every((b) => b.color === 'GREEN' || b.color === 'ORANGE'), `${key}: 측정 중인 침상`)
  }
})

for (const [kind, type, severity] of [
  ['fast_flow', 'FREE_FLOW', 'EMERGENCY'], ['occlusion', 'OCCLUSION', 'EMERGENCY'], ['line_pull', 'BACKFLOW', 'EMERGENCY'],
  ['slow_flow', 'RATE_DEVIATION', 'WARNING'], ['sensor_error', 'SENSOR_FAULT', 'WARNING'],
]) {
  test(`상황 '${kind}': 누른 뒤 10초 안에 ${type} 알림이 뜨고, 구간이 끝나면 저절로 해제된다`, async (t) => {
    const w = await ward(t)
    assert.match(w.control.trigger(kind, '301A-1'), /^301A-1 CH1 /)
    assert.ok(w.run(10, () => w.first(type)), `${type} 알림이 뜨지 않음`)
    const a = w.first(type).alert
    assert.deepEqual([a.severity, a.status, a.bedLabel, a.channel], [severity, 'OPEN', '301A-1', 1])
    const bed = w.bed('301A-1')
    assert.equal(bed.color, severity === 'EMERGENCY' ? 'RED' : 'ORANGE')
    assert.equal(bed.openAlerts.length, 1)
    assert.ok(w.run(120, () => w.first(type, 'resolved')), `${type} 알림이 해제되지 않음`)
    assert.equal(w.open(type), undefined)
    assert.equal(w.bed('301A-1').infusions[0].fsm, 'MONITOR')
  })
}

test("상황 '흔들림': 알림 없이 보정 표시만 한다", async (t) => {
  const w = await ward(t)
  w.control.trigger('sway', '301A-3')
  let shown = false
  w.run(60, () => { shown ||= w.bed('301A-3').statusText === '흔들림 감지 · 보정 중'; return false })
  assert.ok(shown, '보정 표시가 보이지 않음')
  assert.equal(w.events.length, 0)
})

test("상황 '잔량 부족': 잔량 부족 · 교체 임박 · 소진을 알리고, 새 백으로 바뀌면 모두 해제된다", async (t) => {
  const w = await ward(t)
  w.control.trigger('low_volume', '301A-1')
  assert.ok(w.run(240, () => w.first('EMPTY')), '소진 알림이 뜨지 않음')
  const created = w.events.filter((e) => e.ev === 'created').map((e) => e.type)
  assert.deepEqual([...created].sort(), ['CHANGE_SOON', 'EMPTY', 'LOW'])
  assert.equal(created.at(-1), 'EMPTY', '소진이 마지막')
  assert.match(w.first('CHANGE_SOON').alert.message, /^곧 투여 종료 — 교체 준비 · CH\d · 약 \d+분 남음$/)
  assert.equal(w.first('EMPTY').alert.severity, 'EMERGENCY')
  // 소진 60초 뒤 새 백으로 교체 → 그 수액의 알림이 모두 닫힌다
  assert.ok(w.run(90, () => ['LOW', 'CHANGE_SOON', 'EMPTY'].every((x) => w.first(x, 'resolved'))), '새 백 교체 뒤에도 알림이 남음')
  assert.equal(w.api('GET', '/alerts').length, 0)
})

test("상황 '환자 호출': 다시 오면 같은 알림의 횟수가 올라가고 다시 알린다, 40초 뒤 닫힌다", async (t) => {
  const w = await ward(t)
  w.control.trigger('call', '301A-2')
  w.control.trigger('call', '301A-2')
  assert.deepEqual(w.events.map((e) => [e.ev, e.type, e.alert.occurrences]), [['created', 'NURSE_CALL', 1], ['repeat', 'NURSE_CALL', 2]])
  assert.equal(w.api('GET', '/alerts').length, 1)
  assert.equal(w.bed('301A-2').color, 'ORANGE')
  w.run(42)
  assert.ok(w.first('NURSE_CALL', 'resolved'))
})

test("상황 '폴대 전도': 응급 알림이 바로 뜨고, 30초 뒤 다시 세우면 해제된다", async (t) => {
  const w = await ward(t)
  assert.match(w.control.trigger('pole_fall', '301A-3'), /^301A-3 폴대 전도/)
  const a = w.first('POLE_FALL').alert
  assert.deepEqual([a.severity, a.bedLabel, a.infusionId, a.poleId], ['EMERGENCY', '301A-3', undefined, 'IVP-3A-03'])
  let bed = w.bed('301A-3')
  assert.deepEqual([bed.color, bed.statusText], ['RED', '폴대 전도 의심'])
  // 넘어져 있는 동안 같은 폴대에는 다른 장치 상황을 낼 수 없다
  assert.match(w.control.trigger('offline', '301A-3'), /없습니다/)
  w.run(31)
  assert.ok(w.first('POLE_FALL', 'resolved'))
  bed = w.bed('301A-3')
  assert.deepEqual([bed.color, bed.openAlerts.length], ['GREEN', 0])
})

test("상황 '연결 끊김': 침상이 회색 오프라인이 되고 측정값이 사라진다, 30초 무수신 뒤 알림, 다시 붙으면 해제", async (t) => {
  const w = await ward(t)
  const before = w.bed('301A-4').infusions[0].remainingMl
  w.control.trigger('offline', '301A-4')
  let bed = w.bed('301A-4')
  assert.deepEqual([bed.pole.online, bed.color, bed.statusText], [false, 'GRAY', '오프라인'])
  assert.deepEqual([bed.infusions[0].remainingMl, bed.infusions[0].remainingPct, bed.infusions[0].flowMlh, bed.infusions[0].color], [undefined, -1, undefined, 'GRAY'])
  assert.equal(w.events.length, 0, '끊긴 직후에는 아직 알림이 없다')
  assert.ok(w.run(5, () => w.first('DEVICE_OFFLINE')), '오프라인 알림이 뜨지 않음')      // 데이터 30초 = 10배속에서 3초
  assert.ok(w.first('DEVICE_OFFLINE').t >= 3)
  assert.match(w.first('DEVICE_OFFLINE').alert.message, /^폴대 연결 끊김 — 감시 중단 · 마지막 수신 3\d초 전$/)
  assert.equal(w.first('DEVICE_OFFLINE').alert.severity, 'WARNING')
  assert.equal(w.bed('301A-4').color, 'GRAY', '주의 알림이 있어도 끊긴 침상은 회색')
  assert.equal(w.api('GET', '/poles').find((x) => x.pole.id === 'IVP-3A-04').pole.online, false)
  w.run(31)
  assert.ok(w.first('DEVICE_OFFLINE', 'resolved'))
  bed = w.bed('301A-4')
  assert.deepEqual([bed.pole.online, bed.color], [true, 'GREEN'])
  // 끊긴 동안에는 측정이 없었으므로 잔량이 그 사이에 줄지 않았다
  assert.ok(before - bed.infusions[0].remainingMl < 1, `끊긴 동안 ${before} → ${bed.infusions[0].remainingMl} mL`)
})

test("상황 '배터리 부족': 12 %로 떨어지면 알림, 30초 뒤 충전기를 꽂으면 해제된다", async (t) => {
  const w = await ward(t)
  w.control.trigger('battery', '301A-2')
  w.run(1)
  const a = w.first('BATTERY_LOW').alert
  assert.deepEqual([a.severity, a.message, a.bedLabel], ['WARNING', '폴대 배터리 부족 · 12%', '301A-2'])
  assert.deepEqual([w.bed('301A-2').pole.batteryPct, w.bed('301A-2').pole.usbPower], [12, false])
  w.run(31)
  assert.ok(w.first('BATTERY_LOW', 'resolved'))
  assert.deepEqual([w.bed('301A-2').pole.batteryPct, w.bed('301A-2').pole.usbPower], [20, true])
  assert.equal(w.count('BATTERY_LOW', 'created'), 1, '충전 뒤 다시 알리지 않는다')
})

test('확인하지 않은 응급 알림은 2분 뒤 승격되고 5분마다 다시 알린다 (데이터 시각), 확인하면 멈춘다', async (t) => {
  const w = await ward(t)                                      // 10배속: 2분 = 12초, 5분 = 30초
  w.control.trigger('low_volume', '301A-1')
  assert.ok(w.run(30, () => w.first('EMPTY')))
  const t0 = w.t, id = w.first('EMPTY').alert.id
  const levels = () => w.events.filter((e) => e.ev === 'escalated').map((e) => [e.type, e.alert.escalationLevel, e.t - t0])
  w.run(11.5)
  assert.deepEqual(levels(), [], '2분이 되기 전에는 승격하지 않는다')
  w.run(1)
  assert.deepEqual(levels(), [['EMPTY', 1, 12]])
  w.run(30)
  assert.deepEqual(levels(), [['EMPTY', 1, 12], ['EMPTY', 2, 42]])
  assert.equal(w.api('POST', `/alerts/${id}/ack`).status, 'ACKED')
  w.run(40)
  assert.equal(levels().length, 2, '확인한 알림은 더 승격하지 않는다')
  // 주의 알림(잔량 부족 · 교체 준비 · 호출)은 승격하지 않는다
  assert.ok(w.events.filter((e) => e.ev === 'escalated').every((e) => e.type === 'EMPTY'))
})

test('배속이 높아도 승격까지 벽시계로 10초, 재알림까지 30초는 기다린다', async (t) => {
  const w = await ward(t, { speed: 30 })                       // 30배속: 데이터 2분 = 4초
  w.control.trigger('pole_fall', '301A-3')
  w.run(9.5)
  assert.equal(w.count('POLE_FALL', 'escalated'), 0)
  w.run(1)
  assert.equal(w.count('POLE_FALL', 'escalated'), 1)
  w.run(19)                                                    // 전도는 30초 뒤 해제 — 그때까지 재알림은 없다
  assert.equal(w.count('POLE_FALL', 'escalated'), 1)
})

test('2분 안에 확인한 응급 알림은 승격하지 않고, 화면으로 나가는 알림에는 내부 값이 섞이지 않는다', async (t) => {
  const w = await ward(t)
  w.control.trigger('pole_fall', '301A-1')
  const a = w.first('POLE_FALL').alert
  assert.equal('notifyAt' in w.open('POLE_FALL'), false)
  assert.equal('notifyAt' in a, false)
  w.run(5)
  w.api('POST', `/alerts/${a.id}/ack`)
  assert.equal(a.status, 'OPEN', '이미 내보낸 알림 값은 확인 뒤에도 그대로')
  assert.deepEqual(w.events.at(-1).alert.status, 'ACKED')
  w.run(40)
  assert.equal(w.count('POLE_FALL', 'escalated'), 0)
  assert.equal(w.first('POLE_FALL', 'resolved').alert.status, 'RESOLVED')
})

test('환경을 바꾸거나 처음부터 다시 하면 진행 중이던 장치 상황과 알림이 모두 사라진다', async (t) => {
  const w = await ward(t)
  for (const [kind, bed] of [['pole_fall', '301A-1'], ['offline', '301A-2'], ['battery', '301A-3']]) w.control.trigger(kind, bed)
  w.run(5)
  assert.equal(w.api('GET', '/alerts').length, 3)
  w.control.restart()
  const o = w.api('GET', '/ward/overview')
  assert.equal(o.openAlerts.length, 0)
  assert.ok(o.beds.filter((b) => b.patient).every((b) => b.pole.online && b.color === 'GREEN'))
  w.run(40)
  assert.equal(w.api('GET', '/alerts').length, 0, '이전 상황의 알림이 뒤늦게 뜨지 않는다')
})

test('환자 바로 보기: 링크 토큰으로는 내 수액만 보이고, 호출하면 병동에 알림이 뜬다', async (t) => {
  const w = await ward(t)
  const { token, path } = w.api('POST', '/patients/1/quick-link')
  assert.equal(path, '/p')
  const me = (method, p) => w.m.demoApi(method, p, undefined, token)
  const st = me('GET', '/me/status')
  assert.deepEqual([st.patient.name, st.infusions.length, st.deviceOnline], ['김*희', 2, true])
  assert.throws(() => me('GET', '/ward/overview'), (e) => e.status === 401)
  me('POST', '/me/call-nurse')
  assert.deepEqual([w.first('NURSE_CALL').alert.bedLabel, w.bed('301A-1').openAlerts.length], ['301A-1', 1])
  assert.deepEqual(me('GET', '/me/alerts').map((n) => [n.type, n.status]), [['NURSE_CALL', 'OPEN']])
  w.control.trigger('offline', '301A-1')
  assert.equal(me('GET', '/me/status').deviceOnline, false)
})

test('투여 중이 아닌 수액은 측정값 없음으로 보낸다', async (t) => {
  const w = await ward(t)
  const id = w.bed('301A-3').infusions[0].id
  w.api('POST', `/infusions/${id}/pause`)
  const i = w.bed('301A-3').infusions[0]
  assert.deepEqual([i.status, i.remainingMl, i.remainingPct, i.flowMlh, i.etaAt, i.color], ['PAUSED', undefined, -1, undefined, undefined, 'GRAY'])
  w.api('POST', `/infusions/${id}/resume`); w.run(2)
  assert.ok(w.bed('301A-3').infusions[0].remainingMl > 0)
})

test('자동 재생: 5분 주기 동안 호출 · 과속 · 막힘 · 라인 당김 · 저속 · 센서 오류가 차례로 난다', async (t) => {
  const w = await ward(t, { auto: true })
  w.run(300)
  const at = (type) => w.first(type)?.t
  const order = ['NURSE_CALL', 'FREE_FLOW', 'OCCLUSION', 'BACKFLOW', 'RATE_DEVIATION', 'SENSOR_FAULT']
  for (const type of order) assert.ok(at(type) != null, `${type} 알림이 한 주기 동안 뜨지 않음`)
  assert.deepEqual([...order].sort((a, b) => at(a) - at(b)), order, '시점표 순서')
  for (const type of ['FREE_FLOW', 'OCCLUSION', 'BACKFLOW']) assert.ok(w.first(type, 'resolved'), `${type} 알림이 주기 안에 해제되지 않음`)
})

// ── 독립 검토에서 나온 결함의 회귀 검사 ─────────────────────────────────
test('확인한 잔량 · 교체 준비 · 소진 · 배터리 알림은 조건이 이어져도 다시 만들지 않고, 조건이 끝나면 함께 닫힌다', async (t) => {
  const w = await ward(t)
  w.control.trigger('low_volume', '301A-1')
  assert.ok(w.run(30, () => w.first('EMPTY')))
  for (const type of ['LOW', 'CHANGE_SOON', 'EMPTY']) w.api('POST', `/alerts/${w.first(type).alert.id}/ack`)
  w.run(10)
  for (const type of ['LOW', 'CHANGE_SOON', 'EMPTY']) assert.equal(w.count(type, 'created'), 1, `${type} 알림을 다시 만들지 않는다`)
  w.run(70)                                                    // 소진 60초 뒤 새 백으로 교체
  assert.deepEqual(w.api('GET', '/alerts?open=false').filter((a) => a.status !== 'RESOLVED').map((a) => [a.type, a.status]), [], '확인만 된 채 남은 알림이 없다')
  w.control.trigger('battery', '301A-2'); w.run(1)
  w.api('POST', `/alerts/${w.first('BATTERY_LOW').alert.id}/ack`)
  w.run(10)
  assert.equal(w.count('BATTERY_LOW', 'created'), 1, '배터리 알림을 다시 만들지 않는다')
})

test('흔들림 뒤 유속 추정이 튀어도, 한참 남은 수액에 교체 준비 알림을 내지 않는다', async (t) => {
  const w = await ward(t, { env: 'er', auto: true })
  const wrong = []
  w.run(300, () => {
    for (const b of w.api('GET', '/ward/overview').beds) for (const a of b.openAlerts.filter((x) => x.type === 'CHANGE_SOON')) {
      const i = b.infusions.find((x) => x.id === a.infusionId)
      if (i?.remainingMl != null && i.rxRateMlh && (i.remainingMl / i.rxRateMlh) * 60 > 25) wrong.push([w.t, b.label, i.remainingMl, a.message])
    }
    return wrong.length > 0
  })
  assert.deepEqual(wrong, [])
})

test('환자 화면에는 장치 알림을 보이지 않고, 폴대가 끊기면 그렇게 알려 준다', async (t) => {
  const w = await ward(t)
  const me = (id) => { const { token } = w.api('POST', `/patients/${id}/quick-link`); return (method, p) => w.m.demoApi(method, p, undefined, token) }
  w.control.trigger('battery', '301A-2'); w.run(1)
  assert.ok(w.first('BATTERY_LOW'))
  assert.deepEqual(me(2)('GET', '/me/alerts'), [])
  w.control.trigger('offline', '301A-3')
  assert.ok(w.run(5, () => w.first('DEVICE_OFFLINE')))
  const st = me(3)('GET', '/me/status')
  assert.deepEqual([st.friendlyText, st.deviceOnline, me(3)('GET', '/me/alerts').length], ['기기 연결이 끊겼어요', false, 0])
  w.control.trigger('occlusion', '301A-1')
  assert.ok(w.run(10, () => w.first('OCCLUSION')))
  assert.deepEqual(me(1)('GET', '/me/alerts').map((n) => n.message), ['수액 흐름에 이상이 감지됐어요'])
  assert.equal(me(1)('GET', '/me/status').friendlyText, '수액 상태를 간호사에게 확인해 주세요')
})

test('장치 상황 도중 폴대를 침상에서 떼어도 알림은 제때 닫힌다', async (t) => {
  const w = await ward(t)
  w.control.trigger('pole_fall', '301A-3')
  w.api('POST', '/poles/IVP-3A-03/bind', {})
  w.run(31)
  assert.equal(w.first('POLE_FALL', 'resolved')?.alert.status, 'RESOLVED')
})

test('알림이 열린 뒤 배속을 올려도 승격까지 벽시계 10초는 기다린다', async (t) => {
  const w = await ward(t, { speed: 1 })
  w.control.trigger('pole_fall', '301A-3')
  w.control.setSpeed(30)
  w.run(9.5)
  assert.equal(w.count('POLE_FALL', 'escalated'), 0)
  w.run(1)
  assert.equal(w.count('POLE_FALL', 'escalated'), 1)
})

test('넘어진 폴대의 수액은 그동안 잔량 표시가 멈춘다', async (t) => {
  const w = await ward(t)
  w.control.trigger('pole_fall', '301A-3')
  const seen = new Set()
  w.run(5, () => { seen.add(w.bed('301A-3').infusions[0].remainingMl); return false })
  assert.equal(seen.size, 1, `잔량이 오르내림: ${[...seen].join(', ')}`)
})

test('침상 상태 글과 수액 색: 배터리 부족은 "배터리 부족", 속도 불일치 알림이 열린 수액은 주황', async (t) => {
  const w = await ward(t)
  w.control.trigger('battery', '301A-2'); w.run(1)
  assert.deepEqual([w.bed('301A-2').color, w.bed('301A-2').statusText], ['ORANGE', '배터리 부족'])
  w.control.trigger('slow_flow', '301A-1')
  assert.ok(w.run(10, () => w.first('RATE_DEVIATION')))
  assert.equal(w.bed('301A-1').infusions[0].color, 'ORANGE')
})
