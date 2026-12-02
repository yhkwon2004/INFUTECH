import { Bell, Plus, WifiOff } from 'lucide-react'
import { COLOR, eta } from '../fmt'
import type { BedView } from '../types'

/** 침상 카드 — 한눈에 볼 것만: 이름 · 상태 한 줄 · 채널별 잔량 막대와 종료 시각. 그래프·수치 상세는 클릭 후. */
export default function BedCard({ bed, onOpen, onAdmit }: { bed: BedView; onOpen(): void; onAdmit(): void }) {
  if (!bed.patient) {
    return (
      <button onClick={onAdmit} className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-600">
        <span className="text-sm font-semibold">{bed.label}</span>
        <Plus size={20} />
        <span className="text-xs">환자 등록</span>
      </button>
    )
  }
  const c = COLOR[bed.color]
  const call = bed.openAlerts.some((a) => a.type === 'NURSE_CALL')
  const active = bed.infusions.filter((i) => ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(i.status))
  return (
    <button onClick={onOpen}
      className={`flex min-h-36 flex-col rounded-xl border border-slate-200 border-l-4 bg-white p-4 text-left transition hover:shadow-md ${c.ring.replace('border-', 'border-l-')} ${bed.color === 'RED' ? 'pulse-red' : ''}`}>
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-400">{bed.label}</span>
        {call && <Bell size={14} className="text-amber-500" />}
        {bed.pole && !bed.pole.online && <WifiOff size={14} className="text-slate-400" />}
      </div>
      <div className="mt-0.5 flex items-baseline justify-between gap-2">
        <span className="text-base font-bold text-slate-900">{bed.patient.maskedName}</span>
        <span className={`text-sm font-semibold ${c.text}`}>{bed.statusText}</span>
      </div>
      <div className="mt-3 space-y-2">
        {active.length === 0 && <div className="text-xs text-slate-400">투여 없음</div>}
        {active.map((i) => {
          const pct = Math.max(0, Math.min(100, i.remainingPct))
          return (
            <div key={i.id} className="flex items-center gap-2 text-xs">
              <span className="w-8 shrink-0 text-slate-400">CH{i.channel}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${COLOR[i.color].bar} transition-all duration-700`} style={{ width: `${pct}%` }} />
              </div>
              <span className="tabular w-9 shrink-0 text-right font-semibold text-slate-700">{Math.round(pct)}%</span>
              <span className="tabular w-16 shrink-0 text-right text-slate-400">{i.status === 'RUNNING' ? eta(i.etaAt) : i.status === 'PAUSED' ? '중지' : '대기'}</span>
            </div>
          )
        })}
      </div>
    </button>
  )
}
