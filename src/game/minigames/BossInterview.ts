import story from '../../data/story.json'

export interface BossQuestion {
  tag: string
  q: string
  options: string[]
  answer: number
}

export const BOSS_ROUNDS = 5

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

export interface BossInputs {
  dsa: number
  network: number
  energy: number
  hasNotes: boolean
}

/**
 * Rapid-fire technical interview.
 * - DSA skill (+2 with notes) buys 50:50 hints.
 * - Network >= 2 gives a referral: one extra life.
 * - Low energy shortens the timer.
 */
export class BossInterview {
  readonly questions = shuffle(story.boss.questions as BossQuestion[]).slice(0, BOSS_ROUNDS)
  readonly maxLives: number
  readonly seconds: number
  lives: number
  hints: number
  index = 0
  correct = 0
  timeLeft: number
  removed = new Set<number>()
  finished = false
  passed = false
  lastCorrect: boolean | null = null

  constructor(i: BossInputs) {
    this.maxLives = 2 + (i.network >= 2 ? 1 : 0)
    this.lives = this.maxLives
    this.hints = Math.floor((i.dsa + (i.hasNotes ? 2 : 0)) / 2)
    this.seconds = Math.round(story.boss.seconds * (0.6 + 0.4 * (i.energy / 100)))
    this.timeLeft = this.seconds
  }

  get current(): BossQuestion {
    return this.questions[this.index]
  }

  tick(dt: number): void {
    if (this.finished) return
    this.timeLeft -= dt
    if (this.timeLeft <= 0) this.resolve(false)
  }

  answer(i: number): void {
    if (this.finished || this.removed.has(i)) return
    this.resolve(i === this.current.answer)
  }

  useHint(): void {
    if (this.finished || this.hints <= 0) return
    const wrong = this.current.options.map((_, i) => i).filter((i) => i !== this.current.answer && !this.removed.has(i))
    shuffle(wrong).slice(0, 2).forEach((i) => this.removed.add(i))
    this.hints--
  }

  private resolve(ok: boolean): void {
    this.lastCorrect = ok
    if (ok) this.correct++
    else this.lives--
    this.removed = new Set()
    if (this.lives <= 0) {
      this.finished = true
      this.passed = false
      return
    }
    this.index++
    this.timeLeft = this.seconds
    if (this.index >= this.questions.length) {
      this.finished = true
      this.passed = true
    }
  }
}
