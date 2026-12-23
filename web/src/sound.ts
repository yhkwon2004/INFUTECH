import { useWard } from './store'
import type { AlertView } from './types'

/** 알림음: 응급 = 높은 3연타, 주의 = 낮은 1회. 소리 파일 없이 WebAudio로 만든다. 브라우저 알림도 함께. */
let ctx: AudioContext | undefined

function beep(freq: number, at: number, dur = 0.16) {
  ctx ??= new AudioContext()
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
    const n = new Notification('INFULAB', {
      body: a.severity === 'EMERGENCY' ? '긴급 알림을 확인해 주세요.' : '새 병동 알림이 있습니다.', tag: `alert-${a.id}`, icon: '/icons/icon-192.png', requireInteraction: a.severity === 'EMERGENCY',
    })
    n.onclick = () => { window.focus(); n.close() }
  }
}
