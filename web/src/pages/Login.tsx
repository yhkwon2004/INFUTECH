import { useState } from 'react'
import { Droplet, Link2, Loader2 } from 'lucide-react'
import { ApiError, DEMO, post } from '../api'
import { useAuth } from '../store'
import { input } from '../components/ui'
import GoogleButton from '../components/GoogleButton'
import type { User } from '../types'

type Session = { token: string; user: User }

/** 로그인: 사번 · 비밀번호 + 구글. 구글 계정이 아직 연결 안 됐으면 사번으로 한 번 로그인할 때 함께 연결한다. */
export default function Login() {
  const login = useAuth((s) => s.login)
  const [no, setNo] = useState(DEMO ? 'N1001' : '')
  const [pw, setPw] = useState(DEMO ? 'infu1234' : '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ credential: string; email: string }>()   // 연결 대기 중인 구글 계정

  function done(r: Session) {
    login(r.token, r.user)
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission()
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      done(await post<Session>('/auth/login', { employeeNo: no, password: pw, googleCredential: pending?.credential }))
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  async function onGoogle(credential: string) {
    setErr('')
    try { done(await post<Session>('/auth/google', { credential })) }
    catch (e) {
      if (e instanceof ApiError && e.body?.error === 'NOT_LINKED') setPending({ credential, email: String(e.body.email ?? '') })
      else setErr((e as Error).message)
    }
  }

  return (
    <div className="grid min-h-full place-items-center bg-canvas p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand text-white"><Droplet size={22} fill="currentColor" /></div>
          <div>
            <h1 className="text-xl font-bold text-ink">INFU RETRO</h1>
            <p className="text-sm text-sub">병동 수액 모니터링</p>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
          {pending ? (
            <div className="mb-5 flex gap-2.5 rounded-lg bg-brand-soft p-3 text-sm text-ink">
              <Link2 size={18} className="mt-0.5 shrink-0 text-brand" />
              <div>
                <b className="font-semibold">{pending.email || '구글 계정'}</b> 을(를) 연결합니다.
                <div className="mt-0.5 text-xs text-sub">사번으로 한 번 로그인하면 다음부터 구글로 바로 들어옵니다.</div>
                <button onClick={() => setPending(undefined)} className="mt-1 text-xs text-brand hover:underline">취소</button>
              </div>
            </div>
          ) : (
            <>
              <GoogleButton onCredential={onGoogle} width={318} />
              <div className="my-5 flex items-center gap-3 text-xs text-off"><span className="h-px flex-1 bg-line" />또는 사번으로 로그인<span className="h-px flex-1 bg-line" /></div>
            </>
          )}

          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-sub">사번</span>
              <input className={input} value={no} onChange={(e) => setNo(e.target.value)} autoComplete="username" placeholder="예: N1001" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-sub">비밀번호</span>
              <input className={input} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
            </label>
            {err && <p className="text-sm text-danger">{err}</p>}
            <button disabled={busy || !no || !pw} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
              {busy && <Loader2 size={16} className="animate-spin" />}{pending ? '로그인하고 구글 연결' : '로그인'}
            </button>
          </form>
        </div>
        <p className="mt-5 text-center text-xs text-off">{DEMO ? '데모 모드 — 서버 없이 브라우저 안 가상 병동으로 동작합니다' : ''}<br />시연 계정 N1001(수간호사) · N1002 · N1003 / infu1234</p>
      </div>
    </div>
  )
}
