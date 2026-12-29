import { useId } from 'react'
import { CirclePause, WifiOff } from 'lucide-react'
import { percentage, tone, type Bed, type Tone } from './model'

// 접합선과 고리, 두 개의 포트는 액면을 표시하는 영역과 분리한다.
const shell = 'M43 4 Q45 2 48 2 H72 Q75 2 77 4 L83 13 Q85 16 90 17 L105 20 Q112 21 113 29 L114 147 Q114 155 107 157 L82 163 H38 L13 157 Q6 155 6 147 L7 29 Q8 21 15 20 L30 17 Q35 16 37 13 Z'
const hole = 'M52 8 H68 A3 3 0 0 1 68 14 H52 A3 3 0 0 1 52 8'
const chamber = 'M14 36 Q15 29 24 28 Q60 24 96 28 Q105 29 106 36 C109 60 109 120 107 142 Q106 150 98 152 Q60 160 22 152 Q14 150 13 142 C11 120 11 60 14 36Z'
const ticks = Array.from({ length: 11 }, (_, i) => 35 + i * 11)
const pale = '#EEF3FE'
// 상태색은 액체와 액면에만 적용한다. 필름, 눈금과 포트에는 고정 색을 쓴다.
const fluid = { ok:'var(--brand)', warn:'var(--warn)', danger:'var(--danger)', off:'transparent' }
const white = '#fff'
const slate = '#6B7280'

/** 투여가 중단되거나 측정할 수 없을 때는 내부에 액면과 눈금을 그리지 않는다. */
export function Bag({bed, hero=false, inverse=false}: {bed:Bed, hero?:boolean, inverse?:boolean}) {
  return <Pouch pct={percentage(bed)} status={tone(bed)} hero={hero} inverse={inverse} paused={bed.status==='PAUSED'}/>
}

// 연결 전에는 수치나 측정 상태를 표시하지 않는 도면으로 사용한다.
export function Pouch({pct,status="off",hero=true,inverse=true,paused=false}: {
  pct?:number|null, status?:Tone, hero?:boolean, inverse?:boolean, paused?:boolean
}) {
  const id = useId()
  const y = 155 - (pct ?? 0) * 1.29
  const liquid = fluid[status]
  const edge = inverse ? pale : slate
  const url = (key:string) => 'url(#'+id+key+')'
  return <span className={'iv'+(pct===null?' unknown':'')} aria-hidden="true">
    <svg viewBox="0 0 120 201" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <clipPath id={id+'body'}><path d={chamber}/></clipPath>
        <linearGradient id={id+'wall'}>
          <stop stopColor={edge} stopOpacity=".3"/>
          <stop offset=".12" stopColor={white} stopOpacity=".3"/>
          <stop offset=".38" stopColor={pale} stopOpacity=".06"/>
          <stop offset=".82" stopColor={pale} stopOpacity=".14"/>
          <stop offset="1" stopColor={edge} stopOpacity=".36"/>
        </linearGradient>
        <linearGradient id={id+'water'} x2="0" y2="1">
          <stop stopColor={liquid} stopOpacity={status==='ok' ? .58 : .94}/>
          <stop offset="1" stopColor={liquid}/>
        </linearGradient>
        <linearGradient id={id+'tube'}>
          <stop stopColor={edge} stopOpacity=".6"/>
          <stop offset=".35" stopColor={white} stopOpacity=".95"/>
          <stop offset=".72" stopColor={pale} stopOpacity=".5"/>
          <stop offset="1" stopColor={edge} stopOpacity=".85"/>
        </linearGradient>
      </defs>
      <g stroke={edge} strokeWidth={hero?1.25:1.7} strokeOpacity=".82">
        <path d={shell+hole} fillRule="evenodd" fill={edge} fillOpacity=".09"/>
        <path d={chamber} fill={url('wall')} strokeOpacity=".48"/>
        <path d="M10 37V143M110 37V143M19 24Q60 18 101 24" strokeOpacity=".36"/>
        <path d="M22 28 13 23M98 28l9-5M19 151l-7 4M101 151l7 4" strokeOpacity=".5"/>
      </g>
      <g clipPath={url('body')}>
        {pct != null && pct > 0 && <>
          <path d={'M10 '+y+'q5 1 13 1h74q8 0 13-1V156H10Z'} fill={url('water')}/>
          <path d={'M12 '+y+'q5 1 11 1h74q6 0 11-1'} stroke={liquid} strokeWidth="1.8"/>
        </>}
        <path d={chamber} fill={url('wall')} opacity=".56"/>
        <path d="M21 39 Q17 91 21 134M25 34q18-3 31-3" stroke={white} strokeWidth="3.5" strokeOpacity=".45"/>
        <path d="M102 49Q104 126 101 141Q100 148 95 148L82 151" stroke={white} strokeWidth="2" strokeOpacity=".44"/>
        {pct !== null && ticks.map((t,i) => <path key={t} d={'M94 '+t+'h-'+(i%2 ? 8:16)}
          stroke={edge} opacity={i%2 ? .76 : .96} strokeWidth={hero?1.5:2.2}/>)}
      </g>
      <g stroke={edge} strokeOpacity=".78" strokeWidth="1.3">
        <path d="M34 156v18h13v-17m23 0v25h15v-26" fill={url('tube')}/>
        <path d="M33 162h15m21 0h17m-17 15h17" />
        <rect x="31" y="173" width="19" height="9" rx="2" fill={url('tube')}/>
        <path d="M34 178h13" />
        <rect x="67" y="181" width="21" height="7" rx="1.5" fill={url('tube')}/>
        <rect x="69" y="188" width="17" height="10" rx="1.5" fill={slate}/>
        <path d="M73 191v4m4-4v4m4-4v4" stroke={white} strokeOpacity=".7"/>
      </g>
    </svg>
    {pct === null && (paused ? <CirclePause/> : <WifiOff/>)}
  </span>
}
