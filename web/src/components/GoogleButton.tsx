import { useEffect, useRef, useState } from 'react'
import { api, DEMO } from '../api'
import { input, Modal } from './ui'

/* 구글 로그인 버튼 — Google Identity 브랜딩 가이드 (developers.google.com/identity/branding-guidelines)
   · 실제 운영(클라이언트 ID 설정됨): Google Identity Services SDK가 그리는 공식 버튼을 쓴다 (가이드 권장 1순위).
   · 데모 · 미설정: 같은 규격으로 만든 버튼 — 라이트 테마
       바탕 #FFFFFF, 테두리 #747775 1px(안쪽), 글자 #1F1F1F, Google Sans Medium 14/20,
       높이 40px, 왼쪽 여백 12px · 로고 20px · 로고–글자 10px · 오른쪽 여백 12px,
       로고는 공식 표준색 "G"(public/google-g.svg, 공식 에셋 묶음에서 그대로 추출) — 크기 · 색 변경 금지. */
declare global {
  interface Window {
    google?: { accounts: { id: {
      initialize(o: { client_id: string; callback(r: { credential: string }): void }): void
      renderButton(el: HTMLElement, o: Record<string, unknown>): void
    } } }
  }
}

type Text = 'continue_with' | 'signin_with' | 'signup_with'
const LABEL: Record<Text, string> = { continue_with: 'Google 계정으로 계속하기', signin_with: 'Google 계정으로 로그인', signup_with: 'Google 계정으로 가입' }

/** 대시보드 안드로이드 앱(Capacitor 셸) 안에서 열렸는지 */
const NATIVE = !!(window as unknown as { Capacitor?: { isNativePlatform?(): boolean } }).Capacitor?.isNativePlatform?.()

let providers: Promise<{ google: { enabled: boolean; clientId: string } }> | undefined
let script: Promise<void> | undefined
function loadScript() {
  script ??= new Promise((ok, fail) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true
    s.onload = () => ok(); s.onerror = () => fail(new Error('구글 스크립트를 불러오지 못했습니다'))
    document.head.appendChild(s)
  })
  return script
}

/** 가이드 규격 버튼 (공식 SDK를 쓸 수 없을 때) */
export function GoogleBrandButton({ text = 'continue_with', onClick, shape = 'rect', full = true, disabled }: {
  text?: Text; onClick?(): void; shape?: 'rect' | 'pill'; full?: boolean; disabled?: boolean
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={`inline-flex h-10 items-center justify-center border border-[#747775] bg-white pl-3 pr-3 text-[#1F1F1F] transition-colors hover:bg-[#F8F9FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1F1F] active:bg-[#F1F3F4] disabled:opacity-40 ${shape === 'pill' ? 'rounded-full' : 'rounded'} ${full ? 'w-full' : ''}`}
      style={{ fontFamily: '"Google Sans", Roboto, Arial, sans-serif', fontWeight: 500, fontSize: 14, lineHeight: '20px', letterSpacing: '0.25px' }}>
      <img src="/google-g.svg" width={20} height={20} alt="" aria-hidden className="mr-2.5 shrink-0" />
      <span className="truncate">{LABEL[text]}</span>
    </button>
  )
}

/** 데모: 구글 계정 선택 흉내 (이메일을 credential 로 씀) */
function DemoChooser({ onPick, onClose }: { onPick(email: string): void; onClose(): void }) {
  const [email, setEmail] = useState('nurse.demo@gmail.com')
  return (
    <Modal title="Google 계정 선택 (데모)" onClose={onClose}>
      <p className="mb-4 text-sm text-sub">데모에서는 실제 구글 인증 대신 이메일만 입력합니다. 처음 쓰는 이메일이면 사번 로그인으로 한 번 연결합니다.</p>
      <input className={input} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoFocus />
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold">취소</button>
        <button onClick={() => email.includes('@') && onPick(email.trim())} className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white">계속</button>
      </div>
    </Modal>
  )
}

/** 구글 로그인 버튼: 운영 = 공식 SDK 버튼, 데모 = 규격 버튼 + 계정 선택 흉내, 미설정 = 규격 버튼 + 안내 */
export default function GoogleButton({ onCredential, text = 'continue_with', width = 320 }: {
  onCredential(credential: string): void; text?: Text; width?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const cb = useRef(onCredential)
  cb.current = onCredential
  const [mode, setMode] = useState<'loading' | 'sdk' | 'demo' | 'off'>(DEMO ? 'demo' : 'loading')
  const [chooser, setChooser] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (DEMO || NATIVE) return
    let alive = true
    providers ??= api('/auth/providers')
    providers.then(async (p) => {
      if (!p.google.enabled) { if (alive) setMode('off'); return }
      await loadScript()
      if (!alive || !ref.current || !window.google) return
      window.google.accounts.id.initialize({ client_id: p.google.clientId, callback: (r) => cb.current(r.credential) })
      window.google.accounts.id.renderButton(ref.current, { type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular', text, width, logo_alignment: 'left', locale: 'ko' })
      setMode('sdk')
    }).catch(() => alive && setMode('off'))
    return () => { alive = false }
  }, [text, width])

  // 안드로이드 앱(WebView) 안에서는 Google이 OAuth를 막으므로 버튼 대신 안내만 둔다
  if (NATIVE && !DEMO) return <p className="text-center text-xs text-sub">앱에서는 사번으로 로그인합니다. 구글 로그인은 웹 브라우저에서 쓸 수 있습니다.</p>

  return (
    <div style={{ width: '100%', maxWidth: width }} className="mx-auto">
      <div ref={ref} className={mode === 'sdk' ? 'flex justify-center' : 'hidden'} />
      {mode !== 'sdk' && (
        <GoogleBrandButton text={text} disabled={mode === 'loading'}
          onClick={() => (mode === 'demo' ? setChooser(true) : setNote('구글 로그인이 아직 설정되지 않았습니다 — 서버에 GOOGLE_CLIENT_ID를 넣으면 켜집니다'))} />
      )}
      {note && <p className="mt-2 text-center text-xs text-sub">{note}</p>}
      {chooser && <DemoChooser onClose={() => setChooser(false)} onPick={(e) => { setChooser(false); cb.current(e) }} />}
    </div>
  )
}
