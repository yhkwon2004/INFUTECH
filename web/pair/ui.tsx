import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X, CirclePause, WifiOff } from 'lucide-react'
import { percentage, statusText, tone, type Bed } from './model'

export function Brand() {
  return <div className="brand"><img src="/mark.svg" alt="" />INFULAB</div>
}
export function Modal({title, close, children}: {title: string, close: () => void, children: ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-labelledby={id} onCancel={e => {e.preventDefault(); close()}}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="dialogBody">
      <div className="line modalTitle"><h2 id={id}>{title}</h2>
        <button className="iconBtn" aria-label="닫기" onClick={close}><X size={22}/></button>
      </div>
      {children}
    </div>
  </dialog>
}
export function Badge({bed, mobile=false}: {bed:Bed, mobile?:boolean}) {
  return <span className={'badge '+tone(bed)}>
    <span className="dot"/>{mobile && tone(bed) === 'ok' ? '투여 중' : statusText(bed)}
  </span>
}

// 실제 잔량에 맞춰 액면을 올리고 내린다. 외부 리소스 요청이 없는 인라인 도형이다.
export function Bag({bed, hero=false}: {bed:Bed, hero?:boolean}) {
  const id = useId()
  const pct = percentage(bed)
  const y = 116 - (pct ?? 0) * .88
  const bucket = 'url(#'+id+'-bucket)'
  const liquid = 'url(#'+id+'-water)'
  const outline = 'M25 21 H71 Q85 21 85 36 V97 Q85 117 65 117 H31 Q11 117 11 97 V36 Q11 21 25 21Z'
  return <span className={'iv '+(hero ? 'illustration ' : '')+tone(bed)} aria-hidden="true">
    <svg viewBox="0 0 96 148" fill="none">
      <defs>
        <clipPath id={id+'-clip'}><path d={outline}/></clipPath>
        <linearGradient id={id+'-bucket'} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="white"/><stop offset="1" stopColor="currentColor" stopOpacity=".1"/>
        </linearGradient>
        <linearGradient id={id+'-water'} x1="0" y1="0" x2="0.35" y2="1">
          <stop stopColor="currentColor" stopOpacity=".64"/><stop offset="1" stopColor="currentColor"/>
        </linearGradient>
      </defs>
      <g stroke="currentColor" strokeWidth={hero ? 3 : 4} strokeLinejoin="round">
        <path d="M35 22V13Q35 5 43 5H53Q61 5 61 13V22" strokeOpacity=".65"/>
        <rect x="39" y="115" width="18" height="12" rx="3" fill="currentColor" fillOpacity=".28" strokeOpacity=".72"/>
        <path d={outline} fill="white" strokeOpacity=".55"/>
        <path d={outline} fill={bucket} strokeOpacity=".45"/>
      </g>
      {!!pct && <g clipPath={'url(#'+id+'-clip)'}>
        <path d={'M0 '+y+' q23 -10 48 0t48 0V130H0Z'} fill="currentColor" opacity=".32"/>
        <path d={'M0 '+y+' q23 10 48 0t48 0V130H0Z'} fill={liquid}/>
        <path d="M18 35V100 Q18 108 26 109" stroke="white" strokeWidth="4" strokeOpacity=".45" strokeLinecap="round"/>
      </g>}
      {pct !== null && [38,51,64,77,90,103].map((h,i) => <path key={h} d={'M77 '+h+'h-'+(i%2 ? 8 : 13)}
        stroke={y < h ? 'white':'currentColor'} strokeWidth="3.4" strokeOpacity=".8" strokeLinecap="round"/>)}
      {pct !== null && <path d="M48 132Q36 146 48 146Q60 146 48 132Z" fill="currentColor"/>}
      {hero && pct !== null && <g fill="white" opacity=".92">
        <rect x="34" y="54" width="11" height="34" rx="3"/><rect x="22.5" y="65.5" width="34" height="11" rx="3"/>
      </g>}
    </svg>
    {pct === null && (bed.status === 'PAUSED' ? <CirclePause/> : <WifiOff/>)}
  </span>
}
