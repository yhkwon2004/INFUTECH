import { prescribe } from './infusions'
import { step } from './sim'
import { World } from './world'

/**
 * 시연 병동의 처음 모습. 환자를 침상 순서대로 채우고, 처방은 화면과 같은 경로(prescribe → 장치 설정 → 백 걸기)로 넣은 뒤
 * 지난 40분을 미리 돌려서 열자마자 모든 채널이 감시 중이고 그래프에 기록이 있게 한다.
 * 잔량은 '아무것도 안 해도 한 시간 넘게 알림이 나지 않게' 잡았다 — 알림은 시연자가 일으킨다.
 */
const PEOPLE: [name: string, birthDate: string, sex: string, nurseId: number][] = [
  ['김영희', '1948-03-02', 'F', 2], ['이철수', '1955-11-21', 'M', 2], ['박민준', '2016-07-14', 'M', 3], ['최지은', '1990-01-09', 'F', 2],
  ['정우성', '1972-05-30', 'M', 3], ['한소윤', '1939-12-25', 'F', 1], ['오세훈', '1983-08-08', 'M', 3], ['윤하린', '2001-02-17', 'F', 2],
  ['강도현', '1966-10-03', 'M', 3],
]
/** 약품, 용량[mL], 처방 유속[mL/h](없으면 자가측정), 점적[gtt/mL], 지금 남은 비율, 자가측정 채널의 실제 유속[mL/h] */
const RX: [drug: string, volumeMl: number, rx: number | undefined, dripSet: number, fill: number, actual?: number][][] = [
  [['생리식염수 0.9%', 500, 120, 20, 0.62], ['세프트리악손 1g (생리식염수 100mL)', 100, undefined, 20, 0.88, 60]],
  [['5% 포도당', 1000, 80, 20, 0.71]],
  [['하트만 용액 (소아)', 250, 40, 60, 0.55]],
  [['생리식염수 0.9%', 500, undefined, 20, 0.38, 95], ['반코마이신 1g', 250, 125, 20, 0.8]],
  [['5% 포도당 생리식염수', 1000, 100, 15, 0.83]],
  [['알부민 20%', 100, 50, 20, 0.86]],
  [['하트만 용액', 1000, 100, 20, 0.24]],
  [['생리식염수 0.9%', 250, undefined, 20, 0.92, 110]],
  [['아미노산 영양수액', 500, 60, 20, 0.29]],
]
export const MAX_PATIENTS = PEOPLE.length
/** 같은 병동이 매번 똑같이 열린다 — web/test/demo.test.mjs 가 바로 이 병동을 장시간 돌려 본다 */
export const DEMO_SEED = 20261230
/** 열기 전 40분을 미리 돌린다: 모든 채널이 감시 중이고 그래프에 기록이 있다 */
export const PREROLL_S = 2400

export interface WorldOptions { patients: number; seed: number; now: number; prerollS: number }

export function createWorld(o: WorldOptions): World {
  const w = new World(o.now - o.prerollS * 1000, o.seed)
  const n = Math.max(0, Math.min(MAX_PATIENTS, o.patients))
  const plan: { at: number; run(): void }[] = []
  PEOPLE.slice(0, n).forEach(([name, birthDate, sex, nurseId], i) => {
    const id = i + 1
    w.patients.push({ id, name, birthDate, sex, nurseId, bedId: id, phone: `010-1000-${String(id).padStart(4, '0')}`, admittedAt: w.now - (2 + i) * 86400e3 })
    RX[i].forEach(([drugName, volumeMl, rx, dripSet, fill, actual], c) => {
      const rate = rx ?? actual ?? 100
      // 가득 찬 백으로도 40분을 못 채우면 그만큼 늦게 건다 (방금 시작한 항생제처럼)
      const hungS = Math.min(o.prerollS, Math.floor(((volumeMl * (1 - fill)) / rate) * 3600))
      plan.push({ at: o.prerollS - hungS, run() {
        w.poles[i].device.plan[c] = { fill: fill + (rate * hungS) / 3600 / volumeMl, rate }
        prescribe(w, { patientId: id, drugName, volumeMl, rxRateMlh: rx, dripSet, channel: c + 1 }, nurseId)
      } })
    })
  })
  for (let t = 0; t < o.prerollS; t++) {
    for (const p of plan) if (p.at === t) p.run()
    step(w)
  }
  w.dirty.clear()
  w.outbox.length = 0
  return w
}
