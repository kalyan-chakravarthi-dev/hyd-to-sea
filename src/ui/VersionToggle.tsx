import { useSyncExternalStore } from 'react'
import { VERSION_NAMES, getVersion, setVersion, subscribe, type GameVersion } from '../game/version'
import { sfx } from '../game/audio'
import { Icon } from './Icon'

export function useVersion(): GameVersion {
  return useSyncExternalStore(subscribe, getVersion)
}

/** Compact HUD button: lit when Enhanced is on. */
export function VersionButton() {
  const v = useVersion()
  const on = v === 2
  return (
    <button
      className={`px-btn icon-btn ${on ? 'is-on' : ''}`}
      onClick={() => setVersion(on ? 1 : 2)}
      aria-pressed={on}
      aria-label={on ? 'Enhanced mode on. Switch to Classic' : 'Classic mode. Switch to Enhanced'}
      title={`${VERSION_NAMES[v]} (V)`}
    >
      <Icon name="sparkle" size={22} />
    </button>
  )
}

/** Title screen: both options spelled out. */
export function VersionSwitch() {
  const v = useVersion()
  const pick = (n: GameVersion) => {
    if (n !== v) sfx.good()
    setVersion(n)
  }
  return (
    <div role="group" aria-label="Game version" className="flex">
      {([1, 2] as const).map((n) => (
        <button key={n} className={`px-btn t-btn justify-center ${v === n ? 'is-on' : ''}`} aria-pressed={v === n} onClick={() => pick(n)}>
          {VERSION_NAMES[n]}
        </button>
      ))}
    </div>
  )
}
