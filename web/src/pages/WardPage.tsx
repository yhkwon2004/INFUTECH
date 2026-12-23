import { useEffect, useMemo, useState } from 'react'
import { Activity, BedDouble, BellOff, BellRing, CheckCheck, FileText, Siren, TriangleAlert, UserPlus, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { post } from '../api'
import { refresh } from '../live'
import { useWard } from '../store'
import { Card, CardTitle, Empty, PageHeader } from '../components/ui'
import BedCard from '../components/BedCard'
import AlertItem from '../components/AlertItem'
import BedDrawer from '../components/BedDrawer'
import AdmitModal from '../components/AdmitModal'

function Kpi({ label, value, sub, icon, tone }: { label: string; value: string | number; sub: string; icon: React.ReactNode; tone: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-semibold text-sub">{label}</div>
          <div className={`tabular mt-1.5 text-[28px] font-bold leading-none ${tone}`}>{value}</div>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-canvas text-sub">{icon}</div>
      </div>
      <div className="mt-3 text-xs text-sub">{sub}</div>
    </Card>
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

  if (!o) return <div className="p-10 text-sub">불러오는 중…</div>
  const c = o.counts
  return (
    <div className="mx-auto max-w-[1440px] 3xl:max-w-[2200px] p-4 lg:p-8">
      <PageHeader title="병동 현황" sub={`${o.wardName} · ${now.toLocaleString('ko-KR', { dateStyle: 'full', timeStyle: 'short' })}`} />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <Kpi label="전체 환자" value={c.total} sub="현재 입원 중" icon={<Users size={20} />} tone="text-ink" />
        <Kpi label="정상 상태" value={c.normal} sub="잔량 30% 이상" icon={<Activity size={20} />} tone="text-ok" />
        <Kpi label="주의 필요" value={c.warning} sub="교체 준비 · 호출" icon={<TriangleAlert size={20} />} tone="text-warn" />
        <Kpi label="응급 상태" value={c.emergency} sub="즉시 대응" icon={<Siren size={20} />} tone="text-danger" />
        <Kpi label="병상 이용률" value={`${c.occupancyPct}%`} sub={`${c.empty}개 공석 · 확인 중/오프라인 ${c.offline}`} icon={<BedDouble size={20} />} tone="text-ink" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card>
          <CardTitle right={
            <div className="flex gap-1 rounded-lg bg-line/60 p-1">
              {['ALL', ...rooms].map((r) => (
                <button key={r} onClick={() => setRoom(r)}
                  className={`h-8 rounded-md px-3 text-xs font-semibold ${room === r ? 'bg-white text-ink shadow-sm' : 'text-sub hover:text-ink'}`}>
                  {r === 'ALL' ? '전체' : `${r}호`}
                </button>
              ))}
            </div>
          }>병실 현황{room !== 'ALL' && ` - ${room}호`}</CardTitle>
          <div className="grid gap-4 p-5 sm:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
            {beds.map((b) => (
              <BedCard key={b.bedId} bed={b} onOpen={() => setOpenBed(b.bedId)} onAdmit={() => setAdmitBed(b.bedId)} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-5 py-3 text-xs text-sub">
            {[['bg-ok', '잔량 30% 이상'], ['bg-warn', '10~30%'], ['bg-danger', '10% 미만 · AI 이상'], ['bg-off', '확인 중 · 오프라인']].map(([c, t]) => (
              <span key={t} className="flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${c}`} />{t}</span>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardTitle right={<span className="tabular text-xs font-semibold text-sub">{open.length}건</span>}>실시간 알림</CardTitle>
            <div className="max-h-[560px] space-y-2 overflow-y-auto p-4">
              {open.length === 0 ? <Empty icon={<BellRing size={32} />} text="알림이 없습니다" />
                : open.map((a) => <AlertItem key={a.id} a={a} />)}
            </div>
          </Card>
          <Card>
            <CardTitle>빠른 작업</CardTitle>
            <div className="space-y-2 p-4">
              <button onClick={() => setAdmitBed(null)} className="flex w-full items-center gap-3 rounded-lg bg-brand px-4 py-3 text-left text-white hover:bg-brand-dark">
                <UserPlus size={20} /><div><div className="text-sm font-semibold">신규 환자 등록</div><div className="text-xs opacity-80">침상 배정 후 처방 입력</div></div>
              </button>
              <button onClick={muteAll} className="flex w-full items-center gap-3 rounded-lg border border-line px-4 py-3 text-left hover:bg-canvas">
                {muted ? <BellOff size={20} className="text-sub" /> : <CheckCheck size={20} className="text-sub" />}
                <div><div className="text-sm font-semibold">{muted ? '무음 중 (3분)' : '처치 중 일괄 무음'}</div><div className="text-xs text-sub">주의 알림 3분 무음 · 응급은 계속 울림</div></div>
              </button>
              <button onClick={() => nav('/stats')} className="flex w-full items-center gap-3 rounded-lg border border-line px-4 py-3 text-left hover:bg-canvas">
                <FileText size={20} className="text-sub" /><div><div className="text-sm font-semibold">일일 보고서</div><div className="text-xs text-sub">오늘의 활동 요약</div></div>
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
