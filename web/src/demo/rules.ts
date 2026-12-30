import { escalateDue, infusionCtx, poleCtx, raise, resolve, unlatch } from './alerts'
import { BATTERY_LOW_PCT, CHANGE_SOON_MIN, OFFLINE_AFTER_S, RATE_DEVIATION_PCT, RATE_DEVIATION_S, type Infusion, type World } from './world'

/** 5초마다 도는 서버 규칙 — RuleEngine 과 같은 조건 · 같은 문구 (오프라인 · 배터리 · 교체 임박 · 속도 불일치 · 승격). */
export const monitoring = (i: Infusion, now: number) =>
  i.status === 'RUNNING' && i.phase === 'MONITOR' && i.updatedAt != null && i.updatedAt >= now - OFFLINE_AFTER_S * 1000
/** 의심 · 경보 · 회복 중이거나 흐름을 측정하지 못한 동안에는 종료 예측을 보류한다. */
export const hasStableFlow = (i: Infusion) => i.fsm === 'MONITOR' && (i.label == null || i.label === 'NORMAL') && (i.flowMlh ?? 0) > 0
export const hasFutureEta = (i: Infusion, now: number) => hasStableFlow(i) && (i.remainingMl ?? 0) > 0 && i.etaAt != null && i.etaAt > now

export function rulesTick(w: World) {
  const now = w.now
  for (const p of w.poles) {
    if (p.online && p.lastSeenAt != null && p.lastSeenAt < now - OFFLINE_AFTER_S * 1000) {
      p.online = false
      if (p.bedId != null) raise(w, 'DEVICE_OFFLINE', poleCtx(w, p), { suffix: `마지막 수신 ${Math.floor((now - p.lastSeenAt) / 1000)}초 전` })
      w.touchPole(p.id)
    }
    if (p.bedId != null && p.online && p.batteryPct != null) {
      if (p.batteryPct < BATTERY_LOW_PCT && !p.usbPower) raise(w, 'BATTERY_LOW', poleCtx(w, p), { suffix: `${p.batteryPct}%` })
      else if (p.batteryPct >= BATTERY_LOW_PCT + 5 || p.usbPower) resolve(w, 'BATTERY_LOW', undefined, p.id)
    }
  }
  for (const i of w.infusions) {
    if (i.status !== 'RUNNING') continue
    const pole = w.pole(i.poleId)
    if (!pole || !pole.online || !monitoring(i, now)) { i.deviationSince = undefined; continue }
    // 종료 임박
    if (hasFutureEta(i, now)) {
      if (i.etaAt! < now + CHANGE_SOON_MIN * 60_000)
        raise(w, 'CHANGE_SOON', infusionCtx(w, i), { suffix: `약 ${Math.max(1, Math.floor((i.etaAt! - now) / 60_000))}분 남음` })
      else unlatch(w, 'CHANGE_SOON', i.id, i.poleId)
    }
    // 처방 대비 속도 불일치 (지속될 때만)
    if (i.rxRateMlh != null && i.flowMlh != null) {
      const dev = (100 * (i.flowMlh - i.rxRateMlh)) / i.rxRateMlh
      if (Math.abs(dev) > RATE_DEVIATION_PCT) {
        i.deviationSince ??= now
        if (now - i.deviationSince >= RATE_DEVIATION_S * 1000)
          raise(w, 'RATE_DEVIATION', infusionCtx(w, i), {
            suffix: `측정 ${i.flowMlh.toFixed(0)} / 처방 ${i.rxRateMlh.toFixed(0)} mL/h (${dev >= 0 ? '+' : ''}${dev.toFixed(0)}%)` })
      } else {
        i.deviationSince = undefined
        resolve(w, 'RATE_DEVIATION', i.id, i.poleId)
      }
    } else i.deviationSince = undefined
    // 1시간 투여량 자동 기록
    if (i.remainingMl != null) {
      i.lastHourlyAt ??= now
      i.hourlyBaseMl ??= i.remainingMl
      if (now - i.lastHourlyAt >= 3600_000) {
        const given = i.hourlyBaseMl - i.remainingMl
        w.record(i, 'HOURLY', `지난 1시간 투여 ${given.toFixed(0)} mL · 잔량 ${i.remainingMl.toFixed(0)} mL · 평균 ${given.toFixed(0)} mL/h`)
        i.lastHourlyAt = now; i.hourlyBaseMl = i.remainingMl
      }
    }
  }
  escalateDue(w)
}
