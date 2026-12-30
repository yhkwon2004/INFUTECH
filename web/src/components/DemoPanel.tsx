import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Pause, Play, Presentation, RotateCcw } from 'lucide-react'
import { DEMO_KINDS, demoControl } from '../demo/server'
import { refresh } from '../live'

/**
 * 시연 패널 (데모 빌드에서만). 발표자가 병동 환경을 바꾸고, 기다리지 않고 원하는 상황을 바로 낸다.
 * 자동 재생을 켜 두면 5분 주기 시점표대로 상황이 이어지고, 다음 상황까지 남은 시간이 보인다.
 */
export default function DemoPanel() {
  const [open, setOpen] = useState(false)   // 접힌 채로 시작 — 펼치면 실시간 알림 칸을 가리므로 필요할 때만 연다
  const [st, setSt] = useState(demoControl.get())
  const [bed, setBed] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => { const id = setInterval(() => setSt(demoControl.get()), 500); return () => clearInterval(id) }, [])
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(''), 4000); return () => clearTimeout(id) }, [msg])

  const env = demoControl.envs.find((e) => e.key === st.env)!
  const reload = () => { setBed(''); refresh().catch(() => undefined) }
  const field = 'h-9 w-full rounded-lg border border-line bg-white px-2 text-sm outline-none focus:border-brand'

  if (!open) return (
    <button onClick={() => setOpen(true)} className="fixed bottom-4 right-4 z-40 flex h-11 items-center gap-2 rounded-full bg-navy px-4 text-sm font-semibold text-white shadow-lg" aria-label="시연 패널 열기">
      <Presentation size={16} />시연 패널
      <span className="tabular text-xs font-normal text-white/70">{env.name}{st.auto && st.next ? ` · 다음 ${st.next.label} ${st.next.inSec}초` : ' · 수동'}</span>
      <ChevronUp size={16} />
    </button>
  )
  return (
    <section className="fixed bottom-4 right-4 z-40 w-[340px] max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-white shadow-xl" aria-label="시연 패널">
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Presentation size={16} className="text-brand" />
        <h2 className="text-sm font-semibold">시연 패널</h2>
        <span className="text-xs text-sub">CSV 데이터 · {st.speed === 1 ? '실시간' : `${st.speed}배속`}</span>
        <button onClick={() => setOpen(false)} className="ml-auto rounded-lg p-2 hover:bg-canvas" aria-label="시연 패널 접기"><ChevronDown size={16} /></button>
      </header>
      <div className="space-y-4 p-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-sub">병동 환경</span>
          <select className={field} value={st.env} onChange={(e) => { demoControl.setEnv(e.target.value); reload() }}>
            {demoControl.envs.map((e) => <option key={e.key} value={e.key}>{e.name}</option>)}
          </select>
          <span className="mt-1 block text-xs text-sub">{env.desc}</span>
        </label>

        <div>
          <div className="flex items-center gap-2">
            <button onClick={() => demoControl.setAuto(!st.auto)} aria-pressed={st.auto}
              className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${st.auto ? 'bg-brand text-white' : 'border border-line text-ink'}`}>
              {st.auto ? <Pause size={14} /> : <Play size={14} />}{st.auto ? '자동 재생 중' : '자동 재생 꺼짐'}
            </button>
            <select className="h-9 rounded-lg border border-line bg-white px-2 text-xs font-semibold outline-none focus:border-brand" value={st.speed} onChange={(e) => demoControl.setSpeed(Number(e.target.value))} aria-label="재생 속도">
              <option value={1}>실시간</option><option value={5}>5배속</option><option value={10}>10배속</option><option value={30}>30배속</option>
            </select>
            <button onClick={() => { demoControl.restart(); reload() }} className="flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold hover:bg-canvas"><RotateCcw size={14} />처음부터</button>
          </div>
          {st.auto && st.next && (
            <p className="tabular mt-2 text-xs text-sub" aria-live="off">
              다음: <b className="text-ink">{st.next.label}</b> · {st.next.bed} · {st.next.inSec}초 뒤
            </p>
          )}
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-line/70" role="progressbar" aria-label="5분 주기 진행" aria-valuemin={0} aria-valuemax={st.cycle} aria-valuenow={st.cyc}>
            <div className="h-full bg-brand" style={{ width: `${(100 * st.cyc) / st.cycle}%` }} />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <span className="text-xs font-semibold text-sub">지금 상황 내기</span>
            <select className="ml-auto h-8 rounded-lg border border-line bg-white px-2 text-xs outline-none focus:border-brand" value={bed} onChange={(e) => setBed(e.target.value)} aria-label="상황을 낼 침상">
              <option value="">침상 자동</option>
              {st.beds.map((b) => <option key={b.label} value={b.label}>{b.label} {b.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_KINDS.map((k) => (
              <button key={k.key} onClick={() => setMsg(demoControl.trigger(k.key, bed || undefined))}
                className="flex h-11 flex-col items-start justify-center rounded-lg border border-line px-3 text-left hover:border-brand hover:bg-brand-soft">
                <span className="text-sm font-semibold text-ink">{k.label}</span>
                <span className="text-xs text-sub">{k.hint}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 min-h-4 text-xs text-brand" role="status">{msg}</p>
        </div>
      </div>
    </section>
  )
}
