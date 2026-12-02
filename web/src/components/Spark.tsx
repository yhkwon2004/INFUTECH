/** 축·격자 없는 한 줄 추세선 (요약 화면용). 값이 2개 미만이면 그리지 않는다. */
export default function Spark({ values, color = '#2563eb', height = 36 }: { values: (number | undefined)[]; color?: string; height?: number }) {
  const v = values.filter((x): x is number => x != null)
  if (v.length < 2) return null
  const w = 200, min = Math.min(...v), max = Math.max(...v), span = max - min || 1
  const pts = v.map((x, i) => `${(i / (v.length - 1)) * w},${height - 2 - ((x - min) / span) * (height - 4)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }} aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}
