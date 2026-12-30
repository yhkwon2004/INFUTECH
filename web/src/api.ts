import { useAuth } from './store'

/** VITE_DEMO=1 빌드: 서버 없이 브라우저 안 데모 병동으로 동작 (Vercel 미리보기) */
export const DEMO = import.meta.env.VITE_DEMO === '1'

let demoModule: Promise<typeof import('./demo/server')> | undefined
/** 데모 병동 코드. 데모 빌드에서만 부르므로 실서비스 묶음에는 들어가지 않는다. */
export const loadDemo = () => (demoModule ??= import('./demo/server'))

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: Record<string, unknown>) { super(message) }
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const session = useAuth.getState()
  const { token } = session
  // 토큰 문자열이 재사용돼도 로그인 당시와 다른 세션에는 성공·401 모두 적용하지 않는다.
  function checkSession() {
    if (useAuth.getState() !== session) throw new DOMException('이전 로그인 요청', 'AbortError')
  }
  if (DEMO) {
    const [demo] = await Promise.all([loadDemo(), new Promise((r) => setTimeout(r, 120))])
    checkSession()
    try { return demo.demoApi(init.method ?? 'GET', path, init.json as Record<string, unknown> | undefined, token) as T }
    catch (e) {
      if (e instanceof demo.DemoError) {
        if (e.status === 401 && token) useAuth.getState().logout()
        throw new ApiError(e.status, e.message, e.body)
      }
      throw e
    }
  }
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) }
  if (token) headers.Authorization = `Bearer ${token}`
  let body = init.body
  if (init.json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(init.json) }
  const res = await fetch(`/api/v1${path}`, { ...init, headers, body })
  checkSession()
  if (res.status === 401 && token) { useAuth.getState().logout(); throw new ApiError(401, '로그인이 만료되었습니다') }
  if (!res.ok) {
    let msg = res.statusText
    let body: Record<string, unknown> | undefined
    try { body = await res.json(); msg = (body?.message as string) || msg } catch { /* 본문 없음 */ }
    throw new ApiError(res.status, msg, body)
  }
  const text = await res.text()
  checkSession()
  return (text ? JSON.parse(text) : undefined) as T
}

export const post = <T = unknown>(path: string, json?: unknown) => api<T>(path, { method: 'POST', json: json ?? {} })

export const del = <T = unknown>(path: string) => api<T>(path, { method: 'DELETE' })
