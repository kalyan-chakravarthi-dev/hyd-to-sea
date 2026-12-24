import story from '../../data/story.json'

export interface CodeOption {
  text: string
  from: number
  toPlus: number
}

export interface TestResult {
  label: string
  pass: boolean
  detail: string
}

/** Dual-monitor terminal puzzle: pick the right loop header, then run the tests. */
export class CodeDebugger {
  readonly file = story.code.file
  readonly options = story.code.options as CodeOption[]
  selected = 0
  results: TestResult[] | null = null
  attempts = 0
  solved = false

  /** Simulates the Python loop: sum(nums[i] for i in range(from, n + toPlus)). */
  private run(nums: number[], n: number, opt: CodeOption): number | 'IndexError' {
    let total = 0
    for (let i = opt.from; i < n + opt.toPlus; i++) {
      if (i >= nums.length) return 'IndexError'
      total += nums[i]
    }
    return total
  }

  codeLines(): string[] {
    return story.code.lines.map((l) => (l === '    {BUG}' ? '    ' + this.options[this.selected].text : l))
  }

  /** Index of the editable line */
  get bugLine(): number {
    return story.code.lines.findIndex((l) => l.includes('{BUG}'))
  }

  select(i: number): void {
    this.selected = i
    this.results = null
  }

  runTests(): void {
    this.attempts++
    const opt = this.options[this.selected]
    this.results = story.code.tests.map((t) => {
      const got = this.run(t.nums, t.n, opt)
      const label = `sum_first_n(${JSON.stringify(t.nums)}, ${t.n})`
      if (got === 'IndexError') return { label, pass: false, detail: 'IndexError: list index out of range' }
      return { label, pass: got === t.expect, detail: got === t.expect ? `= ${got}` : `expected ${t.expect}, got ${got}` }
    })
    this.solved = this.results.every((r) => r.pass)
  }
}
