import { BatteryLow, Bell, BrainCircuit, CircleCheck, Plus, Siren, TriangleAlert, WifiOff } from 'lucide-react'
import { useNow } from '../clock'
import { alertReason, COLOR, elapsed, eta, hasReading, infusionState, LABEL } from '../fmt'
import { sortAlerts } from '../store'
import type { BedView } from '../types'

/**
 * 침상 카드 맨 위 상태 한 줄: 열린 알림(사유 · 채널 · 경과 시간) > AI 확인 중 > 확인 뒤 회복 확인 중.
 * 알림 줄의 사유 · 채널 · 경과 시간은 모두 같은 알림(가장 급하고 가장 최근 것)에서 가져온다.
 */
function StatusLine({ bed }: { bed: BedView }) {
  const now = useNow()
  const top = sortAlerts(bed.openAlerts)[0]
  if (top) {
    const urgent = top.severity === 'EMERGENCY'
    const Icon = urgent ? Siren : top.type === 'NURSE_CALL' ? Bell : TriangleAlert
    const more = bed.openAlerts.length - 1
    return (
      <div className={`mt-3 flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm ${urgent ? 'bg-danger-soft' : 'bg-warn-soft'}`}>
        <Icon size={16} className={`shrink-0 ${urgent ? 'text-danger' : 'text-warn'}`} />
        <span className="min-w-0 flex-1 truncate font-semibold text-ink">
          {alertReason(top)}{top.channel ? ` · CH${top.channel}` : ''}{more > 0 && <span className="font-normal text-sub"> 외 {more}건</span>}
        </span>
        {top.escalationLevel > 0 && <span className="shrink-0 text-xs font-semibold text-danger">승격</span>}
        <span className="tabular shrink-0 text-xs text-sub">{elapsed(top.createdAt, now)}</span>
      </div>
    )
  }
  const suspect = bed.infusions.find((i) => i.fsm === 'SUSPECT' && i.label && i.label !== 'NORMAL')
  if (suspect) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-lg bg-warn-soft px-2.5 py-2 text-sm">
        <BrainCircuit size={16} className="shrink-0 text-warn" />
        <span className="min-w-0 flex-1 truncate font-semibold text-ink">AI 확인 중 · CH{suspect.channel} {LABEL[suspect.label!]}</span>
      </div>
    )
  }
  const recover = bed.infusions.find((i) => i.fsm === 'RECOVER')
  if (recover) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-lg bg-canvas px-2.5 py-2 text-sm">
        <CircleCheck size={16} className="shrink-0 text-sub" />
        <span className="min-w-0 flex-1 truncate text-ink">확인됨 · CH{recover.channel} 정상 회복 확인 중</span>
      </div>
    )
  }
  return null
}

export default function BedCard({ bed, onOpen, onAdmit }: { bed: BedView; onOpen(): void; onAdmit(): void }) {
  if (!bed.patient) {
    // 빈 침상은 자리만 지킨다 — 환자가 있는 침상이 먼저 읽히게 낮고 조용하게
    return (
      <button onClick={onAdmit} className="group flex min-h-[72px] items-center justify-between gap-3 rounded-xl border border-dashed border-line bg-white px-4 text-left text-sub transition hover:border-brand/40 hover:bg-brand-soft/40">
        <span>
          <span className="block text-sm font-semibold text-ink">{bed.label}</span>
          <span className="block text-xs">빈 침상</span>
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand"><Plus size={16} />환자 등록</span>
      </button>
    )
  }
  const c = COLOR[bed.color]
  const badge = bed.color === 'GRAY' ? bed.statusText : c.label
  const urgent = bed.color === 'RED'
  const call = bed.openAlerts.some((a) => a.type === 'NURSE_CALL')
  const callOnTop = sortAlerts(bed.openAlerts)[0]?.type === 'NURSE_CALL'
  const lowBat = (bed.pole?.batteryPct ?? 100) < 20 && !bed.pole?.usbPower
  const active = bed.infusions.filter((i) => ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(i.status))
  return (
    <button onClick={onOpen}
      className={`relative flex min-h-52 flex-col rounded-xl border bg-white p-4 text-left transition hover:shadow-sm ${urgent ? 'border-danger pulse-red' : 'border-line hover:border-brand/40'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-sub">{bed.label}</div>
          <div className="mt-0.5 truncate text-base font-semibold text-ink">{bed.patient.maskedName}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {call && !callOnTop && <span className="flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn"><Bell size={12} />호출</span>}
          {lowBat && <span title="폴대 배터리 부족"><BatteryLow size={16} className="text-danger" /></span>}
          {bed.pole && !bed.pole.online && <span title="폴대 연결 끊김"><WifiOff size={16} className="text-off" /></span>}
          <span className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.bg} ${c.text}`}><i className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />{badge}</span>
        </div>
      </div>
      <StatusLine bed={bed} />
      <div className="mt-4 flex-1 space-y-3">
        {active.length === 0 && <div className="text-sm text-sub">진행 중인 투여 없음</div>}
        {active.map((i) => {
          const ic = COLOR[i.color]
          const measured = hasReading(i)
          return (
            <div key={i.id}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate text-ink" title={i.drugName}><span className="text-sub">CH{i.channel}</span> {i.drugName}</span>
                <span className="tabular shrink-0 font-semibold text-ink">{measured ? `${i.remainingPct.toFixed(1)}%` : '—'}</span>
              </div>
              {measured && (
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/70">
                  <div className={`h-full rounded-full ${ic.bar} transition-all duration-700`} style={{ width: `${i.remainingPct}%` }} />
                </div>
              )}
              <div className="tabular mt-1 flex justify-between gap-2 text-xs text-sub">
                <span className="truncate">
                  {!measured ? infusionState(i)
                    : `${i.flowMlh?.toFixed(0) ?? '—'} mL/h${i.label && i.label !== 'NORMAL' ? ` · ${LABEL[i.label]}` : ''}`}
                </span>
                {measured && <span className="shrink-0">{i.remainingMl.toFixed(1)} mL · {eta(i)}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </button>
  )
}
