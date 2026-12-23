import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { clock } from '../fmt'
import type { SamplePoint } from '../types'

export function InfusionCharts({ series }: { series: SamplePoint[] }) {
  const data = series.map((s) => ({
    t: clock(s.ts), rem: s.remainingMl, flow: s.flowMlh,
    ai: s.pFreeFlow == null || s.pOcclusion == null ? null : Math.max(s.pFreeFlow, s.pOcclusion) * 100,
  }))
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="h-40">
        <div className="text-xs font-medium text-sub">잔량 (mL)</div>
        <ResponsiveContainer>
          <AreaChart data={data}><CartesianGrid vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="t" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} minTickGap={30} /><YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} width={36} />
            <Tooltip /><Area type="monotone" dataKey="rem" name="잔량" stroke="#2563eb" strokeWidth={2} fill="#eef3fe" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="h-40">
        <div className="text-xs font-medium text-sub">유속 (mL/h) · 이상 확률 (%)</div>
        <ResponsiveContainer>
          <LineChart data={data}><CartesianGrid vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="t" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} minTickGap={30} /><YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} width={36} />
            <Tooltip />
            <Line dataKey="flow" name="유속" stroke="#2563eb" strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="ai" name="이상 확률%" stroke="#dc2626" dot={false} strokeWidth={1} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AlertChart({ data }: { data: { name: string; v: number }[] }) {
  return (
    <ResponsiveContainer>
      <BarChart data={data} margin={{ top: 20 }}><CartesianGrid vertical={false} stroke="#e5e7eb" /><XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} width={28} tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} /><Tooltip cursor={{ fill: '#f7f8fa' }} /><Bar dataKey="v" name="건수" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={40} /></BarChart>
    </ResponsiveContainer>
  )
}
