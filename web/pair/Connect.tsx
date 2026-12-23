import { useState } from 'react'
import { ArrowRight, ChevronRight, LockKeyhole, ShieldCheck, Users } from 'lucide-react'
import type { Channel } from './session'

function LinkArt() {
  return <svg className="linkArt" viewBox="0 0 300 148" aria-hidden="true" fill="none">
    <ellipse cx="151" cy="75" rx="128" ry="65" fill="var(--soft)"/>
    <g stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M101 74H212" strokeDasharray="2 8" opacity=".45"/>
      <g transform="rotate(-8 88 72)">
        <rect x="56" y="23" width="64" height="85" rx="14" fill="white"/>
        <path d="M79 23v-4a9 9 0 0 1 18 0v4M81 108v7h14v-7" />
        <path d="M61 56c18 11 30-10 54 0v38q0 9-10 9H71q-10 0-10-9z" fill="var(--brand)" opacity=".84" stroke="none"/>
        <path d="M88 68v20M78 78h20" stroke="white" strokeWidth="7"/>
        <path d="M88 121q-10 13 0 13t0-13" stroke="none" fill="var(--brand)"/>
      </g>
      <g transform="rotate(8 218 72)">
        <rect x="184" y="14" width="66" height="118" rx="12" fill="white"/>
        <path d="M210 22h14M210 124h14"/>
        <rect x="190" y="30" width="54" height="84" rx="4" stroke="none" fill="var(--soft)"/>
        <image href="/mark.svg" x="198" y="48" width="38" height="44"/>
      </g>
      <circle cx="151" cy="74" r="17" fill="var(--brand)" stroke="white"/>
      <path d="M145 74l4 4 8-9" stroke="white"/>
      <path d="M26 44v10m-5-5h10m236 34v14m-7-7h14" opacity=".65"/>
    </g>
  </svg>
}

export function Connect({channel}:{channel:Channel}) {
  const guardian = channel.state.role==='guardian'
  const [code, setCode] = useState('')
  const [invalid, setInvalid] = useState(false)
  return <div className="connect">
    <div className="card locked">
      {guardian ? <span className="tile"><LockKeyhole size={28}/></span> : <LinkArt/>}
      <h1>{guardian?'보호자 연결':'내 수액 연결하기'}</h1>
      <p>{guardian?'환자의 ‘보호자 공유’ 화면에 표시된\n6자리 코드를 입력해 주세요.':'입원한 병동에서 받은 6자리 코드로\n내 침상과 수액 정보를 불러와요.'}</p>
      <form className="pairForm" onSubmit={async event=>{
        event.preventDefault()
        if (channel.busy) return
        if (code.length!==6) {setInvalid(true); return}
        if (!await channel.act({type:guardian?'pair':'link',code})) setCode('')
      }}>
        <label htmlFor="connectCode">{guardian?'연결 코드':'병동 연결 코드'}</label>
        <input id="connectCode" placeholder="숫자 6자리" autoComplete="one-time-code" enterKeyHint="done" inputMode="numeric"
          spellCheck={false} aria-invalid={invalid} value={code}
          onChange={e=>{ setInvalid(false); setCode(e.target.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,6)) }}/>
        {invalid && <span role="alert" className="invalid">코드 6자리를 모두 입력해 주세요.</span>}
        <button className="btn wide primary" disabled={channel.busy}>{guardian?'연결하기':'내 정보 연결'} <ArrowRight size={18}/></button>
      </form>
      <div className="trust"><ShieldCheck size={16}/>{guardian?'연결 후 1시간 동안만 조회할 수 있어요.':'5분 이내에 한 번만 사용할 수 있어요.'}</div>
    </div>
    {!guardian && <>
      <button disabled={channel.busy} className="btn wide demoStart" onClick={()=>channel.act({type:'demo'})}>가상 환자로 둘러보기 <ChevronRight size={18}/></button>
      <a className="helper" href="/guardian/"><Users size={18}/> 보호자이신가요? <b>보호자로 연결</b></a>
    </>}
    <p className="safety">체험용 가상 병동입니다. 실제 환자 정보는 사용하지 마세요.</p>
  </div>
}
