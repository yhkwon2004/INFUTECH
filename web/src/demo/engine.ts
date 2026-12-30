import type { AlertView, BedView, Overview } from '../types'
import { Director, type Snapshot, type TriggerKind } from './director'
import { DEMO_SEED, MAX_PATIENTS, PREROLL_S, createWorld } from './seed'
import { step } from './sim'
import { alertView, bedView, overview } from './views'
import type { Alert, AlertEvent, World } from './world'

/**
 * 데모 엔진 — 가상 병동을 실제 시계에 맞춰 1초씩 진행하고, 바뀐 침상 · 알림을 화면으로 내보낸다.
 * 실제 구성에서 STOMP 가 하는 일(침상 갱신 · 알림 방송)을 대신한다.
 *
 * 시각: 병동은 가상 시각으로 흐르고, 화면에는 '가상 시각 − 건너뛴 시간'을 낸다. 그래서 시간을 건너뛰어도
 * '지금'은 늘 실제 시계와 같고, 그 전에 있던 일들이 건너뛴 만큼 과거로 밀린다 (미확인 2분 승격 같은 것을 바로 볼 수 있다).
 */
export interface Emit {
  bed(b: BedView): void
  alert(a: AlertView, ev: AlertEvent): void
  /**
   * 시간을 건너뛰었거나 병동을 새로 만들었을 때: 화면이 들고 있던 것을 통째로 바꾼다.
   * fresh = 병동을 새로 만듦, shiftMs = 그 전의 모든 시각이 이만큼 과거로 밀림
   */
  sync(o: Overview, change?: { fresh?: boolean; shiftMs?: number }): void
}

const CATCH_UP_MAX_S = 900       // 탭이 오래 숨어 있었으면 15분만 따라잡고 나머지는 멈춰 있던 것으로 친다
const SKIP_MAX_S = 3600
const STORE_KEY = 'infu-demo'
const LOUD: AlertEvent[] = ['created', 'escalated', 'repeat']

interface Settings { patients: number; auto: boolean }
const clampPatients = (n: number) => Math.max(1, Math.min(MAX_PATIENTS, Math.round(n)))

/** 저장된 설정 → 주소의 ?auto=0|1 · ?patients=2|9 순으로 덮어쓴다 */
function loadSettings(): Settings {
  const s: Settings = { patients: 2, auto: true }
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Partial<Settings>
    if (typeof saved.patients === 'number') s.patients = clampPatients(saved.patients)
    if (typeof saved.auto === 'boolean') s.auto = saved.auto
  } catch { /* 저장소를 쓸 수 없는 브라우저 */ }
  try {
    const q = new URLSearchParams(location.search ?? '')
    if (q.get('auto') === '0' || q.get('auto') === '1') s.auto = q.get('auto') === '1'
    const n = Number(q.get('patients'))
    if (n >= 1) s.patients = clampPatients(n)
  } catch { /* 주소를 읽을 수 없는 환경 */ }
  return s
}

let settings: Settings | undefined
let world: World | undefined
let director: Director | undefined
let emit: Emit | undefined
let ticking = false
const listeners = new Set<() => void>()

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)) } catch { /* 저장소를 쓸 수 없는 브라우저 */ }
}

function build() {
  const s = (settings ??= loadSettings())
  world = createWorld({ patients: s.patients, seed: DEMO_SEED, now: Date.now(), prerollS: PREROLL_S })
  director = new Director(world, s.auto, s.patients)
}

/** 데모 병동 (처음 부를 때 만든다) */
export function demoWorld(): World {
  if (!world) build()
  return world!
}

function run(n: number) {
  const w = world!, d = director!
  for (let k = 0; k < n; k++) { step(w); d.tick() }
}

/** 한 번에 여러 일이 있었던 알림은 한 번만 내보낸다. 아직 미확인이면 '소리가 나야 하는 일'을 앞세운다. */
function coalesce(w: World): [Alert, AlertEvent][] {
  const by = new Map<Alert, AlertEvent[]>()
  for (const { alert, ev } of w.outbox) {
    const list = by.get(alert)
    if (list) list.push(ev); else by.set(alert, [ev])
  }
  return [...by].map(([a, evs]) => [a, (a.status === 'OPEN' && LOUD.find((x) => evs.includes(x))) || evs[evs.length - 1]])
}

const notify = () => listeners.forEach((fn) => fn())

/** 바뀐 침상 · 알림만 내보낸다 */
export function flush() {
  const w = world
  if (!w) return
  const e = emit
  if (e) {
    for (const [a, ev] of coalesce(w)) e.alert(alertView(w, a), ev)
    for (const id of w.dirty) { const b = w.bed(id); if (b) e.bed(bedView(w, b)) }
  }
  w.dirty.clear(); w.outbox.length = 0
  notify()
}

/** 화면 시각이 통째로 바뀌었을 때: 전체를 다시 보낸 뒤, 그 사이의 알림 변화를 알린다 (새 알림은 소리가 난다) */
function sync(change?: { fresh?: boolean; shiftMs?: number }) {
  const w = world
  if (!w) return
  const changes = coalesce(w)
  w.dirty.clear(); w.outbox.length = 0
  const e = emit
  if (e) {
    e.sync(overview(w), change)
    for (const [a, ev] of changes) e.alert(alertView(w, a), ev)
  }
  notify()
}

function loop() {
  const w = world
  if (!w || !emit) return                                 // 보는 화면이 없으면(로그아웃) 쉬고, 다시 연결되면 그동안을 따라잡는다
  const behind = Date.now() - (w.now - w.offset)
  if (behind < -2000) {                                    // 시계가 뒤로 감
    const before = w.offset
    w.offset = w.now - Date.now()
    sync({ shiftMs: w.offset - before })
    return
  }
  let n = Math.floor(behind / 1000)
  if (n < 1) return
  if (n <= CATCH_UP_MAX_S) { run(n); flush(); return }
  w.offset -= (n - CATCH_UP_MAX_S) * 1000
  run(CATCH_UP_MAX_S)
  sync({ shiftMs: -(n - CATCH_UP_MAX_S) * 1000 })
}

/** 화면 연결. 돌려주는 함수를 부르면 그 화면으로는 더 내보내지 않는다. */
export function startDemo(e: Emit): () => void {
  demoWorld()
  emit = e
  if (!ticking) { ticking = true; setInterval(loop, 250) }
  loop()                                                  // 화면이 없던 동안의 시간을 따라잡는다
  return () => { if (emit === e) emit = undefined }
}

/** 시연 패널이 쓰는 조작 */
export const demo = {
  maxPatients: MAX_PATIENTS,
  snapshot(): Snapshot { demoWorld(); return director!.snapshot() },
  subscribe(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn) } },
  /** 지금 넣을 수 없는 이유 (넣을 수 있으면 undefined) */
  can(kind: TriggerKind, bedId: number, ch: number) { demoWorld(); return director!.can(kind, bedId, ch) },
  /** 원인을 넣는다. 직접 조작을 시작하면 자동 시연은 꺼진다. */
  trigger(kind: TriggerKind, bedId: number, ch: number): string | undefined {
    demoWorld()
    const d = director!
    const why = d.can(kind, bedId, ch)
    if (why) return why
    if (d.auto) { d.setAuto(false, '직접 조작 시작 — '); settings!.auto = false; save() }
    const failed = d.trigger(kind, bedId, ch)
    flush()
    return failed
  },
  release(id: number) { demoWorld(); director!.release(id); flush() },
  /** 시간 건너뛰기: 그 사이의 일은 실제와 똑같이 계산된다 */
  skip(seconds: number) {
    const w = demoWorld()
    const n = Math.max(1, Math.min(SKIP_MAX_S, Math.round(seconds)))
    director!.note(`시간 +${n >= 60 ? `${Math.round(n / 60)}분` : `${n}초`} 건너뜀`)
    run(n)
    w.offset += n * 1000
    sync({ shiftMs: n * 1000 })
  },
  setAuto(on: boolean) {
    demoWorld()
    director!.setAuto(on)
    settings!.auto = on; save()
    flush()
  },
  setPatients(n: number) {
    demoWorld()
    settings!.patients = clampPatients(n); save()
    build(); sync({ fresh: true })
  },
  /** 병동을 처음 상태로 되돌린다 */
  reset() { demoWorld(); build(); sync({ fresh: true }) },
}

// 브라우저 콘솔 · 자동 화면 검사에서도 같은 조작을 할 수 있게 열어 둔다 (데모 빌드에만 있는 코드)
if (typeof window !== 'undefined') (window as unknown as { __infuDemo?: typeof demo }).__infuDemo = demo
