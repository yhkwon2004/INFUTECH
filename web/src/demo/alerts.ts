import { ALERT, ESCALATE_AFTER_S, RENOTIFY_EVERY_S, type Alert, type AlertType, type Infusion, type Patient, type Pole, type World } from './world'

/**
 * 알림 발생 · 확인 · 해제 · 승격 — 서버 AlertService 와 같은 규칙.
 *
 * 데모에서만 다른 점 하나: 규칙 엔진 알림(교체 임박 · 속도 불일치 · 배터리)을 '확인'하면
 * 조건이 풀릴 때까지 같은 알림을 다시 만들지 않는다(latched). 서버는 OPEN 알림만 찾아보기 때문에
 * 확인 5초 뒤 같은 알림이 새로 생기는데, 시연에서는 확인이 받아들여진 것으로 보여야 한다.
 */
export interface Ctx { patient?: Patient; infusion?: Infusion; poleId?: string; channel?: number }
export interface Extra { deviceEventId?: string; pFreeFlow?: number; pOcclusion?: number; serverLabel?: string; pattern?: string; suffix?: string }

export const infusionCtx = (w: World, i: Infusion): Ctx => ({ patient: w.patient(i.patientId), infusion: i, poleId: i.poleId, channel: i.channel })
/** 채널과 무관한 폴대 단위 알림 (호출 · 연결 · 배터리) */
export const poleCtx = (w: World, p: Pole): Ctx => ({ patient: w.patientOnBed(p.bedId), poleId: p.id })

const RULE_ALERTS: AlertType[] = ['CHANGE_SOON', 'RATE_DEVIATION', 'BATTERY_LOW']
const sameTarget = (a: Alert, type: AlertType, infusionId?: number, poleId?: string) =>
  a.type === type && a.infusionId === infusionId && a.poleId === poleId

export function raise(w: World, type: AlertType, ctx: Ctx, ex: Extra = {}): Alert | undefined {
  if (ex.deviceEventId && w.alerts.some((a) => a.deviceEventId === ex.deviceEventId)) return undefined   // 재전송된 장치 이벤트
  const infusionId = ctx.infusion?.id
  const match = (a: Alert) => (type === 'NURSE_CALL' ? a.type === type && a.patientId === ctx.patient?.id : sameTarget(a, type, infusionId, ctx.poleId))
  // 장치 이벤트 · 환자 호출만 '반복 발생'으로 센다. 규칙 엔진이 주기적으로 다시 확인한 것은 문구만 갱신한다.
  const repeat = ex.deviceEventId != null || type === 'NURSE_CALL'
  const message = ALERT[type].text + (ex.suffix ? ` · ${ex.suffix}` : '')
  const open = w.alerts.find((a) => a.status === 'OPEN' && match(a))
  if (open) {
    if (!repeat && message === open.message) return open
    if (repeat) open.occurrences++
    open.message = message; open.updatedAt = w.now
    if (type === 'NURSE_CALL') open.poleId = ctx.poleId
    if (ex.pFreeFlow != null) { open.pFreeFlow = ex.pFreeFlow; open.pOcclusion = ex.pOcclusion; open.pattern = ex.pattern }
    w.emit(open, repeat ? 'repeat' : 'updated')
    return open
  }
  if (!repeat && w.alerts.some((a) => a.status === 'ACKED' && a.latched && match(a))) return undefined
  const a: Alert = {
    id: w.nextId(), type, severity: ALERT[type].severity, status: 'OPEN', message, patientId: ctx.patient?.id, infusionId,
    poleId: ctx.poleId, channel: ctx.channel, deviceEventId: ex.deviceEventId, pFreeFlow: ex.pFreeFlow, pOcclusion: ex.pOcclusion,
    serverLabel: ex.serverLabel, pattern: ex.pattern, assignedNurseId: ctx.patient?.nurseId, createdAt: w.now, updatedAt: w.now,
    occurrences: 1, escalationLevel: 0,
  }
  if (a.severity === 'EMERGENCY') a.nextNotifyAt = w.now + ESCALATE_AFTER_S * 1000
  w.alerts.unshift(a)
  if (ctx.infusion) w.record(ctx.infusion, 'ALERT', a.message)
  w.emit(a, 'created')
  return a
}

function close(w: World, a: Alert) {
  a.status = 'RESOLVED'; a.resolvedAt = w.now; a.updatedAt = w.now
  w.emit(a, 'resolved')
}

/** 장치 이벤트 · 서버 규칙의 조건이 사라졌을 때 열린 알림을 자동 해제한다 */
export function resolve(w: World, type: AlertType, infusionId?: number, poleId?: string) {
  const a = w.alerts.find((x) => x.status === 'OPEN' && sameTarget(x, type, infusionId, poleId))
  if (a) close(w, a)
  unlatch(w, type, infusionId, poleId)
}

/** 조건이 풀렸으니 다음에 다시 생기면 새 알림으로 알린다 */
export function unlatch(w: World, type: AlertType, infusionId?: number, poleId?: string) {
  for (const a of w.alerts) if (a.latched && sameTarget(a, type, infusionId, poleId)) a.latched = false
}

export function resolveAllFor(w: World, infusionId: number) {
  for (const a of w.alerts) {
    if (a.infusionId !== infusionId) continue
    if (a.status === 'OPEN') close(w, a)
    a.latched = false
  }
}

export function ack(w: World, a: Alert, nurseId: number): Alert {
  if (a.status !== 'OPEN') return a
  a.status = 'ACKED'; a.ackedBy = nurseId; a.ackedAt = w.now; a.updatedAt = w.now
  if (RULE_ALERTS.includes(a.type)) a.latched = true
  const who = w.nurse(nurseId)?.name ?? ''
  const inf = w.infusion(a.infusionId)
  if (inf) w.record(inf, 'ACK', `${ALERT[a.type].text} — ${who} 확인`, nurseId)
  // 장치에 확인 전달 → 부저 정지 · 상태기계 RECOVER
  if (a.poleId && a.channel != null && (a.type === 'FREE_FLOW' || a.type === 'OCCLUSION' || a.type === 'EMPTY'))
    w.command(a.poleId, { type: 'ack', ch: a.channel, id: String(a.id) })
  w.emit(a, 'acked')
  return a
}

export function assign(w: World, a: Alert, nurseId: number): Alert {
  a.assignedNurseId = nurseId; a.updatedAt = w.now
  w.emit(a, 'updated')
  return a
}

export function snooze(w: World, a: Alert, minutes: number): Alert {
  a.snoozedUntil = w.now + 60_000 * minutes
  if (a.nextNotifyAt != null) a.nextNotifyAt = a.snoozedUntil
  a.updatedAt = w.now
  w.emit(a, 'updated')
  return a
}

/** 주의 알림 일괄 N분 무음 (응급은 무음 불가) */
export function muteAll(w: World, minutes: number): number {
  let n = 0
  for (const a of w.alerts) if (a.status === 'OPEN' && a.severity !== 'EMERGENCY') { snooze(w, a, minutes); n++ }
  w.muteUntil = w.now + 60_000 * minutes
  return n
}

/** 응급 알림 미확인 → 승격 · 재알림 (규칙 엔진이 5초마다 부른다) */
export function escalateDue(w: World) {
  for (const a of w.alerts) {
    if (a.status !== 'OPEN' || a.severity !== 'EMERGENCY' || a.nextNotifyAt == null || a.nextNotifyAt > w.now) continue
    if (a.snoozedUntil != null && a.snoozedUntil > w.now) continue
    a.escalationLevel++
    a.nextNotifyAt = w.now + RENOTIFY_EVERY_S * 1000
    a.updatedAt = w.now
    w.emit(a, 'escalated')
  }
}
