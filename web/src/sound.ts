import { useWard } from './store'
import type { AlertView } from './types'

/** 알림음: 응급 = 높은 3연타, 주의 = 낮은 1회. 소리 파일 없이 WebAudio로 만든다. 브라우저 알림도 함께. */
let ctx: AudioContext | undefined
const watchers = new Set<() => void>()

/** 소리를 낼 수 있는 상태인가. 브라우저는 사용자가 화면을 한 번 누르기 전에는 소리를 막아 둔다. */
export const audioReady = () => ctx?.state === 'running'
export function watchAudio(fn: () => void) { watchers.add(fn); return () => { watchers.delete(fn) } }
/** 화면을 누르거나 키를 눌렀을 때 부른다 — 막혀 있던 소리를 깨운다 */
export function unlockAudio() {
  try {
    if (!ctx) { ctx = new AudioContext(); ctx.onstatechange = () => watchers.forEach((f) => f()) }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    watchers.forEach((f) => f())
  } catch { /* 오디오를 쓸 수 없는 브라우저 */ }
}

function beep(freq: number, at: number, dur = 0.16) {
  if (!ctx) unlockAudio()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'sine'; o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, ctx.currentTime + at)
  g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + at + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur)
  o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + dur + 0.05)
}

export function alarm(a: AlertView) {
  const s = useWard.getState()
  if (a.severity === 'INFO') return
  const muted = Date.now() < s.mutedUntil && a.severity !== 'EMERGENCY'   // 응급은 무음 중에도 울린다
  if (s.soundOn && !muted) {
    try {
      if (a.severity === 'EMERGENCY') [0, 0.22, 0.44].forEach((t) => beep(1046, t))
      else beep(660, 0, 0.25)
    } catch { /* 오디오 미허용 */ }
  }
  // PC에서 다른 창을 보고 있을 때(탭이 숨었거나 창에 초점이 없을 때) 바탕화면 알림. 누르면 대시보드로 돌아온다.
  if ('Notification' in window && Notification.permission === 'granted' && (document.hidden || !document.hasFocus())) {
    // 잠금 화면과 공유 모니터에 환자명, 침상, 처방 정보가 남지 않게 한다.
    const n = new Notification('INFUTECH', {
      body: a.severity === 'EMERGENCY' ? '긴급 알림을 확인해 주세요.' : '새 병동 알림이 있습니다.', tag: `alert-${a.id}`, icon: '/icons/icon-192.png', requireInteraction: a.severity === 'EMERGENCY',
    })
    n.onclick = () => { window.focus(); n.close() }
  }
}
