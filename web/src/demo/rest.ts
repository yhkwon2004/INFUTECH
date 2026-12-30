import { ack, assign, muteAll, snooze } from './alerts'
import { Bad, changeRate, note, prescribe, transition } from './infusions'
import { alertView, infusionView, nurseViews, openAlerts, overview, patientView, poleView, recordView, sampleView, stats, workload } from './views'
import { WARD_ID, type Nurse, type Patient, type World } from './world'

/**
 * REST 흉내 — 대시보드가 부르는 /api/v1 요청을 데모 병동에서 처리한다.
 * 경로 · 응답 모양 · 오류 문구는 서버 컨트롤러(server/.../web)와 같다.
 */
export class DemoError extends Error {
  readonly status: number
  readonly body?: Record<string, unknown>
  constructor(status: number, message: string, body?: Record<string, unknown>) { super(message); this.status = status; this.body = body }
}

type Body = Record<string, unknown> | undefined
/** 체험 계정 공통 비밀번호 (로그인 화면에 안내되는 값) */
const PASSWORD = 'infu1234'
const session = (n: Nurse) => ({ token: `demo.${n.id}`, user: { id: n.id, name: n.name, role: n.role, wardId: WARD_ID, employeeNo: n.employeeNo } })
const num = (v: unknown) => (v == null || v === '' ? undefined : Number(v))
const str = (v: unknown) => (v == null || v === '' ? undefined : String(v))
const notFound = (): never => { throw new DemoError(404, '찾을 수 없음') }

export function route(w: World, method: string, path: string, body: Body, token?: string): unknown {
  try { return handle(w, method, path, body, token) }
  catch (e) {
    if (e instanceof Bad) throw new DemoError(e.status, e.message)
    throw e
  }
}

function handle(w: World, method: string, path: string, body: Body, token?: string): unknown {
  const [p, q] = path.split('?')
  const params = new URLSearchParams(q)
  const GET = method === 'GET', POST = method === 'POST'

  // ── 로그인 ─────────────────────────────────────────────────────────
  if (p === '/auth/providers') return { google: { enabled: true, clientId: 'demo' } }
  if (p === '/auth/login' && POST) {
    const n = w.nurses.find((x) => x.employeeNo === String(body?.employeeNo ?? '').trim())
    if (!n || body?.password !== PASSWORD) throw new DemoError(401, '사번 또는 비밀번호가 맞지 않습니다')
    const g = str(body?.googleCredential)
    if (g) {
      if (w.links.has(g) && w.links.get(g) !== n.id) throw new DemoError(409, '이 구글 계정은 다른 사용자에게 연결되어 있습니다')
      link(w, g, n.id)
    }
    return session(n)
  }
  if (p === '/auth/google' && POST) {
    const g = String(body?.credential)
    const n = w.nurse(w.links.get(g))
    if (!n) throw new DemoError(409, '이 구글 계정은 아직 연결되지 않았습니다', { error: 'NOT_LINKED', email: g })
    return session(n)
  }
  const me = token?.startsWith('demo.') ? w.nurse(Number(token.slice(5))) : undefined
  if (!me) throw new DemoError(401, '로그인이 필요합니다')
  const head = () => { if (me.role !== 'HEAD') throw new DemoError(403, '수간호사(관리자)만 할 수 있습니다') }

  if (p === '/auth/links' && GET) return [...w.links].filter(([, v]) => v === me.id).map(([email]) => ({ provider: 'GOOGLE', email, linkedAt: w.iso(w.now) }))
  if (p === '/auth/links/google' && POST) { const g = String(body?.credential); link(w, g, me.id); return { provider: 'GOOGLE', email: g } }
  if (p === '/auth/links/google' && method === 'DELETE') { link(w, undefined, me.id); return undefined }
  if (p === '/auth/password' && POST) {
    if (body?.current !== PASSWORD) throw new DemoError(400, '현재 비밀번호가 맞지 않습니다')
    const next = String(body?.next ?? '')
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) throw new DemoError(400, '새 비밀번호는 8자 이상, 영문과 숫자를 포함해야 합니다')
    throw new DemoError(400, '체험용 병동은 여럿이 같은 계정을 써서 비밀번호를 바꾸지 않습니다')
  }

  // ── 병동 ───────────────────────────────────────────────────────────
  if (p === '/ward/overview' && GET) return overview(w)
  if (p === '/ward/stats' && GET) return stats(w)
  if (p === '/nurses' && GET) return nurseViews(w)
  if (p === '/nurses/workload' && GET) return workload(w)

  // ── 알림 ───────────────────────────────────────────────────────────
  if (p === '/alerts' && GET) {
    if (params.get('open') !== 'false') return openAlerts(w).map((a) => alertView(w, a))
    const hours = Math.min(Number(params.get('hours') ?? 24) || 24, 24 * 14)
    return w.alerts.filter((a) => a.createdAt >= w.now - hours * 3600_000).map((a) => alertView(w, a))
  }
  if (p === '/alerts/mute-all' && POST) {
    const minutes = Number(body?.minutes)
    if (!(minutes >= 1 && minutes <= 10)) throw new DemoError(400, '1~10분')
    return { muted: muteAll(w, minutes) }
  }
  let r = p.match(/^\/alerts\/(\d+)\/(ack|assign|snooze)$/)
  if (r && POST) {
    const a = w.alerts.find((x) => x.id === Number(r![1])) ?? notFound()
    if (r[2] === 'ack') ack(w, a, me.id)
    else if (r[2] === 'assign') assign(w, a, (w.nurse(num(body?.nurseId)) ?? me).id)
    else {
      const minutes = Number(body?.minutes)
      if (!(minutes >= 1 && minutes <= 30)) throw new DemoError(400, '1~30분')
      snooze(w, a, minutes)
    }
    return alertView(w, a)
  }

  // ── 환자 · 처방 ─────────────────────────────────────────────────────
  if (p === '/patients' && GET) return w.patients.filter((x) => x.bedId != null).map((x) => patientView(w, x))
  if (p === '/patients' && POST) {
    const name = String(body?.name ?? '').trim()
    if (!name) throw new DemoError(400, '이름을 입력해 주세요')
    const bedId = num(body?.bedId)
    if (bedId == null) throw new DemoError(400, '침상을 선택해 주세요')
    if (!w.bed(bedId)) notFound()
    if (w.patientOnBed(bedId)) throw new DemoError(409, '이미 환자가 있는 침상입니다')
    const nurseId = num(body?.nurseId)
    if (nurseId != null && !w.nurse(nurseId)) notFound()
    const pt: Patient = { id: w.nextId(), name, birthDate: str(body?.birthDate), sex: str(body?.sex), phone: str(body?.phone), nurseId, bedId, admittedAt: w.now, note: str(body?.note) }
    w.patients.push(pt)
    // 체험 편의: 폴대가 없는 침상이면 침상에 연결되지 않은 폴대를 붙인다 (실제로는 'IV 폴대' 화면에서 연결한다)
    if (!w.poleOfBed(bedId)) { const free = w.poles.find((x) => x.bedId == null); if (free) free.bedId = bedId }
    w.touchBed(bedId)
    return patientView(w, pt)
  }
  if (p === '/infusions' && POST) {
    const drugName = String(body?.drugName ?? '').trim()
    if (!drugName) throw new DemoError(400, '약품명을 입력해 주세요')
    return infusionView(w, prescribe(w, { patientId: Number(body?.patientId), drugName, volumeMl: Number(body?.volumeMl), rxRateMlh: num(body?.rxRateMlh),
      dripSet: num(body?.dripSet), channel: num(body?.channel) }, me.id))
  }
  r = p.match(/^\/infusions\/(\d+)(?:\/(\w+))?$/)
  if (r) {
    const inf = w.infusion(Number(r[1])) ?? notFound()
    const act = r[2]
    if (!act && GET) return infusionView(w, inf)
    if (act === 'series' && GET) return sampleView(w, inf, Number(params.get('minutes') ?? 120) || 120)
    if (act === 'records' && GET) return recordView(w, inf)
    if (POST && act && ['start', 'pause', 'resume', 'stop', 'complete'].includes(act)) return infusionView(w, transition(w, inf, act, me.id))
    if (POST && act === 'rate') return infusionView(w, changeRate(w, inf, Number(body?.rxRateMlh), me.id))
    if (POST && act === 'notes') {
      const text = String(body?.text ?? '').trim()
      if (!text) throw new DemoError(400, '내용을 입력해 주세요')
      const rec = note(w, inf, str(body?.kind), text, me.id)
      return { id: rec.id, ts: w.iso(rec.ts), kind: rec.kind, detail: rec.detail, nurseName: me.name }
    }
  }

  // ── 폴대 ───────────────────────────────────────────────────────────
  if (p === '/poles' && GET) return w.poles.map((x) => ({ pole: poleView(w, x), bed: w.bed(x.bedId)?.label ?? '', keyIssuedAt: x.keyIssuedAt == null ? '' : w.iso(x.keyIssuedAt) }))
  if (p === '/poles' && POST) {
    head()
    const id = String(body?.id ?? '').trim().toUpperCase()
    if (!/^[A-Z0-9-]{3,32}$/.test(id)) throw new DemoError(400, "폴대 ID는 영문 대문자 · 숫자 · '-' 3~32자")
    if (w.pole(id)) throw new DemoError(409, '이미 있는 폴대 ID')
    return poleView(w, w.addPole(id, undefined, 100, true, -55))   // 체험에서는 등록한 폴대가 가상 장치로 바로 켜진다
  }
  r = p.match(/^\/poles\/([\w-]+)\/(key|bind|buzzer)$/)
  if (r && POST) {
    const pole = w.pole(r[1]) ?? notFound()
    if (r[2] === 'key') {
      head()
      pole.keyIssuedAt = w.now
      // 진짜 장치 키가 아니다 — 화면 흐름을 보여 주기 위한 표시용 값
      return { poleId: pole.id, key: `ivp_demo_${Math.random().toString(36).slice(2, 14)}`, issuedAt: w.iso(w.now) }
    }
    if (r[2] === 'buzzer') { w.command(pole.id, { type: 'buzzer', on: body?.on === true }); return { sent: pole.device.linkUp } }
    const bedId = num(body?.bedId)
    if (bedId != null) {
      if (!w.bed(bedId)) notFound()
      const other = w.poles.find((x) => x.bedId === bedId && x.id !== pole.id)
      if (other) throw new DemoError(409, `이미 ${other.id} 가 연결된 침상`)
    }
    const previous = pole.bedId
    pole.bedId = bedId
    w.touchBed(previous); w.touchBed(bedId)
    return poleView(w, pole)
  }
  throw new DemoError(404, `체험용 병동에서 지원하지 않는 요청: ${method} ${p}`)
}

/** 한 계정에는 구글 계정 하나만 연결된다. email 이 없으면 해제. */
function link(w: World, email: string | undefined, nurseId: number) {
  for (const [k, v] of w.links) if (v === nurseId) w.links.delete(k)
  if (email) w.links.set(email, nurseId)
}
