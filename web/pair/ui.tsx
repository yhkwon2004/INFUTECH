import { useEffect, useId, useRef, type ReactNode } from 'react'
import { TriangleAlert, X } from 'lucide-react'
import { statusText, tone, type Bed } from './model'

export function Brand() {
  return <div className="brand"><img src="/mark.svg" alt="" />INFUTECH</div>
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
export function CriticalMark({size=16}:{size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd">
    <path d="M8 1h8l7 7v8l-7 7H8l-7-7V8z M10.6 5.5h2.8v8h-2.8z M10.5 16h3v3h-3z"/>
  </svg>
}

export function Badge({bed, mobile=false}: {bed:Bed, mobile?:boolean}) {
  return <span className={'badge '+tone(bed)}>
    {tone(bed)==='danger' ? <CriticalMark/> : tone(bed)==='warn' ? <TriangleAlert size={16}/> : null}
    {mobile && tone(bed) === 'ok' ? '투여 중' : statusText(bed)}
  </span>
}
