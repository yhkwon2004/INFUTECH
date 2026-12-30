import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { AlertView, BedView, Overview, User } from './types'

// 공용 태블릿에서 이전 버전이 보관하던 영구 로그인은 복원하지 않는다.
try { localStorage.removeItem('infu-auth') } catch { /* 브라우저에서 저장소를 차단한 경우 */ }
interface AuthState { token?: string; user?: User; login(t: string, u: User): void; logout(): void }
export const useAuth = create<AuthState>()(persist((set) => ({
  login: (token, user) => { clearWard(); set({ token, user }) },
  logout: () => { clearWard(); set({ token: undefined, user: undefined }) },
}), { name: 'infu-auth', storage: createJSONStorage(() => sessionStorage) }))

interface WardState {
  overview?: Overview
  alerts: AlertView[]
  live: boolean
  mode: 'ws' | 'poll'
  mutedUntil: number
  soundOn: boolean
  /** 화면 시각이 통째로 바뀐 횟수 (데모의 시간 건너뛰기 · 초기화). 바뀌면 따로 조회해 둔 목록 · 그래프를 다시 읽는다. */
  rev: number
  setOverview(o: Overview): void
  resync(o: Overview): void
  upsertBed(b: BedView): void
  upsertAlert(a: AlertView): void
  setLive(v: boolean): void
  setMode(m: 'ws' | 'poll'): void
  setMuted(until: number): void
  toggleSound(): void
}

export const NO_BEDS: BedView[] = []

const SEV = { EMERGENCY: 0, WARNING: 1, INFO: 2 } as const
export const sortAlerts = (xs: AlertView[]) =>
  [...xs].sort((a, b) => SEV[a.severity] - SEV[b.severity] || b.createdAt.localeCompare(a.createdAt))

function recount(o: Overview): Overview {
  const occ = o.beds.filter((b) => b.patient)
  const c = (k: string) => occ.filter((b) => b.color === k).length
  return {
    ...o,
    counts: {
      total: occ.length, normal: c('GREEN'), warning: c('ORANGE'), emergency: c('RED'), offline: c('GRAY'),
      empty: o.beds.length - occ.length, occupancyPct: o.beds.length ? Math.round((100 * occ.length) / o.beds.length) : 0,
    },
  }
}

export const useWard = create<WardState>()((set) => ({
  alerts: [], live: false, mode: 'ws', mutedUntil: 0, soundOn: true, rev: 0,
  setOverview: (o) => set({ overview: o, alerts: sortAlerts(o.openAlerts) }),
  resync: (o) => set((s) => ({ overview: o, alerts: sortAlerts(o.openAlerts), rev: s.rev + 1 })),
  upsertBed: (b) => set((s) => {
    if (!s.overview) return {}
    const beds = s.overview.beds.map((x) => (x.bedId === b.bedId ? b : x))
    return { overview: recount({ ...s.overview, beds }) }
  }),
  upsertAlert: (a) => set((s) => {
    const rest = s.alerts.filter((x) => x.id !== a.id)
    return { alerts: sortAlerts(a.status === 'RESOLVED' ? rest : [a, ...rest]) }
  }),
  setLive: (live) => set({ live }),
  setMode: (mode) => set({ mode }),
  setMuted: (mutedUntil) => set({ mutedUntil }),
  toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
}))

// 계정 전환 시 첫 렌더 전에 이전 병동과 임시 무음 상태를 비운다.
export function clearWard() {
  useWard.setState({ overview: undefined, alerts: [], live: false, mode: 'ws', mutedUntil: 0 })
}
