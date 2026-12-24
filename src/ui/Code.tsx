import { useState } from 'react'
import { sfx } from '../game/audio'
import { CodeDebugger } from '../game/minigames/CodeDebugger'
import { game } from '../game/state'
import { Key, Modal, useHotkeys } from './common'

export function Code(props: { onDone: () => void }) {
  const [d] = useState(() => new CodeDebugger())
  const [, force] = useState(0)
  const update = (fn: () => void) => {
    fn()
    force((n) => n + 1)
  }
  useHotkeys((n) => n < d.options.length && update(() => d.select(n)), props.onDone)

  const run = () => {
    update(() => d.runTests())
    if (d.solved) sfx.good()
    else sfx.bad()
  }
  const finish = () => {
    if (!d.solved) return
    sfx.start()
    game.setFlag('bugFixed')
    game.addDsa(2)
    game.addEnergy(-10)
    props.onDone()
  }

  return (
    <Modal title="Terminal" meta={d.attempts ? `Runs ${d.attempts}` : undefined} onClose={props.onDone} wide>
      <div className="grid gap-3 min-[560px]:grid-cols-2">
        <section aria-label="Editor" className="border-2 border-ink p-2" style={{ background: '#0b1118' }}>
          <div className="t-label mb-2" style={{ color: '#7fd0ff' }}>
            {d.file}
          </div>
          <pre className="overflow-x-auto text-[20px] leading-[1.2] min-[560px]:text-[21px]">
            {d.codeLines().map((l, i) => (
              <div key={i} className="whitespace-pre" style={i === d.bugLine ? { background: 'var(--ui-panel2)', color: 'var(--ui-accent)' } : undefined}>
                <span className="mr-3 inline-block w-4 text-right" style={{ color: '#8f9fb0' }}>
                  {i + 1}
                </span>
                {l}
              </div>
            ))}
          </pre>
          <p className="t-small c-dim mt-2">The sum skips the first element. Pick the right loop.</p>
          <div className="mt-2 flex flex-col gap-2" role="radiogroup" aria-label="Loop options">
            {d.options.map((o, i) => (
              <button key={i} role="radio" aria-checked={d.selected === i} className={`px-btn t-small ${d.selected === i ? 'is-on' : ''}`} onClick={() => update(() => d.select(i))}>
                <Key n={i + 1} />
                {o.text}
              </button>
            ))}
          </div>
        </section>
        <section aria-label="Terminal output" className="flex flex-col border-2 border-ink p-2" style={{ background: '#000' }}>
          <div className="min-h-[7rem] flex-1 text-[20px] leading-[1.2]" aria-live="polite">
            <div className="c-good">$ python -m pytest {d.file}</div>
            {d.results ? (
              d.results.map((r, i) => (
                <div key={i} className={r.pass ? 'c-good' : 'c-bad'}>
                  {r.pass ? 'PASS' : 'FAIL'} {r.label} {r.detail}
                </div>
              ))
            ) : (
              <div style={{ color: '#8f9fb0' }}>(run the tests to see the result)</div>
            )}
            {d.results && <div className={`mt-1 ${d.solved ? 'c-good' : 'c-bad'}`}>{d.solved ? 'All tests passed.' : 'Some tests failed. Check the loop bounds.'}</div>}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="px-btn t-btn" onClick={run}>
              Run tests
            </button>
            <button className="px-btn primary t-btn" disabled={!d.solved} onClick={finish}>
              Ship it
            </button>
          </div>
        </section>
      </div>
    </Modal>
  )
}
