import { useEffect, useState } from 'react'
import { api } from '../api'
import { Card, Empty, PageHeader } from '../components/ui'
import AlertItem from '../components/AlertItem'
import { BellRing } from 'lucide-react'
import type { AlertView } from '../types'

const FILTERS = [['ALL', '전체'], ['EMERGENCY', '응급'], ['WARNING', '주의'], ['INFO', '정보']] as const

export default function AlertsPage() {
  const [list, setList] = useState<AlertView[]>([])
  const [f, setF] = useState<string>('ALL')
  const [hours, setHours] = useState(24)
  useEffect(() => {
    const load = () => api<AlertView[]>(`/alerts?open=false&hours=${hours}`).then((x) => setList(x.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))).catch(() => undefined)
    load(); const t = setInterval(load, 10000); return () => clearInterval(t)
  }, [hours])
  const rows = list.filter((a) => f === 'ALL' || a.severity === f)
  return (
    <div className="mx-auto max-w-4xl p-4 lg:p-8">
      <PageHeader title="알림 이력" sub="최근 알림과 처리 결과" />
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          {FILTERS.map(([k, l]) => (
            <button key={k} onClick={() => setF(k)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${f === k ? 'bg-ink text-white' : 'bg-line/60 text-sub'}`}>
              {l} {k === 'ALL' ? list.length : list.filter((a) => a.severity === k).length}
            </button>
          ))}
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))} className="ml-auto rounded-lg border border-line px-3 py-1.5 text-sm">
            <option value={24}>최근 24시간</option><option value={72}>3일</option><option value={168}>7일</option>
          </select>
        </div>
        <div className="space-y-2 p-4">
          {rows.length === 0 ? <Empty icon={<BellRing size={40} />} text="알림이 없습니다" /> : rows.map((a) => <AlertItem key={a.id} a={a} />)}
        </div>
      </Card>
    </div>
  )
}
