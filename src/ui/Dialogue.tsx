import { useEffect, useRef, useState } from 'react'
import { sfx } from '../game/audio'
import type { DialogueRunner } from '../game/dialogue'
import { Icon } from './Icon'
import { Key, useHotkeys } from './common'
import { isV2 } from '../game/version'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export function Dialogue(props: { runner: DialogueRunner; onDone: (openAfter: string | null) => void }) {
  const { runner } = props
  const [, force] = useState(0)
  const [shown, setShown] = useState(0)
  const shownRef = useRef(0)
  const text = runner.text
  // each speaker gets a stable voice pitch
  const pitch = 0.75 + ([...runner.npcName].reduce((a, c) => a + c.charCodeAt(0), 0) % 8) / 10

  // typewriter (instant when the player prefers reduced motion)
  useEffect(() => {
    if (reduced()) {
      shownRef.current = text.length
      setShown(text.length)
      return
    }
    shownRef.current = 0
    setShown(0)
    const id = window.setInterval(() => {
      if (shownRef.current >= text.length) return
      shownRef.current++
      setShown(shownRef.current)
      if (shownRef.current % 2 === 0 && text[shownRef.current - 1] !== ' ') (isV2() ? sfx.blipRole(runner.npcId, pitch) : sfx.blip(pitch))
    }, 24)
    return () => window.clearInterval(id)
  }, [text, pitch])

  const typing = shown < text.length
  const choices = runner.node.choices
  const skip = () => {
    shownRef.current = text.length
    setShown(text.length)
  }

  const go = (choice?: number) => {
    if (typing) return skip()
    runner.advance(choice)
    if (runner.ended) props.onDone(runner.openAfter)
    else force((n) => n + 1)
  }

  useHotkeys(
    (n) => {
      if (typing) return skip()
      if (choices?.[n]) go(n)
    },
    () => {
      runner.finish()
      props.onDone(null)
    },
  )
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
        e.preventDefault()
        if (typing) skip()
        else if (!choices) go()
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 p-1 pt-5 sm:p-2 sm:pt-5" role="dialog" aria-label={`Conversation with ${runner.npcName}`}>
      <div className="px-panel relative mx-auto w-full max-w-3xl px-3 pb-3 pt-4">
        <div className="t-label absolute -top-3 left-3 border-2 px-2 py-1" style={{ background: 'var(--ui-accent)', color: 'var(--ui-bg)', borderColor: 'var(--ui-accent)' }}>
          {runner.npcName}
        </div>
        <p className="sr-only" aria-live="polite">
          {text}
        </p>
        <p className="t-body min-h-[3.4em]" aria-hidden="true">
          {text.slice(0, shown)}
        </p>
        <div className="mt-2 flex flex-col gap-2">
          {!typing &&
            choices?.map((c, i) => (
              <button key={i} className="px-btn t-body" onClick={() => go(i)} autoFocus={i === 0}>
                <Key n={i + 1} />
                {c.text}
              </button>
            ))}
          {!typing && !choices && (
            <button className="px-btn t-btn self-end" onClick={() => go()} autoFocus>
              Continue
              <span className="kbd-hint c-accent">[E]</span>
              <Icon name="next" size={16} className="blink" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
