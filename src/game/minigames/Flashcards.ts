import story from '../../data/story.json'

export interface Card {
  q: string
  type: string
  options?: string[]
  answer?: number
  accept?: string[]
}

export const CARDS_PER_SESSION = 3
export const STUDY_ENERGY = 15

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/** Quick flashcard / typing session at the study desk. */
export class Flashcards {
  readonly cards: Card[] = shuffle(story.flashcards as Card[]).slice(0, CARDS_PER_SESSION)
  index = 0
  correct = 0
  lastResult: 'right' | 'wrong' | null = null

  get done(): boolean {
    return this.index >= this.cards.length
  }
  get current(): Card {
    return this.cards[this.index]
  }

  answerChoice(i: number): boolean {
    return this.record(this.current.answer === i)
  }

  answerText(text: string): boolean {
    const t = text.trim().toLowerCase()
    return this.record((this.current.accept ?? []).includes(t))
  }

  private record(ok: boolean): boolean {
    this.lastResult = ok ? 'right' : 'wrong'
    if (ok) this.correct++
    this.index++
    return ok
  }

  /** DSA points earned: 1 per correct card, +1 per card with LeetCode Notes. */
  reward(hasNotes: boolean): number {
    return this.correct * (hasNotes ? 2 : 1)
  }
}
