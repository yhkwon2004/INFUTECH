import { useState } from 'react'
import { AlarmClock, BedDouble, BellRing, CheckCheck, ChevronRight, Clock3, Droplets, Hourglass, Info,
  Unlink, PauseCircle, ShieldCheck, TriangleAlert, Type, Users, WifiOff } from 'lucide-react'
import { amount, eta, locationText, percentage, percentText, remainingTime, time, tone } from './model'
import type { Channel } from './session'
import { Connect } from './Connect'
import { Bag } from './InfusionBag'
import { Badge, Brand, Modal } from './ui'

let largeText = false

export default function Mobile({channel}:{channel:Channel}) {
  const {state:{role, now, beds, sharedUntil, pairingCode, pairingExpiresAt}, act, busy} = channel
  const [modal, show] = useState('')
  const [large, setLarge] = useState(largeText)
  const guardian = role === 'guardian'
  const b = beds[0]
  const waiting = b?.call?.status === 'OPEN'
  const remaining = b && percentage(b)
  const close = () => { if(!busy) show('') }
  const left = b && remainingTime(b,now)
  return <div className={'mobile'+(large?' large':'')}>
    <header className="line">
      <div className="cluster"><Brand/><span className="demo">체험</span></div>
      <div className="cluster">
        <button className="iconBtn" title={large?'기본 글자 크기':'글자 크게'} aria-pressed={large} onClick={()=>{largeText = !large; setLarge(largeText)}}><Type/></button>
        <button className="iconBtn" title="이용 안내" onClick={()=>show('info')}><Info/></button>
      </div>
    </header>
    <main>
      {!b ? <Connect channel={channel}/> : <>
        <div className="line mobileTitle">
          <h1>{guardian?'보호자 조회':'내 수액 현황'}</h1>
          <span className="live"><i/>{time(now,true)} 갱신</span>
        </div>
        <p className="cluster identity"><BedDouble size={18}/>{locationText(b.id)}{!guardian && <><span className="sep"/>{b.name} 님</>}</p>
        {remaining!==null && remaining<30 && <p className="notice" role="alert">
          <TriangleAlert size={18}/>{guardian ? '잔량이 적습니다. 의료진의 확인이 필요합니다.' :
            remaining===0 ? '수액이 소진되었습니다. 간호사를 호출해 주세요.' : '잔량이 적습니다. 간호사에게 알려 주세요.'}
        </p>}
        <section className={'card hero '+tone(b)}>
          <div className="line"><h2>{guardian?'수액 상태':b.drug}</h2><Badge bed={b} mobile/></div>
          <div className="heroVisual">
            {remaining != null ? <div className="amount">
              <span>남은 수액</span>
              <strong>{percentText(b)}<small>%</small></strong>
              <div><b>{amount(b.remainingMl)}</b> <span>/</span> {amount(b.volumeMl)} mL</div>
              <span className="levelTrack" aria-hidden="true"><span style={{width:remaining+'%'}}/></span>
            </div>: <div className="noReading">
              {b.status==='PAUSED' ? <PauseCircle/> : <WifiOff/>}
              <b>{b.status==='PAUSED'?'투여 일시 중지':'폴대 연결 끊김'}</b>
              <p>측정 재개 후 잔량과 종료 예상을 표시합니다.</p>
            </div>}
            <div className="bagSpot"><Bag hero bed={b} inverse/></div>
          </div>
          <div className="metrics">
            <div><span className="cluster"><Clock3 size={17}/> 종료 예상</span><strong>{eta(b,now)}</strong></div>
            {guardian?<div><span className="cluster"><AlarmClock size={17}/> 남은 시간</span>
              <strong>{left ? '약 '+left : '—'}</strong></div>:
              <div><span className="cluster"><Droplets size={17}/> 측정 속도</span>
              <strong>{b.flowMlh??'—'}{b.flowMlh!=null && <small> mL/h</small>}</strong></div>}
          </div>
        </section>
        <section className="card compact">
          <div className="mobileRow" role="status">
            <span className={'tile '+(waiting?'pending':b.call?'ok':'calm')}>
              {waiting?<Hourglass/>:b.call?<CheckCheck/>:<BellRing/>}
            </span>
            <div>
              <b>{waiting?'간호사 확인 대기 중':b.call?'간호사가 호출을 확인했습니다':'간호사 호출 내역'}</b>
              <p>{b.call?time(b.call.createdAt)+' 접수'+(b.call.count>1?' · '+b.call.count+'회':'')+
                (b.call.ackedAt?' · '+time(b.call.ackedAt)+' 확인':''):'대기 중인 호출이 없습니다.'}</p>
            </div>
          </div>
          {guardian ? <div className="mobileRow"><span className="tile calm"><ShieldCheck/></span>
            <div><b>읽기 전용</b><p>{sharedUntil && time(sharedUntil)}에 공유가 종료됩니다.</p></div>
          </div> : <button className="mobileRow" onClick={()=>show('share')}>
            <span className="tile calm"><Users/></span>
            <span><b>보호자 공유</b>
              <span>{pairingCode ? '연결 코드 확인하기' : sharedUntil ? time(sharedUntil)+'까지 공유 중' : '꺼짐 · 동의 후 1시간 공유'}</span>
            </span>
            <ChevronRight size={20}/>
          </button>}
        </section>
        {guardian && <button className="btn wide" onClick={()=>show('unlink')}><Unlink size={18}/>보호자 조회 종료</button>}
        <p className="safety">표시된 수치와 시간은 실제와 다를 수 있습니다.<br/>수액 속도는 직접 조절하지 마세요.</p>
      </>}
    </main>
    {!guardian && b && <footer>
      <p>긴급한 상황에서는 병실 호출벨을 바로 눌러 주세요.</p>
      <button className="btn primary wide" disabled={busy} onClick={()=>show('call')}>
        <BellRing size={22}/>{waiting?'간호사 다시 호출':'간호사 호출'}
      </button>
    </footer>}
    {modal==='call' && <Modal close={close} title={waiting?'다시 호출할까요?':'간호사를 호출할까요?'}>
      <p className="hint">가상 병동의 간호사 화면에 호출을 보냅니다. 긴급한 상황에서는 병실 호출벨을 눌러 주세요.</p>
      <div className="actions"><button className="btn" onClick={close}>취소</button>
        <button className="btn primary" disabled={busy} onClick={async()=>{if(await act({type:'call'})) show('')}}>호출하기</button>
      </div>
    </Modal>}
    {modal==='share' && !guardian && <Modal close={close} title="보호자 공유">
      <div className="callBox"><ShieldCheck size={21}/><b>{pairingCode ? '보호자에게 이 코드를 알려 주세요.' : sharedUntil ? time(sharedUntil)+'까지 공유 중' : '공유가 꺼져 있습니다.'}</b></div>
      {pairingCode && <><div className="code" data-testid="pair-code">{pairingCode}</div>
        <p className="codeNote">{pairingExpiresAt && time(pairingExpiresAt,true)}까지 한 번만 사용 가능</p></>}
      <p className="hint">보호자 화면에 침상 번호, 수액 상태와 용량, 종료 예상, 마지막 간호사 호출 기록이 표시됩니다. 이름과 약품명, 측정 속도는 보내지 않습니다.</p>
      <p className="hint">코드를 입력한 보호자 한 명만 조회할 수 있습니다. 연결 후 1시간 뒤 종료되며 언제든 중단할 수 있습니다.</p>
      {pairingCode && <a className="btn wide" href="/guardian/" target="_blank" rel="noopener noreferrer">보호자 화면 열기 <ChevronRight size={16}/></a>}
      <button className={'btn wide '+(sharedUntil?'':'primary')} disabled={busy}
        onClick={async()=>{if(await act({type:'share',enabled:!sharedUntil})&&sharedUntil)show('')}}>
        {pairingCode?'코드 취소':sharedUntil?'공유 중단':'동의하고 1시간 공유'}
      </button>
    </Modal>}
    {modal==='unlink' && <Modal close={close} title={guardian?'보호자 조회를 종료할까요?':'내 정보 연결을 해제할까요?'}>
      <p className="hint">이 기기에서 수액 정보가 사라지고 보호자 공유가 종료됩니다. {guardian?'다시 연결하려면 환자의 새 동의가 필요합니다.':'병동의 호출 기록은 유지됩니다.'}</p>
      <div className="actions"><button className="btn" onClick={close}>취소</button>
        <button className="btn primary" disabled={busy} onClick={async()=>{if(await act({type:guardian?'leave':'unlink'})) show('')}}>연결 해제</button></div>
    </Modal>}
    {modal==='info' && <Modal close={close} title="이용 안내">
      <p className="hint">INFUTECH {guardian?'보호자용':'환자용'} 체험 화면입니다. 가상 환자의 수액 상태만 표시하며 실제 병동에 호출을 보내지 않습니다.</p>
      <p className="hint">시각은 한국 표준시이며, 종료 시간은 투여 속도에 따라 달라집니다. 진료나 응급 상황에서는 의료진에게 직접 알려 주세요.</p>
      <p className="hint">브라우저가 연결을 위해 임시 세션 쿠키를 사용합니다. 조회한 수액 상태는 브라우저에 별도로 저장하지 않습니다.</p>
      {b && <button className="btn wide" onClick={()=>show('unlink')}><Unlink size={18}/>{guardian?'보호자 조회 종료':'내 정보 연결 해제'}</button>}
      <button className="btn wide primary" onClick={close}>확인</button>
    </Modal>}
  </div>
}
