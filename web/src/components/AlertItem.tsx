import { useState } from 'react'
import { AlarmClock, Check, ChevronDown, ChevronUp, CircleCheck, Info, Siren, TriangleAlert, UserCheck } from 'lucide-react'
import { post } from '../api'
import { useNow } from '../clock'
import { useWard } from '../store'
import { ago, clock, elapsed, took } from '../fmt'
import Pattern, { patternCounts } from './Pattern'
import Probs from './Probs'
import type { AlertView, BedView } from '../types'

// 상태색은 왼쪽 띠와 아이콘에만. 바탕은 흰색 (응급만 옅은 바탕).
const STYLE = {
  EMERGENCY: { box: 'border-l-danger bg-danger-soft/60', icon: <Siren size={16} className="text-danger" /> },
  WARNING: { box: 'border-l-warn bg-white', icon: <TriangleAlert size={16} className="text-warn" /> },
  INFO: { box: 'border-l-off bg-white', icon: <Info size={16} className="text-sub" /> },
}
const AI_LABEL: Record<string, string> = { FREE_FLOW: '급속', OCCLUSION: '폐색', NORMAL: '정상' }
const SNOOZE_MIN = 5

/** 알림 문구에서 AI 수치는 뺀다 — 아래 'AI 판정' 줄에 따로 나온다 */
export const plain = (message: string) => message.replace(/ · 확률 \d+%/, '').replace(/ · 서버 재검증 \w+/, '')
const isAi = (a: AlertView) => a.pFreeFlow != null && (a.type === 'FREE_FLOW' || a.type === 'OCCLUSION')

/** 이 알림이 난 침상 (환자 기준, 없으면 폴대 기준) */
export function bedOf(a: AlertView, beds: BedView[] | undefined) {
  return beds?.find((b) => (a.patientId != null && b.patient?.id === a.patientId) || (a.patientId == null && a.poleId != null && b.pole?.id === a.poleId))
}

/** AI 근거 한 줄: "AI 판정 급속 98% · 서버 재확인 일치". 패턴(4×4)과 확률은 '근거'를 눌렀을 때만. */
function AiLine({ a }: { a: AlertView }) {
  const [open, setOpen] = useState(false)
  if (!isAi(a)) return null
  const pf = a.pFreeFlow ?? 0, po = a.pOcclusion ?? 0
  const p = a.type === 'FREE_FLOW' ? pf : po
  const agree = !a.serverLabel || a.serverLabel === a.type
  const n = patternCounts(a.pattern)
  return (
    <div className="mt-1.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sub">
        <span className="tabular">AI 판정 {AI_LABEL[a.type]} {(p * 100).toFixed(0)}%</span>
        <span className="text-line">|</span>
        <span className={agree ? '' : 'font-semibold text-danger'}>서버 재확인 {agree ? '일치' : `불일치 (${AI_LABEL[a.serverLabel!] ?? a.serverLabel})`}</span>
        {a.pattern && (
          <button onClick={() => setOpen(!open)} aria-expanded={open} className="-my-2 inline-flex h-8 items-center gap-0.5 rounded-lg px-1.5 font-semibold text-brand hover:bg-brand-soft">
            근거{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        )}
      </div>
      {open && a.pattern && (
        <div className="mt-2 rounded-lg border border-line bg-white p-3">
          <div className="flex items-start gap-3">
            <Pattern pattern={a.pattern} size={16} />
            <div className="min-w-0 flex-1 text-xs text-sub">
              <div className="font-semibold text-ink">폴대 AI가 본 최근 16초</div>
              <div className="mt-0.5">1초에 한 칸 · 왼쪽 위가 가장 오래된 칸</div>
              <div className="tabular mt-2 flex flex-wrap gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-danger" />빠름 {n.fast}칸</span>
                <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-sub" />느림 {n.slow}칸</span>
                <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm border border-line bg-white" />정상 {n.normal}칸</span>
              </div>
            </div>
          </div>
          <div className="mt-3"><Probs p={[Math.max(0, 1 - pf - po), pf, po]} /></div>
          <p className="mt-2 text-xs text-sub">
            폴대가 판정한 뒤 서버가 같은 16칸을 다시 판정했습니다 — {agree ? '결과 일치' : <b className="font-semibold text-danger">결과 불일치</b>}
          </p>
        </div>
      )}
    </div>
  )
}

export default function AlertItem({ a, compact, onChanged }: { a: AlertView; compact?: boolean; onChanged?(a: AlertView): void }) {
  const upsert = useWard((s) => s.upsertAlert)
  const openBed = useWard((s) => s.openBed)
  const bed = useWard((s) => bedOf(a, s.overview?.beds))
  const now = useNow()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const s = STYLE[a.severity]
  const act = async (path: string, body?: unknown) => {
    setBusy(true); setErr('')
    try {
      const next = await post<AlertView>(`/alerts/${a.id}/${path}`, body)
      upsert(next); onChanged?.(next)
    } catch (e) { setErr((e as Error).message || '처리하지 못했습니다. 다시 눌러 주세요.') } finally { setBusy(false) }
  }
  const snoozed = !!a.snoozedUntil && new Date(a.snoozedUntil).getTime() > now
  const open = a.status === 'OPEN'
  const head = (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
        <span className="font-semibold text-ink">{a.bedLabel ?? a.poleId} {a.patientName}</span>
        {a.escalationLevel > 0 && <span className="rounded-full bg-danger-soft px-1.5 text-xs font-semibold text-danger" title="확인되지 않아 수간호사에게도 알렸습니다">승격 {a.escalationLevel}</span>}
        {a.occurrences > 1 && <span className="tabular text-xs text-sub" title="같은 알림이 반복된 횟수">×{a.occurrences}</span>}
        <span className="tabular ml-auto text-xs text-sub" title={`발생 ${clock(a.createdAt)}`}>{open ? `${elapsed(a.createdAt, now)} 경과` : ago(a.createdAt)}</span>
      </div>
      <p className="mt-0.5 text-sm text-ink">{plain(a.message)}</p>
    </>
  )
  return (
    <div className={`rounded-lg border border-line border-l-[3px] px-3.5 py-3 ${s.box} ${open ? '' : 'opacity-70'}`}>
      <div className="flex items-start gap-2.5">
        <div className="mt-[3px]">{s.icon}</div>
        <div className="min-w-0 flex-1">
          {bed
            ? <button onClick={() => openBed(bed.bedId)} className="-m-1 block w-[calc(100%+0.5rem)] rounded-lg p-1 text-left hover:bg-ink/5" title="침상 상세 열기">{head}</button>
            : head}
          {!compact && <AiLine a={a} />}
          {open ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button disabled={busy} onClick={() => act('ack')} className="inline-flex h-10 items-center gap-1 rounded-lg bg-brand px-3.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
                <Check size={16} />확인 · 조치
              </button>
              {!a.assignedNurseId && (
                <button disabled={busy} onClick={() => act('assign')} className="inline-flex h-10 items-center gap-1 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-50">
                  <UserCheck size={16} />내가 갈게요
                </button>
              )}
              {a.severity !== 'EMERGENCY' && !snoozed && (
                <button disabled={busy} onClick={() => act('snooze', { minutes: SNOOZE_MIN })} className="inline-flex h-10 items-center gap-1 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-50">
                  <AlarmClock size={16} />{SNOOZE_MIN}분 뒤 다시 알림
                </button>
              )}
              <span className="text-xs text-sub">
                {a.assignedNurseName && `담당 ${a.assignedNurseName}`}
                {snoozed && `${a.assignedNurseName ? ' · ' : ''}${clock(a.snoozedUntil)}에 다시 알림`}
              </span>
            </div>
          ) : (
            <div className="mt-1 flex items-center gap-1 text-xs text-sub">
              <CircleCheck size={14} />
              {a.status === 'ACKED'
                ? `확인 · ${a.ackedByName ?? ''}${a.ackedAt ? ` · 발생 ${took(a.createdAt, a.ackedAt)} 만에` : ''}`
                : '해제 · 원인이 사라져 자동으로 닫힘'}
            </div>
          )}
          {err && <p className="mt-1.5 text-xs text-danger" role="alert">{err}</p>}
        </div>
      </div>
    </div>
  )
}

/** 방금 처리된 알림 한 줄 — "누가 몇 초 만에 확인했고, 그 뒤 정상으로 돌아왔는지". */
export function HandledItem({ a }: { a: AlertView }) {
  const openBed = useWard((s) => s.openBed)
  const bed = useWard((s) => bedOf(a, s.overview?.beds))
  const inf = bed?.infusions.find((i) => i.id === a.infusionId)
  // 급속 · 폐색은 확인 뒤 폴대가 유속 패턴이 돌아왔는지 다시 본다
  const after = a.status === 'ACKED' && (a.type === 'FREE_FLOW' || a.type === 'OCCLUSION') && inf
    ? inf.fsm === 'RECOVER' ? '정상 회복 확인 중' : inf.fsm === 'MONITOR' && (!inf.label || inf.label === 'NORMAL') ? '유속 정상 회복' : undefined
    : undefined
  const body = (
    <>
      <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="font-semibold text-ink">{a.bedLabel ?? a.poleId} {a.patientName}</span>
        <span className="text-sub">{plain(a.message).split(' — ')[0]}</span>
      </div>
      <div className="tabular mt-0.5 text-xs text-sub">
        {a.status === 'ACKED' || a.ackedAt
          ? <>{a.ackedAt ? `${took(a.createdAt, a.ackedAt)} 만에 확인` : '확인'}{a.ackedByName && ` · ${a.ackedByName}`}
            {after ? <> · <b className="font-semibold text-ink">{after}</b></> : a.status === 'RESOLVED' && ' · 이후 정상으로 돌아옴'}</>
          : '원인이 사라져 자동으로 닫힘'}
      </div>
    </>
  )
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-line bg-white px-3.5 py-2.5">
      <CircleCheck size={16} className="mt-[3px] shrink-0 text-ok" />
      <div className="min-w-0 flex-1">
        {bed ? <button onClick={() => openBed(bed.bedId)} className="-m-1 block w-[calc(100%+0.5rem)] rounded-lg p-1 text-left hover:bg-canvas" title="침상 상세 열기">{body}</button> : body}
      </div>
    </div>
  )
}
