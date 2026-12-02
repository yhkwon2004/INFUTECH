import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { Bell, BarChart3, Droplet, LayoutGrid, LogOut, Menu, Users, Volume2, VolumeX, Wifi, WifiOff, X } from 'lucide-react'
import { useAuth, useWard } from '../store'

const NAV = [
  { to: '/', label: '병동 전체', icon: LayoutGrid },
  { to: '/patients', label: '환자 목록', icon: Users },
  { to: '/poles', label: 'IV 폴대', icon: Droplet },
  { to: '/alerts', label: '알림', icon: Bell },
  { to: '/stats', label: '통계 · 리포트', icon: BarChart3 },
]

export default function Layout({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user)!
  const logout = useAuth((s) => s.logout)
  const live = useWard((s) => s.live)
  const open = useWard((s) => s.alerts.filter((a) => a.status === 'OPEN' && a.severity !== 'INFO').length)
  const soundOn = useWard((s) => s.soundOn)
  const toggleSound = useWard((s) => s.toggleSound)
  const [menu, setMenu] = useState(false)

  const side = (
    <aside className="flex h-full w-64 flex-col bg-navy-900 text-slate-300">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-6 py-5">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-blue-600 text-white"><Droplet size={20} fill="currentColor" /></div>
        <div>
          <div className="text-[15px] font-bold tracking-wide text-white">INFU RETRO</div>
          <div className="text-[11px] text-slate-400">스마트 수액 모니터링</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenu(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-4 py-3 text-[15px] transition ${isActive ? 'bg-navy-700 font-semibold text-white' : 'hover:bg-navy-800 hover:text-white'}`}>
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {to === '/alerts' && open > 0 && <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">{open}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-blue-600 font-bold text-white">{user.name[0]}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-white">{user.name} 간호사</div>
            <div className="text-xs text-slate-400">{user.wardId}병동 · {user.role === 'HEAD' ? '수간호사' : '간호사'}</div>
          </div>
          <button onClick={logout} title="로그아웃" className="rounded-lg p-2 hover:bg-navy-800"><LogOut size={18} /></button>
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
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setMenu(true)} className="rounded-lg p-2 hover:bg-slate-100"><Menu /></button>
          <span className="font-bold">INFU RETRO</span>
        </header>
        <div className="pointer-events-none fixed right-4 top-4 z-30 hidden gap-2 lg:flex">
          <button onClick={toggleSound} className="pointer-events-auto rounded-full border border-slate-200 bg-white p-2.5 shadow-sm hover:bg-slate-50" title={soundOn ? '알림음 끄기' : '알림음 켜기'}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} className="text-slate-400" />}
          </button>
          <span className={`pointer-events-auto flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium shadow-sm ${live ? 'border-emerald-200 bg-white text-emerald-600' : 'border-red-200 bg-red-50 text-red-600'}`}>
            {live ? <Wifi size={16} /> : <WifiOff size={16} />}{live ? '실시간 연결' : '연결 끊김 · 재연결 중'}
          </span>
        </div>
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
