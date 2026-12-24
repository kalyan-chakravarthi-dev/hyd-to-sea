import { useEffect, useState } from 'react'
import { sfx } from '../game/audio'
import { VISA_SECONDS, VisaInterview } from '../game/minigames/VisaInterview'
import { game } from '../game/state'
import { Key, Meter, Modal, useHotkeys, useTicker } from './common'

export function Visa(props: { onDone: (passed: boolean) => void }) {
  const [v] = useState(() => new VisaInterview({ album: game.has('photo_album'), momBlessing: Boolean(game.flag('momBlessing')) }))
  useTicker((dt) => {
    v.tick(dt)
    if (!v.finished) sfx.heartbeat(dt, 60 + v.pulsePct * 0.8)
  }, !v.finished)
  useEffect(() => {
    if (!v.finished) return
    if (v.passed) sfx.start()
    else sfx.bad()
  }, [v.finished, v.passed])
  useHotkeys(v.finished ? null : (n) => n < 3 && v.answer(n))

  const close = () => {
    if (v.passed) {
      game.setFlag('visaApproved')
      game.addEnergy(5)
    } else {
      game.addDay(1)
      game.addEnergy(-10)
    }
    props.onDone(v.passed)
  }

  return (
    <Modal title="Visa interview" meta={v.finished ? undefined : `Question ${v.index + 1}/${v.questions.length}`}>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Meter label="Composure" value={v.pulsePct} max={100} color="#8fe3a6" danger={v.pulsePct > 70} right={`${Math.round(60 + v.pulsePct * 0.8)} bpm`} />
        <Meter label="Time" value={Math.max(0, v.timeLeft)} max={VISA_SECONDS} color="#f0b84a" danger={v.timeLeft < 3} right={`${Math.max(0, Math.ceil(v.timeLeft))}s`} />
      </div>
      {!v.finished ? (
        <>
          <p className="t-body">&ldquo;{v.current.q}&rdquo;</p>
          <p className="t-small c-dim mb-3 min-h-[1.2em] italic" role="status">
            {v.note}
          </p>
          <div className="flex flex-col gap-2">
            {v.current.answers.map((a, i) => (
              <button key={i} className="px-btn t-body" onClick={() => v.answer(i)}>
                <Key n={i + 1} />
                {a.t}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div role="status">
          <p className={`t-title mb-3 ${v.passed ? 'c-good' : 'c-bad'}`}>{v.passed ? 'Visa approved' : v.panicked ? 'You panicked' : 'Administrative processing'}</p>
          <p className="t-body mb-3">
            {v.passed
              ? '"Your visa is approved. Enjoy your studies." The flight to Seattle awaits.'
              : v.panicked
                ? 'Your pulse got the better of you. Take a breath and come back tomorrow (Day +1, -10 energy).'
                : '"We need more information. Come back tomorrow." (Day +1, -10 energy.)'}
          </p>
          <button className="px-btn primary t-btn" onClick={close} autoFocus>
            {v.passed ? 'To the airport' : 'Try again later'}
          </button>
        </div>
      )}
    </Modal>
  )
}
