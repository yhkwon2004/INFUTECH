import { useRef, useState } from 'react'
import { ArrowRight, ChevronRight, KeyRound, ShieldCheck, Users } from 'lucide-react'
import { Pouch } from './InfusionBag'
import type { Channel } from './session'

export function Connect({channel}:{channel:Channel}) {
  const guardian = channel.state.role==='guardian'
  const [code, setCode] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [index, setIndex] = useState(0)
  const field = useRef<HTMLInputElement>(null)
  return <div className="connect">
    <div className="intro">
      <div className="introText">
        <p className="cluster"><KeyRound size={16}/>{guardian?'보호자용':'환자용'}</p>
        <h1>{guardian?'보호자 연결':'수액 정보 연결'}</h1>
        <p>{guardian?'환자가 발급한 코드로 수액 상태를 조회합니다.':'병동에서 받은 코드로 내 침상과 수액 정보를 확인합니다.'}</p>
      </div>
      <div className="drawing" aria-hidden="true"><Pouch/></div>
    </div>
    <form className="pairForm" onSubmit={async event=>{
      event.preventDefault()
      if (channel.busy) return
      if (code.length!==6) {
        setInvalid(true)
        field.current?.focus()
        return
      }
      if (!await channel.act({type:guardian?'pair':'link',code})) {
        setCode('')
        setIndex(0)
        field.current?.focus()
      }
    }}>
      <div className="line"><label htmlFor="connectCode">{guardian?'연결 코드':'병동 연결 코드'}</label><span id="format">숫자 6자리</span></div>
      <div className="digitField">
        <input ref={field} id="connectCode" autoComplete="one-time-code" enterKeyHint="done" inputMode="numeric"
          aria-describedby={invalid?'format invalid':'format codeHint'} spellCheck={false} aria-invalid={invalid} value={code}
          onSelect={e=>setIndex(Math.min(5,e.currentTarget.selectionStart ?? code.length))}
          onClick={e=>{
            const boxes = e.currentTarget.parentElement!.querySelectorAll('.digits span')
            const i = Array.from(boxes).findIndex(box=>e.clientX<box.getBoundingClientRect().right+2)
            const position = Math.min(i<0 ? 5 : i,code.length)
            e.currentTarget.setSelectionRange(position,Math.min(position+1,code.length))
            setIndex(position)
          }}
          onChange={e=>{
            setInvalid(false)
            const next = e.target.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,6)
            setCode(next)
            setIndex(Math.min(5,next.length))
          }}/>
        <div className="digits" aria-hidden="true">{Array.from({length:6},(_,i)=>
          <span key={i} className={index===i?'next':''}>{code[i]||''}</span>)}</div>
      </div>
      {invalid && <span id="invalid" role="alert" className="invalid">코드 6자리를 모두 입력해 주세요.</span>}
      <p id="codeHint" className="trust"><ShieldCheck size={16}/>{guardian?'연결 후 1시간 동안만 조회할 수 있습니다.':'발급 후 5분 동안 한 번만 사용할 수 있습니다.'}</p>
      <button className="btn wide primary" disabled={channel.busy}>{guardian?'연결하기':'내 정보 연결'} <ArrowRight size={18}/></button>
    </form>
    {guardian ? <a href="/mobile/" className="helper">환자 화면으로 이동 <ChevronRight size={16}/></a> : <>
      <button disabled={channel.busy} className="btn wide demoStart" onClick={()=>channel.act({type:'demo'})}>가상 환자로 둘러보기</button>
      <a className="helper" href="/guardian/"><Users size={18}/>보호자 연결 <ChevronRight size={16}/></a>
    </>}
    <p className="safety">체험용 가상 병동입니다. 실제 환자 정보는 사용하지 마세요.</p>
  </div>
}
