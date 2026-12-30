import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createPairServer } from './index.mjs'

async function fixture(t) {
  let now = Date.UTC(2026, 3, 12, 8)
  const server = createPairServer({ clock: () => now, previewHost: 'demo.example.test' })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const root = 'http://127.0.0.1:' + server.address().port
  const cookies = {}
  let counter = 0

  async function request(role, endpoint, input, status = 200, extra = {}) {
    const headers = {
      'X-Infulab': '1', 'Content-Type': 'application/json', Origin: root,
      Cookie: cookies[role] ?? '', ...extra,
    }
    const res = await fetch(root + '/' + role + '/api/v1/' + endpoint, {
      method: input === undefined ? 'GET' : 'POST', headers,
      body: typeof input === 'string' ? input : JSON.stringify(input),
    })
    const data = await res.json()
    assert.equal(res.status, status, endpoint + ' ' + (data.error ?? 'OK'))
    assert.match(res.headers.get('cache-control'), /no-store/)
    assert.equal(res.headers.get('access-control-allow-origin'), null)
    if (status !== 200) {
      assert.deepEqual(Object.keys(data), ['error'])
    } else {
      assert.equal(data.role, role)
      const cookie = res.headers.get('set-cookie')
      if (endpoint === 'session' && !headers.Cookie) assert.ok(cookie)
      if (cookie) {
        const seconds = input.type === 'pair' ? 3600 : input.type === 'share' && input.enabled ? 3900 : 1800
        assert.ok(cookie.includes('Path=/' + role + '/api/v1/; HttpOnly; SameSite=Strict; Max-Age=' + seconds))
        if (headers.Origin.startsWith('https:')) assert.match(cookie, /; Secure/)
        cookies[role] = cookie.split(';')[0]
      }
    }
    return data
  }
  return {
    root, cookies, request, advance: ms => { now += ms },
    start: role => request(role, 'session', {}),
    state: role => request(role, 'state'),
    act: (s, cmd, status = 200) => request(s.role, 'action', {
      revision: s.revision, requestId: 'req-' + (++counter), ...cmd,
    }, status),
  }
}

test('역할 경로의 세션, 만료와 요청 출처를 검사한다', async t => {
  const f = await fixture(t)
  await f.request('nurse', 'state', undefined, 401)
  await f.request('mobile', 'session', {}, 403, { Origin: 'https://other.example.test' })
  await f.request('mobile', 'session', {}, 403, { Origin: 'null' })
  await f.request('mobile', 'session', {}, 403, { 'X-Infulab': '' })
  await f.request('mobile', 'session', {}, 403, { 'Sec-Fetch-Site': 'cross-site' })
  await f.request('mobile', 'session', {}, 415, { 'Content-Type': 'text/plain' })
  await f.request('mobile', 'session', { role: 'nurse' }, 400)
  await f.request('mobile', 'session', '{', 400)
  await f.request('mobile', 'session', { extra: 'x'.repeat(3000) }, 413)
  await f.request('mobile', 'session', {}, 200, { Origin: 'https://demo.example.test' })
  await f.request('nurse', 'state', undefined, 401, { Cookie: f.cookies.mobile.replace('il_mobile', 'il_nurse') })
  await f.state('mobile')
  f.advance(1_800_000)
  assert.equal((await f.request('mobile', 'state', undefined, 401)).error, 'SESSION_EXPIRED')
  await f.start('mobile')
})

test('환자와 간호사의 동시 조회는 같은 수치를 반환하며 권한 밖 정보가 없다', async t => {
  const f = await fixture(t)
  const nurse = await f.start('nurse')
  const mobile = await f.act(await f.start('mobile'), { type: 'demo' })
  const guardian = await f.start('guardian')
  assert.equal(nurse.beds.length, 8)
  assert.equal(mobile.beds.length, 1)
  assert.deepEqual(mobile.beds[0], nurse.beds[0])
  assert.deepEqual(guardian.beds, [])
  assert.equal(guardian.sharedUntil, null)
  for (const other of nurse.beds.slice(1)) {
    assert.ok(!JSON.stringify(mobile).includes(other.name))
    assert.ok(!JSON.stringify(mobile).includes(other.id))
  }
  assert.ok(nurse.beds.every(b => b.name.includes('*')))
  assert.doesNotMatch(JSON.stringify(nurse), /phone|email|birth|patientId|token|note/i)
  const other = nurse.beds.find(b => b.call?.status === 'OPEN')
  await f.act(nurse, { type: 'ack', id: other.call.id })
  assert.equal((await f.state('mobile')).revision, mobile.revision)
  assert.equal((await f.state('guardian')).revision, guardian.revision)
  await f.act(mobile, { type: 'pause', id: mobile.beds[0].id }, 403)
  await f.act(mobile, { type: 'call', id: other.id }, 400)
  await f.act(mobile, { type: 'share', enabled: 'false' }, 400)
  await f.act(guardian, { type: 'call' }, 403)
  await f.act(nurse, { type: 'call' }, 403)
})

test('중복 호출은 한 번만 적용하고 재호출과 확인 경합 시 오래된 요청을 거절한다', async t => {
  const f = await fixture(t)
  const nurse = await f.start('nurse')
  const mobile = await f.act(await f.start('mobile'), { type: 'demo' })
  const call = { type: 'call', requestId: 'retry-1' }
  const [first, duplicate] = await Promise.all([f.act(mobile, call), f.act(mobile, call)])
  assert.deepEqual(first, duplicate)
  assert.equal(first.beds[0].call.count, 1)
  await f.act(mobile, { ...call, type: 'share', enabled: true }, 409)
  const repeated = await f.act(first, { type: 'call' })
  assert.equal(repeated.beds[0].call.count, 2)
  assert.equal(first.beds[0].call.id, repeated.beds[0].call.id)
  const ack = { type: 'ack', id: repeated.beds[0].call.id }
  assert.equal((await f.act(nurse, ack, 409)).error, 'STALE')
  const fresh = await f.state('nurse')
  assert.deepEqual(fresh.beds[0], repeated.beds[0])
  const acked = await f.act(fresh, ack)
  assert.equal(acked.beds[0].call.status, 'ACKED')
  assert.equal(acked.beds[0].call.ackedAt, acked.now)
  assert.deepEqual((await f.state('mobile')).beds[0], acked.beds[0])
  const next = await f.act(await f.state('mobile'), { type: 'call' })
  assert.notEqual(next.beds[0].call.id, ack.id)
  assert.equal(next.beds[0].call.count, 1)
  await f.act(await f.state('nurse'), ack, 404)
  const reset = await f.act(await f.state('nurse'), { type: 'reset' })
  assert.equal(reset.beds[0].call, null)
  assert.deepEqual((await f.act(mobile, call)).beds, [])
})

test('연결 전에는 침상 정보와 호출 권한이 없고 연결 코드는 발급 응답에만 노출한다', async t => {
  const f = await fixture(t)
  const nurse = await f.start('nurse')
  const empty = await f.start('mobile')
  assert.deepEqual(empty.beds, [])
  for (const cmd of [{type:'call'}, {type:'share', enabled:true}, {type:'issue',id:'301-1'}])
    await f.act(empty, cmd, 403)
  const issue = { type:'issue', id:'304-1', requestId:'issue-1' }
  const {issued} = await f.act(nurse, issue)
  assert.equal(issued.bedId, '304-1')
  assert.match(issued.code, /^[0-9]{6}$/)
  assert.equal(issued.expiresAt, nurse.now + 300_000)
  assert.equal((await f.act(nurse, issue)).issued, undefined)
  assert.equal((await f.state('nurse')).issued, undefined)
  assert.equal((await f.state('mobile')).issued, undefined)
  assert.deepEqual((await f.start('guardian')).beds, [])
  await f.act(await f.state('guardian'), {type:'pair',code:issued.code}, 403)
  const mobile = await f.act(empty, {type:'link',code:issued.code})
  assert.deepEqual(mobile.beds, [nurse.beds[6]])
  assert.deepEqual(await f.start('mobile'), mobile)
  await f.act(mobile, {type:'demo'}, 409)
  const called = await f.act(mobile, {type:'call'})
  const current = await f.state('nurse')
  assert.equal(current.beds[0].call, null)
  assert.deepEqual(current.beds[6], called.beds[0])
  await f.act(current, {type:'ack', id:current.beds[6].call.id})
  assert.equal((await f.state('mobile')).beds[0].call.status,'ACKED')
  const cleared = await f.act(await f.state('mobile'), {type:'unlink'})
  assert.deepEqual(cleared.beds, [])
  await f.act(cleared, {type:'link',code:issued.code}, 403)
})

test('다른 침상의 호출은 현재 환자의 정보와 버전을 바꾸지 않고 세션 재개는 기존 연결을 연장한다', async t => {
  const f = await fixture(t)
  const nurse = await f.start('nurse')
  const primary = await f.act(await f.start('mobile'), { type: 'demo' })
  const primaryCookie = f.cookies.mobile
  delete f.cookies.mobile
  const { issued } = await f.act(nurse, { type: 'issue', id: '301-2' })
  const other = await f.act(await f.start('mobile'), { type: 'link', code: issued.code })
  const called = await f.act(other, { type: 'call' })
  const otherCookie = f.cookies.mobile
  f.cookies.mobile = primaryCookie
  assert.deepEqual(await f.state('mobile'), primary)
  assert.deepEqual((await f.state('nurse')).beds[1], called.beds[0])
  f.advance(1_700_000)
  assert.equal((await f.start('mobile')).beds[0].id, primary.beds[0].id)
  f.advance(100_001)
  assert.equal((await f.state('mobile')).beds[0].id, primary.beds[0].id)
  f.cookies.mobile = otherCookie
  await f.request('mobile', 'state', undefined, 401)
})

test('재발급·만료·초기화된 환자 코드를 거부하고 쿠키 변경으로 시도 제한을 풀 수 없다', async t => {
  const f = await fixture(t)
  const n = await f.start('nurse')
  const m = await f.start('mobile')
  const issue = async () => (await f.act(n, {type:'issue',id:'301-2'})).issued.code
  const old = await issue()
  const fresh = await issue()
  assert.notEqual(old, fresh)
  await f.act(m, {type:'link',code:old}, 403)
  f.advance(300_000)
  await f.act(m, {type:'link',code:fresh}, 403)
  const beforeReset = await issue()
  await f.act(n, {type:'reset'})
  await f.act(m, {type:'link',code:beforeReset}, 403)
  for (let i=0;i<2;i++) await f.act(m,{type:'link',code:'000000'},403)
  delete f.cookies.mobile
  const m2 = await f.start('mobile')
  await f.act(m2,{type:'link',code:'000000'},429)
  const code = (await f.act(await f.state('nurse'), {type:'issue',id:'302-1'})).issued.code
  await f.act(m2, {type:'link',code}, 429)
  f.advance(60_000)
  const assigned = await f.act(m2, {type:'link',code})
  assert.equal(assigned.beds[0].id,'302-1')
})

test('보호자 동의는 연결 기기와 선택한 침상에 한정하고 철회, 연결 해제, 초기화 즉시 숨긴다', async t => {
  const f = await fixture(t)
  const nurse = await f.start('nurse')
  const invite = await f.act(nurse, { type:'issue', id:'304-1' })
  const mobile = await f.act(await f.start('mobile'), {type:'link', code:invite.issued.code})
  const guardian = await f.start('guardian')
  const enabled = await f.act(mobile, { type:'share', enabled:true })
  assert.equal(enabled.pairingExpiresAt, enabled.now + 300_000)
  assert.match(enabled.pairingCode, /^[0-9]{6}$/)
  assert.equal((await f.state('nurse')).sharedUntil, null)
  assert.deepEqual(await f.state('guardian'), guardian)
  const joined = await f.act(guardian, {type:'pair', code:enabled.pairingCode})
  assert.equal(joined.sharedUntil, enabled.now + 3_600_000)
  assert.equal(joined.pairingCode, undefined)
  assert.equal((await f.state('mobile')).pairingCode, null)
  assert.deepEqual(joined.beds, [{ ...enabled.beds[0], name: '', drug: '', flowMlh: null }])
  assert.deepEqual(await f.start('guardian'), joined)
  await f.act(joined, { type: 'share', enabled: true }, 403)
  await f.act(joined, { type: 'ack', id: 'fake' }, 403)
  const pairedCookie = f.cookies.guardian
  delete f.cookies.guardian
  const other = await f.start('guardian')
  await f.act(other,{type:'pair',code:enabled.pairingCode},403)
  const call = await f.act(await f.state('mobile'), { type: 'call' })
  assert.deepEqual(await f.state('guardian'), other)
  f.cookies.guardian = pairedCookie
  assert.deepEqual((await f.state('guardian')).beds[0].call, call.beds[0].call)
  await f.act(call, { type:'share', enabled:false })
  assert.deepEqual((await f.state('guardian')).beds, [])
  const next = await f.act(await f.state('mobile'), {type:'share',enabled:true})
  await f.act(await f.state('guardian'), {type:'pair',code:next.pairingCode})
  await f.act(await f.state('mobile'), {type:'unlink'})
  assert.deepEqual((await f.state('guardian')).beds, [])
  await f.act(await f.state('mobile'), {type:'demo'})
  const last = await f.act(await f.state('mobile'), {type:'share',enabled:true})
  await f.act(await f.state('guardian'), {type:'pair',code:last.pairingCode})
  await f.act(await f.state('nurse'), {type:'reset'})
  assert.deepEqual((await f.state('guardian')).beds, [])
  assert.deepEqual((await f.state('mobile')).beds, [])
})

test('환자 기기마다 동의·철회를 구분하며 보호자 코드는 5분, 동의는 연결부터 1시간이다', async t => {
  const f = await fixture(t)
  const g = await f.start('guardian')
  const first = await f.act(await f.start('mobile'), {type:'demo'})
  const m1Cookie = f.cookies.mobile
  const old = await f.act(first, { type: 'share', enabled: true })
  const consent = await f.act(old, { type: 'share', enabled: true })
  assert.notEqual(consent.pairingCode, old.pairingCode)
  await f.act(g, { type: 'pair', code: old.pairingCode }, 403)
  delete f.cookies.mobile
  const m2 = await f.act(await f.start('mobile'), {type:'demo'})
  assert.equal(m2.pairingCode, null)
  await f.act(m2, {type:'share',enabled:false})
  f.cookies.mobile = m1Cookie
  assert.equal((await f.state('mobile')).pairingCode, consent.pairingCode)
  f.advance(300_000)
  await f.act(g, {type:'pair', code:consent.pairingCode}, 403)
  assert.equal((await f.state('mobile')).pairingCode,null)
  const grant = await f.act(await f.state('mobile'), {type:'share',enabled:true})
  f.advance(290_000)
  const bound = await f.act(g, {type:'pair',code:grant.pairingCode})
  assert.equal(bound.sharedUntil, bound.now + 3_600_000)
  f.advance(3_599_999)
  assert.equal((await f.start('guardian')).beds.length,1)
  f.advance(1)
  await f.request('guardian','state',undefined,401)
  assert.deepEqual((await f.start('guardian')).beds, [])
  assert.equal((await f.state('mobile')).sharedUntil,null)
})

test('오프라인과 일시 중지에서 최신 측정값을 숨기고 재개 후 시간과 잔량을 일치시킨다', async t => {
  const f = await fixture(t)
  const initial = await f.start('nurse')
  await f.act(await f.start('mobile'), { type: 'demo' })
  const assigned = initial.beds[0]
  assert.equal(assigned.remainingMl, 340)
  assert.equal(assigned.etaAt - initial.now, 3.4 * 3_600_000)
  const offline = initial.beds.find(b => b.status === 'OFFLINE')
  for (const key of ['flowMlh', 'remainingMl', 'etaAt']) assert.equal(offline[key], null)
  await f.act(initial, { type: 'resume', id: offline.id }, 409)
  f.advance(18_000)
  const active = (await f.state('mobile')).beds[0]
  assert.equal(active.remainingMl, 339.5)
  assert.equal(active.etaAt, assigned.etaAt)
  const paused = await f.act(initial, { type: 'pause', id: assigned.id })
  for (const key of ['flowMlh', 'remainingMl', 'etaAt']) assert.equal(paused.beds[0][key], null)
  assert.deepEqual((await f.state('mobile')).beds[0], paused.beds[0])
  f.advance(12_000)
  const resumed = await f.act(paused, { type: 'resume', id: assigned.id })
  assert.equal(resumed.beds[0].remainingMl, active.remainingMl)
  assert.equal(resumed.beds[0].etaAt, active.etaAt + 12_000)
  assert.deepEqual((await f.state('mobile')).beds[0], resumed.beds[0])
  f.advance(60_000)
  assert.equal((await f.state('mobile')).beds[0].remainingMl, active.remainingMl)
})

test('서버 코드와 운영 파일, 소스맵, 식별자 쿼리를 제공하지 않는다', async t => {
  const f = await fixture(t)
  for (const path of ['/server/index.mjs', '/.env', '/download/infulab.apk', '/assets/a.js.map', '/nurse/api/v1/state?id=2']) {
    const response = await fetch(f.root + path)
    assert.equal(response.status, 404)
    assert.match(response.headers.get('content-security-policy'), /connect-src 'self'/)
  }
  for (const path of ['/nurse', '/mobile', '/guardian']) {
    const response = await fetch(f.root + path, { redirect: 'manual' })
    assert.equal(response.status, 308)
    assert.equal(response.headers.get('location'), path + '/')
  }
})

test('사용하거나 교체한 발급 건은 코드 없이 상태에서 제거하고 보호자는 직접 조회를 종료한다', async t => {
  const f = await fixture(t)
  const n = await f.start('nurse')
  const request = {type:'issue', id:'302-1'}
  const first = await f.act(n, request)
  const second = await f.act(n, request)
  assert.notEqual(first.issued.inviteId, second.issued.inviteId)
  assert.deepEqual((await f.state('nurse')).activeInvites, [second.issued.inviteId])
  const m = await f.act(await f.start('mobile'), {type:'link',code:second.issued.code})
  assert.equal(m.activeInvites, undefined)
  assert.deepEqual((await f.state('nurse')).activeInvites, [])
  const shared = await f.act(m, {type:'share',enabled:true})
  const g = await f.act(await f.start('guardian'), {type:'pair',code:shared.pairingCode})
  assert.deepEqual((await f.act(g,{type:'leave'})).beds, [])
  assert.equal((await f.state('mobile')).sharedUntil,null)
  assert.equal((await f.state('mobile')).beds.length,1)
  await f.act(await f.state('guardian'), {type:'pair',code:shared.pairingCode},403)
})
