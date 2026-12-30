import DemoPanel from './DemoPanel'
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { Bell, BarChart3, Settings, Droplet, LayoutGrid, LogOut, Menu, MonitorDown, Users, Volume2, VolumeX, X } from 'lucide-react'
import { promptInstall, useCanInstall } from '../pwa'
import { useAuth, useWard } from '../store'
import { DEMO } from '../api'

const NAV = [
  { to: '/', label: '병동 전체', icon: LayoutGrid },
  { to: '/patients', label: '환자 목록', icon: Users },
  { to: '/poles', label: 'IV 폴대', icon: Droplet },
  { to: '/alerts', label: '알림', icon: Bell },
  { to: '/stats', label: '통계 · 리포트', icon: BarChart3 },
  { to: '/settings', label: '계정 · 설정', icon: Settings },
]

export default function Layout({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user)!
  const logout = useAuth((s) => s.logout)
  const live = useWard((s) => s.live)
  const mode = useWard((s) => s.mode)
  const open = useWard((s) => s.alerts.filter((a) => a.status === 'OPEN' && a.severity !== 'INFO').length)
  const soundOn = useWard((s) => s.soundOn)
  const toggleSound = useWard((s) => s.toggleSound)
  const [menu, setMenu] = useState(false)
  const canInstall = useCanInstall()
  // PC에서 탭·작업표시줄만 보고도 알 수 있게 미확인 알림 수를 제목에 붙인다
  useEffect(() => { document.title = open ? `(${open}) INFUTECH` : 'INFUTECH 간호사 대시보드' }, [open])

  const side = (
    <aside className="flex h-full w-60 flex-col bg-navy">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-6 py-5">
        <img src="/icons/mark-160.png" width={36} height={36} alt="" className="rounded-lg" />
        <div>
          <div className="text-sm font-bold tracking-wide text-white">INFUTECH</div>
          <div className="text-xs text-white/50">스마트 수액 모니터링</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenu(false)}
            className={({ isActive }) => `flex h-11 items-center gap-3 rounded-lg px-4 text-sm transition ${isActive ? 'bg-white/10 font-semibold text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {to === '/alerts' && open > 0 && <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-semibold text-white tabular">{open}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-brand font-bold text-white">{user.name[0]}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-white">{user.name} 간호사</div>
            <div className="text-xs text-white/50">{user.wardId}병동 · {user.role === 'HEAD' ? '수간호사' : '간호사'}</div>
          </div>
          <button onClick={logout} title="로그아웃" className="rounded-lg p-2 text-white/70 hover:bg-white/5 hover:text-white"><LogOut size={18} /></button>
        </div>
      </div>
    </aside>
  )

  return (
    <div className="flex h-full">
      <div className="hidden lg:block">{side}</div>
      {menu && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          {side}
          <button className="flex-1 bg-black/40" onClick={() => setMenu(false)} aria-label="닫기"><X className="m-4 text-white" /></button>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 상단 바: 모바일 메뉴 · 데모 안내 · 알림음 · 실시간 연결 (모든 페이지 공통) */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white px-4 lg:px-8">
          <button onClick={() => setMenu(true)} className="-ml-2 rounded-lg p-2 hover:bg-canvas lg:hidden" aria-label="메뉴"><Menu size={20} /></button>
          <span className="text-sm font-bold lg:hidden">INFUTECH</span>
          {DEMO && (
            <span className="hidden min-w-0 items-center gap-2 truncate text-xs text-sub md:flex">
              <b className="rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-brand">데모</b>
              수액 무게 시뮬레이션 데이터(CSV)를 10배속으로 재생 · 오른쪽 아래 ‘시연 패널’에서 병동 환경을 바꾸고 상황을 바로 낼 수 있습니다
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            {canInstall && (
              <button onClick={() => void promptInstall()} className="hidden h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold hover:bg-canvas md:flex" title="이 PC에 대시보드를 앱으로 설치">
                <MonitorDown size={16} />PC에 설치
              </button>
            )}
            <button onClick={toggleSound} className="grid h-9 w-9 place-items-center rounded-lg border border-line hover:bg-canvas" title={soundOn ? '알림음 끄기' : '알림음 켜기'} aria-label="알림음">
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} className="text-off" />}
            </button>
            <span className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${live ? 'border-line text-ink' : 'border-danger/40 bg-danger-soft text-danger'}`}>
              <i className={`h-2 w-2 rounded-full ${live ? 'bg-ok' : 'bg-danger'}`} />{!live ? '재연결 중' : mode === 'poll' ? '자동 갱신 · 3초' : '실시간 연결'}
            </span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">{children}</main>
        {DEMO && <DemoPanel />}
      </div>
    </div>
  )
}
