/** 경보 근거: 4×4 상태 패턴 (−1 느림 / 0 정상 / +1 빠름). CNN 입력 그대로를 보여 준다. */
export default function Pattern({ pattern, size = 14 }: { pattern?: string; size?: number }) {
  if (!pattern) return null
  const v = pattern.split(',').map(Number)
  return (
    <div className="inline-grid grid-cols-4 gap-0.5 rounded bg-slate-100 p-0.5" title="최근 16초 유속 상태 (CNN 입력)">
      {v.map((x, i) => (
        <span key={i} style={{ width: size, height: size }}
          className={`rounded-sm ${x > 0 ? 'bg-red-500' : x < 0 ? 'bg-indigo-500' : 'bg-white'}`} />
      ))}
    </div>
  )
}
