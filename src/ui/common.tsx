import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { game } from '../game/state'
import { Icon } from './Icon'

export function useGameState() {
  return useSyncExternalStore(game.subscribe, () => game.get())
}

/** Runs `cb(dt)` every animation frame while `active`, and re-renders the caller. */
export function useTicker(cb: (dt: number) => void, active = true): void {
  const [, force] = useState(0)
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    if (!active) return
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      ref.current(dt)
      force((n) => (n + 1) % 1e9)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [active])
}

/** Number keys 1..9 and Escape for panels. */
export function useHotkeys(onNumber: ((n: number) => void) | null, onEscape?: () => void): void {
  const a = useRef(onNumber)
  const b = useRef(onEscape)
  a.current = onNumber
  b.current = onEscape
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key >= '1' && e.key <= '9') a.current?.(Number(e.key) - 1)
      else if (e.key === 'Escape') b.current?.()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
}

/** A task panel: protected focus, labelled for screen readers, compact on short screens. */
export function Modal(props: { title: string; meta?: string; onClose?: () => void; children: ReactNode; wide?: boolean }) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && !el.contains(document.activeElement)) el.focus()
  }, [])
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/65 p-1 sm:p-2">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`px-panel flex max-h-full w-full flex-col outline-none ${props.wide ? 'max-w-3xl' : 'max-w-xl'}`}
      >
        <header className="modal-head flex items-center gap-3 border-b-2 border-ink-dim px-3 py-2">
          <h2 id={titleId} className="t-title c-accent min-w-0 flex-1 break-words">
            {props.title}
          </h2>
          {props.meta && <span className="t-label c-dim tnum shrink-0">{props.meta}</span>}
          {props.onClose && (
            <button className="px-btn icon-btn shrink-0" onClick={props.onClose} aria-label="Close panel">
              <Icon name="close" size={20} />
            </button>
          )}
        </header>
        <div className="modal-body overflow-y-auto p-3">{props.children}</div>
      </div>
    </div>
  )
}

export function Meter(props: { label: string; value: number; max: number; color: string; danger?: boolean; right?: string }) {
  const pct = Math.max(0, Math.min(100, (props.value / props.max) * 100))
  const text = props.right ?? `${Math.round(props.value)}/${props.max}`
  return (
    <div className="w-full">
      <div className="t-label mb-1 flex justify-between gap-2" style={{ color: 'var(--ui-ink)' }}>
        <span>{props.label}</span>
        <span className="tnum">{text}</span>
      </div>
      <div
        className="h-4 border-2 border-ink bg-black"
        role="progressbar"
        aria-label={props.label}
        aria-valuemin={0}
        aria-valuemax={props.max}
        aria-valuenow={Math.round(props.value)}
        aria-valuetext={text}
      >
        <div className="h-full transition-[width] duration-100" style={{ width: `${pct}%`, background: props.danger ? '#e2462f' : props.color }} />
      </div>
    </div>
  )
}

/** Number chip used on every keyboard-selectable option. */
export function Key(props: { n: number }) {
  return (
    <span className="kbd-hint t-label inline-flex h-6 w-6 shrink-0 items-center justify-center border-2 border-ink-dim c-accent" aria-hidden="true">
      {props.n}
    </span>
  )
}
