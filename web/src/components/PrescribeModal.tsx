import { useState } from 'react'
import { post } from '../api'
import { refresh } from '../live'
import { Btn, Field, input, Modal } from './ui'

const PRESETS = ['생리식염수 0.9%', '5% 포도당', '하트만 용액', '5% 포도당 생리식염수', '세프트리악손 1g (생리식염수 100mL)', '반코마이신 1g', '아미노산 영양수액']

/** 처방 입력 — 점적수 계산(gtt/분)을 함께 보여 준다: 유속[mL/h] × 점적계수[gtt/mL] ÷ 60 */
export default function PrescribeModal({ patientId, onClose }: { patientId: number; onClose(): void }) {
  const [f, setF] = useState({ drugName: PRESETS[0], volumeMl: '500', mode: 'rate', rxRateMlh: '100', hours: '5', dripSet: '20', channel: '' })
  const [err, setErr] = useState('')
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const rate = f.mode === 'rate' ? Number(f.rxRateMlh) : f.mode === 'time' ? Number(f.volumeMl) / Number(f.hours) : 0
  const gtt = rate ? (rate * Number(f.dripSet)) / 60 : 0

  async function save() {
    setErr('')
    try {
      await post('/infusions', {
        patientId, drugName: f.drugName, volumeMl: Number(f.volumeMl), rxRateMlh: rate > 0 ? Math.round(rate * 10) / 10 : null,
        dripSet: Number(f.dripSet), channel: f.channel ? Number(f.channel) : null,
      })
      await refresh(); onClose()
    } catch (e) { setErr((e as Error).message) }
  }

  return (
    <Modal title="처방 입력" onClose={onClose}>
      <div className="space-y-4">
        <Field label="수액 · 약물">
          <input className={input} list="drugs" value={f.drugName} onChange={set('drugName')} />
          <datalist id="drugs">{PRESETS.map((p) => <option key={p} value={p} />)}</datalist>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="용량 (mL)"><input className={input} type="number" value={f.volumeMl} onChange={set('volumeMl')} /></Field>
          <Field label="점적 세트">
            <select className={input} value={f.dripSet} onChange={set('dripSet')}>
              <option value="10">10 gtt/mL (대용량)</option><option value="15">15 gtt/mL</option>
              <option value="20">20 gtt/mL (일반)</option><option value="60">60 gtt/mL (미세·소아)</option>
            </select>
          </Field>
        </div>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
          {[['rate', '유속 지정'], ['time', '투여 시간 지정'], ['auto', '자가측정']].map(([k, l]) => (
            <button key={k} onClick={() => setF({ ...f, mode: k })} className={`flex-1 rounded-md py-2 ${f.mode === k ? 'bg-white font-semibold shadow-sm' : 'text-slate-500'}`}>{l}</button>
          ))}
        </div>
        {f.mode === 'rate' && <Field label="처방 유속 (mL/h)"><input className={input} type="number" value={f.rxRateMlh} onChange={set('rxRateMlh')} /></Field>}
        {f.mode === 'time' && <Field label="투여 시간 (시간)"><input className={input} type="number" step="0.5" value={f.hours} onChange={set('hours')} /></Field>}
        {f.mode === 'auto' && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">처방 유속 없이 백을 걸면 장치가 처음 수 분간 실제 유속을 측정해 기준으로 삼고, 그 뒤부터 AI 이상 감시를 시작합니다.</p>}
        {rate > 0 && (
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
            <div><div className="text-xs text-slate-500">유속</div><div className="tabular font-bold">{rate.toFixed(1)} mL/h</div></div>
            <div><div className="text-xs text-slate-500">점적수</div><div className="tabular font-bold">{gtt.toFixed(0)} gtt/분</div></div>
            <div><div className="text-xs text-slate-500">예상 시간</div><div className="tabular font-bold">{(Number(f.volumeMl) / rate).toFixed(1)} 시간</div></div>
          </div>
        )}
        <Field label="채널 (비우면 빈 갈고리 자동)">
          <select className={input} value={f.channel} onChange={set('channel')}>
            <option value="">자동</option>{[1, 2, 3, 4].map((c) => <option key={c} value={c}>CH{c}</option>)}
          </select>
        </Field>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn kind="ghost" onClick={onClose}>취소</Btn>
          <Btn onClick={save}>처방 저장 · 장치 전송</Btn>
        </div>
      </div>
    </Modal>
  )
}
