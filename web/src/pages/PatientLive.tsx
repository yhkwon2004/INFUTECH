import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, Clock, Droplet, Gauge, IdCard, Pill, Radio, Smartphone, Wifi, WifiOff } from 'lucide-react'
import { DEMO, loadDemo } from '../api'
import { ago } from '../fmt'
import type { Color, InfusionView, PatientView } from '../types'

interface Status { patient: PatientView; infusions: InfusionView[]; color: Color; friendlyText: string; deviceOnline: boolean; serverTime: string }
interface Note { id: number; type: string; message: string; status: string; createdAt: string }
const KEY = 'infu.patient.link'

/** 주소의 #t=토큰 을 꺼내 세션 저장소로 옮기고 주소에서는 지운다 (토큰이 화면 · 방문 기록에 남지 않게). */
function takeToken(): string | null {
  const m = location.hash.match(/[#&]t=([^&]+)/)
  if (m) {
    sessionStorage.setItem(KEY, decodeURIComponent(m[1]))
    history.replaceState(null, '', location.pathname)
  }
  return sessionStorage.getItem(KEY)
}

async function call<T>(token: string, method: string, path: string): Promise<T> {
  if (DEMO) {
    const demo = await loadDemo()
    try { return demo.demoApi(method, path, undefined, token) as T }
    catch (e) { throw e instanceof demo.DemoError ? Object.assign(new Error(e.message), { status: e.status }) : e }
  }
  const res = await fetch(`/api/v1${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: method === 'POST' ? '{}' : undefined })
  if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status })
  return (await res.json()) as T
}

// 환자 앱(INFUTECH)과 같은 말투 · 같은 색
const TONE: Record<Color, { text: string; stroke: string; track: string; border: string }> = {
  GREEN: { text: 'text-pt-ok', stroke: 'stroke-pt-ok', track: 'stroke-pt-ok/15', border: 'border-pt-ok/40' },
  ORANGE: { text: 'text-pt-warn', stroke: 'stroke-pt-warn', track: 'stroke-pt-warn/20', border: 'border-pt-warn/50' },
  RED: { text: 'text-pt-danger', stroke: 'stroke-pt-danger', track: 'stroke-pt-danger/15', border: 'border-pt-danger/50' },
  GRAY: { text: 'text-pt-sub', stroke: 'stroke-pt-sub', track: 'stroke-pt-sub/20', border: 'border-line' },
  EMPTY: { text: 'text-pt-sub', stroke: 'stroke-pt-sub', track: 'stroke-pt-sub/20', border: 'border-line' },
}
const DOT: Record<Color, string> = { GREEN: 'bg-pt-ok', ORANGE: 'bg-pt-warn', RED: 'bg-pt-danger', GRAY: 'bg-pt-sub', EMPTY: 'bg-pt-sub' }

function friendly(i: InfusionView) {
  if (i.status === 'PRESCRIBED') return '준비 중이에요'
  if (i.status === 'PAUSED') return '잠시 멈춤'
  if (i.fsm === 'ALARM' || i.fsm === 'SUSPECT') return i.label === 'FREE_FLOW' ? '너무 빨리 들어가는 것 같아요 · 간호사 확인 중' : '잘 안 들어가는 것 같아요 · 간호사 확인 중'
  if (i.phase === 'CALIB' || i.phase === 'SETTLING') return '속도를 재는 중이에요'
  if (i.phase === 'IDLE') return '수액이 걸려 있지 않아요'
  return '순조롭게 들어가고 있어요'
}
function endsAt(iso?: string) {
  if (!iso) return '끝나는 시간 계산 중'
  const m = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  if (m <= 0) return '곧 끝나요'
  if (m < 60) return `약 ${m}분 뒤 끝나요`
  return `${new Date(iso).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}쯤 끝나요`
}

function Ring({ pct, color }: { pct: number; color: Color }) {
  const r = 38, c = 2 * Math.PI * r, t = TONE[color]
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`남은 양 ${pct}%`} className="shrink-0">
      <circle cx="48" cy="48" r={r} fill="none" strokeWidth="10" className={t.track} />
      <circle cx="48" cy="48" r={r} fill="none" strokeWidth="10" strokeLinecap="round" className={t.stroke}
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 48 48)" />
      <text x="48" y="55" textAnchor="middle" className={`fill-current text-[20px] font-bold ${t.text}`}>{pct}%</text>
    </svg>
  )
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="text-pt-blue" aria-hidden>{icon}</span>
      <dt className="text-[15px] text-pt-sub">{label}</dt>
      <dd className="ml-auto text-right text-[15px] font-semibold text-pt-text">{value}</dd>
    </div>
  )
}

/**
 * 환자 바로 보기 (/p). 간호사가 보여 주는 QR을 찍으면 앱 설치 · 로그인 없이 열린다.
 * 화면 구성 · 색 · 말투는 환자 앱 INFUTECH 홈 화면과 같다. 볼 수 있는 것은 자기 수액 상태와 간호사 호출뿐이다.
 */
export default function PatientLive() {
  const token = useRef(takeToken())
  const [st, setSt] = useState<Status>()
  const [notes, setNotes] = useState<Note[]>([])
  const [err, setErr] = useState<'expired' | 'offline'>()
  const [called, setCalled] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [big, setBig] = useState(() => localStorage.getItem('infu.patient.big') === '1')

  const load = useCallback(async () => {
    if (!token.current) { setErr('expired'); return }
    try {
      setSt(await call<Status>(token.current, 'GET', '/me/status')); setErr(undefined)
      call<Note[]>(token.current, 'GET', '/me/alerts').then((n) => setNotes(n.slice(0, 5))).catch(() => undefined)
    } catch (e) {
      const s = (e as { status?: number }).status
      if (s === 401 || s === 403) { sessionStorage.removeItem(KEY); token.current = null; setErr('expired') } else setErr('offline')
    }
  }, [])

  useEffect(() => {
    if (DEMO) void loadDemo().then((demo) => demo.startDemo({ bed: () => undefined, alert: () => undefined }))
    load()
    const id = setInterval(load, 5000)
    return () => clearInterval(id)
  }, [load])

  const callNurse = async () => {
    if (!token.current || busy) return
    setBusy(true)
    try { const r = await call<{ message: string }>(token.current, 'POST', '/me/call-nurse'); setCalled(r.message); load() }
    catch { setCalled('전송하지 못했어요. 침상 호출 벨을 눌러 주세요.') }
    finally { setBusy(false); setTimeout(() => setCalled(undefined), 6000) }
  }
  const toggleBig = () => setBig((b) => { localStorage.setItem('infu.patient.big', b ? '0' : '1'); return !b })

  if (err === 'expired') return (
    <main className="flex min-h-screen items-center justify-center bg-pt-bg px-6">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-bold text-pt-text">링크를 다시 받아 주세요</h1>
        <p className="mt-3 text-sm text-pt-sub">이 화면은 QR을 찍은 뒤 72시간 동안, 입원 중에만 열립니다. 간호사에게 QR을 다시 보여 달라고 말씀해 주세요.</p>
      </div>
    </main>
  )
  if (!st) return <main className="flex min-h-screen items-center justify-center bg-pt-bg text-sm text-pt-sub">{err === 'offline' ? '연결을 확인하고 있어요…' : '불러오는 중…'}</main>

  // 대표 수액: 가장 먼저 끝나는 것 (앱과 같은 기준)
  const main = [...st.infusions].sort((a, z) => (a.etaAt ?? '9').localeCompare(z.etaAt ?? '9'))[0]
  return (
    <main className="min-h-screen bg-pt-bg pb-28 text-pt-text" style={{ zoom: big ? 1.15 : 1 }}>
      <div className="mx-auto max-w-md">
        <header className="rounded-b-[32px] bg-gradient-to-b from-pt-sky to-pt-sky-2 px-5 pb-7 pt-4 text-white">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-bold">{st.patient.name} | {st.patient.bedLabel ?? '침상 미배정'}</p>
            <div className="flex items-center gap-1">
              <span className="flex h-11 w-9 items-center justify-center" title={st.deviceOnline ? '측정 장치 연결됨' : '측정 장치 연결 확인 중'}>
                {st.deviceOnline ? <Wifi size={20} aria-label="측정 장치 연결됨" /> : <WifiOff size={20} aria-label="측정 장치 연결 확인 중" />}
              </span>
              <button onClick={toggleBig} aria-pressed={big} aria-label="글자 크게" className="flex h-11 w-11 items-center justify-center rounded-full text-[17px] font-extrabold active:bg-white/20">{big ? 'A−' : 'A+'}</button>
            </div>
          </div>
          <div className="mt-2 flex flex-col items-center" aria-live="polite">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/25"><Droplet size={28} fill="white" aria-hidden /></span>
            <p className="tabular mt-2 text-[64px] font-extrabold leading-none">{main?.remainingMl != null ? Math.round(main.remainingMl) : '—'}</p>
            <p className="mt-1 text-base font-medium">{main ? 'mL 남았어요' : '들어가고 있는 수액이 없어요'}</p>
            <p className={`mt-4 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[15px] font-bold ${TONE[st.color].text}`}>
              <span className={`h-2.5 w-2.5 rounded-full ${DOT[st.color]}`} aria-hidden />{st.friendlyText}
            </p>
          </div>
        </header>

        <div className="space-y-4 px-4 pt-5">
          {err === 'offline' && <p className="rounded-2xl bg-white px-4 py-3 text-sm text-pt-sub">인터넷 연결이 불안정해요. 마지막으로 받은 내용을 보여 드립니다.</p>}

          {st.infusions.map((i) => {
            const pct = Math.max(0, Math.min(100, Math.round(i.remainingPct)))
            return (
              <section key={i.id} className={`flex items-center gap-4 rounded-3xl border bg-white p-4 ${TONE[i.color].border}`}>
                <Ring pct={pct} color={i.color} />
                <div className="min-w-0">
                  <h2 className="text-[18px] font-bold">{i.drugName}</h2>
                  <p className={`mt-1 text-[15px] font-bold ${TONE[i.color].text}`}>{friendly(i)}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-[15px] text-pt-text"><Clock size={16} className="text-pt-sub" aria-hidden />{i.status === 'RUNNING' ? endsAt(i.etaAt) : `${i.remainingMl != null ? Math.round(i.remainingMl) : '—'} mL 남음`}</p>
                </div>
              </section>
            )
          })}

          {main && (
            <section className="rounded-3xl bg-white p-5">
              <h2 className="text-[17px] font-bold">투약 정보</h2>
              <dl className="mt-2">
                <Row icon={<Pill size={18} />} label={main.drugName} value={`${main.volumeMl} mL`} />
                <Row icon={<Gauge size={18} />} label="처방 속도" value={main.rxRateMlh ? `${main.rxRateMlh} mL/h` : '자동 측정'} />
                <Row icon={<IdCard size={18} />} label="담당 간호사" value={st.patient.nurseName ? `${st.patient.nurseName} 간호사` : '—'} />
                <Row icon={<Radio size={18} />} label="스마트 폴대" value={st.deviceOnline ? '연결됨 · AI 감시 중' : '연결 확인 중'} />
              </dl>
            </section>
          )}

          <section>
            <h2 className="px-1 text-[17px] font-bold">알림</h2>
            <ul className="mt-2 divide-y divide-line rounded-3xl bg-white">
              {notes.length === 0 && <li className="px-5 py-4 text-[15px] text-pt-sub">새 알림이 없어요</li>}
              {notes.map((n) => (
                <li key={n.id} className="flex items-baseline gap-3 px-5 py-4">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.status === 'OPEN' ? 'bg-pt-warn' : 'bg-pt-sub/40'}`} aria-hidden />
                  <span className="text-[15px]">{n.message}</span>
                  <span className="ml-auto shrink-0 text-xs text-pt-sub">{ago(n.createdAt)}</span>
                </li>
              ))}
            </ul>
          </section>

          <p className="pt-1 text-center text-xs text-pt-sub">
            <a href="/app" className="inline-flex items-center gap-1 font-semibold text-pt-blue"><Smartphone size={14} />휴대폰 알림까지 받으려면 INFUTECH 앱 설치</a>
          </p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 px-4 pb-4">
        <div className="mx-auto max-w-md">
          {called && <p role="status" className="mb-2 rounded-2xl bg-pt-text px-4 py-3 text-center text-sm font-semibold text-white">{called}</p>}
          <button onClick={callNurse} disabled={busy} className="flex h-16 w-full items-center justify-center gap-2 rounded-3xl bg-pt-call text-[20px] font-extrabold text-white shadow-lg active:brightness-90 disabled:opacity-70">
            <BellRing size={24} />간호사 호출
          </button>
        </div>
      </div>
    </main>
  )
}
