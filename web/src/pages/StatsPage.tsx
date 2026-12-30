import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, Brain, Printer } from 'lucide-react'
import { api } from '../api'
import { useWard } from '../store'
import { Btn, Card, CardTitle, Empty, PageHeader } from '../components/ui'
import type { Workload } from '../types'

interface Stats {
  since: string; alertsByType: Record<string, number>; emergencies: number; openAlerts: number
  avgAckSeconds?: number; completedInfusions: number; model: { trainedAt: string; testAccuracy: number; params: number }
}
const TYPE: Record<string, string> = {
  FREE_FLOW: '급속 의심', OCCLUSION: '폐색 의심', BACKFLOW: '역류·외력', POLE_FALL: '폴대 전도', SENSOR_FAULT: '센서 이상', EMPTY: '소진', NURSE_CALL: '환자 호출', LOW: '잔량 부족', CHANGE_SOON: '교체 임박',
  RATE_DEVIATION: '속도 불일치', DEVICE_OFFLINE: '오프라인', BATTERY_LOW: '배터리', RECOVERED: '회복', BAG_CHANGED: '백 교체', COMPLETED: '완료',
}

export default function StatsPage() {
  const o = useWard((s) => s.overview)
  const [s, setS] = useState<Stats>()
  const [w, setW] = useState<Workload[]>([])
  useEffect(() => {
    api<Stats>('/ward/stats').then(setS).catch(() => undefined)
    api<Workload[]>('/nurses/workload').then(setW).catch(() => undefined)
  }, [])
  const data = Object.entries(s?.alertsByType ?? {}).map(([k, v]) => ({ name: TYPE[k] ?? k, v }))
  return (
    <div className="mx-auto max-w-[1440px] p-4 lg:p-8">
      <PageHeader title="통계 · 일일 보고서" sub={`${o?.wardName ?? ''} · ${new Date().toLocaleDateString('ko-KR', { dateStyle: 'full' })}`}
        right={<Btn kind="ghost" onClick={() => print()}><Printer size={16} />인쇄</Btn>} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[['오늘 응급 알림', s?.emergencies ?? '—'], ['미확인 알림', s?.openAlerts ?? '—'],
          ['평균 확인 시간', s?.avgAckSeconds != null ? `${Math.floor(s.avgAckSeconds / 60)}분 ${s.avgAckSeconds % 60}초` : '—'], ['완료 투여', s?.completedInfusions ?? '—']].map(([l, v]) => (
          <Card key={l as string} className="p-5"><div className="text-xs font-semibold text-sub">{l}</div><div className="tabular mt-1.5 text-[28px] font-bold leading-none text-ink">{v}</div></Card>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>알림 유형별 (오늘)</CardTitle>
          <div className="h-72 p-4">
            {data.length === 0 ? <Empty icon={<BarChart3 size={32} />} text="오늘은 아직 알림이 없습니다" /> : (
              <ResponsiveContainer>
                <BarChart data={data} margin={{ top: 20 }}><CartesianGrid vertical={false} stroke="#e5e7eb" /><XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} width={28} tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} /><Tooltip cursor={{ fill: '#f7f8fa' }} /><Bar dataKey="v" name="건수" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={40} /></BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
        <Card>
          <CardTitle>간호사 업무량</CardTitle>
          <table className="w-full text-sm">
            <thead className="bg-canvas text-left text-sub"><tr>{['간호사', '담당', '긴급', '30분 내', '정상', '알림'].map((h) => <th key={h} className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {w.map((n) => (
                <tr key={n.nurseId} className="border-t border-line align-top">
                  <td className="px-4 py-2.5"><b>{n.name}</b> <span className="text-xs text-sub">{n.role === 'HEAD' ? '수간호사' : ''}</span>
                    {n.upcoming.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {[...new Set(n.upcoming.map((u) => u.split(" · ")[0]))].slice(0, 3).map((u) => <span key={u} className="max-w-full truncate rounded bg-canvas px-1.5 py-0.5 text-xs text-sub">{u.split(' · ')[0]}</span>)}
                        {n.upcoming.length > 3 && <span className="px-1 text-xs text-sub">+{n.upcoming.length - 3}</span>}
                      </div>
                    )}</td>
                  <td className="tabular px-4 py-2.5">{n.patients}</td>
                  <td className="tabular px-4 py-2.5 font-bold text-danger">{n.urgent}</td>
                  <td className="tabular px-4 py-2.5 text-warn">{n.within30}</td>
                  <td className="tabular px-4 py-2.5">{n.normal}</td>
                  <td className="tabular px-4 py-2.5">{n.openAlerts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      {s && (
        <Card className="mt-6 p-5">
          <div className="flex items-start gap-3">
            <Brain size={20} className="mt-0.5 text-sub" />
            <div className="text-sm text-sub">
              <div className="font-bold text-ink">엣지 AI 이상 탐지 모델</div>
              4×4 유속 상태 패턴 CNN (Conv3×3×8 → MaxPool → Dense16 → Dense3, 파라미터 {s.model.params}개) · 폴대 MCU에서 1초마다 추론 ·
              서버가 같은 가중치로 경보를 재검증 · 패턴 테스트 정확도 {(s.model.testAccuracy * 100).toFixed(1)}% · 학습 {s.model.trainedAt.replace('T', ' ')}
              <div className="mt-1 text-xs text-sub">합성 신호로 학습된 모델이며, 실제 병동 데이터로 재학습 · 검증이 필요합니다.</div>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
