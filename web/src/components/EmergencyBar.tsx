import { useState } from 'react'
import { Check, Siren } from 'lucide-react'
import { post } from '../api'
import { useNow } from '../clock'
import { useWard } from '../store'
import { elapsed } from '../fmt'
import { bedOf, plain } from './AlertItem'
import type { AlertView } from '../types'

/**
 * 응급 띠 — 확인되지 않은 응급 알림이 있으면 어느 화면에서든 맨 위에 뜬다.
 * 가장 오래 기다린 알림을 보여 주고, 여기서 바로 침상을 열거나 확인할 수 있다.
 */
export default function EmergencyBar() {
  const alerts = useWard((s) => s.alerts)
  const urgent = alerts.filter((a) => a.status === 'OPEN' && a.severity === 'EMERGENCY')
  const beds = useWard((s) => s.overview?.beds)
  const upsert = useWard((s) => s.upsertAlert)
  const openBed = useWard((s) => s.openBed)
  const now = useNow()
  const [busy, setBusy] = useState(false)
  if (!urgent.length) return null
  const a = urgent.reduce((x, y) => (x.createdAt <= y.createdAt ? x : y))
  const bed = bedOf(a, beds)
  const ack = async () => {
    setBusy(true)
    try { upsert(await post<AlertView>(`/alerts/${a.id}/ack`)) } catch { /* 알림 목록에서 다시 누를 수 있다 */ } finally { setBusy(false) }
  }
  return (
    <div role="alert" className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 bg-danger px-4 py-2.5 text-white lg:px-8">
      <div className="flex min-w-0 flex-[1_1_16rem] items-center gap-3">
        <Siren size={20} className="shrink-0 siren" />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">
            응급 {urgent.length > 1 && <span className="tabular">{urgent.length}건 </span>}· {a.bedLabel ?? a.poleId} {a.patientName}
            {a.escalationLevel > 0 && <span className="ml-2 rounded-full bg-white px-1.5 py-0.5 text-xs font-semibold text-danger">미확인 · 수간호사에게 승격</span>}
          </div>
          <div className="truncate text-sm">{plain(a.message)}</div>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <span className="tabular mr-1 text-base font-semibold" title="알림이 뜬 뒤 흐른 시간">{elapsed(a.createdAt, now)}</span>
        {bed && <button onClick={() => openBed(bed.bedId)} className="h-10 rounded-lg border border-white/50 px-3.5 text-sm font-semibold hover:bg-white/10">침상 보기</button>}
        <button disabled={busy} onClick={ack} className="inline-flex h-10 items-center gap-1 rounded-lg bg-white px-3.5 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60">
          <Check size={16} />확인 · 조치
        </button>
      </div>
    </div>
  )
}
