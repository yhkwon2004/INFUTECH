import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Keyboard, Pause, Play, Presentation, RotateCcw } from 'lucide-react'
import { api } from '../api'
import { DEMO_KINDS, demoControl } from '../demo/server'
import { useWard } from '../store'
import type { Overview } from '../types'

/**
 * 시연 패널 (데모 빌드에서만). 발표자가 병동 환경을 바꾸고, 기다리지 않고 원하는 상황을 바로 낸다.
 * 화면 아래에 붙어 있어 침상과 실시간 알림을 가리지 않는다. 접어 두어도 단축키는 그대로 듣는다.
 * 자동 재생을 켜 두면 5분 주기 시점표대로 상황이 이어지고, 다음 상황까지 남은 시간이 보인다.
 */
const KEYS: Record<string, string> = {
  fast_flow: '1', occlusion: '2', slow_flow: '3', line_pull: '4', sway: '5', sensor_error: '6', low_volume: '7', call: '8',
  pole_fall: '9', offline: '0', battery: '-',
}
const BY_KEY = Object.fromEntries(Object.entries(KEYS).map(([kind, key]) => [key, kind]))
const OPEN_KEY = 'infu-demo-panel'
const SHORTCUTS: [string, string][] = [
  ['1 ~ 8', '과속 · 막힘 · 저속 · 라인 당김 · 흔들림 · 센서 오류 · 잔량 부족 · 환자 호출'],
  ['9 · 0 · -', '폴대 전도 · 연결 끊김 · 배터리 부족'],
  ['[  ]', '상황을 낼 침상 바꾸기'], ['A', '자동 재생 켜기 · 끄기'], ['H', '패널 접기 · 펼치기'], ['Shift + R', '처음부터'], ['?', '이 도움말'],
]

export default function DemoPanel() {
  const [open, setOpen] = useState(() => localStorage.getItem(OPEN_KEY) === '1')   // 처음에는 접힌 채로, 그 뒤에는 마지막 상태로
  const [st, setSt] = useState(demoControl.get())
  const [bed, setBed] = useState('')
  const [msg, setMsg] = useState('')
  const [help, setHelp] = useState(false)
  const root = useRef<HTMLElement>(null)
  useEffect(() => { const id = setInterval(() => setSt(demoControl.get()), 500); return () => clearInterval(id) }, [])
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(''), 6000); return () => clearTimeout(id) }, [msg])
  useEffect(() => { localStorage.setItem(OPEN_KEY, open ? '1' : '0') }, [open])
  // 침상 상세(오른쪽 서랍)가 패널을 덮지 않도록 패널 높이를 알려 준다
  useEffect(() => {
    const el = root.current
    if (!el) return
    const set = () => document.documentElement.style.setProperty('--demo-bar-h', `${el.offsetHeight}px`)
    const ro = new ResizeObserver(set); ro.observe(el); set()
    return () => { ro.disconnect(); document.documentElement.style.removeProperty('--demo-bar-h') }
  }, [])

  /** 환경을 바꾸거나 처음부터 다시 하면 병동을 통째로 다시 읽는다 (지난 알림 · 열어 둔 침상도 비운다) */
  const reload = useCallback(() => {
    setBed('')
    api<Overview>('/ward/overview').then((o) => useWard.getState().resync(o, { fresh: true })).catch(() => undefined)
  }, [])
  const fire = useCallback((kind: string, target: string) => setMsg(demoControl.trigger(kind, target || undefined)), [])
  const restart = useCallback(() => { demoControl.restart(); reload(); setMsg('처음부터 다시 시작했습니다') }, [reload])

  // 단축키 — 글자를 입력하는 중이거나 Ctrl · Alt · ⌘ 와 함께 누른 키는 건드리지 않는다
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return
      if (document.querySelector('[data-modal]')) return          // 등록 · 처방 같은 대화상자 뒤에서 병동이 바뀌지 않게
      const now = demoControl.get()
      const k = e.code                                            // 글자 키는 자판 위치로 — 한글 입력 상태에서도 듣는다
      if (BY_KEY[e.key]) fire(BY_KEY[e.key], bed)
      else if (e.key === '[' || e.key === ']') {
        const list = ['', ...now.beds.map((b) => b.label)]
        setBed(list[(list.indexOf(bed) + (e.key === ']' ? 1 : list.length - 1)) % list.length])
      } else if (k === 'KeyA' && !e.shiftKey) { demoControl.setAuto(!now.auto); setMsg(now.auto ? '자동 재생을 껐습니다 — 시점표가 멈춥니다' : '자동 재생을 켰습니다') }
      else if (k === 'KeyH' && !e.shiftKey) setOpen((v) => !v)
      else if (k === 'KeyR' && e.shiftKey) restart()
      else if (e.key === '?') { setOpen(true); setHelp((v) => !v) }
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [bed, fire, restart])

  const env = demoControl.envs.find((e) => e.key === st.env)!
  const speed = st.speed === 1 ? '실시간' : `${st.speed}배속`
  const next = st.auto && st.next ? `다음 ${st.next.label} · ${st.next.bed} · ${st.next.inSec}초 뒤` : '자동 재생 꺼짐 — 시점표가 멈추고, 누른 상황과 잔량 알림만 나옵니다'
  const field = 'h-10 rounded-lg border border-line bg-white px-2 text-sm outline-none focus:border-brand'
  const tool = 'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-ink hover:bg-canvas'

  if (!open) return (
    <aside ref={root} aria-label="시연 패널" className="shrink-0 border-t border-line bg-white">
      <button onClick={() => setOpen(true)} aria-expanded={false} aria-label="시연 패널 열기"
        className="flex h-11 w-full items-center gap-2 px-4 text-left text-sm hover:bg-canvas lg:px-8">
        <Presentation size={16} className="shrink-0 text-brand" />
        <b className="shrink-0 font-semibold text-ink">시연 패널</b>
        <span className="tabular min-w-0 flex-1 truncate text-xs text-sub">{env.name} · {speed} · {next}</span>
        {msg ? <span className="min-w-0 max-w-[50%] truncate text-xs font-semibold text-brand" role="status">{msg}</span>
          : <span className="hidden shrink-0 text-xs text-sub sm:inline">숫자 키로 상황 내기 · H 로 펼치기</span>}
        <ChevronUp size={16} className="shrink-0 text-sub" />
      </button>
    </aside>
  )
  return (
    <aside ref={root} aria-label="시연 패널" className="max-h-[60vh] shrink-0 overflow-y-auto border-t border-line bg-white px-4 py-2.5 lg:px-8">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <span className="flex shrink-0 items-center gap-2 pr-1 text-sm font-semibold text-ink"><Presentation size={16} className="text-brand" />시연 패널</span>
        <select className={field} value={st.env} onChange={(e) => { demoControl.setEnv(e.target.value); reload() }} aria-label="병동 환경" title={env.desc}>
          {demoControl.envs.map((e) => <option key={e.key} value={e.key}>{e.name}</option>)}
        </select>
        <button onClick={() => demoControl.setAuto(!st.auto)} aria-pressed={st.auto} title="자동 재생 (A)"
          className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ${st.auto ? 'bg-brand text-white' : 'border border-line text-ink hover:bg-canvas'}`}>
          {st.auto ? <Pause size={16} /> : <Play size={16} />}{st.auto ? '자동 재생 중' : '자동 재생 꺼짐'}
        </button>
        <select className={`${field} font-semibold`} value={st.speed} onChange={(e) => demoControl.setSpeed(Number(e.target.value))} aria-label="재생 속도">
          <option value={1}>실시간</option><option value={5}>5배속</option><option value={10}>10배속</option><option value={30}>30배속</option>
        </select>
        <button onClick={restart} className={tool} title="처음부터 (Shift + R)"><RotateCcw size={16} />처음부터</button>
        <div className="min-w-40 flex-1 px-1">
          {msg ? <p className="truncate text-xs font-semibold text-brand" role="status">{msg}</p>
            : <p className="tabular truncate text-xs text-sub">{st.auto && st.next
              ? <>다음 <b className="text-ink">{st.next.label}</b> · {st.next.bed} · {st.next.inSec}초 뒤</> : next}</p>}
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-line/70" role="progressbar" aria-label="5분 주기 진행" aria-valuemin={0} aria-valuemax={st.cycle} aria-valuenow={st.cyc}>
            <div className="h-full bg-brand" style={{ width: `${(100 * st.cyc) / st.cycle}%` }} />
          </div>
        </div>
        <button onClick={() => setHelp((v) => !v)} aria-expanded={help} className={tool} title="단축키 (?)"><Keyboard size={16} /><span className="hidden sm:inline">단축키</span></button>
        <button onClick={() => setOpen(false)} aria-expanded aria-label="시연 패널 접기" title="접기 (H)" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-canvas"><ChevronDown size={16} /></button>
      </div>

      {help && (
        <dl className="mt-3 grid gap-x-6 gap-y-1 rounded-lg bg-canvas p-3 text-xs text-sub sm:grid-cols-2">
          {SHORTCUTS.map(([k, v]) => <div key={k} className="flex gap-3"><dt className="tabular w-20 shrink-0 font-semibold text-ink">{k}</dt><dd>{v}</dd></div>)}
          <p className="sm:col-span-2">패널을 접어 두어도 단축키는 듣습니다. 글자를 입력하는 칸 안이나 대화상자가 열려 있을 때는 듣지 않습니다.</p>
        </dl>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <select className={field} value={bed} onChange={(e) => setBed(e.target.value)} aria-label="상황을 낼 침상" title="상황을 낼 침상 — [ ] 키로 바꾸기">
          <option value="">침상 자동</option>
          {st.beds.map((b) => <option key={b.label} value={b.label}>{b.label} {b.name}</option>)}
        </select>
        {DEMO_KINDS.map((k, n) => (
          <span key={k.key} className="contents">
            {k.group === 'device' && DEMO_KINDS[n - 1]?.group !== 'device' && (
              <span className="ml-1 shrink-0 border-l border-line pl-2.5 text-xs font-semibold text-sub" title="데이터셋에 없는 장치 상황 — 알림이 뜨고 풀리는 흐름만 재현합니다">장치</span>
            )}
            <button onClick={() => fire(k.key, bed)} title={`${k.hint} (${KEYS[k.key]})`}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm font-semibold text-ink hover:border-brand hover:bg-brand-soft">
              <kbd className="tabular hidden font-sans text-xs font-normal text-sub 2xl:inline">{KEYS[k.key]}</kbd>{k.label}
            </button>
          </span>
        ))}
      </div>
    </aside>
  )
}
