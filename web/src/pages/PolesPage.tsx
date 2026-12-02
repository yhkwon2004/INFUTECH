import { useEffect, useState } from 'react'
import { Battery, BatteryCharging, BatteryLow, Link2, Plug, Volume2 } from 'lucide-react'
import { api, post } from '../api'
import { NO_BEDS, useWard } from '../store'
import { ago } from '../fmt'
import { Card, input } from '../components/ui'
import type { PoleView } from '../types'

interface Row { pole: PoleView; bed: string }

export default function PolesPage() {
  const beds = useWard((s) => s.overview?.beds ?? NO_BEDS)
  const [rows, setRows] = useState<Row[]>([])
  const load = () => api<Row[]>('/poles').then(setRows).catch(() => undefined)
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [])

  async function bind(id: string, bedId: string) {
    try { await post(`/poles/${id}/bind`, { bedId: bedId ? Number(bedId) : null }); load() } catch (e) { alert((e as Error).message) }
  }

  return (
    <div className="mx-auto max-w-6xl p-4 lg:p-8">
      <h1 className="mb-1 text-3xl font-extrabold lg:pr-72">IV 폴대</h1>
      <p className="mb-6 text-slate-500">4채널 로드셀 장치 · 온라인 {rows.filter((r) => r.pole.online).length}/{rows.length}</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ pole: p, bed }) => {
          const BatIcon = p.charging ? BatteryCharging : (p.batteryPct ?? 100) < 20 ? BatteryLow : Battery
          return (
            <Card key={p.id} className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-lg font-bold">{p.id}</div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${p.online ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{p.online ? '온라인' : '오프라인'}</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg bg-slate-50 p-2"><BatIcon size={18} className={`mx-auto ${(p.batteryPct ?? 100) < 20 ? 'text-red-500' : 'text-slate-600'}`} /><div className="tabular font-semibold">{p.batteryPct ?? '—'}%</div></div>
                <div className="rounded-lg bg-slate-50 p-2"><Plug size={18} className="mx-auto text-slate-600" /><div className="font-semibold">{p.usbPower ? '전원' : '배터리'}</div></div>
                <div className="rounded-lg bg-slate-50 p-2"><div className="text-xs text-slate-500">Wi-Fi</div><div className="tabular font-semibold">{p.rssi ?? '—'} dBm</div></div>
              </div>
              <div className="mt-3 text-xs text-slate-500">{p.fw ?? ''} · 마지막 수신 {ago(p.lastSeenAt) || '—'}</div>
              <div className="mt-3 flex items-center gap-2">
                <Link2 size={16} className="text-slate-400" />
                <select className={`${input} py-2`} value={beds.find((b) => b.label === bed)?.bedId ?? ''} onChange={(e) => bind(p.id, e.target.value)}>
                  <option value="">침상 연결 안 함</option>
                  {beds.map((b) => <option key={b.bedId} value={b.bedId} disabled={!!b.pole && b.pole.id !== p.id}>{b.label}{b.patient ? ` · ${b.patient.maskedName}` : ''}</option>)}
                </select>
                <button title="위치 찾기 (부저)" onClick={() => post(`/poles/${p.id}/buzzer`, { on: true })} className="rounded-lg border border-slate-300 p-2 hover:bg-slate-50"><Volume2 size={18} /></button>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
