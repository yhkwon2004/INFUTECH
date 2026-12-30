import { useEffect, useMemo, useState } from 'react'
import { Activity, BedDouble, BellOff, BellRing, CheckCheck, FileText, Siren, TriangleAlert, UserPlus, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { post } from '../api'
import { useNow } from '../clock'
import { refresh } from '../live'
import { useWard } from '../store'
import { Card, CardTitle, PageHeader } from '../components/ui'
import BedCard from '../components/BedCard'
import AlertItem, { HandledItem } from '../components/AlertItem'
import AdmitModal from '../components/AdmitModal'

const RECENT_MS = 10 * 60000   // 처리된 알림을 병동 화면에 남겨 두는 시간

function Kpi({ label, short, value, sub, icon, tone }: { label: string; short: string; value: string | number; sub: string; icon: React.ReactNode; tone: string }) {
  return (
    <Card className="p-2.5 md:p-4 xl:p-5 [@media(max-height:820px)]:md:py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-sub"><span className="md:hidden">{short}</span><span className="hidden md:inline">{label}</span></div>
          <div className={`tabular mt-1 whitespace-nowrap text-xl font-bold leading-none sm:text-2xl md:mt-1.5 md:text-[28px] ${tone}`}>{value}</div>
        </div>
        <div className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg bg-canvas text-sub xl:grid">{icon}</div>
      </div>
      <div className="mt-3 hidden text-xs text-sub md:block [@media(max-height:820px)]:md:hidden">{sub}</div>
    </Card>
  )
}

export default function WardPage() {
  const o = useWard((s) => s.overview)
  const alerts = useWard((s) => s.alerts)
  const recent = useWard((s) => s.recent)
  const mutedUntil = useWard((s) => s.mutedUntil)
  const setMuted = useWard((s) => s.setMuted)
  const openBed = useWard((s) => s.openBed)
  const nav = useNavigate()
  const now = useNow()
  const [room, setRoom] = useState('ALL')
  const [admitBed, setAdmitBed] = useState<number | null>()
  const [muteErr, setMuteErr] = useState('')
  useEffect(() => { refresh().catch(() => undefined) }, [])

  const rooms = useMemo(() => [...new Set(o?.beds.map((b) => b.room) ?? [])], [o])
  const beds = (o?.beds ?? []).filter((b) => room === 'ALL' || b.room === room)
  const open = alerts.filter((a) => a.status === 'OPEN')
  const handled = recent.filter((a) => now - new Date(a.ackedAt ?? a.updatedAt).getTime() < RECENT_MS)
  const muted = now < mutedUntil

  async function muteAll() {
    setMuteErr('')
    try {
      await post('/alerts/mute-all', { minutes: 3 })
      setMuted(Date.now() + 3 * 60000)
    } catch (e) { setMuteErr((e as Error).message) }
  }

  if (!o) return <div className="p-10 text-sub">불러오는 중…</div>
  const c = o.counts
  // 상태색은 그 상태의 환자가 있을 때만 쓴다 (0명은 무채색)
  const tone = (n: number, color: string) => (n > 0 ? color : 'text-ink')
  return (
    <div className="mx-auto max-w-[1440px] 3xl:max-w-[2200px] p-4 lg:p-8">
      <PageHeader title="병동 현황" sub={`${o.wardName} · ${new Date(now).toLocaleString('ko-KR', { dateStyle: 'full', timeStyle: 'short' })}`} />

      <div className="grid grid-cols-5 gap-2 md:gap-4">
        <Kpi label="전체 환자" short="전체" value={c.total} sub="현재 입원 중" icon={<Users size={20} />} tone="text-ink" />
        <Kpi label="정상 상태" short="정상" value={c.normal} sub="잔량 30% 이상" icon={<Activity size={20} />} tone={tone(c.normal, 'text-ok')} />
        <Kpi label="주의 필요" short="주의" value={c.warning} sub="교체 준비 · 호출" icon={<TriangleAlert size={20} />} tone={tone(c.warning, 'text-warn')} />
        <Kpi label="응급 상태" short="응급" value={c.emergency} sub="즉시 대응" icon={<Siren size={20} />} tone={tone(c.emergency, 'text-danger')} />
        <Kpi label="병상 이용률" short="이용률" value={`${c.occupancyPct}%`} sub={`빈 침상 ${c.empty} · 확인 중 ${c.offline}`} icon={<BedDouble size={20} />} tone="text-ink" />
      </div>

      {/* 좁은 화면에서는 알림이 침상보다 먼저 온다. 넓은 화면(lg 이상)에서는 오른쪽 열. */}
      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="order-2 self-start lg:order-none lg:row-span-2">
          <CardTitle right={
            <div className="flex gap-1 rounded-lg bg-line/60 p-1">
              {['ALL', ...rooms].map((r) => (
                <button key={r} onClick={() => setRoom(r)} aria-pressed={room === r}
                  className={`h-8 rounded-md px-3 text-xs font-semibold ${room === r ? 'bg-white text-ink shadow-sm' : 'text-sub hover:text-ink'}`}>
                  {r === 'ALL' ? '전체' : `${r}호`}
                </button>
              ))}
            </div>
          }>병실 현황{room !== 'ALL' && ` - ${room}호`}</CardTitle>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] items-start gap-4 p-4 md:p-5">
            {beds.map((b) => (
              <BedCard key={b.bedId} bed={b} onOpen={() => openBed(b.bedId)} onAdmit={() => setAdmitBed(b.bedId)} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-5 py-3 text-xs text-sub">
            {[['bg-ok', '잔량 30% 이상'], ['bg-warn', '10~30%'], ['bg-danger', '10% 미만 · AI 이상'], ['bg-off', '확인 중 · 오프라인']].map(([c, t]) => (
              <span key={t} className="flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${c}`} />{t}</span>
            ))}
          </div>
        </Card>

        <Card className="order-1 lg:order-none">
          <CardTitle right={<span className="tabular text-xs font-semibold text-sub">{open.length}건</span>}>실시간 알림</CardTitle>
          <div className="max-h-[560px] space-y-2 overflow-y-auto p-4">
            {open.length === 0
              ? <div className="flex items-center justify-center gap-2 py-3 text-sm text-sub lg:flex-col lg:py-8"><BellRing size={24} className="text-off" />확인할 알림이 없습니다</div>
              : open.map((a) => <AlertItem key={a.id} a={a} />)}
            {handled.length > 0 && (
              <>
                <div className="px-1 pt-2 text-xs font-semibold text-sub">방금 처리됨</div>
                {handled.map((a) => <HandledItem key={a.id} a={a} />)}
              </>
            )}
          </div>
        </Card>

        <Card className="order-3 self-start lg:order-none">
          <CardTitle>빠른 작업</CardTitle>
          <div className="space-y-2 p-4">
            <button onClick={() => setAdmitBed(null)} className="flex w-full items-center gap-3 rounded-lg bg-brand px-4 py-3 text-left text-white hover:bg-brand-dark">
              <UserPlus size={20} /><div><div className="text-sm font-semibold">신규 환자 등록</div><div className="text-xs opacity-80">침상 배정 후 처방 입력</div></div>
            </button>
            <button onClick={muteAll} className="flex w-full items-center gap-3 rounded-lg border border-line px-4 py-3 text-left hover:bg-canvas">
              {muted ? <BellOff size={20} className="text-sub" /> : <CheckCheck size={20} className="text-sub" />}
              <div><div className="text-sm font-semibold">{muted ? '무음 중 (3분)' : '처치 중 일괄 무음'}</div><div className="text-xs text-sub">주의 알림 3분 무음 · 응급은 계속 울림</div></div>
            </button>
            {muteErr && <p className="text-xs text-danger" role="alert">{muteErr}</p>}
            <button onClick={() => nav('/stats')} className="flex w-full items-center gap-3 rounded-lg border border-line px-4 py-3 text-left hover:bg-canvas">
              <FileText size={20} className="text-sub" /><div><div className="text-sm font-semibold">일일 보고서</div><div className="text-xs text-sub">오늘의 활동 요약</div></div>
            </button>
          </div>
        </Card>
      </div>
      {admitBed !== undefined && <AdmitModal bedId={admitBed ?? undefined} onClose={() => setAdmitBed(undefined)} />}
    </div>
  )
}
