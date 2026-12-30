import { useEffect, useState } from 'react'
import { api, post } from '../api'
import { refresh } from '../live'
import { NO_BEDS, useWard } from '../store'
import { Btn, Field, input, Modal } from './ui'
import AppQr from './AppQr'
import PatientQr from './PatientQr'
import type { NurseView, PatientView } from '../types'

export default function AdmitModal({ bedId, onClose }: { bedId?: number; onClose(): void }) {
  const beds = useWard((s) => s.overview?.beds ?? NO_BEDS).filter((b) => !b.patient)
  const [nurses, setNurses] = useState<NurseView[]>([])
  const [f, setF] = useState({ name: '', birthDate: '', sex: 'F', phone: '', pin: '', bedId: bedId ? String(bedId) : '', nurseId: '', note: '' })
  const [err, setErr] = useState('')
  const [revealPin, setRevealPin] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!revealPin) return
    const hide = () => setRevealPin(false)
    const timeout = window.setTimeout(hide, 15000)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [revealPin])
  const [done, setDone] = useState<PatientView | null>(null)
  const [quick, setQuick] = useState<PatientView>()
  useEffect(() => { api<NurseView[]>('/nurses').then(setNurses).catch(() => undefined) }, [])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  async function save() {
    if (saving) return
    setSaving(true)
    setErr('')
    try {
      const p = await post<PatientView>('/patients', {
        name: f.name, birthDate: f.birthDate || null, sex: f.sex, phone: f.phone || null, pin: f.pin || null,
        bedId: f.bedId ? Number(f.bedId) : null, nurseId: f.nurseId ? Number(f.nurseId) : null, note: f.note || null,
      })
      await refresh()
      // 앱 로그인 정보가 있으면 설치 안내를 보여 주고, 없으면 바로 닫는다
      if (f.phone && f.pin) setDone(p); else setQuick(p)   // 앱 로그인 정보가 없으면 설치 없이 보는 QR을 바로 띄운다
    } catch (e) { setErr((e as Error).message) }
    finally { setSaving(false) }
  }

  if (quick) return <PatientQr patient={quick} onClose={onClose} />
  if (done) return (
    <Modal title="환자 앱 안내" onClose={onClose}>
      <div className="space-y-5">
        <p className="text-sm text-ink"><b>{done.name}</b> 님 등록을 마쳤습니다. 환자 휴대폰으로 QR을 찍어 INFUTECH 앱을 설치하게 해 주세요.</p>
        <div className="flex items-center gap-5">
          <AppQr size={144} />
          <dl className="space-y-3 text-sm">
            <div><dt className="text-xs font-semibold text-sub">로그인 휴대폰</dt><dd className="tabular-nums">끝자리 {f.phone.replace(/[^0-9]/g, '').slice(-4)}</dd></div>
            <div><dt className="text-xs font-semibold text-sub">PIN</dt><dd className="flex items-center gap-2 tabular-nums">
              {revealPin ? f.pin : '••••••'}
              <button type="button" className="min-h-11 text-sm text-brand" aria-pressed={revealPin}
                onClick={() => setRevealPin(!revealPin)}>{revealPin ? '숨기기' : '15초 보기'}</button>
            </dd></div>
            <div><dt className="text-xs font-semibold text-sub">설치 주소</dt><dd className="text-sub">{location.host}/app</dd></div>
          </dl>
        </div>
        <div className="flex justify-end gap-2"><Btn kind="ghost" onClick={() => setQuick(done)}>설치 없이 바로 보기 QR</Btn><Btn onClick={onClose}>완료</Btn></div>
      </div>
    </Modal>
  )

  return (
    <Modal title="신규 환자 등록" onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="이름"><input className={input} value={f.name} onChange={set('name')} autoFocus /></Field>
          <Field label="성별"><select className={input} value={f.sex} onChange={set('sex')}><option value="F">여</option><option value="M">남</option></select></Field>
          <Field label="생년월일"><input className={input} type="date" value={f.birthDate} onChange={set('birthDate')} /></Field>
          <Field label="침상 (필수)">
            <select className={input} value={f.bedId} onChange={set('bedId')}>
              <option value="">선택</option>{beds.map((b) => <option key={b.bedId} value={b.bedId}>{b.label}</option>)}
            </select>
          </Field>
          <Field label="휴대폰 (환자 앱 로그인)"><input className={input} type="tel" autoComplete="off" value={f.phone} onChange={set('phone')} placeholder="010-0000-0000" /></Field>
          <Field label="앱 PIN (6자리)"><input className={input} type="password" autoComplete="new-password" value={f.pin} onChange={set('pin')} maxLength={6} inputMode="numeric" /></Field>
        </div>
        <Field label="담당 간호사">
          <select className={input} value={f.nurseId} onChange={set('nurseId')}>
            <option value="">선택</option>{nurses.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.role === 'HEAD' ? '수간호사' : '간호사'})</option>)}
          </select>
        </Field>
        <Field label="메모"><input className={input} value={f.note} onChange={set('note')} placeholder="알레르기, 주의사항 등" /></Field>
        {err && <p className="text-sm text-danger">{err}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn kind="ghost" onClick={onClose}>취소</Btn>
          <Btn onClick={save} disabled={saving || !f.name.trim() || !f.bedId}>{saving ? '등록 중…' : '등록'}</Btn>
        </div>
      </div>
    </Modal>
  )
}
