import { useEffect, useState } from 'react'
import { Battery, BatteryCharging, BatteryLow, Copy, KeyRound, Link2, Plug, Plus, Volume2 } from 'lucide-react'
import { api, post } from '../api'
import { NO_BEDS, useWard } from '../store'
import { ago } from '../fmt'
import { Btn, Card, Field, input, Modal, PageHeader } from '../components/ui'
import { useAuth } from '../store'
import type { PoleView } from '../types'

interface Row { pole: PoleView; bed: string; keyIssuedAt?: string }

/** 보드가 붙을 서버 주소 (대시보드와 같은 도메인의 /api 가 서버로 프록시되지만, 보드는 서버에 직접 붙는다) */
const SERVER_URL = 'https://infutech-server.vercel.app'

export default function PolesPage() {
  const beds = useWard((s) => s.overview?.beds ?? NO_BEDS)
  const [rows, setRows] = useState<Row[]>([])
  const isHead = useAuth((s) => s.user?.role === 'HEAD')
  const [adding, setAdding] = useState(false)
  const [newId, setNewId] = useState('IVP-3A-')
  const [issued, setIssued] = useState<{ poleId: string; key: string }>()
  const [err, setErr] = useState('')
  const load = () => api<Row[]>('/poles').then(setRows).catch(() => undefined)
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [])

  async function bind(id: string, bedId: string) {
    try { await post(`/poles/${id}/bind`, { bedId: bedId ? Number(bedId) : null }); load() } catch (e) { alert((e as Error).message) }
  }

  async function create() {
    setErr('')
    try { await post('/poles', { id: newId }); setAdding(false); load() } catch (e) { setErr((e as Error).message) }
  }
  async function issue(id: string, again: boolean) {
    if (again && !confirm(`${id} 장치 키를 다시 발급할까요? 이전 키를 쓰는 보드는 즉시 연결이 끊깁니다.`)) return
    try { setIssued(await post<{ poleId: string; key: string }>(`/poles/${id}/key`)); load() } catch (e) { alert((e as Error).message) }
  }
  const serial = issued ? `id ${issued.poleId}\nserver ${SERVER_URL}\nkey ${issued.key}` : ''

  return (
    <div className="mx-auto max-w-[1440px] 3xl:max-w-[2200px] p-4 lg:p-8">
      <PageHeader title="IV 폴대" sub={`4채널 로드셀 장치 · 온라인 ${rows.filter((r) => r.pole.online).length}/${rows.length}`}
        right={isHead ? <Btn onClick={() => { setAdding(true); setErr('') }}><Plus size={16} />폴대 등록</Btn> : undefined} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
        {rows.map(({ pole: p, bed, keyIssuedAt }) => {
          const BatIcon = p.charging ? BatteryCharging : (p.batteryPct ?? 100) < 20 ? BatteryLow : Battery
          return (
            <Card key={p.id} className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-base font-semibold text-ink">{p.id}</div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${p.online ? 'bg-ok-soft text-ok' : 'bg-line/60 text-sub'}`}>{p.online ? '온라인' : '오프라인'}</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg bg-canvas p-2"><BatIcon size={18} className={`mx-auto ${(p.batteryPct ?? 100) < 20 ? 'text-danger' : 'text-sub'}`} /><div className="tabular font-semibold">{p.batteryPct ?? '—'}%</div></div>
                <div className="rounded-lg bg-canvas p-2"><Plug size={18} className="mx-auto text-sub" /><div className="font-semibold">{p.usbPower ? '전원' : '배터리'}</div></div>
                <div className="rounded-lg bg-canvas p-2"><div className="text-xs text-sub">Wi-Fi</div><div className="tabular font-semibold">{p.rssi ?? '—'} dBm</div></div>
              </div>
              <div className="mt-3 text-xs text-sub">{p.fw ?? ''} · 마지막 수신 {ago(p.lastSeenAt) || '—'}</div>
              <div className="mt-3 flex items-center gap-2">
                <Link2 size={16} className="text-sub" />
                <select className={`${input} py-2`} value={beds.find((b) => b.label === bed)?.bedId ?? ''} onChange={(e) => bind(p.id, e.target.value)}>
                  <option value="">침상 연결 안 함</option>
                  {beds.map((b) => <option key={b.bedId} value={b.bedId} disabled={!!b.pole && b.pole.id !== p.id}>{b.label}{b.patient ? ` · ${b.patient.maskedName}` : ''}</option>)}
                </select>
                <button title="위치 찾기 (부저)" onClick={() => post(`/poles/${p.id}/buzzer`, { on: true })} className="rounded-lg border border-line p-2 hover:bg-canvas"><Volume2 size={18} /></button>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs">
                <span className="flex items-center gap-1.5 text-sub"><KeyRound size={14} />
                  {keyIssuedAt ? `장치 키 발급됨 · ${new Date(keyIssuedAt).toLocaleDateString('ko-KR')}` : '장치 키 없음'}</span>
                {isHead && <button onClick={() => issue(p.id, !!keyIssuedAt)} className="font-semibold text-brand hover:underline">{keyIssuedAt ? '재발급' : '키 발급'}</button>}
              </div>
            </Card>
          )
        })}
      </div>
      {adding && (
        <Modal title="폴대 등록" onClose={() => setAdding(false)}>
          <Field label="폴대 ID" hint="보드에 설정할 ID와 같아야 합니다 (영문 대문자 · 숫자 · '-')">
            <input className={input} value={newId} onChange={(e) => setNewId(e.target.value.toUpperCase())} autoFocus />
          </Field>
          {err && <p className="mt-2 text-sm text-danger">{err}</p>}
          <div className="mt-5 flex justify-end gap-2"><Btn kind="ghost" onClick={() => setAdding(false)}>취소</Btn><Btn onClick={create}>등록</Btn></div>
        </Modal>
      )}
      {issued && (
        <Modal title={`장치 키 — ${issued.poleId}`} onClose={() => setIssued(undefined)}>
          <p className="text-sm text-ink">이 키는 <b className="font-semibold">지금 한 번만</b> 보입니다. 보드의 시리얼 모니터(115200)에 아래 세 줄을 차례로 입력하세요.</p>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-navy p-4 text-xs leading-6 text-white">{serial}</pre>
          <div className="mt-2 flex justify-end">
            <Btn kind="ghost" onClick={() => navigator.clipboard?.writeText(serial)}><Copy size={16} />복사</Btn>
          </div>
          <ul className="mt-4 space-y-1 text-xs text-sub">
            <li>· Wi-Fi가 아직이면 먼저 <code>wifi &lt;SSID&gt; &lt;비밀번호&gt;</code></li>
            <li>· 연결되면 이 화면의 폴대가 '온라인'으로 바뀝니다. 키를 잃어버리면 재발급하세요(이전 키는 무효).</li>
          </ul>
        </Modal>
      )}
    </div>
  )
}
