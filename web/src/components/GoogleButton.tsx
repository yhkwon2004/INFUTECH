import { useEffect, useRef, useState } from 'react'
import { api } from '../api'

/* Google Identity Services — https://developers.google.com/identity/gsi/web
   버튼을 누르면 구글이 ID 토큰(credential, JWT)을 돌려주고, 서버가 그 서명을 검증한다. */
declare global {
  interface Window {
    google?: { accounts: { id: {
      initialize(o: { client_id: string; callback(r: { credential: string }): void; ux_mode?: string }): void
      renderButton(el: HTMLElement, o: Record<string, unknown>): void
    } } }
  }
}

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

/** 구글 로그인 버튼. 서버에 클라이언트 ID가 없으면 아무것도 그리지 않는다. */
export default function GoogleButton({ onCredential, text = 'continue_with', width = 320 }: {
  onCredential(credential: string): void; text?: 'continue_with' | 'signin_with' | 'signup_with'; width?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const cb = useRef(onCredential)
  cb.current = onCredential
  const [state, setState] = useState<'loading' | 'ready' | 'off' | 'error'>('loading')

  useEffect(() => {
    let alive = true
    providers ??= api('/auth/providers')
    providers.then(async (p) => {
      if (!p.google.enabled) { if (alive) setState('off'); return }
      await loadScript()
      if (!alive || !ref.current || !window.google) return
      window.google.accounts.id.initialize({ client_id: p.google.clientId, callback: (r) => cb.current(r.credential) })
      window.google.accounts.id.renderButton(ref.current, { theme: 'outline', size: 'large', shape: 'rectangular', text, width, locale: 'ko' })
      setState('ready')
    }).catch(() => alive && setState('error'))
    return () => { alive = false }
  }, [text, width])

  if (state === 'off') return null
  return (
    <div>
      <div ref={ref} className="flex min-h-10 justify-center" />
      {state === 'error' && <p className="mt-1 text-center text-xs text-sub">구글 로그인을 불러오지 못했습니다</p>}
    </div>
  )
}
