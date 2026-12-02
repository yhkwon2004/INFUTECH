import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AlertView, BedView, Overview, User } from './types'

interface AuthState { token?: string; user?: User; login(t: string, u: User): void; logout(): void }
export const useAuth = create<AuthState>()(persist((set) => ({
  login: (token, user) => set({ token, user }),
  logout: () => set({ token: undefined, user: undefined }),
}), { name: 'infu-auth' }))

interface WardState {
  overview?: Overview
  alerts: AlertView[]
  live: boolean
  mode: 'ws' | 'poll'
  mutedUntil: number
  soundOn: boolean
  setOverview(o: Overview): void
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
  alerts: [], live: false, mode: 'ws', mutedUntil: 0, soundOn: true,
  setOverview: (o) => set({ overview: o, alerts: sortAlerts(o.openAlerts) }),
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
