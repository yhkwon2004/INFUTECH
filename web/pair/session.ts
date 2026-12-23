import { useCallback, useEffect, useRef, useState } from 'react'
import type { Action, Role, State } from './model'

export type Channel = {
  state: State
  busy: boolean
  act: (action: Action) => Promise<State | false>
  sync: () => Promise<void>
}

class HttpError extends Error {
  constructor(public status: number) { super() }
}

async function request(role: Role, endpoint: 'session'|'state'|'action', body?: object): Promise<State> {
  const res = await fetch('/' + role + '/api/v1/' + endpoint, {
    method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
    headers: { 'X-Infulab': '1', ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) throw new HttpError(res.status)
  const next: State = await res.json()
  if (next.role !== role || !Number.isSafeInteger(next.revision) || !Number.isFinite(next.now) ||
      !Array.isArray(next.beds) || (role !== 'nurse' && next.beds.length > 1) ||
      (role === 'guardian' && next.beds.length &&
        (!next.sharedUntil || next.sharedUntil <= next.now || next.beds.some(b => b.name || b.drug || b.flowMlh != null)))) {
    throw new Error('Invalid view')
  }
  return next
}

export function useSession(role: Role) {
  const [state, setState] = useState<State|null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(''), 6500)
    return () => window.clearTimeout(id)
  }, [notice])
  const initialized = useRef(false)
  const inFlight = useRef(false)
  const changing = useRef(false)
  const seq = useRef(0)
  const expiry = useRef(0)
  const clear = useCallback((error: boolean) => {
    seq.current++
    window.clearTimeout(expiry.current)
    setState(null)
    setFailed(error)
  }, [])
  const display = useCallback((next: State) => {
    window.clearTimeout(expiry.current)
    let ttl = 8000
    if (next.role === 'guardian' && next.sharedUntil) ttl = Math.min(ttl, next.sharedUntil-next.now)
    expiry.current = window.setTimeout(() => clear(true), ttl)
    setState(next)
    setFailed(false)
  }, [clear])

  const sync = useCallback(async () => {
    if (inFlight.current || changing.current || document.hidden) return
    inFlight.current = true
    const serial = ++seq.current
    try {
      const next = await (initialized.current ? request(role, 'state') : request(role, 'session', {})).catch((error) => {
        if (error instanceof HttpError && error.status === 401 && seq.current === serial) {
          return request(role, 'session', {})
        }
        throw error
      })
      if (serial === seq.current) { initialized.current = true; display(next) }
    } catch {
      if (serial === seq.current) clear(true)
    } finally {
      inFlight.current = false
    }
  }, [role, display, clear])

  useEffect(() => {
    const hide = () => clear(false)
    const visibility = () => { if (document.hidden) hide(); else void sync() }
    const offline = () => clear(true)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', visibility)
    window.addEventListener('offline', offline)
    window.addEventListener('online', sync)
    const timer = window.setInterval(sync, 2000)
    void sync()
    return () => {
      hide()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', visibility)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', sync)
    }
  }, [sync, clear])

  async function act(action: Action) {
    if (!state || changing.current || document.hidden) return false
    changing.current = true
    setBusy(true)
    setNotice('')
    const serial = ++seq.current
    try {
      const requestId = Array.from(crypto.getRandomValues(new Uint32Array(4)), v => v.toString(16).padStart(8,'0')).join('')
      const next = await request(role, 'action', {...action, revision: state.revision, requestId})
      if (serial !== seq.current) return false
      const {issued, ...visible} = next
      display(visible)
      return issued ? next : visible
    } catch (e) {
      if ((action.type === 'pair' || action.type === 'link') && e instanceof HttpError && [400,403,429].includes(e.status)) {
        setNotice(e.status === 429 ? '시도가 많아요. 1분 뒤에 다시 시도해 주세요.' : '코드가 맞지 않거나 만료됐어요. 새 연결 코드를 확인해 주세요.')
        return false
      }
      if (action.type === 'call') setNotice('호출 접수를 확인할 수 없어요. 병실 호출벨을 눌러 주세요.')
      else if (e instanceof HttpError && e.status === 409) setNotice('상태가 변경됐습니다. 최신 정보를 확인하고 다시 시도해 주세요.')
      else setNotice('처리 결과를 확인할 수 없습니다. 연결 상태를 확인해 주세요.')
      if (serial === seq.current) clear(true)
      return false
    } finally {
      setBusy(false)
      changing.current = false
      if (!document.hidden) void sync()
    }
  }
  return {state, failed, busy, act, sync, notice, dismiss: () => setNotice('')}
}
