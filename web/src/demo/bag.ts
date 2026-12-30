import type { Rng } from './rng'

/**
 * 한 갈고리에 걸린 수액백의 무게를 1초씩 만든다 — simulator/sim.py 의 BagPhysics 와 같은 물리 가정
 * (방울 갱신 과정 · 느린 흔들림 · 측정 잡음). 시연에서 우연한 오경보가 끼어들지 않도록
 * 잡음 · 흔들림은 학습 범위의 낮은 쪽, 방울 간격은 고른 쪽으로 잡았다 (web/test/demo.test.mjs 가 장시간 확인).
 */
const NOISE_G = 0.02       // 측정 잡음 표준편차 [g] (sim: 0.02~0.05)
const DRIFT = 0.05         // 느린 유속 흔들림 크기 (sim: 0.05~0.2)
const DROP_SHAPE = 16      // 방울 간격 감마 형상 — 클수록 고르다 (sim: 4)

export class Bag {
  liquid: number            // 남은 수액 [g] (밀도 1)
  rate: number              // 조절기가 맞춘 유속 [mL/h]
  mult = 1                  // 원인 배율: 급속 3 · 폐색 0.03 · 속도 이탈 1.375 (1 = 원인 없음)
  readonly dropG: number
  private walk = 0
  private acc = 0           // 방울 갱신 과정 누적 [방울]
  private nextMark: number
  private touch = 0
  private touchLeft = 0
  private bump: number[] = []

  constructor(private rng: Rng, readonly bagMl: number, readonly tareG: number, rateMlh: number, dripSet: number, fill = 1) {
    this.rate = rateMlh
    this.dropG = 1 / dripSet
    this.liquid = bagMl * fill
    this.nextMark = rng.gamma(DROP_SHAPE, 1 / DROP_SHAPE)
  }

  /** 다음 1초 뒤 로드셀이 읽는 무게 [g] */
  step(): number {
    this.walk = 0.995 * this.walk + this.rng.normal(0, 0.025)
    const m = this.mult !== 1 ? this.mult : 1 + Math.max(-1, Math.min(1, this.walk)) * DRIFT
    if (this.liquid > 0) {
      this.acc += (this.rate / 3600) * Math.max(m, 0) / this.dropG
      while (this.acc >= this.nextMark && this.liquid > 0) {
        this.liquid = Math.max(0, this.liquid - this.dropG)
        this.nextMark += this.rng.gamma(DROP_SHAPE, 1 / DROP_SHAPE)
      }
    }
    let w = this.tareG + this.liquid
    if (this.touchLeft > 0) { w += this.touch; this.touchLeft-- }
    if (this.bump.length) w += this.bump.shift()!
    return w + this.rng.normal(0, NOISE_G)
  }

  /** 지금 상태 그대로의 사본 — 원인을 넣기 전에 결과를 미리 돌려 볼 때 쓴다 */
  clone(): Bag {
    const b = Object.assign(Object.create(Bag.prototype) as Bag, this)
    b.rng = this.rng.clone()
    b.bump = [...this.bump]
    return b
  }

  /** 손이 닿음: g만큼 seconds초 동안 눌린다 */
  touchFor(g: number, seconds: number) { this.touch = g; this.touchLeft = seconds }

  /** 폴대를 치고 지나감: 감쇠 진동 */
  bumpNow(amp: number) {
    this.bump = Array.from({ length: 12 }, (_, n) => amp * Math.exp(-n / 2.5) * Math.sin(2 * Math.PI * 1.3 * n))
  }
}
