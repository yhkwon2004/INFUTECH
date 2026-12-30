import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SamplePoint } from '../types'

// 그래프 색 (docs/DESIGN.md): 기본 선 brand, 이상 확률 danger. 그 밖의 색은 쓰지 않는다.
const BRAND = '#2563eb', BRAND_SOFT = '#eef3fe', DANGER = '#dc2626', LINE = '#e5e7eb', SUB = '#6b7280'
const tick = { fontSize: 12, fill: SUB }
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false })
const hhmmss = (iso: string) => new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const tip = { contentStyle: { borderRadius: 8, border: `1px solid ${LINE}`, boxShadow: 'none', fontSize: 12, padding: '6px 10px' }, labelStyle: { color: SUB, marginBottom: 2 } }

export function InfusionCharts({ series }: { series: SamplePoint[] }) {
  const data = series.map((s) => ({
    ts: s.ts, rem: s.remainingMl, flow: s.flowMlh,
    ai: s.pFreeFlow == null || s.pOcclusion == null ? null : Math.max(s.pFreeFlow, s.pOcclusion) * 100,
  }))
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="h-40">
        <div className="text-xs text-sub">잔량 (mL)</div>
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}><CartesianGrid vertical={false} stroke={LINE} />
            <XAxis dataKey="ts" tickFormatter={hhmm} tick={tick} axisLine={false} tickLine={false} minTickGap={40} />
            <YAxis tick={tick} axisLine={false} tickLine={false} width={40} />
            <Tooltip {...tip} labelFormatter={(v) => hhmmss(String(v))} formatter={(v) => [`${Math.round(Number(v))} mL`, '잔량']} />
            <Area type="monotone" dataKey="rem" name="잔량" stroke={BRAND} strokeWidth={2} fill={BRAND_SOFT} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="h-40">
        <div className="flex justify-between text-xs text-sub">
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-3 bg-brand" />유속 (mL/h)</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-3 bg-danger" />AI 이상 확률 (%)</span>
        </div>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}><CartesianGrid vertical={false} stroke={LINE} />
            <XAxis dataKey="ts" tickFormatter={hhmm} tick={tick} axisLine={false} tickLine={false} minTickGap={40} />
            <YAxis yAxisId="flow" tick={tick} axisLine={false} tickLine={false} width={40} domain={[0, (max: number) => Math.max(10, Math.ceil(max * 1.1 / 10) * 10)]} />
            {/* 이상 확률은 유속과 단위가 달라 오른쪽 축(0~100%)에 따로 그린다 */}
            <YAxis yAxisId="ai" orientation="right" domain={[0, 100]} ticks={[0, 50, 100]} tick={tick} axisLine={false} tickLine={false} width={34} />
            <Tooltip {...tip} labelFormatter={(v) => hhmmss(String(v))}
              formatter={(v, name) => (name === 'ai' ? [`${Math.round(Number(v))}%`, 'AI 이상 확률'] : [`${Number(v).toFixed(1)} mL/h`, '유속'])} />
            <Line yAxisId="flow" dataKey="flow" name="flow" stroke={BRAND} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line yAxisId="ai" dataKey="ai" name="ai" stroke={DANGER} dot={false} strokeWidth={1.5} isAnimationActive={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AlertChart({ data }: { data: { name: string; v: number }[] }) {
  return (
    <ResponsiveContainer>
      <BarChart data={data} margin={{ top: 20 }}><CartesianGrid vertical={false} stroke={LINE} /><XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} width={28} tick={tick} axisLine={false} tickLine={false} /><Tooltip {...tip} cursor={{ fill: '#f7f8fa' }} formatter={(v) => [`${v}건`, '알림']} /><Bar dataKey="v" name="건수" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={40} /></BarChart>
    </ResponsiveContainer>
  )
}
