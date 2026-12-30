import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { api, del, post } from '../api'
import { useAuth } from '../store'
import { Btn, Card, CardTitle, Field, input, PageHeader } from '../components/ui'
import AppQr from '../components/AppQr'
import PcCard from '../components/PcCard'
import GoogleButton from '../components/GoogleButton'

interface Link { provider: string; email: string; linkedAt: string }

/** 계정 · 설정: 내 정보, 소셜 로그인(구글) 연결 · 해제 */
export default function SettingsPage() {
  const user = useAuth((s) => s.user)!
  const [links, setLinks] = useState<Link[]>([])
  const [msg, setMsg] = useState('')
  const load = useCallback(() => api<Link[]>('/auth/links').then(setLinks).catch(() => undefined), [])
  useEffect(() => { load() }, [load])
  const g = links.find((l) => l.provider === 'GOOGLE')
  const [pw, setPw] = useState({ current: '', next: '', again: '' })
  const [pwMsg, setPwMsg] = useState('')
  async function changePw() {
    setPwMsg('')
    if (pw.next !== pw.again) { setPwMsg('새 비밀번호가 서로 다릅니다'); return }
    try { await post('/auth/password', { current: pw.current, next: pw.next }); setPw({ current: '', next: '', again: '' }); setPwMsg('비밀번호를 바꿨습니다') }
    catch (e) { setPwMsg((e as Error).message) }
  }

  async function link(credential: string) {
    setMsg('')
    try { await post('/auth/links/google', { credential }); setMsg('구글 계정을 연결했습니다'); load() }
    catch (e) { setMsg((e as Error).message) }
  }
  async function unlink() {
    if (!confirm('구글 계정 연결을 해제할까요? 이후에는 사번으로 로그인합니다.')) return
    await del('/auth/links/google'); setMsg('연결을 해제했습니다'); load()
  }

  const row = (k: string, v: string) => (
    <div className="flex justify-between border-b border-line py-3 text-sm last:border-0"><span className="text-sub">{k}</span><span className="font-semibold text-ink">{v}</span></div>
  )
  return (
    <div className="mx-auto max-w-4xl p-4 lg:p-8">
      <PageHeader title="계정 · 설정" sub="로그인 방법을 관리합니다" />
      <div className="space-y-4">
        <Card>
          <CardTitle>내 정보</CardTitle>
          <div className="px-5 py-2">
            {row('이름', user.name)}{row('사번', user.employeeNo)}{row('병동', `${user.wardId}병동`)}{row('역할', user.role === 'HEAD' ? '수간호사' : '간호사')}
          </div>
        </Card>
        <PcCard />
        <Card>
          <CardTitle>Android 앱 설치</CardTitle>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {[['간호사 대시보드 앱', 'INFUTECH 대시보드 · 이 화면과 같은 대시보드', '/app/dashboard'], ['환자 앱', 'INFUTECH · 환자 휴대폰용', '/app']].map(([t, d, p]) => (
              <a key={p} href={p} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-lg border border-line p-4 hover:bg-canvas">
                <AppQr size={96} path={p} />
                <div><p className="text-sm font-semibold text-ink">{t}</p><p className="mt-1 text-xs text-sub">{d}</p><p className="mt-2 text-xs text-brand">{location.host}{p}</p></div>
              </a>
            ))}
          </div>
        </Card>
        <Card>
          <CardTitle>비밀번호 변경</CardTitle>
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            <Field label="현재 비밀번호"><input className={input} type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="새 비밀번호" hint="8자 이상, 영문 · 숫자 포함"><input className={input} type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <Field label="새 비밀번호 확인"><input className={input} type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} /></Field>
          </div>
          <div className="flex items-center gap-3 border-t border-line px-5 py-3">
            <Btn onClick={changePw} disabled={!pw.current || !pw.next}>변경</Btn>
            {pwMsg && <span className="text-sm text-sub">{pwMsg}</span>}
          </div>
        </Card>
        <Card>
          <CardTitle>로그인 연결</CardTitle>
          <div className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-ink">Google</div>
                <div className="mt-0.5 text-xs text-sub">
                  {g ? <span className="flex items-center gap-1"><CheckCircle2 size={14} className="text-ok" />{g.email} 연결됨 · {new Date(g.linkedAt).toLocaleDateString('ko-KR')}</span>
                    : '연결하면 구글 버튼 한 번으로 이 계정에 로그인합니다'}
                </div>
              </div>
              {g ? <Btn kind="ghost" onClick={unlink}>연결 해제</Btn> : <GoogleButton onCredential={link} text="signin_with" width={220} />}
            </div>
            <div className="mt-4 rounded-lg bg-canvas px-4 py-3 text-xs text-sub">
              사번 · 비밀번호 로그인은 계속 쓸 수 있습니다. 구글 계정 하나는 한 사람에게만 연결됩니다.
            </div>
            {msg && <p className="mt-3 text-sm text-ink">{msg}</p>}
          </div>
        </Card>
      </div>
    </div>
  )
}
