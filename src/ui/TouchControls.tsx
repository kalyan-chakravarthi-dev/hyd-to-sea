import { useRef, useState } from 'react'
import type { Action, Input } from '../game/engine'
import { Icon, type IconName } from './Icon'

type Dir = 'left' | 'right' | null

function buzz() {
  if ('vibrate' in navigator) navigator.vibrate(6)
}

/** One slidable pad: the finger's x position picks left or right, so you can roll from one to the other. */
function DPad(props: { input: () => Input | undefined }) {
  const [dir, setDir] = useState<Dir>(null)
  const cur = useRef<Dir>(null)

  const apply = (next: Dir) => {
    if (cur.current === next) return
    const input = props.input()
    if (cur.current) input?.setVirtual(cur.current, false)
    if (next) input?.setVirtual(next, true)
    if (next) buzz()
    cur.current = next
    setDir(next)
  }
  const pick = (e: React.PointerEvent<HTMLDivElement>): Dir => {
    const r = e.currentTarget.getBoundingClientRect()
    return e.clientX < r.left + r.width / 2 ? 'left' : 'right'
  }

  return (
    <div
      className="tp-dpad"
      role="group"
      aria-label="Move"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        apply(pick(e))
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) apply(pick(e))
      }}
      onPointerUp={() => apply(null)}
      onPointerCancel={() => apply(null)}
      onLostPointerCapture={() => apply(null)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={`tp-btn ${dir === 'left' ? 'is-down' : ''}`} aria-label="Move left" role="img">
        <Icon name="left" size={36} />
      </div>
      <div className={`tp-btn ${dir === 'right' ? 'is-down' : ''}`} aria-label="Move right" role="img">
        <Icon name="right" size={36} />
      </div>
    </div>
  )
}

/** A button that holds an action while the finger is down. */
function Hold(props: { action: Action; input: () => Input | undefined; label: string; icon?: IconName; wide?: boolean }) {
  const [down, setDown] = useState(false)
  const set = (v: boolean) => {
    props.input()?.setVirtual(props.action, v)
    setDown(v)
    if (v) buzz()
  }
  return (
    <button
      type="button"
      className={`tp-btn ${down ? 'is-down' : ''} ${props.wide ? 'tp-wide' : ''}`}
      aria-label={props.label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        set(true)
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {props.icon && <Icon name={props.icon} size={28} />}
      <span className="t-btn">{props.label}</span>
    </button>
  )
}

export function TouchControls(props: { input: () => Input | undefined; onInventory: () => void; dimmed: boolean }) {
  return (
    <div className={`touch-pad ${props.dimmed ? 'is-dimmed' : ''}`} inert={props.dimmed}>
      <DPad input={props.input} />
      <div className="tp-actions">
        <Hold action="jump" input={props.input} label="Jump" icon="up" />
        <Hold action="interact" input={props.input} label="Use" />
        <Hold action="sprint" input={props.input} label="Run" />
        <button type="button" className="tp-btn" aria-label="Open inventory" onClick={props.onInventory}>
          <Icon name="bag" size={28} />
          <span className="t-btn">Bag</span>
        </button>
      </div>
    </div>
  )
}
