import { useEffect, useRef, useState } from 'react'
import { sfx } from '../game/audio'
import { BOSS_ROUNDS, BossInterview } from '../game/minigames/BossInterview'
import { game } from '../game/state'
import { Icon } from './Icon'
import { Key, Meter, Modal, useHotkeys, useTicker } from './common'

export function Boss(props: { onDone: (won: boolean) => void }) {
  const [b] = useState(() => {
    const s = game.get()
    return new BossInterview({ dsa: s.dsa, network: s.network, energy: s.energy, hasNotes: game.has('leetcode_notes') })
  })
  useTicker((dt) => b.tick(dt), !b.finished)
  const prev = useRef({ correct: b.correct, lives: b.lives })
  useEffect(() => {
    if (b.correct > prev.current.correct) sfx.good()
    if (b.lives < prev.current.lives) sfx.bad()
    prev.current = { correct: b.correct, lives: b.lives }
  }, [b.correct, b.lives])
  useHotkeys(b.finished ? null : (n) => n < 4 && b.answer(n))

  return (
    <Modal title="Interview" meta={b.finished ? undefined : `Round ${b.index + 1}/${BOSS_ROUNDS}`} wide>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Meter label={b.finished ? 'Progress' : b.current.tag} value={b.index} max={BOSS_ROUNDS} color="#7fd0ff" right={`${b.correct} correct`} />
        <Meter label="Time" value={Math.max(0, b.timeLeft)} max={b.seconds} color="#f0b84a" danger={b.timeLeft < 4} right={`${Math.max(0, Math.ceil(b.timeLeft))}s`} />
      </div>
      <div className="mb-3 flex items-center gap-2" role="img" aria-label={`${Math.max(0, b.lives)} of ${b.maxLives} lives left`}>
        <span className="t-label c-dim mr-1">Lives</span>
        {Array.from({ length: b.maxLives }, (_, i) => (
          <Icon key={i} name="heart" size={22} className={i < b.lives ? 'c-bad' : 'c-dim opacity-40'} />
        ))}
        {b.maxLives > 2 && <span className="t-small c-good ml-2">Referral: +1 life</span>}
      </div>
      {!b.finished ? (
        <>
          <p className="t-body mb-3">{b.current.q}</p>
          <div className="flex flex-col gap-2">
            {b.current.options.map((o, i) => (
              <button key={i} className="px-btn t-body" disabled={b.removed.has(i)} onClick={() => b.answer(i)}>
                <Key n={i + 1} />
                {o}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button className="px-btn t-btn" disabled={b.hints <= 0} onClick={() => b.useHint()}>
              50:50 hint ({b.hints})
            </button>
            {b.lastCorrect !== null && (
              <span className={`t-body ${b.lastCorrect ? 'c-good' : 'c-bad'}`} role="status">
                {b.lastCorrect ? 'Nice answer.' : 'That cost you a life.'}
              </span>
            )}
          </div>
        </>
      ) : (
        <div role="status">
          <p className={`t-title mb-3 ${b.passed ? 'c-good' : 'c-bad'}`}>{b.passed ? 'Interview complete' : 'Out of lives'}</p>
          <p className="t-body mb-3">
            {b.correct} of {BOSS_ROUNDS} answered correctly.
          </p>
          <button className="px-btn primary t-btn" onClick={() => props.onDone(b.passed)} autoFocus>
            {b.passed ? 'See the result' : 'Continue'}
          </button>
        </div>
      )}
    </Modal>
  )
}
