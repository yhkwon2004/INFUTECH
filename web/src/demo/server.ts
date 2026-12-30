/**
 * 데모 모드 — 서버 · 장치 없이 브라우저 안에서 병동 전체를 돌린다 (VITE_DEMO=1 빌드, Vercel 체험 사이트).
 * api() 는 실제 서버 대신 demoApi 로, 실시간 연결은 startDemo 로 온다. 실서비스 빌드에는 이 폴더가 들어가지 않는다.
 *
 * 흉내가 아니라 같은 계산을 한다:
 *   가상 폴대(device · bag)  1초마다 무게를 만들어 실제 엣지 코어(../edge/core.ts, 펌웨어와 같은 골든 벡터로 검사)에 넣는다
 *   서버 규칙(ingest · rules · alerts · infusions · views)  server/ 의 서비스와 같은 조건 · 같은 문구
 *   시연 진행(director · engine)  발표자가 고른 침상에 '원인'만 넣는다 — 알림은 위 경로를 거쳐 실제와 같은 시간에 난다
 * 조작법과 실제 제품과 다른 점은 docs/DEMO.md.
 */
import { demoWorld, flush } from './engine'
import { route } from './rest'

export { DemoError } from './rest'
export { demo, startDemo, type Emit } from './engine'
export type { CauseView, LogEntry, Snapshot, TargetView, Tone, TriggerKind } from './director'

export function demoApi(method: string, path: string, body: Record<string, unknown> | undefined, token?: string): unknown {
  const w = demoWorld()
  try { return route(w, method, path, body, token) }
  finally { flush() }                                      // 바뀐 침상 · 알림을 다음 박자까지 기다리지 않고 바로 보낸다
}
