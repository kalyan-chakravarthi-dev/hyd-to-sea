import { useEffect, useRef, useState } from 'react'
import { sfx } from '../game/audio'
import { game } from '../game/state'

interface StampDef {
  id: string
  lines: string[]
  ink: 'red' | 'blue'
  shape: 'rect' | 'oval' | 'square'
  rot: number
  earned: boolean
  pending: string
}

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function stampsFor(win: boolean): StampDef[] {
  const s = game.get()
  return [
    { id: 'visa', lines: ['Visa', 'Approved'], ink: 'red', shape: 'rect', rot: -8, earned: Boolean(s.flags.visaApproved), pending: 'Visa' },
    { id: 'landed', lines: ['Landed', 'Sea-Tac'], ink: 'blue', shape: 'oval', rot: -5, earned: Boolean(s.flags.landedSeaTac), pending: 'Arrival' },
    { id: 'meal', lines: ['First', 'Home-cooked', 'Meal'], ink: 'red', shape: 'rect', rot: 6, earned: Number(s.flags.cookCount ?? 0) >= 1, pending: 'First meal' },
    { id: 'offer', lines: ['Offer', 'Signed'], ink: 'blue', shape: 'square', rot: 7, earned: win, pending: 'Offer' },
  ]
}

/** Open passport. Earned stamps slam in one after another with a thud each. */
export function Passport(props: { win: boolean }) {
  const [stamps] = useState(() => stampsFor(props.win))
  const earned = stamps.filter((s) => s.earned).map((s) => s.id)
  const [revealed, setRevealed] = useState<string[]>(() => (reduced() ? earned : []))
  const [hit, setHit] = useState(false)
  const timers = useRef<number[]>([])

  useEffect(() => {
    if (reduced()) return
    const ts = timers.current
    earned.forEach((id, i) => {
      ts.push(
        window.setTimeout(() => {
          setRevealed((r) => [...r, id])
          sfx.stamp()
          setHit(true)
          ts.push(window.setTimeout(() => setHit(false), 160))
        }, 600 + i * 950),
      )
    })
    return () => ts.forEach((t) => window.clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const summary = stamps.map((s) => `${s.lines.join(' ')}: ${s.earned ? 'stamped' : 'not yet'}`).join('. ')
  const page = (list: StampDef[]) => (
    <div className="passport-page">
      {list.map((s) => {
        if (!s.earned) {
          return (
            <div key={s.id} className="stamp stamp-ghost t-small" style={{ ['--rot' as string]: `${s.rot}deg` }}>
              {s.pending}
            </div>
          )
        }
        const on = revealed.includes(s.id)
        return (
          <div
            key={s.id}
            className={`stamp stamp-${s.ink} stamp-${s.shape} t-body ${on ? 'is-in' : 'is-pending'}`}
            style={{ ['--rot' as string]: `${s.rot}deg` }}
          >
            {s.lines.map((l) => (
              <div key={l}>{l}</div>
            ))}
          </div>
        )
      })}
    </div>
  )

  return (
    <div role="group" aria-label={`Passport. ${summary}`} className={`passport ${hit ? 'passport-hit' : ''}`}>
      {page([stamps[0], stamps[1]])}
      <div className="passport-spine" aria-hidden="true" />
      {page([stamps[2], stamps[3]])}
    </div>
  )
}
