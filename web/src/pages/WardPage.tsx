import { useEffect, useMemo, useState } from 'react'
import { BellOff, BellRing, CheckCheck, FileText, UserPlus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { post } from '../api'
import { refresh } from '../live'
import { useWard } from '../store'
import { Card, CardTitle, Empty } from '../components/ui'
import BedCard from '../components/BedCard'
import AlertItem from '../components/AlertItem'
import BedDrawer from '../components/BedDrawer'
import AdmitModal from '../components/AdmitModal'

function Kpi({ label, value, tone = 'text-slate-900' }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="px-5 py-4">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`tabular text-2xl font-extrabold ${tone}`}>{value}</div>
    </div>
  )
}

export default function WardPage() {
  const o = useWard((s) => s.overview)
  const alerts = useWard((s) => s.alerts)
  const mutedUntil = useWard((s) => s.mutedUntil)
  const setMuted = useWard((s) => s.setMuted)
  const nav = useNavigate()
  const [room, setRoom] = useState('ALL')
  const [openBed, setOpenBed] = useState<number>()
  const [admitBed, setAdmitBed] = useState<number | null>()
  const [now, setNow] = useState(new Date())
  useEffect(() => { refresh().catch(() => undefined); const t = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(t) }, [])

  const rooms = useMemo(() => [...new Set(o?.beds.map((b) => b.room) ?? [])], [o])
  const beds = (o?.beds ?? []).filter((b) => room === 'ALL' || b.room === room)
  const open = alerts.filter((a) => a.status === 'OPEN')
  const muted = Date.now() < mutedUntil

  async function muteAll() {
    await post('/alerts/mute-all', { minutes: 3 })
    setMuted(Date.now() + 3 * 60000)
  }

  if (!o) return <div className="p-10 text-slate-400">불러오는 중…</div>
  const c = o.counts
  return (
    <div className="mx-auto max-w-[1600px] p-4 lg:p-8">
      <div className="mb-6 pr-0 lg:pr-72">
        <h1 className="text-3xl font-extrabold text-slate-900">병동 현황</h1>
        <p className="mt-1 text-slate-500">{o.wardName} · {now.toLocaleString('ko-KR', { dateStyle: 'full', timeStyle: 'short' })}</p>
      </div>

      <Card className="grid grid-cols-3 divide-x divide-slate-100 md:grid-cols-5">
        <Kpi label="입원" value={c.total} />
        <Kpi label="정상" value={c.normal} tone="text-emerald-600" />
        <Kpi label="주의" value={c.warning} tone="text-amber-500" />
        <Kpi label="응급" value={c.emergency} tone="text-red-600" />
        <Kpi label="병상 이용률" value={`${c.occupancyPct}%`} />
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card>
          <CardTitle right={
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
              {['ALL', ...rooms].map((r) => (
                <button key={r} onClick={() => setRoom(r)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${room === r ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                  {r === 'ALL' ? '전체' : `${r}호`}
                </button>
              ))}
            </div>
          }>병실 현황{room !== 'ALL' && ` - ${room}호`}</CardTitle>
          <div className="grid gap-3 p-4 sm:grid-cols-2 2xl:grid-cols-3">
            {beds.map((b) => (
              <BedCard key={b.bedId} bed={b} onOpen={() => setOpenBed(b.bedId)} onAdmit={() => setAdmitBed(b.bedId)} />
            ))}
          </div>
          <div className="flex flex-wrap gap-4 border-t border-slate-100 px-5 py-2.5 text-xs text-slate-400">
            <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />30%↑</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500" />10–30%</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500" />10%↓ · AI 이상</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-400" />오프라인</span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardTitle right={<span className="text-sm text-slate-500">{open.length}건</span>}>실시간 알림</CardTitle>
            <div className="max-h-[540px] space-y-2 overflow-y-auto p-4">
              {open.length === 0 ? <Empty icon={<BellRing size={40} />} text="알림이 없습니다" />
                : open.map((a) => <AlertItem key={a.id} a={a} />)}
            </div>
          </Card>
          <Card>
            <CardTitle>빠른 작업</CardTitle>
            <div className="space-y-2.5 p-4">
              <button onClick={() => setAdmitBed(null)} className="flex w-full items-center gap-3 rounded-xl bg-sky-600 px-4 py-3 text-left text-white hover:bg-sky-700">
                <UserPlus size={20} /><div><div className="font-semibold">신규 환자 등록</div><div className="text-xs opacity-80">침상 배정 후 처방 입력</div></div>
              </button>
              <button onClick={muteAll} className="flex w-full items-center gap-3 rounded-xl bg-emerald-600 px-4 py-3 text-left text-white hover:bg-emerald-700">
                {muted ? <BellOff size={20} /> : <CheckCheck size={20} />}
                <div><div className="font-semibold">{muted ? '무음 중 (3분)' : '처치 중 일괄 무음'}</div><div className="text-xs opacity-80">주의 알림 3분 무음 · 응급은 계속 울림</div></div>
              </button>
              <button onClick={() => nav('/stats')} className="flex w-full items-center gap-3 rounded-xl border border-slate-300 px-4 py-3 text-left hover:bg-slate-50">
                <FileText size={20} /><div><div className="font-semibold">일일 보고서</div><div className="text-xs text-slate-500">오늘의 활동 요약</div></div>
              </button>
            </div>
          </Card>
        </div>
      </div>
      {openBed != null && <BedDrawer bedId={openBed} onClose={() => setOpenBed(undefined)} />}
      {admitBed !== undefined && <AdmitModal bedId={admitBed ?? undefined} onClose={() => setAdmitBed(undefined)} />}
    </div>
  )
}
