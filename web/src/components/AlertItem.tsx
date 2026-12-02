import { useState } from 'react'
import { AlarmClockOff, Check, Siren, TriangleAlert, Info, UserCheck } from 'lucide-react'
import { post } from '../api'
import { useWard } from '../store'
import { ago } from '../fmt'
import Pattern from './Pattern'
import type { AlertView } from '../types'

const STYLE = {
  EMERGENCY: { box: 'border-red-200 bg-red-50', icon: <Siren size={18} className="text-red-600" />, tag: 'bg-red-600' },
  WARNING: { box: 'border-amber-200 bg-amber-50', icon: <TriangleAlert size={18} className="text-amber-600" />, tag: 'bg-amber-500' },
  INFO: { box: 'border-slate-200 bg-slate-50', icon: <Info size={18} className="text-slate-500" />, tag: 'bg-slate-400' },
}

export default function AlertItem({ a, compact }: { a: AlertView; compact?: boolean }) {
  const upsert = useWard((s) => s.upsertAlert)
  const [busy, setBusy] = useState(false)
  const [why, setWhy] = useState(false)
  const s = STYLE[a.severity]
  const act = async (path: string, body?: unknown) => {
    setBusy(true)
    try { upsert(await post<AlertView>(`/alerts/${a.id}/${path}`, body)) } finally { setBusy(false) }
  }
  const snoozed = a.snoozedUntil && new Date(a.snoozedUntil) > new Date()
  return (
    <div className={`rounded-xl border p-3 ${s.box} ${a.status !== 'OPEN' ? 'opacity-70' : ''}`}>
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{s.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 text-sm">
            <span className="font-bold text-slate-900">{a.bedLabel ?? a.poleId} {a.patientName}</span>
            {a.escalationLevel > 0 && <span className="rounded bg-red-700 px-1.5 text-[11px] font-bold text-white">승격 {a.escalationLevel}</span>}
            {a.occurrences > 1 && <span className="text-xs text-slate-500">×{a.occurrences}</span>}
            <span className="ml-auto text-xs text-slate-400">{ago(a.createdAt)}</span>
          </div>
          <p className="mt-0.5 text-sm text-slate-700">{a.message}</p>
          {!compact && why && a.pattern && (
            <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
              <Pattern pattern={a.pattern} size={10} />
              <div>
                {a.pFreeFlow != null && <div>급속 확률 {(a.pFreeFlow * 100).toFixed(0)}% · 폐색 {((a.pOcclusion ?? 0) * 100).toFixed(0)}%</div>}
                {a.serverLabel && <div>서버 재검증: <b>{a.serverLabel}</b></div>}
              </div>
            </div>
          )}
          {a.status === 'OPEN' ? (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button disabled={busy} onClick={() => act('ack')} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-700">
                <Check size={14} />확인 · 조치
              </button>
              {!a.assignedNurseId && (
                <button disabled={busy} onClick={() => act('assign')} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold hover:bg-slate-50">
                  <UserCheck size={14} />내가 갈게요
                </button>
              )}
              {a.severity !== 'EMERGENCY' && (
                <button disabled={busy} onClick={() => act('snooze', { minutes: 5 })} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold hover:bg-slate-50">
                  <AlarmClockOff size={14} />5분 미루기
                </button>
              )}
              {a.pattern && !compact && (
                <button onClick={() => setWhy(!why)} className="min-h-9 px-2 text-xs text-slate-500 underline-offset-2 hover:underline">{why ? '근거 닫기' : 'AI 근거'}</button>
              )}
              {a.assignedNurseName && <span className="text-xs text-slate-500">담당 {a.assignedNurseName}</span>}
              {snoozed && <span className="text-xs text-slate-500">미룸</span>}
            </div>
          ) : (
            <div className="mt-1 text-xs text-slate-500">{a.status === 'ACKED' ? `확인됨 · ${a.ackedByName ?? ''}` : '해결됨'}</div>
          )}
        </div>
      </div>
    </div>
  )
}
