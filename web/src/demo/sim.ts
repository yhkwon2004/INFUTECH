import { onEvent, onTelemetry } from './ingest'
import { rulesTick } from './rules'
import type { World } from './world'

/**
 * 병동을 1초 진행한다: 폴대마다 채널 4개를 계산하고(이벤트는 즉시, 상태 보고는 2초마다 서버로),
 * 5초마다 서버 규칙을 돌린다. 실제 구성의 장치 → MQTT → 서버 흐름과 주기가 같다.
 */
export function step(w: World) {
  w.now += 1000
  w.tickNo++
  for (const p of w.poles) {
    for (const e of p.device.tick(w.now)) onEvent(w, p, e)
    if (w.tickNo % 2 === 0) {
      const t = p.device.telemetry(w.now)
      if (t) onTelemetry(w, p, t)
    }
  }
  if (w.tickNo % 5 === 0) rulesTick(w)
}
