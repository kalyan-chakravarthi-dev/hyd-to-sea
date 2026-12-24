import { useState } from 'react'
import { sfx } from '../game/audio'
import { Flashcards, STUDY_ENERGY } from '../game/minigames/Flashcards'
import { game } from '../game/state'
import { Key, Modal, useHotkeys } from './common'

export function Study(props: { onDone: () => void }) {
  const [f] = useState(() => new Flashcards())
  const [text, setText] = useState('')
  const [fb, setFb] = useState<{ ok: boolean; msg: string } | null>(null)
  const [, force] = useState(0)

  const after = (ok: boolean) => {
    if (ok) sfx.good()
    else sfx.bad()
    setFb({ ok, msg: ok ? 'Correct!' : 'Not quite.' })
    setText('')
    force((n) => n + 1)
  }
  useHotkeys(f.done || f.current?.type === 'type' ? null : (n) => f.current.options?.[n] !== undefined && after(f.answerChoice(n)), props.onDone)

  const hasNotes = game.has('leetcode_notes')
  const finish = () => {
    game.addDsa(f.reward(hasNotes))
    game.addEnergy(-STUDY_ENERGY)
    props.onDone()
  }

  return (
    <Modal title="Study desk" meta={f.done ? 'Done' : `Card ${f.index + 1}/${f.cards.length}`} onClose={props.onDone}>
      {!f.done ? (
        <>
          <p className="t-body mb-3">{f.current.q}</p>
          {f.current.type === 'choice' ? (
            <div className="flex flex-col gap-2">
              {f.current.options!.map((o, i) => (
                <button key={i} className="px-btn t-body" onClick={() => after(f.answerChoice(i))}>
                  <Key n={i + 1} />
                  {o}
                </button>
              ))}
            </div>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (text.trim()) after(f.answerText(text))
              }}
            >
              <input
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type your answer"
                aria-label="Your answer"
                autoComplete="off"
                autoCapitalize="off"
                className="t-body bg-surface min-h-[44px] flex-1 border-2 border-ink px-2 outline-none focus:border-[var(--ui-accent)]"
              />
              <button className="px-btn t-btn" type="submit">
                Answer
              </button>
            </form>
          )}
          <div className={`t-body mt-2 min-h-[1.2em] ${fb?.ok ? 'c-good' : 'c-bad'}`} role="status">
            {fb?.msg}
          </div>
        </>
      ) : (
        <div>
          <p className="t-body mb-1">
            {f.correct} of {f.cards.length} correct.
          </p>
          <p className="t-body c-dim mb-3">
            DSA +{f.reward(hasNotes)} for {STUDY_ENERGY} energy{hasNotes ? ' (LeetCode Notes doubled it)' : ''}.
          </p>
          <button className="px-btn primary t-btn" onClick={finish} autoFocus>
            Done
          </button>
        </div>
      )}
    </Modal>
  )
}
