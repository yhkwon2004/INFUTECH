import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, Check, Droplet, Smartphone, WifiOff } from 'lucide-react'
import { DEMO } from '../api'
import { DemoError, demoApi, startDemo } from '../demo/server'
import { COLOR, clock, eta } from '../fmt'
import type { Color, InfusionView, PatientView } from '../types'

interface Status { patient: PatientView; infusions: InfusionView[]; color: Color; friendlyText: string; deviceOnline: boolean; serverTime: string }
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
    try { return demoApi(method, path, undefined, token) as T }
    catch (e) { throw e instanceof DemoError ? Object.assign(new Error(e.message), { status: e.status }) : e }
  }
  const res = await fetch(`/api/v1${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: method === 'POST' ? '{}' : undefined })
  if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status })
  return (await res.json()) as T
}

/**
 * 환자 바로 보기 (/p). 간호사가 보여 주는 QR을 찍으면 앱 설치 · 로그인 없이 열린다.
 * 볼 수 있는 것은 자기 수액 상태와 간호사 호출뿐이다.
 */
export default function PatientLive() {
  const token = useRef(takeToken())
  const [st, setSt] = useState<Status>()
  const [err, setErr] = useState<'expired' | 'offline'>()
  const [called, setCalled] = useState<string>()
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!token.current) { setErr('expired'); return }
    try { setSt(await call<Status>(token.current, 'GET', '/me/status')); setErr(undefined) }
    catch (e) {
      const s = (e as { status?: number }).status
      if (s === 401 || s === 403) { sessionStorage.removeItem(KEY); token.current = null; setErr('expired') } else setErr('offline')
    }
  }, [])

  useEffect(() => {
    if (DEMO) startDemo({ bed: () => undefined, alert: () => undefined })
    load()
    const id = setInterval(load, 5000)
    return () => clearInterval(id)
  }, [load])

  const callNurse = async () => {
    if (!token.current || busy) return
    setBusy(true)
    try { const r = await call<{ message: string }>(token.current, 'POST', '/me/call-nurse'); setCalled(r.message); load() }
    catch { setCalled('전송하지 못했어요. 침상 호출 벨을 눌러 주세요.') }
    finally { setBusy(false) }
  }

  if (err === 'expired') return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-bold text-ink">링크를 다시 받아 주세요</h1>
        <p className="mt-3 text-sm text-sub">이 화면은 QR을 찍은 뒤 72시간 동안, 입원 중에만 열립니다. 간호사에게 QR을 다시 보여 달라고 말씀해 주세요.</p>
      </div>
    </main>
  )
  if (!st) return <main className="flex min-h-screen items-center justify-center bg-canvas text-sm text-sub">{err === 'offline' ? '연결을 확인하고 있어요…' : '불러오는 중…'}</main>

  const c = COLOR[st.color]
  return (
    <main className="min-h-screen bg-canvas px-4 py-6">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-sub">{st.patient.bedLabel ?? '침상 미배정'}{st.patient.nurseName ? ` · 담당 ${st.patient.nurseName} 간호사` : ''}</p>
            <h1 className="mt-1 text-2xl font-bold text-ink">{st.patient.name} 님의 수액</h1>
          </div>
          <Droplet size={28} className="text-brand" aria-hidden />
        </header>

        <section className={`rounded-xl border bg-white p-5 ${c.ring}`} aria-live="polite">
          <p className={`text-lg font-bold ${c.text}`}>{st.friendlyText}</p>
          {!st.deviceOnline && <p className="mt-2 flex items-center gap-2 text-sm text-sub"><WifiOff size={16} />측정 장치 연결을 확인하고 있어요</p>}
          {err === 'offline' && <p className="mt-2 text-sm text-sub">인터넷 연결이 불안정해요. 마지막으로 받은 내용을 보여 드립니다.</p>}
        </section>

        {st.infusions.length === 0 && <section className="rounded-xl border border-line bg-white p-5 text-sm text-sub">지금 들어가고 있는 수액이 없어요.</section>}
        {st.infusions.map((i) => {
          const ic = COLOR[i.color]
          const pctv = Math.max(0, Math.min(100, Math.round(i.remainingPct)))
          return (
            <section key={i.id} className="rounded-xl border border-line bg-white p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold text-ink">{i.drugName}</h2>
                <span className="tabular text-2xl font-bold text-ink">{pctv}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line/70" role="progressbar" aria-valuenow={pctv} aria-valuemin={0} aria-valuemax={100} aria-label={`${i.drugName} 남은 양`}>
                <div className={`h-full rounded-full ${ic.bar}`} style={{ width: `${pctv}%` }} />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-xs font-semibold text-sub">남은 양</dt><dd className="tabular mt-1 text-ink">{i.remainingMl != null ? `${Math.round(i.remainingMl)} mL` : '—'} / {i.volumeMl} mL</dd></div>
                <div><dt className="text-xs font-semibold text-sub">끝나는 시간</dt><dd className="tabular mt-1 text-ink">{i.etaAt ? `${clock(i.etaAt)}쯤 (${eta(i.etaAt)})` : i.status === 'PAUSED' ? '잠시 멈춤' : '계산 중'}</dd></div>
              </dl>
            </section>
          )
        })}

        <button onClick={callNurse} disabled={busy} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white active:bg-brand-dark disabled:opacity-60">
          <BellRing size={20} />간호사 호출
        </button>
        {called && <p className="flex items-center justify-center gap-2 text-sm text-ink" role="status"><Check size={16} className="text-ok" />{called}</p>}

        <footer className="space-y-2 pt-2 text-center text-xs text-sub">
          <p>5초마다 새로 고칩니다 · {clock(st.serverTime)} 기준</p>
          <p><a href="/app" className="inline-flex items-center gap-1 font-semibold text-brand"><Smartphone size={14} />알림까지 받으려면 MEDIPOLE 앱 설치</a></p>
        </footer>
      </div>
    </main>
  )
}
