import { createRoot } from 'react-dom/client'
import { CloudOff, X } from 'lucide-react'
import { useSession } from './session'
import { Brand } from './ui'
import Mobile from './Mobile'
import Nurse from './Nurse'
import './style.css'
import './station.css'
import './mobile.css'

const path = location.pathname.split('/')[1]
const role = path === 'mobile' || path === 'guardian' ? path : 'nurse'
document.title = 'INFUTECH · ' + ({mobile:'내 수액 현황', guardian:'보호자 조회', nurse:'간호 스테이션'})[role]

function App() {
  const {state, failed, busy, act, sync, notice, dismiss} = useSession(role)
  const channel = state && {state,busy,act,sync}
  return <>
    {channel ? role==='nurse' ? <Nurse channel={channel}/> : <Mobile key={channel.state.beds[0]?.id ?? 'unlinked'} channel={channel}/> :
      <main className="connecting"><Brand/>{failed ? <>
        <CloudOff size={32}/>
        <h2>최신 상태를 받을 수 없습니다.</h2>
        <p>연결을 확인해 주세요.{role==='mobile'&&' 긴급한 상황에서는 병실 호출벨을 눌러 주세요.'}</p>
        <button className="btn primary" onClick={sync}>다시 연결</button>
      </>: <p>연결 중…</p>}</main>}
    {notice && <div className="toast" role="alert">{notice}<button className="iconBtn" aria-label="안내 닫기" onClick={dismiss}><X/></button></div>}
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
