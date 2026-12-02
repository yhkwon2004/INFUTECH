import { useState } from 'react'
import { AlarmClockOff, Check, Siren, TriangleAlert, Info, UserCheck } from 'lucide-react'
import { post } from '../api'
import { useWard } from '../store'
import { ago } from '../fmt'
import Pattern from './Pattern'
import type { AlertView } from '../types'

// 상태색은 왼쪽 띠와 아이콘에만. 바탕은 흰색 (응급만 옅은 바탕).
const STYLE = {
  EMERGENCY: { box: 'border-l-danger bg-danger-soft/60', icon: <Siren size={16} className="text-danger" /> },
  WARNING: { box: 'border-l-warn bg-white', icon: <TriangleAlert size={16} className="text-warn" /> },
  INFO: { box: 'border-l-off bg-white', icon: <Info size={16} className="text-sub" /> },
}
const AI_LABEL: Record<string, string> = { FREE_FLOW: '급속', OCCLUSION: '폐색', NORMAL: '정상' }

/** AI 근거 한 줄: "AI 급속 98% · 서버 일치". 패턴(4×4)은 '근거'를 눌렀을 때만. */
function AiLine({ a }: { a: AlertView }) {
  const [open, setOpen] = useState(false)
  if (a.pFreeFlow == null || (a.type !== 'FREE_FLOW' && a.type !== 'OCCLUSION')) return null
  const p = a.type === 'FREE_FLOW' ? a.pFreeFlow : a.pOcclusion ?? 0
  const agree = !a.serverLabel || a.serverLabel === a.type
  return (
    <div className="mt-1.5">
      <div className="flex items-center gap-2 text-xs text-sub">
        <span className="tabular">AI {AI_LABEL[a.type]} {(p * 100).toFixed(0)}%</span>
        <span className="text-line">|</span>
        <span className={agree ? '' : 'font-semibold text-danger'}>서버 {agree ? '일치' : `불일치 (${AI_LABEL[a.serverLabel!] ?? a.serverLabel})`}</span>
        {a.pattern && <button onClick={() => setOpen(!open)} className="ml-1 text-brand hover:underline">{open ? '닫기' : '근거'}</button>}
      </div>
      {open && <div className="mt-2"><Pattern pattern={a.pattern} size={9} /></div>}
    </div>
  )
}

export default function AlertItem({ a, compact }: { a: AlertView; compact?: boolean }) {
  const upsert = useWard((s) => s.upsertAlert)
  const [busy, setBusy] = useState(false)
  const s = STYLE[a.severity]
  const act = async (path: string, body?: unknown) => {
    setBusy(true)
    try { upsert(await post<AlertView>(`/alerts/${a.id}/${path}`, body)) } finally { setBusy(false) }
  }
  const snoozed = a.snoozedUntil && new Date(a.snoozedUntil) > new Date()
  return (
    <div className={`rounded-lg border border-line border-l-[3px] px-3.5 py-3 ${s.box} ${a.status !== 'OPEN' ? 'opacity-70' : ''}`}>
      <div className="flex items-start gap-2.5">
        <div className="mt-[3px]">{s.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 text-sm">
            <span className="font-semibold text-ink">{a.bedLabel ?? a.poleId} {a.patientName}</span>
            {a.escalationLevel > 0 && <span className="rounded-full bg-danger-soft px-1.5 text-xs font-semibold text-danger">승격 {a.escalationLevel}</span>}
            {a.occurrences > 1 && <span className="text-xs text-sub">×{a.occurrences}</span>}
            <span className="ml-auto text-xs text-sub">{ago(a.createdAt)}</span>
          </div>
          <p className="mt-0.5 text-sm text-ink">{a.message.replace(/ · 확률 \d+%/, '').replace(/ · 서버 재검증 \w+/, '')}</p>
          {!compact && <AiLine a={a} />}
          {a.status === 'OPEN' ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button disabled={busy} onClick={() => act('ack')} className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-dark">
                <Check size={14} />확인 · 조치
              </button>
              {!a.assignedNurseId && (
                <button disabled={busy} onClick={() => act('assign')} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink hover:bg-canvas">
                  <UserCheck size={14} />내가 갈게요
                </button>
              )}
              {a.severity !== 'EMERGENCY' && (
                <button disabled={busy} onClick={() => act('snooze', { minutes: 5 })} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink hover:bg-canvas">
                  <AlarmClockOff size={14} />5분 미루기
                </button>
              )}
              {a.assignedNurseName && <span className="text-xs text-sub">담당 {a.assignedNurseName}</span>}
              {snoozed && <span className="text-xs text-sub">미룸</span>}
            </div>
          ) : (
            <div className="mt-1 text-xs text-sub">{a.status === 'ACKED' ? `확인됨 · ${a.ackedByName ?? ''}` : '해결됨'}</div>
          )}
        </div>
      </div>
    </div>
  )
}
