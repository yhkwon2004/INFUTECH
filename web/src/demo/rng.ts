/** 시드 고정 난수 (mulberry32). 같은 시드면 같은 병동이 재현돼 테스트가 결과를 고정할 수 있다. */
export class Rng {
  private s: number
  constructor(seed: number) { this.s = seed >>> 0 }

  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0
    let t = this.s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  uniform(a: number, b: number) { return a + (b - a) * this.next() }

  normal(mu = 0, sigma = 1) {
    const u = 1 - this.next(), v = this.next()
    return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }

  /** 감마 분포 (정수 형상 k, 척도 theta) — 방울 간격에 쓴다 */
  gamma(k: number, theta: number) {
    let p = 1
    for (let i = 0; i < k; i++) p *= 1 - this.next()
    return -theta * Math.log(p)
  }

  /** 독립된 난수열 — 한 백에 원인을 넣어도 다른 백의 신호가 바뀌지 않는다 */
  fork() { return new Rng(Math.floor(this.next() * 4294967296)) }

  /** 지금 상태 그대로의 사본 — 같은 수열을 이어서 낸다 (미리 돌려 보기용) */
  clone() { const r = new Rng(0); r.s = this.s; return r }
}
