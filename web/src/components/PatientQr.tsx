import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Printer, RefreshCw } from 'lucide-react'
import { post } from '../api'
import { Btn, Modal } from './ui'
import type { PatientView } from '../types'

interface Link { token: string; path: string; expiresAt: string; hours: number }

/**
 * 환자 바로 보기 QR. 환자가 휴대폰 카메라로 찍으면 앱 설치 · 로그인 없이 자기 수액 상태 화면(/p)이 열린다.
 * 토큰은 주소의 # 뒤에 넣어 서버 접속 기록에 남지 않게 한다. 색은 잉크(#111827) 한 가지만 쓴다.
 */
export default function PatientQr({ patient, onClose }: { patient: PatientView; onClose(): void }) {
  const [link, setLink] = useState<Link>()
  const [src, setSrc] = useState('')
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const url = link ? `${location.origin}${link.path}#t=${encodeURIComponent(link.token)}` : ''

  const issue = () => {
    setErr(''); setLink(undefined); setSrc('')
    post<Link>(`/patients/${patient.id}/quick-link`).then(setLink).catch((e) => setErr((e as Error).message))
  }
  useEffect(issue, [patient.id])
  useEffect(() => {
    if (url) QRCode.toDataURL(url, { width: 480, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } }).then(setSrc).catch(() => setSrc(''))
  }, [url])

  const until = link ? new Date(link.expiresAt).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
  const print = () => {
    const w = window.open('', '_blank', 'width=420,height=620')
    if (!w) return
    w.document.write(`<!doctype html><meta charset="utf-8"><title>내 수액 보기</title>
<body style="font-family:Pretendard,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;text-align:center;padding:32px;color:#111827">
<p style="font-size:14px;color:#6b7280;margin:0">${patient.bedLabel ?? ''}</p>
<h1 style="font-size:24px;margin:8px 0 20px">${patient.maskedName} 님 · 내 수액 보기</h1>
<img src="${src}" width="260" height="260" alt="">
<p style="font-size:16px;margin:20px 0 6px">휴대폰 카메라로 찍으면 바로 열립니다</p>
<p style="font-size:13px;color:#6b7280;margin:0">남은 양 · 끝나는 시간 · 간호사 호출 · ${until}까지</p>
</body>`)
    w.document.close(); w.focus(); w.print()
  }

  return (
    <Modal title="환자 바로 보기 QR" onClose={onClose}>
      <div className="space-y-5">
        <div className="flex items-center gap-5">
          {src ? <img src={src} width={176} height={176} alt={`${patient.maskedName} 님 수액 상태 화면으로 가는 QR`} className="rounded-lg border border-line" />
            : <div className="flex h-44 w-44 items-center justify-center rounded-lg bg-canvas text-xs text-sub">{err || '만드는 중…'}</div>}
          <div className="space-y-3 text-sm">
            <p className="text-ink"><b>{patient.name}</b> 님{patient.bedLabel ? ` · ${patient.bedLabel}` : ''}</p>
            <p className="text-sub">환자 휴대폰 카메라로 찍으면 <b className="text-ink">앱 설치 · 로그인 없이</b> 남은 양, 끝나는 시간이 보이고 간호사를 부를 수 있습니다.</p>
            {link && <p className="text-xs text-sub">{until}까지 · 퇴원하면 바로 닫힙니다</p>}
          </div>
        </div>
        <p className="rounded-lg bg-canvas px-4 py-3 text-xs text-sub">이 QR은 이 환자 한 사람의 화면만 엽니다. 다른 사람에게 보이지 않게 환자 · 보호자에게만 보여 주세요.</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Btn kind="ghost" onClick={issue}><RefreshCw size={16} />새로 만들기</Btn>
          <Btn kind="ghost" disabled={!url} onClick={() => navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })}><Copy size={16} />{copied ? '복사됨' : '링크 복사'}</Btn>
          <Btn kind="ghost" disabled={!src} onClick={print}><Printer size={16} />인쇄</Btn>
          <Btn onClick={onClose}>닫기</Btn>
        </div>
      </div>
    </Modal>
  )
}
