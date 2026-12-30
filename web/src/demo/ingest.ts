import { CLASSES, cnnForward } from '../edge/core'
import { WEIGHTS } from '../edge/weights'
import { infusionCtx, poleCtx, raise, resolve, unlatch, type Extra } from './alerts'
import type { DeviceEvent, Telemetry } from './device'
import { sendConfig } from './infusions'
import { SAMPLE_EVERY_MS, type Pole, type World } from './world'

/** 장치가 보낸 메시지를 병동 상태에 반영한다 — 서버 DeviceIngestService 와 같은 규칙 · 같은 문구. */
const MAX_SAMPLES = 2160   // 10초 간격 6시간

export function onTelemetry(w: World, pole: Pole, t: Telemetry) {
  const measured = t.ts
  // 폴대 정보는 최신 프레임만 갱신한다.
  if (pole.lastSeenAt == null || measured > pole.lastSeenAt) {
    const wasOffline = !pole.online
    pole.online = true; pole.lastSeenAt = measured
    pole.batteryPct = t.bat.pct; pole.batteryMv = t.bat.mv; pole.charging = t.bat.chg; pole.usbPower = t.bat.usb
    pole.rssi = t.rssi; pole.fw = t.fw
    if (wasOffline) resolve(w, 'DEVICE_OFFLINE', undefined, pole.id)
  } else if (!pole.online) return
  for (const c of t.ch) {
    const inf = w.activeOn(pole.id, c.i)
    if (!inf) continue                                   // 처방이 없는 갈고리
    if (measured < inf.prescribedAt || (inf.updatedAt != null && measured <= inf.updatedAt)) continue
    inf.phase = c.ph; inf.fsm = c.fsm; inf.label = c.lab || undefined
    inf.probs = c.p?.length === 3 ? c.p : undefined
    if (c.ph === 'IDLE') {
      inf.weightG = undefined; inf.remainingMl = undefined; inf.flowMlh = undefined; inf.etaAt = undefined
    } else {
      inf.weightG = c.w
      inf.remainingMl = c.rem < 0 ? undefined : Math.min(c.rem, inf.volumeMl)
      inf.flowMlh = c.ph === 'MONITOR' ? c.flow : undefined
      inf.etaAt = c.ph === 'MONITOR' && c.eta > 0 ? measured + Math.ceil(c.eta) * 1000 : undefined
    }
    inf.updatedAt = measured
    if (inf.status === 'PRESCRIBED' && c.ph === 'MONITOR') {   // 장치가 감시를 시작하면 투여 시작으로 본다
      inf.status = 'RUNNING'; inf.startedAt = measured
      w.record(inf, 'STARTED', '장치 감시 시작 — 투여 시작')
    }
    if (inf.weightG != null && (inf.lastSampleAt == null || measured - inf.lastSampleAt >= SAMPLE_EVERY_MS)) {
      inf.samples.push({ ts: measured, weightG: inf.weightG, flowMlh: inf.flowMlh, remainingMl: inf.remainingMl, label: inf.label,
        pFreeFlow: inf.probs?.[1], pOcclusion: inf.probs?.[2] })
      if (inf.samples.length > MAX_SAMPLES) inf.samples.splice(0, inf.samples.length - MAX_SAMPLES)
      inf.lastSampleAt = measured
    }
  }
  w.touchPole(pole.id)
}

export function onEvent(w: World, pole: Pole, e: DeviceEvent) {
  const inf = e.ch > 0 ? w.activeOn(pole.id, e.ch) : undefined
  const pFreeFlow = e.p?.length === 3 ? e.p[1] : undefined
  const pOcclusion = e.p?.length === 3 ? e.p[2] : undefined
  let pattern: string | undefined, serverLabel: string | undefined
  if (e.pat?.length === 16) {
    // 서버 재검증: 장치가 보낸 4×4 패턴을 같은 가중치로 다시 추론한다
    pattern = e.pat.join(',')
    const p = cnnForward(WEIGHTS, e.pat)
    serverLabel = CLASSES[p.indexOf(Math.max(p[0], p[1], p[2]))]
  }
  const ex: Extra = { deviceEventId: e.id, pFreeFlow, pOcclusion, serverLabel, pattern }
  switch (e.type) {
    case 'ALARM_FREE_FLOW': case 'ALARM_OCCLUSION': {
      if (!inf) return
      const type = e.type === 'ALARM_FREE_FLOW' ? 'FREE_FLOW' : 'OCCLUSION'
      const p = (type === 'FREE_FLOW' ? pFreeFlow : pOcclusion) ?? 0
      raise(w, type, infusionCtx(w, inf), { ...ex,
        suffix: `CH${e.ch} · 확률 ${(100 * p).toFixed(0)}%${serverLabel && serverLabel !== type ? ` · 서버 재검증 ${serverLabel}` : ''}` })
      break
    }
    case 'EMPTY': if (inf) raise(w, 'EMPTY', infusionCtx(w, inf), ex); break
    case 'LOW': if (inf) raise(w, 'LOW', infusionCtx(w, inf), ex); break
    case 'BAG_CHANGED': case 'BAG_HUNG':
      if (inf) {
        w.record(inf, 'BAG_CHANGED', `수액백 걸림 · 교체 감지 (CH${e.ch})`)
        unlatch(w, 'CHANGE_SOON', inf.id, pole.id)       // 데모 전용: 새 백은 새 교체 주기다
      }
      break
    case 'BAG_REMOVED': if (inf) w.record(inf, 'BAG_REMOVED', `수액백 미감지 · 소진 또는 분리 여부 확인 (CH${e.ch})`); break
    case 'MONITOR_START': if (inf) w.record(inf, 'MONITOR', '기준 유속 확정 · 이상 감시 시작'); break
    case 'RECOVERED':
      if (inf) {
        w.record(inf, 'RECOVERED', '유속 패턴 정상 회복')
        resolve(w, 'FREE_FLOW', inf.id, pole.id)
        resolve(w, 'OCCLUSION', inf.id, pole.id)
      }
      break
    case 'CALL_BUTTON': {
      // 호출 버튼은 채널과 무관 — 그 침상 환자 단위 알림
      const ctx = poleCtx(w, pole)
      if (ctx.patient) raise(w, 'NURSE_CALL', ctx, ex)
      break
    }
    case 'BATTERY_LOW': raise(w, 'BATTERY_LOW', poleCtx(w, pole), ex); break
  }
  w.onDevice(pole, e.type, e.ch)
  w.touchPole(pole.id)
}

export function onStatus(w: World, pole: Pole, online: boolean, boot?: string) {
  const rebooted = boot != null && boot !== pole.bootId   // 오프라인 감지 전에 재부팅한 경우도 재접속으로 본다
  if (boot != null) pole.bootId = boot
  const changed = pole.online !== online || (online && rebooted)
  pole.online = online
  if (online) pole.lastSeenAt = w.now
  if (!online && changed && pole.bedId != null) raise(w, 'DEVICE_OFFLINE', poleCtx(w, pole))
  if (online) resolve(w, 'DEVICE_OFFLINE', undefined, pole.id)
  // 장치가 (재)접속하면 진행 중 처방을 다시 내려 보낸다
  if (online && changed) for (let c = 1; c <= 4; c++) { const i = w.activeOn(pole.id, c); if (i) sendConfig(w, i) }
  w.touchPole(pole.id)
}
