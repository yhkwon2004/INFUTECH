import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** 환자 앱 설치 페이지(/app)로 가는 QR. 색은 잉크(#111827) 한 가지만 쓴다. */
export default function AppQr({ size = 160 }: { size?: number }) {
  const url = `${location.origin}/app`
  const [src, setSrc] = useState('')
  useEffect(() => {
    QRCode.toDataURL(url, { width: size * 2, margin: 1, color: { dark: '#111827', light: '#ffffff' } }).then(setSrc).catch(() => setSrc(''))
  }, [url, size])
  return src ? <img src={src} width={size} height={size} alt={`앱 설치 QR: ${url}`} className="rounded-lg border border-line" /> : <div style={{ width: size, height: size }} className="rounded-lg bg-canvas" />
}
