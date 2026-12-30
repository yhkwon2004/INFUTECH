import { Component, lazy, Suspense, type ReactNode } from 'react'

// 측정 이력이나 통계가 있을 때만 차트 라이브러리를 내려받는다.
export const InfusionCharts = lazy(() => import('./Charts').then((m) => ({ default: m.InfusionCharts })))
export const AlertChart = lazy(() => import('./Charts').then((m) => ({ default: m.AlertChart })))

// 오프라인·재배포 중 차트 로딩 실패가 침상 정보와 조작 버튼까지 가리지 않게 한다.
export class ChartRegion extends Component<{ children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return <p className="text-sm text-sub" role="status">그래프를 표시할 수 없어요. 연결을 확인하고 페이지를 새로고침해 주세요.</p>
    return (
      <Suspense fallback={<p className="text-sm text-sub" role="status">그래프 불러오는 중…</p>}>
        {this.props.children}
      </Suspense>
    )
  }
}
