import { useEffect, useState } from 'react'
import { api } from '../api'
import { useWard } from '../store'
import { Card, Empty, PageHeader } from '../components/ui'
import AlertItem from '../components/AlertItem'
import { BellRing } from 'lucide-react'
import type { AlertView } from '../types'

const FILTERS = [['ALL', '전체'], ['EMERGENCY', '응급'], ['WARNING', '주의'], ['INFO', '정보']] as const

export default function AlertsPage() {
  const [list, setList] = useState<AlertView[]>([])
  const [f, setF] = useState<string>('ALL')
  const [hours, setHours] = useState(24)
  // 실시간으로 들어온 알림(새 알림 · 확인 · 승격 · 해제)이나 병동을 통째로 다시 읽은 일이 있으면 이력도 바로 다시 읽는다
  const live = useWard((s) => `${s.rev}|${s.alerts.map((a) => `${a.id}${a.status[0]}${a.escalationLevel}${a.occurrences}`).join()}`)
  useEffect(() => {
    let on = true
    const load = () => api<AlertView[]>(`/alerts?open=false&hours=${hours}`).then((x) => { if (on) setList(x.sort((a, b) => b.createdAt.localeCompare(a.createdAt))) }).catch(() => undefined)
    load(); const t = setInterval(load, 10000); return () => { on = false; clearInterval(t) }
  }, [hours, live])
  const rows = list.filter((a) => f === 'ALL' || a.severity === f)
  return (
    <div className="mx-auto max-w-4xl p-4 lg:p-8">
      <PageHeader title="알림 이력" sub="최근 알림과 처리 결과" />
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          {FILTERS.map(([k, l]) => (
            <button key={k} onClick={() => setF(k)} aria-pressed={f === k} className={`tabular h-10 rounded-full px-4 text-sm font-semibold ${f === k ? 'bg-ink text-white' : 'bg-line/60 text-sub'}`}>
              {l} {k === 'ALL' ? list.length : list.filter((a) => a.severity === k).length}
            </button>
          ))}
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))} aria-label="기간" className="ml-auto h-10 rounded-lg border border-line bg-white px-3 text-sm">
            <option value={24}>최근 24시간</option><option value={72}>3일</option><option value={168}>7일</option>
          </select>
        </div>
        <div className="space-y-2 p-4">
          {rows.length === 0 ? <Empty icon={<BellRing size={40} />} text="알림이 없습니다" /> : rows.map((a) => <AlertItem key={a.id} a={a} onChanged={(n) => setList((xs) => xs.map((x) => (x.id === n.id ? n : x)))} />)}
        </div>
      </Card>
    </div>
  )
}
