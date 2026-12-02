import { useState } from 'react'
import { Droplet, Loader2 } from 'lucide-react'
import { post } from '../api'
import { useAuth } from '../store'
import type { User } from '../types'

export default function Login() {
  const login = useAuth((s) => s.login)
  const [no, setNo] = useState('N1001')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const r = await post<{ token: string; user: User }>('/auth/login', { employeeNo: no, password: pw })
      login(r.token, r.user)
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission()
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-full place-items-center bg-gradient-to-br from-navy-900 via-navy-800 to-blue-900 p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-blue-600 text-white"><Droplet fill="currentColor" /></div>
          <div>
            <h1 className="text-xl font-bold">INFU RETRO</h1>
            <p className="text-sm text-slate-500">병동 수액 모니터링 · 간호사 로그인</p>
          </div>
        </div>
        <label className="mb-1 block text-sm font-medium text-slate-600">사번</label>
        <input value={no} onChange={(e) => setNo(e.target.value)} autoComplete="username"
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        <label className="mb-1 block text-sm font-medium text-slate-600">비밀번호</label>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password"
          className="mb-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        {err && <p className="mb-2 text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
          {busy && <Loader2 size={18} className="animate-spin" />}로그인
        </button>
        <p className="mt-6 text-center text-xs text-slate-400">시연 계정 N1001(수간호사) · N1002 · N1003 / infu1234</p>
      </form>
    </div>
  )
}
