import { useEffect, useRef } from 'react'
import { ENDINGS } from '../game/endings'
import { formatMoney } from '../game/state'
import { Icon } from './Icon'
import { useGameState } from './common'
import { Passport } from './Passport'
import { useVersion } from './VersionToggle'

export function Ending(props: { win: boolean; newlyUnlocked: string[]; onRetry: () => void; onRestart: () => void }) {
  const s = useGameState()
  const v2 = useVersion() === 2
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <div className="absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/80 p-2 sm:items-center">
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="ending-title" className="px-panel w-full max-w-xl p-4 outline-none">
        <h1 id="ending-title" className={`t-display mb-3 text-center ${props.win ? 'c-good' : 'c-bad'}`}>
          {props.win ? 'Offer signed' : 'Not this time'}
        </h1>
        <p className="t-body mb-3 text-center">
          {props.win
            ? 'From Hyderabad to Bellevue. The pressure cooker, the long flight, the rain, and the whiteboard. You made it.'
            : 'The interview did not go your way, but every engineer fails a round or two. Regroup and go again.'}
        </p>
        {v2 && (
          <div className="mb-4">
            <Passport win={props.win} />
          </div>
        )}
        <ul className="t-body c-dim mb-4 flex flex-wrap justify-center gap-x-5 gap-y-1">
          <li className="tnum">Day {s.day}</li>
          <li className="tnum flex items-center gap-1.5">
            <Icon name="coin" size={20} className="c-accent" />
            {formatMoney(s)}
          </li>
          <li className="tnum flex items-center gap-1.5">
            <Icon name="terminal" size={20} className="c-accent" />
            DSA {s.dsa}
          </li>
          <li className="tnum flex items-center gap-1.5">
            <Icon name="people" size={20} className="c-accent" />
            Network {s.network}
          </li>
        </ul>
        <h2 className="t-label c-accent mb-2">
          Endings {s.endings.length}/{ENDINGS.length}
        </h2>
        <ul className="mb-4 grid gap-2 min-[520px]:grid-cols-2">
          {ENDINGS.map((e) => {
            const got = s.endings.includes(e.id)
            const fresh = (props.newlyUnlocked ?? []).includes(e.id)
            return (
              <li key={e.id} className={`flex gap-2 border-2 p-2 ${got ? 'border-ink' : 'border-ink-dim'}`}>
                {!got && <Icon name="lock" size={20} className="c-dim mt-0.5" />}
                <div className={got ? '' : 'c-dim'}>
                  <div className="t-label mb-1">
                    {got ? e.name : 'Locked'}
                    {fresh && <span className="c-good ml-2">New</span>}
                  </div>
                  <div className="t-small c-dim">{got ? e.desc : 'Keep playing to find it.'}</div>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap justify-center gap-3">
          {!props.win && (
            <button className="px-btn primary t-btn" onClick={props.onRetry}>
              Retry interview
            </button>
          )}
          <button className={`px-btn t-btn ${props.win ? 'primary' : ''}`} onClick={props.onRestart} autoFocus={props.win}>
            {props.win ? 'Play again' : 'Start over'}
          </button>
        </div>
      </div>
    </div>
  )
}
