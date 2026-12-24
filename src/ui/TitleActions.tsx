import type { Input } from '../game/engine'
import { game } from '../game/state'

/** Tap targets for the title screen on touch devices (keyboard players use E / N). */
export function TitleActions(props: { input: () => Input | undefined }) {
  const press = (a: 'interact' | 'newgame') => {
    const input = props.input()
    if (!input) return
    input.setVirtual(a, true)
    window.setTimeout(() => input.setVirtual(a, false), 90)
  }
  const saved = game.hasSave()
  return (
    <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-3 px-3">
      <button className="px-btn primary t-btn justify-center" onClick={() => press('interact')}>
        {saved ? 'Continue' : 'Start'}
      </button>
      {saved && (
        <button className="px-btn t-btn justify-center" onClick={() => press('newgame')}>
          New game
        </button>
      )}
    </div>
  )
}
