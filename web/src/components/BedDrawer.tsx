import { useCallback, useEffect, useState } from 'react'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Battery, BatteryCharging, Brain, ChevronDown, ChevronUp, ClipboardCheck, Pause, Play, Plus, Square, Gauge, CheckCircle2, X } from 'lucide-react'
import Spark from './Spark'
import { api, post } from '../api'
import { useWard } from '../store'
import { age, clock, COLOR, eta, LABEL, PHASE, RECORD, STATUS } from '../fmt'
import { Btn, Field, input, Modal } from './ui'
import AlertItem from './AlertItem'
import PrescribeModal from './PrescribeModal'
import type { InfusionView, RecordView, SamplePoint } from '../types'

function Probs({ p }: { p?: number[] }) {
  if (!p) return <span className="text-xs text-slate-400">AI 판정 대기</span>
  const rows: [string, number, string][] = [['정상', p[0], 'bg-emerald-500'], ['급속', p[1], 'bg-red-500'], ['폐색', p[2], 'bg-indigo-500']]
  return (
    <div className="space-y-1">
      {rows.map(([l, v, c]) => (
        <div key={l} className="flex items-center gap-2 text-xs">
          <span className="w-8 text-slate-500">{l}</span>
          <div className="h-1.5 flex-1 rounded-full bg-slate-100"><div className={`h-full rounded-full ${c}`} style={{ width: `${v * 100}%` }} /></div>
          <span className="tabular w-10 text-right text-slate-600">{(v * 100).toFixed(0)}%</span>
        </div>
      ))}
    </div>
  )
}

function InfusionPanel({ inf, onChanged }: { inf: InfusionView; onChanged(): void }) {
  const [series, setSeries] = useState<SamplePoint[]>([])
  const [records, setRecords] = useState<RecordView[]>([])
  const [rateOpen, setRateOpen] = useState(false)
  const [rate, setRate] = useState(String(inf.rxRateMlh ?? ''))
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [more, setMore] = useState(false)
  const load = useCallback(() => {
    api<SamplePoint[]>(`/infusions/${inf.id}/series?minutes=180`).then(setSeries).catch(() => undefined)
    api<RecordView[]>(`/infusions/${inf.id}/records`).then(setRecords).catch(() => undefined)
  }, [inf.id])
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t) }, [load])

  const act = async (path: string, body?: unknown) => {
    setErr('')
    try { await post(`/infusions/${inf.id}/${path}`, body); onChanged(); load() } catch (e) { setErr((e as Error).message) }
  }
  const c = COLOR[inf.color]
  const data = series.map((s) => ({ t: clock(s.ts), rem: s.remainingMl, flow: s.flowMlh, ff: (s.pFreeFlow ?? 0) * 100, oc: (s.pOcclusion ?? 0) * 100 }))
  const active = ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(inf.status)

  return (
    <div className={`rounded-xl border-2 ${c.ring} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-slate-500">CH{inf.channel} · {STATUS[inf.status]}{inf.phase && ` · ${PHASE[inf.phase] ?? inf.phase}`}</div>
          <div className="text-lg font-bold">{inf.drugName}</div>
          <div className="text-sm text-slate-500">{inf.volumeMl} mL · {inf.rxRateMlh ? `처방 ${inf.rxRateMlh} mL/h` : '처방 유속 없음(자가측정)'} · {inf.dripSet} gtt/mL</div>
        </div>
        <div className="text-right">
          <div className={`tabular text-3xl font-extrabold ${c.text}`}>{Math.round(inf.remainingPct)}%</div>
          <div className="tabular text-sm text-slate-500">{inf.remainingMl != null ? `${Math.round(inf.remainingMl)} mL` : '—'} · {eta(inf.etaAt)}</div>
        </div>
      </div>

      {/* 요약: 유속 한 줄 + 잔량 추세선 (축·격자 없음) */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
        <span>유속 <b className="tabular text-slate-900">{inf.flowMlh != null ? `${inf.flowMlh.toFixed(0)} mL/h` : '—'}</b></span>
        {inf.rxRateMlh != null && inf.flowMlh != null && (
          <span className="tabular text-slate-400">처방 대비 {((inf.flowMlh / inf.rxRateMlh - 1) * 100).toFixed(0)}%</span>
        )}
        {inf.label && inf.label !== 'NORMAL' && <span className="font-semibold text-red-600">AI: {LABEL[inf.label]}</span>}
      </div>
      {data.length > 1 && <div className="mt-2"><Spark values={data.map((d) => d.rem)} color={c.bar.includes('red') ? '#ef4444' : c.bar.includes('amber') ? '#f59e0b' : '#2563eb'} /></div>}

      <button onClick={() => setMore(!more)} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-blue-600">
        {more ? <ChevronUp size={16} /> : <ChevronDown size={16} />}{more ? '상세 닫기' : '상세보기'}
      </button>

      {more && (
        <div className="mt-3 space-y-4 rounded-xl bg-slate-50 p-4">
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-xs text-slate-500"><Brain size={14} />엣지 CNN 판정: <b className="text-slate-800">{inf.label ? LABEL[inf.label] : '—'}</b> · {inf.fsm ?? ''}</div>
            <Probs p={inf.probs} />
          </div>
          {data.length > 1 && (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="h-40">
                <div className="text-xs font-medium text-slate-500">잔량 (mL)</div>
                <ResponsiveContainer>
                  <AreaChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="t" tick={{ fontSize: 10 }} minTickGap={30} /><YAxis tick={{ fontSize: 10 }} width={36} />
                    <Tooltip /><Area type="monotone" dataKey="rem" name="잔량" stroke="#2563eb" fill="#dbeafe" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="h-40">
                <div className="text-xs font-medium text-slate-500">유속 (mL/h) · 이상 확률 (%)</div>
                <ResponsiveContainer>
                  <LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="t" tick={{ fontSize: 10 }} minTickGap={30} /><YAxis tick={{ fontSize: 10 }} width={36} />
                    <Tooltip />
                    <Line dataKey="flow" name="유속" stroke="#0f172a" dot={false} isAnimationActive={false} />
                    <Line dataKey="ff" name="급속%" stroke="#ef4444" dot={false} strokeWidth={1} isAnimationActive={false} />
                    <Line dataKey="oc" name="폐색%" stroke="#6366f1" dot={false} strokeWidth={1} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {active && (
        <div className="mt-4 flex flex-wrap gap-2">
          {inf.status === 'PRESCRIBED' && <Btn kind="success" onClick={() => act('start')}><Play size={16} />투여 시작</Btn>}
          {inf.status === 'RUNNING' && <Btn kind="warn" onClick={() => act('pause')}><Pause size={16} />일시중지</Btn>}
          {inf.status === 'PAUSED' && <Btn kind="success" onClick={() => act('resume')}><Play size={16} />재개</Btn>}
          <Btn kind="ghost" onClick={() => setRateOpen(true)}><Gauge size={16} />속도 변경</Btn>
          <Btn kind="ghost" onClick={() => act('notes', { kind: 'FIVE_R', text: '5R 확인 완료' })}><ClipboardCheck size={16} />5R 확인</Btn>
          <Btn kind="ghost" onClick={() => act('notes', { kind: 'SITE_CHECK', text: '주사 부위 이상 없음' })}><CheckCircle2 size={16} />부위 확인</Btn>
          <Btn kind="primary" onClick={() => act('complete')}><CheckCircle2 size={16} />완료</Btn>
          <Btn kind="danger" onClick={() => confirm('투여를 중단할까요?') && act('stop')}><Square size={16} />중단</Btn>
        </div>
      )}
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}

      <div className="mt-4">
        <div className="mb-2 text-sm font-semibold text-slate-700">간호 기록 <span className="font-normal text-slate-400">{more ? '(전체)' : '(최근 3건)'}</span></div>
        <div className="flex gap-2">
          <input className={input} placeholder="메모 입력 (예: 오심 호소, 속도 조절함)" value={note} onChange={(e) => setNote(e.target.value)} />
          <Btn className="shrink-0 whitespace-nowrap" onClick={() => { if (note.trim()) { act('notes', { kind: 'NOTE', text: note.trim() }); setNote('') } }}>기록</Btn>
        </div>
        <ol className="mt-3 max-h-56 space-y-1.5 overflow-y-auto border-l-2 border-slate-100 pl-4">
          {[...records].reverse().slice(0, more ? undefined : 3).map((r) => (
            <li key={r.id} className="text-sm">
              <span className="tabular text-slate-400">{clock(r.ts)}</span>{' '}
              <b className="text-slate-700">{RECORD[r.kind] ?? r.kind}</b>{' '}
              <span className="text-slate-600">{r.detail}</span>
              {r.nurseName && <span className="text-slate-400"> · {r.nurseName}</span>}
            </li>
          ))}
        </ol>
      </div>

      {rateOpen && (
        <Modal title="투여 속도 변경" onClose={() => setRateOpen(false)}>
          <Field label="새 처방 유속 (mL/h)" hint={`점적수 환산: ${rate ? Math.round((Number(rate) * inf.dripSet) / 60) : '—'} gtt/분 (${inf.dripSet} gtt/mL)`}>
            <input className={input} type="number" min={1} value={rate} onChange={(e) => setRate(e.target.value)} />
          </Field>
          <div className="mt-5 flex justify-end gap-2">
            <Btn kind="ghost" onClick={() => setRateOpen(false)}>취소</Btn>
            <Btn onClick={() => { act('rate', { rxRateMlh: Number(rate) }); setRateOpen(false) }} disabled={!(Number(rate) > 0)}>변경 · 장치 전송</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default function BedDrawer({ bedId, onClose }: { bedId: number; onClose(): void }) {
  const bed = useWard((s) => s.overview?.beds.find((b) => b.bedId === bedId))
  const [rx, setRx] = useState(false)
  if (!bed) return null
  const p = bed.patient
  const pole = bed.pole
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30" onClick={onClose}>
      <div className="h-full w-full max-w-3xl overflow-y-auto bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <div className="text-sm text-slate-500">{bed.label} · {bed.statusText}</div>
            <div className="text-2xl font-bold">{p?.name ?? '빈 침상'}
              {p && <span className="ml-2 text-base font-normal text-slate-500">{p.sex === 'F' ? '여' : p.sex === 'M' ? '남' : ''} {age(p.birthDate)}세 · 담당 {p.nurseName ?? '미지정'}</span>}
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100"><X /></button>
        </div>
        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <b>폴대</b>
            {pole ? (
              <>
                <span>{pole.id}</span>
                <span className={pole.online ? 'text-emerald-600' : 'text-slate-400'}>{pole.online ? '● 온라인' : '○ 오프라인'}</span>
                <span className="flex items-center gap-1">{pole.charging ? <BatteryCharging size={16} /> : <Battery size={16} />}{pole.batteryPct ?? '—'}%</span>
                {pole.rssi != null && <span>Wi-Fi {pole.rssi} dBm</span>}
                <span className="text-slate-400">{pole.fw}</span>
              </>
            ) : <span className="text-slate-400">연결된 폴대 없음 — IV 폴대 메뉴에서 연결</span>}
          </div>
          {bed.openAlerts.length > 0 && <div className="space-y-2">{bed.openAlerts.map((a) => <AlertItem key={a.id} a={a} />)}</div>}
          {bed.infusions.map((i) => <InfusionPanel key={i.id} inf={i} onChanged={() => undefined} />)}
          {p && (
            <button onClick={() => setRx(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-4 font-semibold text-blue-600 hover:bg-blue-50">
              <Plus size={18} />처방 추가 (수액 · 약물)
            </button>
          )}
        </div>
      </div>
      {rx && p && <PrescribeModal patientId={p.id} onClose={() => setRx(false)} />}
    </div>
  )
}
