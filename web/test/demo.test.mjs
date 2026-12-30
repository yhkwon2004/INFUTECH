import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

// 데모 병동: 가상 폴대(실제 엣지 코어) → 서버 규칙 → 알림. 발표자가 넣는 원인마다 설계대로 알림이 나는지,
// 아무것도 하지 않을 때는 알림이 나지 않는지 본다. 화면 없이 모듈만 돌린다.
const storage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } }
Object.defineProperty(globalThis, 'localStorage', { value: storage(), configurable: true })
Object.defineProperty(globalThis, 'sessionStorage', { value: storage(), configurable: true })
globalThis.window = { localStorage, sessionStorage }
globalThis.location = { protocol: 'https:', host: 'ward.test', search: '' }

const server = await createServer({
  optimizeDeps: { noDiscovery: true, include: [] },
  configFile: false, envFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null },
})
after(() => server.close())
const load = (name) => server.ssrLoadModule(`/src/demo/${name}.ts`)
const { createWorld, DEMO_SEED, PREROLL_S } = await load('seed')
const { step } = await load('sim')
const { Director } = await load('director')
const alerts = await load('alerts')
const views = await load('views')
const { route, DemoError } = await load('rest')
const { ALERT } = await load('world')

const T0 = Date.UTC(2026, 11, 30, 3, 0, 0)

/** 기본 시드의 병동 + 자동 시연이 꺼진 진행기 */
function ward(patients = 9, seed = DEMO_SEED) {
  const w = createWorld({ patients, seed, now: T0, prerollS: PREROLL_S })
  const d = new Director(w, false, patients)
  const events = []
  const t0 = w.now
  return {
    w, d, events,
    get t() { return (w.now - t0) / 1000 },
    /** n초 진행. until 이 참이 되면 멈춘다. */
    run(n, until) {
      for (let k = 0; k < n; k++) {
        step(w); d.tick()
        for (const { alert, ev } of w.outbox) events.push({ t: (w.now - t0) / 1000, ev, type: alert.type, alert })
        w.outbox.length = 0
        if (until?.()) return true
      }
      return false
    },
    open: (type) => w.alerts.find((a) => a.type === type && a.status === 'OPEN'),
    bed: (id) => views.bedView(w, w.bed(id)),
    inf: (bedId, ch) => w.activeOn(w.poleOfBed(bedId).id, ch),
    records: (bedId, ch) => w.activeOn(w.poleOfBed(bedId).id, ch).records.filter((r) => r.ts > t0).map((r) => r.kind),
    first: (type, ev = 'created') => events.find((e) => e.type === type && e.ev === ev),
    types: () => [...new Set(events.filter((e) => e.ev === 'created').map((e) => e.type))],
  }
}
const edgeAlarms = (w) => w.alerts.filter((a) => a.type === 'FREE_FLOW' || a.type === 'OCCLUSION')

test('병동을 열면 모든 채널이 감시 중이고 열린 알림이 없다', () => {
  for (const [patients, beds, infusions] of [[2, 2, 3], [9, 9, 11]]) {
    const { w } = ward(patients)
    const o = views.overview(w)
    assert.equal(o.wardId, '3A')
    assert.equal(o.counts.total, beds)
    assert.equal(o.openAlerts.length, 0)
    assert.equal(w.alerts.length, 0)
    assert.equal(w.infusions.length, infusions)
    for (const i of w.infusions) {
      assert.equal(i.status, 'RUNNING', `${i.drugName} 투여 중`)
      assert.equal(i.phase, 'MONITOR'); assert.equal(i.fsm, 'MONITOR'); assert.equal(i.label, 'NORMAL')
      assert.ok(i.samples.length >= 60, `${i.drugName} 그래프 기록 ${i.samples.length}개`)
      assert.deepEqual(i.records.map((r) => r.kind), ['PRESCRIBED', 'BAG_CHANGED', 'MONITOR', 'STARTED'])
    }
    for (const b of o.beds.filter((b) => b.patient)) {
      assert.ok(b.color === 'GREEN' || b.color === 'ORANGE', `${b.label} ${b.color}`)
      assert.equal(b.pole.online, true)
      assert.match(b.patient.name, /\*/, '환자 이름은 가려서 내보낸다')
      assert.equal(b.patient.phone, undefined)
    }
  }
})

test('아무것도 하지 않으면 한 시간 동안 알림이 없다 (기본 병동과 다른 난수 6가지)', () => {
  for (const seed of [DEMO_SEED, 1, 2, 3, 4, 5, 6]) {
    const x = ward(9, seed)
    x.run(3600)
    assert.deepEqual(x.w.alerts.map((a) => `${a.type} ${a.message}`), [], `시드 ${seed}`)
  }
})

test('급속 주입: 40초 안에 AI 경보 → 확인하면 장치가 회복을 확인하고 정상으로 돌아온다', () => {
  const x = ward()
  assert.equal(x.d.trigger('FREE_FLOW', 1, 1), undefined)
  assert.ok(x.run(40, () => x.open('FREE_FLOW')), '40초 안에 경보')
  const a = x.open('FREE_FLOW')
  assert.equal(a.severity, 'EMERGENCY')
  assert.match(a.message, /^급속 주입 의심 — 줄 분리·클램프 풀림 확인 · CH1 · 확률 \d+%$/)
  assert.ok(a.pFreeFlow > 0.6)
  assert.equal(a.serverLabel, 'FREE_FLOW', '서버 재검증이 같은 판정')
  assert.equal(a.pattern.split(',').length, 16)
  assert.equal(a.assignedNurseId, 2, '담당 간호사에게 배정')
  assert.deepEqual([x.bed(1).color, x.bed(1).statusText], ['RED', '급속 의심'])
  x.run(2)   // 채널 상태는 다음 상태 보고(2초 주기)에 실려 온다
  assert.equal(x.inf(1, 1).fsm, 'ALARM')
  assert.equal(x.d.snapshot().causes[0].kind, 'FREE_FLOW')

  alerts.ack(x.w, a, 2)
  assert.equal(a.status, 'ACKED')
  assert.ok(x.run(90, () => x.records(1, 1).includes('RECOVERED')), '확인 뒤 90초 안에 회복')
  x.run(4)
  assert.deepEqual(x.records(1, 1), ['ALERT', 'ACK', 'RECOVERED'])
  assert.deepEqual([x.bed(1).color, x.bed(1).statusText], ['GREEN', '정상'])
  assert.deepEqual(x.d.snapshot().causes, [], '원인이 정리됨')
  assert.deepEqual(x.types(), ['FREE_FLOW'], '다른 알림은 나지 않는다')
})

test('폐색: 40초 안에 AI 경보, 확인하지 않으면 2분 뒤 승격 · 그 뒤 5분마다 재알림', () => {
  const x = ward()
  assert.equal(x.d.trigger('OCCLUSION', 2, 1), undefined)
  assert.ok(x.run(40, () => x.open('OCCLUSION')), '40초 안에 경보')
  const a = x.open('OCCLUSION')
  const at = x.t
  assert.match(a.message, /^폐색 의심 — 라인 꺾임·막힘 확인 · CH1 · 확률 \d+%$/)
  assert.equal(a.serverLabel, 'OCCLUSION')
  assert.deepEqual([x.bed(2).color, x.bed(2).statusText], ['RED', '폐색 의심'])
  x.run(760)
  const escalated = x.events.filter((e) => e.ev === 'escalated').map((e) => e.t - at)
  assert.equal(escalated.length, 3)
  assert.ok(escalated[0] >= 120 && escalated[0] < 125, `첫 승격 ${escalated[0]}초`)
  assert.equal(escalated[1] - escalated[0], 300)
  assert.equal(escalated[2] - escalated[1], 300)
  assert.equal(a.escalationLevel, 3)
  // 흐름이 멈춘 채 2분이 지나면 서버 규칙의 '속도 불일치'도 함께 뜬다 (실제 서버와 같다)
  assert.match(x.first('RATE_DEVIATION').alert.message, /측정 \d+ \/ 처방 80 mL\/h \(-\d+%\)/)
  alerts.ack(x.w, a, 1)
  assert.ok(x.run(120, () => x.records(2, 1).includes('RECOVERED')))
  assert.ok(x.run(240, () => !x.open('RATE_DEVIATION')), '측정 유속이 처방의 25% 안으로 돌아오면 속도 불일치는 저절로 풀린다')
  assert.equal(x.first('RATE_DEVIATION', 'resolved').alert.status, 'RESOLVED')
  assert.deepEqual([x.bed(2).color, x.bed(2).statusText], ['GREEN', '정상'])
})

test('환자 호출: 다시 누르면 같은 알림의 횟수가 오르고, 확인 뒤에는 새 알림이 된다', () => {
  const x = ward()
  x.d.trigger('CALL', 2, 1); x.run(2)
  const a = x.open('NURSE_CALL')
  assert.deepEqual([a.severity, a.message, a.occurrences], ['WARNING', '환자 호출', 1])
  assert.deepEqual([x.bed(2).color, x.bed(2).statusText], ['ORANGE', '환자 호출'])
  x.d.trigger('CALL', 2, 1); x.run(2)
  assert.equal(a.occurrences, 2)
  assert.equal(x.events.at(-1).ev, 'repeat')
  alerts.ack(x.w, a, 2); x.run(2)
  assert.deepEqual([x.bed(2).color, x.bed(2).statusText], ['GREEN', '정상'])
  x.d.trigger('CALL', 2, 1); x.run(2)
  assert.notEqual(x.open('NURSE_CALL').id, a.id)
})

test('잔량 부족 · 교체 임박: 수액만 빨리 감아 장치 · 서버 규칙이 알린다', () => {
  let x = ward()
  assert.equal(x.d.trigger('LOW', 1, 1), undefined); x.run(5)
  assert.deepEqual([x.open('LOW').severity, x.open('LOW').message], ['WARNING', '잔량 10% 미만 — 교체 준비'])
  assert.ok(x.inf(1, 1).remainingMl < 50)
  assert.deepEqual(edgeAlarms(x.w), [], '빨리 감아도 장치는 이상으로 보지 않는다')

  x = ward()
  assert.equal(x.d.trigger('SOON', 4, 2), undefined); x.run(10)   // 250 mL · 125 mL/h: 종료 13분 전에도 잔량 10% 위
  const a = x.open('CHANGE_SOON')
  assert.match(a.message, /^곧 투여 종료 — 교체 준비 · 약 1[0-4]분 남음$/)
  assert.deepEqual(x.types(), ['CHANGE_SOON'])
  assert.deepEqual([x.bed(4).color, x.bed(4).statusText], ['ORANGE', '교체 준비'])
  // 데모 전용 규칙: 확인한 규칙 알림은 조건이 풀릴 때까지 다시 만들지 않는다 (docs/DEMO.md)
  alerts.ack(x.w, a, 2); x.run(60)
  assert.equal(x.w.alerts.filter((b) => b.type === 'CHANGE_SOON').length, 1)
})

test('소진: 잔량 부족 → 소진(응급) 순서로 알리고, 새 백을 걸면 감시가 다시 시작된다', () => {
  const x = ward()
  assert.equal(x.d.trigger('EMPTY', 1, 1), undefined)
  assert.ok(x.run(30, () => x.open('EMPTY')), '30초 안에 소진')
  const order = x.events.filter((e) => e.ev === 'created').map((e) => e.type)
  assert.ok(order.indexOf('LOW') < order.indexOf('EMPTY'), order.join(' → '))
  assert.deepEqual([x.open('EMPTY').severity, x.open('EMPTY').message], ['EMERGENCY', '수액 소진 — 즉시 교체·중단'])
  assert.deepEqual([x.bed(1).color, x.bed(1).statusText], ['RED', '소진'])
  alerts.ack(x.w, x.open('EMPTY'), 2)
  assert.ok(x.run(400, () => x.records(1, 1).includes('BAG_REMOVED')), '남은 수액이 빠지면 백 미감지')
  x.d.release(x.d.snapshot().causes.find((c) => c.kind === 'EMPTY').id)   // 새 백 걸기
  assert.equal(x.w.alerts.filter((a) => a.infusionId === x.inf(1, 1).id && a.status === 'OPEN').length, 0, '남은 잔량 알림은 확인 처리')
  assert.ok(x.run(240, () => x.inf(1, 1).phase === 'MONITOR' && x.inf(1, 1).fsm === 'MONITOR'), '4분 안에 감시 재개')
  x.run(4)
  assert.ok(x.inf(1, 1).remainingMl > 480)
  assert.deepEqual([x.bed(1).color, x.bed(1).statusText], ['GREEN', '정상'])
  assert.deepEqual(edgeAlarms(x.w), [])
})

test('유속 편차: 예고한 시각에 속도 불일치만 나고, 확인하면 조절기를 바로잡아 정상으로 돌아온다', () => {
  for (const [bedId, rx] of [[1, 120], [2, 80], [3, 40], [9, 60]]) {
    const x = ward()
    assert.equal(x.d.trigger('RATE', bedId, 1), undefined, `침상 ${bedId}`)
    const chip = x.d.snapshot().causes[0]
    const [, mm, ss] = chip.text.match(/알림까지 약 (\d+):(\d+)/)
    const expected = Number(mm) * 60 + Number(ss)
    assert.ok(expected <= 300, `5분 안에 알림 (${expected}초)`)
    assert.ok(x.run(expected + 5, () => x.open('RATE_DEVIATION')), `침상 ${bedId}: 예고한 ${expected}초에 알림`)
    assert.ok(Math.abs(x.t - expected) <= 5, `예고 ${expected}초, 실제 ${x.t}초`)
    const a = x.open('RATE_DEVIATION')
    assert.equal(a.severity, 'WARNING')
    assert.match(a.message, new RegExp(`^처방 대비 투여 속도 불일치 · 측정 \\d+ / 처방 ${rx} mL/h \\(-\\d+%\\)$`))
    assert.deepEqual([x.bed(bedId).color, x.bed(bedId).statusText], ['ORANGE', '속도 불일치'])
    x.run(150)
    assert.equal(a.status, 'OPEN', '2분 30초 동안 저절로 풀리지 않는다')
    assert.deepEqual(edgeAlarms(x.w), [], '폐색 경보로 번지지 않는다')
    alerts.ack(x.w, a, 2)
    x.run(120)
    assert.deepEqual(x.d.snapshot().causes, [])
    const i = x.inf(bedId, 1)
    assert.ok(Math.abs(i.flowMlh - rx) / rx < 0.25, `유속 복귀 ${i.flowMlh} / ${rx}`)
    assert.equal(x.w.alerts.filter((b) => b.type === 'RATE_DEVIATION').length, 1)
  }
})

test('연결 끊김 · 배터리 부족: 서버 규칙이 알리고, 원인이 사라지면 스스로 해제한다', () => {
  let x = ward()
  assert.equal(x.d.trigger('OFFLINE', 2, 1), undefined)
  assert.ok(x.run(45, () => x.open('DEVICE_OFFLINE')))
  assert.ok(x.t >= 30 && x.t <= 40, `무수신 ${x.t}초에 알림`)
  assert.match(x.open('DEVICE_OFFLINE').message, /^폴대 연결 끊김 — 감시 중단 · 마지막 수신 3\d초 전$/)
  assert.deepEqual([x.bed(2).color, x.bed(2).statusText], ['GRAY', '오프라인'])
  assert.equal(x.bed(2).pole.online, false)
  assert.equal(x.bed(2).infusions[0].remainingMl, undefined, '끊긴 동안의 측정값은 내보내지 않는다')
  x.d.release(x.d.snapshot().causes[0].id); x.run(6)
  assert.equal(x.first('DEVICE_OFFLINE', 'resolved').alert.status, 'RESOLVED')
  assert.deepEqual([x.bed(2).color, x.bed(2).statusText], ['GREEN', '정상'])

  x = ward()
  assert.equal(x.d.trigger('BATTERY', 2, 1), undefined)
  assert.ok(x.run(12, () => x.open('BATTERY_LOW')))
  assert.equal(x.open('BATTERY_LOW').message, '폴대 배터리 부족 · 12%')
  assert.deepEqual([x.bed(2).color, x.bed(2).statusText], ['ORANGE', '배터리 부족'])
  x.d.release(x.d.snapshot().causes[0].id); x.run(8)
  assert.equal(x.first('BATTERY_LOW', 'resolved').alert.status, 'RESOLVED')
})

test('손 닿음 · 폴대 충격: 감시 중인 모든 채널에서 3분 동안 알림이 나지 않는다', () => {
  for (const kind of ['TOUCH', 'BUMP']) {
    const x = ward()
    let n = 0
    for (const i of x.w.infusions) {
      const bedId = x.w.patient(i.patientId).bedId
      if (x.d.trigger(kind, bedId, i.channel) === undefined) n++
    }
    assert.ok(n >= 10, `${kind}: ${n}개 채널에 넣음`)
    x.run(180)
    assert.deepEqual(x.w.alerts.map((a) => a.type), [], kind)
    for (const i of x.w.infusions) assert.equal(i.phase, 'MONITOR', `${kind}: ${i.drugName} 감시 유지`)
  }
})

test('넣을 수 없는 원인은 이유를 알려 준다', () => {
  const x = ward()
  assert.match(x.d.can('RATE', 1, 2), /처방 유속이 있는 채널/)          // 자가측정 채널
  assert.match(x.d.can('LOW', 1, 2), /100 mL 이하 백/)                 // 잔량 10% = 소진 기준
  assert.match(x.d.can('SOON', 3, 1), /유속이 느려/)                   // 40 mL/h: 종료 15분 전 잔량이 10 mL 미만
  assert.match(x.d.can('FREE_FLOW', 1, 3), /처방이 없습니다/)
  assert.match(x.d.can('CALL', 12, 1), /환자와 폴대가 있는 침상/)
  x.d.trigger('OCCLUSION', 1, 1)
  assert.match(x.d.can('FREE_FLOW', 1, 1), /이미 진행 중인 원인/)
  for (const kind of Object.keys(ALERT)) assert.ok(ALERT[kind].text, kind)
})

test('자동 시연: 4분 안에 호출 → 급속 → 폐색이 차례로 나고 45초 뒤 확인된다', () => {
  const w = createWorld({ patients: 2, seed: DEMO_SEED, now: T0, prerollS: PREROLL_S })
  const d = new Director(w, true, 2)
  const seen = []
  for (let k = 0; k < 16 * 60; k++) {
    step(w); d.tick()
    for (const { alert, ev } of w.outbox) seen.push(`${ev} ${alert.type}`)
    w.outbox.length = 0
  }
  const created = seen.filter((s) => s.startsWith('created')).map((s) => s.slice(8))
  assert.deepEqual(created.slice(0, 3), ['NURSE_CALL', 'FREE_FLOW', 'OCCLUSION'])
  assert.equal(created.filter((s) => s === 'FREE_FLOW').length, 4, '16분 동안 4번 반복')
  assert.equal(created.filter((s) => s === 'OCCLUSION').length, 4)
  assert.equal(seen.filter((s) => s.startsWith('escalated')).length, 0, '승격 전에 확인된다')
  assert.equal(w.alerts.filter((a) => a.status === 'OPEN' && w.now - a.createdAt > 50_000).length, 0)
})

test('요청 처리: 로그인 · 권한 · 확인 · 처방 검증이 서버와 같은 문구로 답한다', () => {
  const { w } = ward(2)
  const call = (method, path, body, token) => route(w, method, path, body, token)
  const fails = (fn, status, message) => assert.throws(fn, (e) => e instanceof DemoError && e.status === status && (message instanceof RegExp ? message.test(e.message) : e.message === message))

  fails(() => call('POST', '/auth/login', { employeeNo: 'N1001', password: 'wrong' }), 401, '사번 또는 비밀번호가 맞지 않습니다')
  const head = call('POST', '/auth/login', { employeeNo: 'N1001', password: 'infu1234' })
  const nurse = call('POST', '/auth/login', { employeeNo: 'N1002', password: 'infu1234' })
  assert.deepEqual(head.user, { id: 1, name: '김수연', role: 'HEAD', wardId: '3A', employeeNo: 'N1001' })
  fails(() => call('GET', '/ward/overview'), 401, '로그인이 필요합니다')
  assert.equal(call('GET', '/ward/overview', undefined, nurse.token).counts.total, 2)

  // 처방: 서버 InfusionService 의 검증 문구
  const rx = (b) => call('POST', '/infusions', { patientId: 1, drugName: '생리식염수', volumeMl: 500, dripSet: 20, ...b }, nurse.token)
  fails(() => rx({ channel: 1 }), 400, 'CH1 은 이미 사용 중입니다')
  fails(() => rx({ volumeMl: 0 }), 400, '용량을 확인하세요')
  fails(() => rx({ rxRateMlh: 2000 }), 400, '처방 유속을 확인하세요 (1~1500 mL/h)')
  const made = rx({ rxRateMlh: 100 })
  assert.deepEqual([made.channel, made.status, made.color], [3, 'PRESCRIBED', 'GRAY'])
  assert.equal(call('GET', `/infusions/${made.id}/records`, undefined, nurse.token)[0].detail, '생리식염수 500 mL · 100 mL/h · 20 gtt/mL · CH3')
  fails(() => call('POST', `/infusions/${made.id}/resume`, {}, nurse.token), 400, '현재 상태(PRESCRIBED)에서는 할 수 없습니다')

  // 환자 등록 · 폴대
  fails(() => call('POST', '/patients', { name: '홍길동' }, nurse.token), 400, '침상을 선택해 주세요')
  fails(() => call('POST', '/patients', { name: '홍길동', bedId: 1 }, nurse.token), 409, '이미 환자가 있는 침상입니다')
  assert.equal(call('POST', '/patients', { name: '홍길동', bedId: 5 }, nurse.token).name, '홍*동')
  fails(() => call('POST', '/poles', { id: 'IVP-3A-99' }, nurse.token), 403, '수간호사(관리자)만 할 수 있습니다')
  fails(() => call('POST', '/poles', { id: 'IVP-3A-01' }, head.token), 409, '이미 있는 폴대 ID')
  assert.equal(call('POST', '/poles', { id: 'ivp-3a-99' }, head.token).id, 'IVP-3A-99')
  fails(() => call('POST', '/poles/IVP-3A-99/bind', { bedId: 1 }, head.token), 409, '이미 IVP-3A-01 가 연결된 침상')

  // 알림 확인: 간호 기록이 남고 장치에 확인이 전달된다
  const d = new Director(w, false, 2)
  d.trigger('OCCLUSION', 2, 1)
  for (let k = 0; k < 40 && !w.alerts.length; k++) step(w)
  const [a] = call('GET', '/alerts', undefined, nurse.token)
  assert.equal(a.type, 'OCCLUSION')
  assert.equal(a.patientName, '이*수')
  const acked = call('POST', `/alerts/${a.id}/ack`, {}, head.token)
  assert.deepEqual([acked.status, acked.ackedByName], ['ACKED', '김수연'])
  assert.equal(w.poleOfBed(2).device.ch[0].fsm, 'RECOVER')
  assert.equal(w.infusion(a.infusionId).records.at(-1).detail, '폐색 의심 — 라인 꺾임·막힘 확인 — 김수연 확인')
  assert.equal(call('GET', '/alerts', undefined, nurse.token).length, 0)
  assert.equal(call('GET', '/alerts?open=false&hours=24', undefined, nurse.token).length, 1)
  fails(() => call('POST', `/alerts/${a.id}/snooze`, { minutes: 60 }, nurse.token), 400, '1~30분')
  fails(() => call('POST', '/auth/password', { current: 'infu1234', next: 'abcd1234' }, nurse.token), 400, /체험용 병동/)
  fails(() => call('GET', '/nope', undefined, nurse.token), 404, /지원하지 않는 요청/)
})

test('엔진: 실제 시계에 맞춰 흐르고, 시간을 건너뛰면 그 전의 일이 과거로 밀린다', async (t) => {
  const isolated = await createServer({
    optimizeDeps: { noDiscovery: true, include: [] },
    configFile: false, envFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  })
  t.after(() => isolated.close())
  let now = T0, loop
  t.mock.method(Date, 'now', () => now)
  t.mock.method(globalThis, 'setInterval', (fn) => { loop = fn })
  const { demo, demoWorld, startDemo } = await isolated.ssrLoadModule('/src/demo/engine.ts')
  const out = { beds: 0, alerts: [], syncs: [] }
  const emit = { bed: () => { out.beds++ }, alert: (a, ev) => out.alerts.push([ev, a]), sync: (o) => out.syncs.push(o) }
  const tick = (n = 1) => { for (let k = 0; k < n; k++) { now += 1000; loop() } }

  const stop = startDemo(emit)
  const w = demoWorld()
  assert.equal(w.patients.length, 2, '기본은 환자 2명')
  assert.equal(demo.snapshot().auto, true, '처음에는 자동 시연')
  tick(2)
  assert.equal(out.beds, 10, '2초마다 폴대가 있는 침상 10개를 갱신')

  // 직접 조작을 시작하면 자동 시연이 꺼지고 그 설정이 저장된다
  assert.equal(demo.trigger('OCCLUSION', 2, 1), undefined)
  assert.equal(demo.snapshot().auto, false)
  assert.equal(JSON.parse(localStorage.getItem('infu-demo')).auto, false)
  tick(40)
  const created = out.alerts.find(([ev]) => ev === 'created')[1]
  assert.equal(created.type, 'OCCLUSION')
  assert.ok(Math.abs(Date.parse(created.createdAt) - now) < 40_000)
  assert.equal(views.overview(w).serverTime, new Date(now).toISOString(), '화면 시각 = 실제 시각')

  // 화면에서 '확인'을 누르면 다음 주기를 기다리지 않고 알림과 침상이 함께 갱신된다
  const { demoApi } = await isolated.ssrLoadModule('/src/demo/server.ts')
  const { token } = demoApi('POST', '/auth/login', { employeeNo: 'N1002', password: 'infu1234' })
  demo.trigger('CALL', 1, 1); tick(2)
  const call = out.alerts.find(([ev, a]) => ev === 'created' && a.type === 'NURSE_CALL')[1]
  const seen = { beds: out.beds, alerts: out.alerts.length }
  assert.equal(demoApi('POST', `/alerts/${call.id}/ack`, {}, token).status, 'ACKED')
  assert.deepEqual(out.alerts.slice(seen.alerts).map(([ev, a]) => [ev, a.id, a.status]), [['acked', call.id, 'ACKED']])
  assert.equal(out.beds, seen.beds + 1, '호출한 침상만 바로 갱신')

  // +2분 건너뛰기: 지금은 그대로, 알림 발생 시각이 2분 전으로 밀리고 미확인 승격이 일어난다
  out.alerts.length = 0
  const tickNo = w.tickNo
  demo.skip(120)
  assert.equal(w.tickNo - tickNo, 120)
  assert.equal(out.syncs.length, 1)
  const after = out.syncs[0].openAlerts.find((a) => a.id === created.id)
  assert.equal(Date.parse(created.createdAt) - Date.parse(after.createdAt), 120_000)
  assert.equal(out.syncs[0].serverTime, new Date(now).toISOString())
  assert.equal(after.escalationLevel, 1)
  assert.deepEqual(out.alerts.filter(([, a]) => a.id === created.id).map(([ev]) => ev), ['escalated'], '건너뛴 사이의 승격을 알린다 (소리)')

  // 화면이 끊기면 내보내지 않고, 오래 뒤에 돌아오면 15분만 따라잡는다
  stop()
  const before = { beds: out.beds, alerts: out.alerts.length, syncs: out.syncs.length, tickNo: w.tickNo }
  tick(5)
  assert.deepEqual([out.beds, out.alerts.length, out.syncs.length, w.tickNo], [before.beds, before.alerts, before.syncs, before.tickNo])
  now += 3600_000
  startDemo(emit)
  assert.equal(demoWorld().tickNo - before.tickNo, 900)
  assert.equal(out.syncs.at(-1).serverTime, new Date(now).toISOString())

  // 환자 9명으로 바꾸면 병동을 새로 만든다
  demo.setPatients(9)
  assert.equal(demoWorld().patients.length, 9)
  assert.equal(out.syncs.at(-1).counts.total, 9)
  assert.equal(out.syncs.at(-1).openAlerts.length, 0)
})
