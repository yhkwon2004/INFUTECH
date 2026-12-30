import { useCallback, useEffect, useState } from 'react'
import { ChartRegion, InfusionCharts } from './ChartRegion'
import { Battery, BatteryCharging, Brain, ClipboardCheck, Pause, Play, Plus, Square, Gauge, CheckCircle2, X } from 'lucide-react'
import { api, DEMO, post } from '../api'
import { sortAlerts, useWard } from '../store'
import { age, clock, eta, FSM, hasReading, infusionState, LABEL, RECORD, STATUS, versusRx } from '../fmt'
import { Btn, Field, input, Modal, useEscape } from './ui'
import AlertItem from './AlertItem'
import PrescribeModal from './PrescribeModal'
import Probs from './Probs'
import type { InfusionView, RecordView, SamplePoint } from '../types'

// 그래프 · 기록을 다시 읽는 주기. 데모 병동은 서버 부담이 없어 방금 일으킨 변화가 곧바로 보이게 짧게 둔다.
const RELOAD_MS = DEMO ? 4000 : 20000

function InfusionPanel({ inf, onChanged }: { inf: InfusionView; onChanged(): void }) {
  const [series, setSeries] = useState<SamplePoint[]>([])
  const [records, setRecords] = useState<RecordView[]>([])
  const [rateOpen, setRateOpen] = useState(false)
  const [rate, setRate] = useState(String(inf.rxRateMlh ?? ''))
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const rev = useWard((s) => s.rev)
  const load = useCallback(() => {
    api<SamplePoint[]>(`/infusions/${inf.id}/series?minutes=180`).then(setSeries).catch(() => undefined)
    api<RecordView[]>(`/infusions/${inf.id}/records`).then(setRecords).catch(() => undefined)
  }, [inf.id])
  // rev: 화면 시각이 통째로 바뀌면(데모의 시간 건너뛰기) 바로 다시 읽는다. fsm: 경보 · 회복 순간의 기록도 바로 보이게.
  useEffect(() => { load(); const t = setInterval(load, RELOAD_MS); return () => clearInterval(t) }, [load, rev, inf.fsm, inf.status])

  const act = async (path: string, body?: unknown) => {
    setErr('')
    try { await post(`/infusions/${inf.id}/${path}`, body); onChanged(); load() } catch (e) { setErr((e as Error).message) }
  }
  const measured = hasReading(inf)
  const active = ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(inf.status)

  return (
    <div className={`rounded-xl border bg-white p-5 ${inf.color === 'RED' ? 'border-danger' : 'border-line'}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-sub">CH{inf.channel} · {inf.status === 'RUNNING' && `${STATUS[inf.status]} · `}{infusionState(inf)}</div>
          <div className="mt-0.5 text-base font-semibold text-ink">{inf.drugName}</div>
          <div className="text-sm text-sub">{inf.volumeMl} mL · {inf.rxRateMlh ? `처방 ${inf.rxRateMlh} mL/h` : '처방 속도 미입력 (장치가 기준 속도 측정)'} · {inf.dripSet} gtt/mL</div>
        </div>
        <div className="text-right">
          {/* 상태색은 카드 테두리 한 곳에만 — 숫자는 무채색 */}
          <div className="tabular text-[28px] font-bold leading-none text-ink">{measured ? `${Math.round(inf.remainingPct)}%` : '—'}</div>
          <div className="tabular text-sm text-sub">{measured ? `${Math.round(inf.remainingMl)} mL · ${eta(inf)}` : '잔량 미측정'}</div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-canvas p-3">
          <div className="text-xs text-sub">현재 유속</div>
          <div className="tabular text-base font-semibold text-ink">{measured && inf.flowMlh != null ? `${inf.flowMlh.toFixed(0)} mL/h` : '—'}</div>
          {measured && inf.rxRateMlh && inf.flowMlh != null && (
            <div className="text-xs text-sub">{versusRx(inf.flowMlh, inf.rxRateMlh)}</div>
          )}
        </div>
        <div className="rounded-lg bg-canvas p-3 sm:col-span-2">
          <div className="mb-1 flex items-center gap-1.5 text-xs text-sub"><Brain size={14} />폴대 AI 판정: <b className="font-semibold text-ink">{measured && inf.label ? LABEL[inf.label] : '—'}</b>{measured && inf.fsm && ` · ${FSM[inf.fsm] ?? inf.fsm}`}</div>
          <Probs p={measured ? inf.probs : undefined} />
        </div>
      </div>

      {series.length > 1 && (
        <div className="mt-4 min-h-[332px] md:min-h-40">
          <ChartRegion><InfusionCharts series={series} /></ChartRegion>
        </div>
      )}

      {active && (
        <div className="mt-4 flex flex-wrap gap-2">
          {inf.status === 'PRESCRIBED' && <Btn kind="primary" onClick={() => act('start')}><Play size={16} />투여 시작</Btn>}
          {inf.status === 'RUNNING' && <Btn kind="ghost" onClick={() => act('pause')}><Pause size={16} />일시중지</Btn>}
          {inf.status === 'PAUSED' && <Btn kind="primary" onClick={() => act('resume')}><Play size={16} />재개</Btn>}
          <Btn kind="ghost" onClick={() => setRateOpen(true)}><Gauge size={16} />속도 변경</Btn>
          <Btn kind="ghost" onClick={() => act('notes', { kind: 'FIVE_R', text: '5R 확인 완료' })}><ClipboardCheck size={16} />5R 확인</Btn>
          <Btn kind="ghost" onClick={() => act('notes', { kind: 'SITE_CHECK', text: '주사 부위 이상 없음' })}><CheckCircle2 size={16} />부위 확인</Btn>
          <Btn kind="primary" onClick={() => act('complete')}><CheckCircle2 size={16} />완료</Btn>
          <Btn kind="danger" onClick={() => confirm('투여를 중단할까요?') && act('stop')}><Square size={16} />중단</Btn>
        </div>
      )}
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}

      <div className="mt-4">
        <div className="mb-2 text-sm font-semibold text-ink">간호 기록</div>
        <div className="flex gap-2">
          <input className={input} placeholder="메모 입력 (예: 오심 호소, 속도 조절함)" value={note} onChange={(e) => setNote(e.target.value)} />
          <Btn className="shrink-0 whitespace-nowrap" onClick={() => { if (note.trim()) { act('notes', { kind: 'NOTE', text: note.trim() }); setNote('') } }}>기록</Btn>
        </div>
        <ol className="mt-3 max-h-56 space-y-1.5 overflow-y-auto border-l-2 border-line pl-4">
          {[...records].reverse().map((r) => (
            <li key={r.id} className="text-sm">
              <span className="tabular text-sub">{clock(r.ts)}</span>{' '}
              <b className="text-ink">{RECORD[r.kind] ?? r.kind}</b>{' '}
              <span className="text-sub">{r.detail}</span>
              {r.nurseName && <span className="text-sub"> · {r.nurseName}</span>}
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
  useEscape(onClose)
  if (!bed) return null
  const p = bed.patient
  const pole = bed.pole
  // 아래쪽은 데모의 알림 재현 패널 높이만큼 비워 둔다 (--demo-bar-h, 패널이 없으면 0)
  return (
    <div className="fixed inset-x-0 top-0 bottom-[var(--demo-bar-h,0px)] z-40 flex justify-end bg-black/30" onClick={onClose}>
      <div role="dialog" aria-label={`${bed.label} 상세`} className="h-full w-full max-w-3xl overflow-y-auto border-l border-line bg-white shadow-sm" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="text-sm text-sub">{bed.label} · {bed.statusText}</div>
            <div className="text-2xl font-bold text-ink">{p?.name ?? '빈 침상'}
              {p && <span className="ml-2 text-base font-normal text-sub">{p.sex === 'F' ? '여' : p.sex === 'M' ? '남' : ''} {age(p.birthDate)}세 · 담당 {p.nurseName ?? '미지정'}</span>}
            </div>
          </div>
          <button onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-line/60" aria-label="닫기" title="닫기 (Esc)"><X /></button>
        </div>
        <div className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-canvas px-4 py-3 text-sm">
            <b>폴대</b>
            {pole ? (
              <>
                <span>{pole.id}</span>
                <span className={pole.online ? 'text-ok' : 'text-sub'}>{pole.online ? '● 온라인' : '○ 오프라인'}</span>
                <span className="flex items-center gap-1">{pole.charging ? <BatteryCharging size={16} /> : <Battery size={16} />}{pole.batteryPct ?? '—'}%</span>
                {pole.rssi != null && <span>Wi-Fi {pole.rssi} dBm</span>}
                <span className="text-sub">{pole.fw}</span>
              </>
            ) : <span className="text-sub">연결된 폴대 없음 — IV 폴대 메뉴에서 연결</span>}
          </div>
          {bed.openAlerts.length > 0 && <div className="space-y-2">{sortAlerts(bed.openAlerts).map((a) => <AlertItem key={a.id} a={a} />)}</div>}
          {bed.infusions.map((i) => <InfusionPanel key={i.id} inf={i} onChanged={() => undefined} />)}
          {p && (
            <button onClick={() => setRx(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-4 text-sm font-semibold text-brand hover:bg-brand-soft">
              <Plus size={18} />처방 추가 (수액 · 약물)
            </button>
          )}
        </div>
      </div>
      {rx && p && <PrescribeModal patientId={p.id} onClose={() => setRx(false)} />}
    </div>
  )
}
