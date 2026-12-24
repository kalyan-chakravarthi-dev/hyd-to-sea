import story from '../../data/story.json'

export interface VisaAnswer {
  t: string
  cred: number
  pulse: number
}
export interface VisaQuestion {
  q: string
  answers: VisaAnswer[]
}

export const VISA_SECONDS = story.visa.seconds
const DRIFT = 1.2 // pulse rises per second while you think

export interface VisaBonuses {
  album: boolean
  momBlessing: boolean
}

/** Timed dialogue battle with a composure (pulse) meter. */
export class VisaInterview {
  readonly questions = story.visa.questions as VisaQuestion[]
  index = 0
  pulse: number
  cred = 0
  timeLeft = VISA_SECONDS
  finished = false
  passed = false
  panicked = false
  note = ''

  constructor(bonuses: VisaBonuses) {
    this.pulse = story.visa.startPulse - (bonuses.album ? 10 : 0) - (bonuses.momBlessing ? 10 : 0)
  }

  get current(): VisaQuestion {
    return this.questions[this.index]
  }

  tick(dt: number): void {
    if (this.finished) return
    this.timeLeft -= dt
    this.pulse += DRIFT * dt
    if (this.pulse >= 100) return this.end(true)
    if (this.timeLeft <= 0) {
      // you froze: pulse spikes and the officer waits
      this.pulse += 20
      this.note = 'You stammer. The officer waits.'
      this.advance()
    }
  }

  answer(i: number): void {
    if (this.finished) return
    const a = this.current.answers[i]
    this.cred += a.cred
    this.pulse = Math.max(10, this.pulse + a.pulse)
    this.note = a.cred > 0 ? 'The officer nods.' : a.cred < 0 ? 'The officer frowns.' : 'The officer taps the desk.'
    this.advance()
  }

  private advance(): void {
    if (this.pulse >= 100) return this.end(true)
    this.index++
    this.timeLeft = VISA_SECONDS
    if (this.index >= this.questions.length) this.end(false)
  }

  private end(panic: boolean): void {
    this.finished = true
    this.panicked = panic
    this.passed = !panic && this.cred >= 2
  }

  get pulsePct(): number {
    return Math.max(0, Math.min(100, this.pulse))
  }
}
