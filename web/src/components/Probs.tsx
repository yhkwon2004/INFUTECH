/** AI 판정 확률 막대: 정상 / 급속 / 폐색. 침상 상세와 알림 근거에서 같은 모양으로 쓴다. */
export default function Probs({ p }: { p?: number[] }) {
  if (!p) return <span className="text-xs text-sub">AI 판정 대기</span>
  const rows: [string, number, string][] = [['정상', p[0], 'bg-ok'], ['급속', p[1], 'bg-danger'], ['폐색', p[2], 'bg-danger']]
  return (
    <div className="space-y-1">
      {rows.map(([l, v, c]) => (
        <div key={l} className="flex items-center gap-2 text-xs">
          <span className="w-8 text-sub">{l}</span>
          <div className="h-1.5 flex-1 rounded-full bg-line/60"><div className={`h-full rounded-full ${c} transition-[width] duration-500`} style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></div>
          <span className="tabular w-10 text-right text-sub">{(v * 100).toFixed(0)}%</span>
        </div>
      ))}
    </div>
  )
}
