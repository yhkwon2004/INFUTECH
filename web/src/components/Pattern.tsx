/**
 * 경보 근거: 4×4 상태 패턴 (−1 느림 / 0 정상 / +1 빠름). 폴대 AI(CNN)가 본 입력 그대로다.
 * 1초에 한 칸씩 쌓이며 왼쪽 위가 가장 오래된 칸, 오른쪽 아래가 방금이다.
 */
export const cells = (pattern?: string) => (pattern ? pattern.split(',').map(Number) : [])

export function patternCounts(pattern?: string) {
  const v = cells(pattern)
  const fast = v.filter((x) => x > 0).length, slow = v.filter((x) => x < 0).length
  return { fast, slow, normal: v.length - fast - slow }
}

export default function Pattern({ pattern, size = 14 }: { pattern?: string; size?: number }) {
  if (!pattern) return null
  const { fast, slow, normal } = patternCounts(pattern)
  return (
    <div className="inline-grid shrink-0 grid-cols-4 gap-0.5 rounded-lg bg-line/60 p-1" role="img"
      aria-label={`최근 16초 유속 상태: 빠름 ${fast}칸, 느림 ${slow}칸, 정상 ${normal}칸`}>
      {cells(pattern).map((x, i) => (
        <span key={i} style={{ width: size, height: size }}
          className={`rounded-sm ${x > 0 ? 'bg-danger' : x < 0 ? 'bg-sub' : 'bg-white'}`} />
      ))}
    </div>
  )
}
