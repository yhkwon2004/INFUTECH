import { useEffect, useState } from 'react'
import {
  AlertTriangle, ArrowUpRight, BellRing, Bell, Check, CheckCheck, ChevronRight, CirclePause, CirclePlay,
  Clock3, Droplets, Eye, EyeOff, History, Hospital, LayoutGrid, List, MonitorSmartphone, QrCode, RefreshCw, RotateCcw,
  Search, Settings, WifiOff, X
} from 'lucide-react'
import { amount, eta, findAlerts, percentage, percentText, priorityBeds, remainingTime, time, tone, waitLabel, type Bed, type Issued, type Tone } from './model'
import type { Channel } from './session'
import { Bag } from './InfusionBag'
import { Badge, Brand, CriticalMark, Modal } from './ui'

type Filter = Tone|'all'|'priority'|'calls'
const tabs: {id:Filter, text:string}[] = [
  {id:'all',text:'전체'}, {id:'priority',text:'우선 확인'}, {id:'calls',text:'호출'},
  {id:'danger',text:'위험'}, {id:'warn',text:'주의'}, {id:'off',text:'미연결·중지'}, {id:'ok',text:'정상'},
]
// 코드와 침상 정보는 QR, URL 및 외부 서비스에 전달하지 않는다.
function PatientInvite({issued}:{issued:Issued}) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    let active = true
    const entry = new URL('/mobile/', window.location.origin).href
    import('qrcode').then(lib => lib.default.toDataURL(entry,{width:360,margin:4}))
      .then(src => { if (active) setQr(src) }).catch(() => {}) // 숫자 코드는 독립적으로 사용 가능
    return () => { active = false }
  }, [])
  return <div className="invite">
    {qr && <img src={qr} width="180" height="180" alt="환자용 모바일 화면 열기 QR"/>}
    <p>{qr?'QR로 환자 화면을 열고':'환자 화면에서'} 아래 코드를 입력하세요.</p>
    <div className="code" data-testid="patient-code">{issued.code}</div>
    <p className="codeNote">1회 사용 · {time(issued.expiresAt, true)}까지 유효</p>
    <p className="hint">환자와 침상을 확인하고 본인에게만 보여주세요.<br/>재발급하면 이전 코드는 만료됩니다.</p>
  </div>
}

// 화면을 가린 뒤 같은 탭에서 표시 옵션만 복원한다. 침상, 검색어, 발급 코드는 보관하지 않는다.
let privacyMode = false
let lastView:'grid'|'rows' = 'grid'
let lastFilter:Filter = new URLSearchParams(location.search).get('view')==='priority' ? 'priority' : 'all'
export default function Nurse({channel}: {channel:Channel}) {
  const {state:{beds,now,activeInvites}, busy, act, sync} = channel
  const [view, setView] = useState<'grid'|'rows'>(lastView)
  const [filter, setFilter] = useState<Filter>(lastFilter)
  const [query, setQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [hideNames, updateHidden] = useState(privacyMode)
  const [issued, setIssued] = useState<Issued|null>(null)
  const setHideNames = (hidden:boolean) => {
    privacyMode = hidden
    updateHidden(hidden)
    if (hidden) setQuery('')
  }
  const [history, setHistory] = useState(false)
  const [dialog, setDialog] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [flash, setFlash] = useState('')
  const selected = beds.find(b=> b.id===dialog)
  const queue = findAlerts(beds)
  const alerts = history ? findAlerts(beds,true) : queue
  const urgent = priorityBeds(queue)
  const calls = queue.filter(item=>item.kind==='pending').map(item=>item.bed)
  const group = (id:Filter) => id==='all' ? beds : id==='priority' ? urgent :
    id==='calls' ? calls : beds.filter(b=>tone(b)===id)
  const pending = calls.length
  const focus = filter==='priority' || filter==='calls' || filter==='danger'
  const visible = group(filter).filter(b=>b.id.replace('-','').includes(query.trim().replace('-','')) ||
    (!hideNames && b.name.includes(query.trim())))
  const switchFilter = (id:Filter) => {
    lastFilter = id
    setFilter(id)
    if (id==='priority' || id==='calls') setHistory(false)
  }
  const open = (id: string) => {setDialog(id); setFlash(''); setIssued(null)}
  const issue = async (id: string) => {
    const result = await act({type:'issue', id})
    if (result && result.issued) setIssued(result.issued)
  }
  const close = () => { if (!busy) open('') }
  const refresh = async () => {
    setRefreshing(true)
    await sync()
    window.setTimeout(() => setRefreshing(false),600)
  }
  async function ack(b: Bed) {
    if (b.call && await act({type:'ack',id:b.call.id})) {
      setFlash(b.id+' 호출을 확인했습니다.')
      window.setTimeout(()=>setFlash(''),3500)
    }
  }
  const icon = view === 'grid' ? <List/> : <LayoutGrid/>
  return <div className="nurse">
    <header className="bar">
      <div className="frame line">
        <div className="cluster"><Brand/><span className="rule"/><strong className="station">간호 스테이션</strong><span className="demo">체험</span></div>
        <div className="cluster toolbar">
          {pending > 0 && <button className="goCalls" onClick={()=>{
            setShowSearch(false)
            setQuery('')
            switchFilter('calls')
            window.scrollTo({top:0})
          }}><BellRing size={16}/>호출 {pending}건</button>}
          <span className="live"><i/>연결됨</span>
          <time>{time(now,true)}</time>
          <span className="rule"/>
          <button className="iconBtn" title={hideNames?'이름 표시':'이름 가리기'} aria-pressed={hideNames}
            onClick={() => setHideNames(!hideNames)}>{hideNames?<EyeOff/>:<Eye/>}</button>
          <button className="iconBtn" title="체험 설정" onClick={()=>open('settings')}><Settings/></button>
        </div>
      </div>
    </header>
    <main className="frame">
      <div className="line headline">
        <div className="cluster"><h1>3A 병동 현황</h1><span className="occupancy">입원 환자 {beds.length}명</span></div>
        <div className="cluster">
          <a className="btn linkMobile" href="/mobile/" target="_blank" rel="noopener noreferrer">환자 화면 <ArrowUpRight size={16}/></a>
          <button className="btn linkMobile" onClick={()=>open('link')}><QrCode size={18}/>환자 연결</button>
          <button className="iconBtn boxBtn" title="최신 상태 불러오기" onClick={refresh}><RefreshCw className={refreshing?'spin':''}/></button>
        </div>
      </div>
      <div className="ward">
        <section aria-label="병상별 수액 상태">
          <div className="line filters">
            {showSearch ? <div className="search cluster">
              <Search size={18}/><input autoFocus value={query} maxLength={30} aria-label="침상 검색" placeholder={hideNames?'침상 번호 검색':'침상 번호 또는 표시 이름 검색'}
               onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'){setQuery('');setShowSearch(false)}}}/>
            </div> : <div className="cluster tabstrip">
              {tabs.map(({id,text})=>
                <button key={id} className={'tab '+id} aria-pressed={id===filter} onClick={()=>switchFilter(id)}>
                  {id==='priority' && <AlertTriangle size={16}/>}{text} <b>{group(id).length}</b>
                </button>)}
            </div>}
            <div className="cluster viewControls">
              <button className="iconBtn" onClick={()=>{setShowSearch(!showSearch);setQuery('');switchFilter('all')}} title={showSearch?'검색 닫기':'침상 검색'}>{showSearch?<X/>:<Search/>}</button>
              <button className="iconBtn" title={view==='grid'?'목록으로 보기':'카드로 보기'} onClick={()=>{lastView = view==='grid'?'rows':'grid';setView(lastView)}}>{icon}</button>
            </div>
          </div>
          {!visible.length && <div className="card empty">해당하는 침상이 없습니다.<button className="btn" onClick={()=>{setQuery('');setShowSearch(false);switchFilter('all')}}>전체 보기</button></div>}
          <div className={'beds '+view+(focus?' focusBeds':'')}>
            {view==='rows' && visible.length>0 && <div className="columns" aria-hidden="true">
              <span>침상</span><span>상태</span><span>{hideNames?'호출':'환자'}</span>
              <span className="drug">수액</span><span>잔량 / 총 용량</span><span>종료 예상</span>
            </div>}
            {visible.map(b => {
              const measured = percentage(b) != null
              const calling = b.call?.status === 'OPEN'
              const countdown = focus ? remainingTime(b,now) : null
              return <button key={b.id} className={'card bed '+(calling?'calling ':'')+tone(b)} onClick={()=>open(b.id)}>
                <span className="bedHeader line"><strong>{b.id}</strong><Badge bed={b}/></span>
                <span className="name cluster">{!hideNames && <b>{b.name}</b>}{calling && <span className="callFlag"><BellRing size={14}/>{focus && b.call && view==='grid' ? '호출 · '+waitLabel(b.call.createdAt,now) : '호출'}</span>}</span>
                <span className="visual cluster">
                  <span className="numbers">
                    {measured ? <><strong>{percentText(b)}<small>%</small></strong>
                      <span>{amount(b.remainingMl)} <span className="unit">/ {amount(b.volumeMl)} mL</span></span></> :
                      <><strong>—</strong><span>{b.status==='PAUSED'?'투여 중지':'측정값 없음'}</span></>}
                  </span>
                  <Bag bed={b}/>
                </span>
                <span className="drug">{b.drug}</span>
                <span className="bedFoot line">
                  <span className="cluster"><Clock3 size={16}/>
                    {countdown && view==='grid' ? (countdown==='1분 이내' ? countdown : '약 '+countdown+' 남음') : '종료 예상'}
                  </span>
                  <b>{eta(b,now)}</b>
                </span>
                <ChevronRight className="rowArrow" size={16}/>
              </button>
            })}
          </div>
        </section>
        <aside id="alerts" tabIndex={-1} className="card feed">
          <div className="feedHeader line">
            <div className="cluster">{history ? <History size={20}/> : <Bell size={20}/>}
              <h2>{history?'최근 호출':'확인할 알림'}</h2><span className="count">{alerts.length}</span>
            </div>
            <button className="textBtn" onClick={()=>setHistory(!history)}>{history?'알림 보기':'호출 기록'}</button>
          </div>
          {history && <p className="small pad">침상별 마지막 호출과 확인 상태입니다.</p>}
          <div className="events">
            {alerts.map(({bed:b,kind})=>{
              const call = kind==='pending' || kind==='acked'
              const Icon = kind==='offline' ? WifiOff : kind==='acked' ? CheckCheck : call ? BellRing : kind==='danger'? CriticalMark : Droplets
              const copy = kind==='offline'?'폴대 연결 끊김':kind==='pending'?'간호사 호출':kind==='acked'?'호출 확인 완료':
                b.remainingMl===0 ? '수액 소진' : (kind==='danger'?'위험':'주의')+' · 잔량 '+percentText(b)+'%'
              const left = !call && remainingTime(b,now)
              return <div key={b.id+kind} className={'event '+kind}>
                <button className="eventRow" onClick={()=>open(b.id)}>
                  <span className="tile"><Icon size={20}/></span>
                  <span className="eventText">
                    <span className="cluster"><b>{b.id}</b>{!hideNames && <span>{b.name}</span>}</span>
                    <span>{copy}{call&&b.call&&b.call.count>1?' · '+b.call.count+'회':''}</span>
                  </span>
                  {call && b.call ? <time title={time(b.call.ackedAt??b.call.createdAt)}>{kind==='pending'?waitLabel(b.call.createdAt,now):time(b.call.ackedAt??b.call.createdAt)}</time>:
                    left ? <span className="eventEta" aria-label={'종료까지 약 '+left} title={'종료 예상 '+eta(b,now)}>{left==='1분 이내' ? left : left+' 후'}</span> : <ChevronRight className="sub" size={16}/>}
                </button>
                {kind==='pending' && <button className="btn primary ack" disabled={busy} onClick={()=>ack(b)}
                 aria-label={b.id+' 호출 확인'}><Check size={17}/> 호출 확인</button>}
              </div>
            })}
            {!alerts.length && <div className="empty"><CheckCheck/>확인할 알림이 없습니다.</div>}
          </div>
          <div className="feedFoot line"><span className="cluster"><Hospital size={16}/> 가상 병동</span><span role="status">대기 호출 {pending}건</span></div>
        </aside>
      </div>
    </main>
    {flash && !dialog && <div role="status" className="toast">{flash}</div>}
    {dialog==='link' && <Modal close={close} title="환자 연결">
      <p className="hint">환자의 침상을 선택하세요. 침상 상세에서 5분간 유효한 일회용 코드를 발급할 수 있습니다.</p>
      <div className="bedChoices">{beds.map(b=><button key={b.id} className="btn" onClick={()=>open(b.id)}>{b.id}{!hideNames && '  '+b.name}</button>)}</div>
    </Modal>}
    {selected && <Modal close={close} title={selected.id+'  '+(hideNames?'침상 상세':selected.name)}>
      {issued && issued.bedId===selected.id && issued.expiresAt>now && activeInvites?.includes(issued.inviteId) ? <>
        <PatientInvite issued={issued}/>
        <div className="actions"><button className="btn" onClick={()=>issue(selected.id)} disabled={busy}>재발급</button>
          <button className="btn primary" onClick={close} disabled={busy}>닫기</button></div>
      </> : <>
      {issued && <p className="hint">이미 사용했거나 만료된 코드입니다. 필요한 경우 다시 발급하세요.</p>}
      <div className="detailDrug line"><b>{selected.drug}</b><Badge bed={selected}/></div>
      <div className="detailMain"><Bag bed={selected} hero/>
        <dl>{[['잔량', selected.remainingMl===null?'—': amount(selected.remainingMl)+' mL ('+percentText(selected)+'%)'],['총 용량',amount(selected.volumeMl)+' mL'],['측정 속도',selected.flowMlh==null?'—':selected.flowMlh+' mL/h'],['종료 예상',eta(selected,now)]].map(([term,value])=>
          <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <button className="btn primary wide issue" onClick={()=>issue(selected.id)} disabled={busy}><QrCode/>환자 연결 코드 발급</button>
      {selected.call && <div className="callBox">
        <div className="cluster"><BellRing size={18}/><b>{time(selected.call.createdAt)} 호출 · {selected.call.count}회</b></div>
        {selected.call.status==='OPEN' ? <button className="btn primary" onClick={()=>ack(selected)} disabled={busy}>호출 확인</button>
         : <span>{selected.call.ackedAt && time(selected.call.ackedAt)} 확인 완료</span>}
      </div>}
      {selected.status === 'OFFLINE' ? <p className="hint">폴대가 연결되지 않아 잔량과 종료 예상을 표시할 수 없습니다.</p> :
        <><p className="hint">체험용 수액의 흐름만 바뀝니다. 실제 기기를 제어하지 않습니다.</p>
        <button className="btn wide" disabled={busy||selected.remainingMl===0}
          onClick={async()=>{if(await act({type:selected.status==='PAUSED'?'resume':'pause',id:selected.id}))close()}}>
          {selected.status==='PAUSED'? <><CirclePlay/> 투여 재개</>:<><CirclePause/> 투여 일시 중지</>}
        </button></>}
      </>}
    </Modal>}
    {dialog==='settings' && <Modal close={close} title="체험 설정">
      <div className="callBox"><MonitorSmartphone size={22}/><b>침상 선택 후 환자 연결 코드를 발급하세요.</b></div>
      <p className="hint">체험용 가상 병동입니다. 모든 시각은 한국 시간이며, 공유 중인 보호자는 지정 환자의 일부 정보만 볼 수 있습니다.</p>
      <p className="hint">우선 확인은 위험, 미확인 호출, 연결 끊김, 주의 순으로 침상을 정렬합니다. 호출은 오래 대기한 순서로 표시합니다. 이 순서는 임상적 중증도 판정에 사용하지 마세요.</p>
      <p className="hint">액체 색은 잔량 비율을 나타냅니다. 파랑은 30% 이상, 주황은 10% 이상 30% 미만, 빨강은 10% 미만입니다. 미측정 상태에서는 액면을 숨깁니다.</p>
      <button className="btn wide" onClick={()=>setHideNames(!hideNames)}>{hideNames?<Eye/>:<EyeOff/>}{hideNames?'이름 표시':'이름 가리기'}</button>
      <button className="btn wide" onClick={()=>open('reset')}><RotateCcw/>체험 데이터 초기화</button>
    </Modal>}
    {dialog==='reset' && <Modal close={close} title="체험 데이터를 초기화할까요?">
      <p className="hint">모든 가상 수액과 호출 기록이 초기화됩니다. 발급한 코드와 환자·보호자 연결도 해제됩니다.</p>
      <div className="actions"><button className="btn" onClick={close}>취소</button><button className="btn primary" disabled={busy}
        onClick={async()=>{ if(await act({type:'reset'})) close() }}>초기화</button></div>
    </Modal>}
  </div>
}
