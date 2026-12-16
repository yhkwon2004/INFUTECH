import { useEffect, useState } from 'react'
import { Download, Smartphone } from 'lucide-react'
import AppQr from '../components/AppQr'

type Info = { version: string; sizeMb: number; minAndroid: string; sha256: string; built: string }

/** 로그인 없이 열리는 환자 앱(MEDIPOLE) 설치 페이지. 간호사가 보여 주는 QR이 여기로 온다. */
export default function AppDownload() {
  const [info, setInfo] = useState<Info | null>(null)
  useEffect(() => { fetch('/download/medipole.json').then((r) => r.ok ? r.json() : null).then(setInfo).catch(() => undefined) }, [])
  const android = /android/i.test(navigator.userAgent)

  return (
    <main className="min-h-screen bg-canvas px-4 py-12">
      <div className="mx-auto max-w-md space-y-6">
        <header className="flex items-center gap-3">
          <img src="/icons/medipole-192.png" width={48} height={48} alt="" className="rounded-xl" />
          <div>
            <h1 className="text-2xl font-bold text-ink">MEDIPOLE</h1>
            <p className="text-sm text-sub">내 수액 상태를 보고 간호사를 부르는 환자용 앱</p>
          </div>
        </header>

        <section className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-sm">
          <a href="/download/medipole.apk" download="MEDIPOLE.apk"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand text-base font-semibold text-white hover:bg-brand-dark">
            <Download size={20} /> Android 앱 내려받기
          </a>
          <p className="text-center text-xs text-sub tabular-nums">
            {info ? `버전 ${info.version} · ${info.sizeMb} MB · Android ${info.minAndroid} 이상` : 'Android 7.0 이상'}
          </p>
          {!android && (
            <div className="flex items-center gap-4 border-t border-line pt-4">
              <AppQr size={112} />
              <p className="text-sm text-sub">휴대폰 카메라로 QR을 찍으면 이 페이지가 열립니다.</p>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink"><Smartphone size={18} /> 설치 방법</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-ink">
            <li>위 버튼으로 <b>MEDIPOLE.apk</b>를 내려받습니다.</li>
            <li>내려받은 파일을 누르고, “출처를 알 수 없는 앱” 허용을 묻으면 <b>이 출처 허용</b>을 켭니다.</li>
            <li><b>설치</b>를 누릅니다. Play 프로텍트 경고가 나오면 <b>무시하고 설치</b>를 누릅니다.</li>
            <li>앱을 열고 병동에서 받은 <b>휴대폰 번호와 PIN 6자리</b>로 로그인합니다.</li>
            <li>알림 권한을 허용하면 수액이 끝나갈 때와 간호사가 호출을 확인했을 때 알려 줍니다.</li>
          </ol>
        </section>

        {info && <p className="break-all text-center text-xs text-off">SHA-256 {info.sha256}</p>}
      </div>
    </main>
  )
}
