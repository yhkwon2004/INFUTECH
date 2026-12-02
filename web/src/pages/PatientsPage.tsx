import { useEffect, useState } from 'react'
import { Search, UserPlus } from 'lucide-react'
import { NO_BEDS, useWard } from '../store'
import { refresh } from '../live'
import { age, COLOR, eta } from '../fmt'
import { Btn, Card, input, PageHeader } from '../components/ui'
import BedDrawer from '../components/BedDrawer'
import AdmitModal from '../components/AdmitModal'

export default function PatientsPage() {
  const beds = useWard((s) => s.overview?.beds ?? NO_BEDS)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<number>()
  const [admit, setAdmit] = useState(false)
  useEffect(() => { refresh().catch(() => undefined) }, [])
  const rows = beds.filter((b) => b.patient && `${b.patient.name}${b.label}${b.patient.nurseName ?? ''}`.includes(q))
  return (
    <div className="mx-auto max-w-[1440px] p-4 lg:p-8">
      <PageHeader title="환자 목록" sub={`입원 ${rows.length}명`} right={<Btn onClick={() => setAdmit(true)}><UserPlus size={16} />환자 등록</Btn>} />
      <Card>
        <div className="border-b border-line p-4">
          <div className="relative max-w-sm"><Search size={18} className="absolute left-3 top-3 text-sub" />
            <input className={`${input} pl-10`} placeholder="이름 · 침상 · 담당 간호사" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-canvas text-left text-sub">
              <tr>{['침상', '환자', '나이/성별', '담당', '투여', '최저 잔량', '종료 예상', '상태'].map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 text-xs font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const p = b.patient!
                const act = b.infusions.filter((i) => ['PRESCRIBED', 'RUNNING', 'PAUSED'].includes(i.status))
                const min = act.reduce<number | undefined>((m, i) => (m == null || i.remainingPct < m ? i.remainingPct : m), undefined)
                const soon = act.filter((i) => i.etaAt).sort((a, z) => a.etaAt!.localeCompare(z.etaAt!))[0]
                const c = COLOR[b.color]
                return (
                  <tr key={b.bedId} onClick={() => setOpen(b.bedId)} className="cursor-pointer border-t border-line hover:bg-canvas">
                    <td className="px-4 py-3 font-semibold">{b.label}</td>
                    <td className="px-4 py-3">{p.name}</td>
                    <td className="px-4 py-3">{age(p.birthDate) ?? '—'} / {p.sex === 'F' ? '여' : '남'}</td>
                    <td className="px-4 py-3">{p.nurseName ?? '—'}</td>
                    <td className="max-w-[320px] truncate px-4 py-3 text-sub" title={act.map((i) => i.drugName).join(', ')}>{act.map((i) => i.drugName).join(', ') || '—'}</td>
                    <td className="px-4 py-3">{min != null ? <span className="flex items-center gap-2"><span className="h-1.5 w-14 overflow-hidden rounded-full bg-line/70"><span className={`block h-full rounded-full ${min >= 30 ? "bg-ok" : min >= 10 ? "bg-warn" : "bg-danger"}`} style={{ width: `${min}%` }} /></span><span className="tabular text-ink">{Math.round(min)}%</span></span> : "—"}</td>
                    <td className="px-4 py-3">{soon ? eta(soon.etaAt) : '—'}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${c.bg} ${c.text}`}>{b.statusText}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {open != null && <BedDrawer bedId={open} onClose={() => setOpen(undefined)} />}
      {admit && <AdmitModal onClose={() => setAdmit(false)} />}
    </div>
  )
}
