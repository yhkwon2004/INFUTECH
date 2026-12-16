import { useState } from 'react'
import { Bell, Check, Monitor } from 'lucide-react'
import { askNotify, installed, notifyState, promptInstall, useCanInstall } from '../pwa'
import { Btn, Card, CardTitle } from './ui'

/** 설정 화면의 'PC에서 사용' 칸: 바탕화면 앱 설치 + 바탕화면 알림 권한 */
export default function PcCard() {
  const canInstall = useCanInstall()
  const [notify, setNotify] = useState(notifyState())
  const isApp = installed()

  const row = (icon: React.ReactNode, title: string, desc: string, action: React.ReactNode) => (
    <div className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-canvas text-sub">{icon}</span>
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink">{title}</p><p className="mt-1 text-xs text-sub">{desc}</p></div>
      {action}
    </div>
  )
  const done = (t: string) => <span className="flex items-center gap-1 text-xs font-semibold text-ok"><Check size={14} />{t}</span>

  return (
    <Card>
      <CardTitle>PC에서 사용</CardTitle>
      {row(<Monitor size={20} />, '바탕화면 앱으로 설치',
        'Chrome · Edge · 웨일에서 설치하면 주소창 없는 별도 창으로 열리고, 바탕화면 · 시작 메뉴 · 작업 표시줄에 아이콘이 생깁니다.',
        isApp ? done('설치된 앱에서 사용 중')
          : canInstall ? <Btn onClick={() => void promptInstall()}>설치</Btn>
          : <span className="max-w-48 text-right text-xs text-sub">주소창 오른쪽의 설치 아이콘(⊕)이나 브라우저 메뉴 → '앱 설치'</span>)}
      {row(<Bell size={20} />, '바탕화면 알림',
        '다른 프로그램을 보고 있어도 응급 · 주의 알림이 화면 구석에 뜹니다. 응급 알림은 누를 때까지 남아 있습니다.',
        notify === 'granted' ? done('켜짐')
          : notify === 'denied' ? <span className="max-w-48 text-right text-xs text-sub">차단됨 — 주소창 왼쪽 자물쇠 → 알림 허용</span>
          : notify === 'unsupported' ? <span className="text-xs text-sub">이 브라우저는 지원하지 않음</span>
          : <Btn kind="ghost" onClick={() => void askNotify().then(() => setNotify(notifyState()))}>알림 켜기</Btn>)}
    </Card>
  )
}
