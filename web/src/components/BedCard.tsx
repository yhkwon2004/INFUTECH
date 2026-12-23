import { BatteryLow, Bell, Plus, WifiOff } from 'lucide-react'
import { COLOR, eta, hasReading, infusionState, LABEL } from '../fmt'
import type { BedView } from '../types'

export default function BedCard({ bed, onOpen, onAdmit }: { bed: BedView; onOpen(): void; onAdmit(): void }) {
  if (!bed.patient) {
    return (
      <button onClick={onAdmit} className="group flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-line bg-white p-4 text-sub transition hover:border-brand/40 hover:bg-brand-soft/40">
        <div className="text-sm font-semibold text-ink">{bed.label}</div>
        <div className="text-sm">비어있음</div>
        <div className="grid h-14 w-14 place-items-center rounded-xl bg-line/60 text-sub group-hover:bg-brand-soft group-hover:text-brand"><Plus size={26} /></div>
        <div className="text-sm font-semibold text-brand">환자 등록</div>
      </button>
    )
  }
  const c = COLOR[bed.color]
  const badge = bed.color === 'GRAY' ? bed.statusText : c.label
  const urgent = bed.color === 'RED'
  const call = bed.openAlerts.some((a) => a.type === 'NURSE_CALL')
  const lowBat = (bed.pole?.batteryPct ?? 100) < 20 && !bed.pole?.usbPower
  const active = bed.infusions.filter((i) => ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(i.status))
  return (
    <button onClick={onOpen}
      className={`relative flex min-h-52 flex-col rounded-xl border bg-white p-4 text-left transition hover:border-brand/40 hover:shadow-sm ${urgent ? 'border-danger pulse-red' : 'border-line'}`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-semibold text-sub">{bed.label}</div>
          <div className="mt-0.5 text-base font-semibold text-ink">{bed.patient.maskedName}</div>
        </div>
        <div className="flex items-center gap-1.5">
          {call && <span className="flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn"><Bell size={12} />호출</span>}
          {lowBat && <BatteryLow size={16} className="text-danger" />}
          {bed.pole && !bed.pole.online && <WifiOff size={16} className="text-off" />}
          <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.bg} ${c.text}`}><i className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />{badge}</span>
        </div>
      </div>
      {bed.statusText !== badge && <div className="mt-1 text-xs text-sub">{bed.statusText}</div>}
      <div className="mt-4 flex-1 space-y-3">
        {active.length === 0 && <div className="text-sm text-sub">진행 중인 투여 없음</div>}
        {active.map((i) => {
          const ic = COLOR[i.color]
          const measured = hasReading(i)
          return (
            <div key={i.id}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate text-ink"><span className="text-sub">CH{i.channel}</span> {i.drugName}</span>
                <span className="tabular shrink-0 font-semibold text-ink">{measured ? `${Math.round(i.remainingPct)}%` : '—'}</span>
              </div>
              {measured && (
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/70">
                  <div className={`h-full rounded-full ${ic.bar} transition-all duration-700`} style={{ width: `${i.remainingPct}%` }} />
                </div>
              )}
              <div className="tabular mt-1 flex justify-between text-xs text-sub">
                <span>
                  {!measured ? infusionState(i)
                    : `${i.flowMlh?.toFixed(0) ?? '—'} mL/h${i.label && i.label !== 'NORMAL' ? ` · ${LABEL[i.label]}` : ''}`}
                </span>
                {measured && <span>{Math.round(i.remainingMl)} mL · {eta(i)}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </button>
  )
}
