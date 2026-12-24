import { CHAPTER_NAMES, MAX_ENERGY, formatMoney } from '../game/state'
import { useGameState } from './common'
import { Icon, type IconName } from './Icon'
import { VersionButton } from './VersionToggle'

function Stat(props: { icon: IconName; label: string; value: string; short?: string; tone?: 'bad' }) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={`${props.label}: ${props.value}`} title={props.label}>
      <Icon name={props.icon} size={20} className={props.tone === 'bad' ? 'c-bad' : 'c-accent'} />
      <span className={`t-body tnum ${props.tone === 'bad' ? 'c-bad' : ''}`}>{props.value}</span>
      {props.short && <span className="t-label c-dim hidden min-[760px]:inline">{props.short}</span>}
    </div>
  )
}

/** Sound + inventory. Lives in the HUD on wider screens, floats over the game on phones. */
export function HudControls(props: { onInventory: () => void; muted: boolean; onToggleMute: () => void; bag?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <VersionButton />
      <button className="px-btn icon-btn" onClick={props.onToggleMute} aria-pressed={props.muted} aria-label={props.muted ? 'Sound off. Turn on' : 'Sound on. Turn off'} title="Sound (M)">
        <Icon name={props.muted ? 'mute' : 'sound'} size={22} />
      </button>
      {props.bag !== false && (
        <button className="px-btn icon-btn" onClick={props.onInventory} aria-label="Open inventory" title="Inventory (I)">
          <Icon name="bag" size={22} />
        </button>
      )}
    </div>
  )
}

export function Hud(props: { onInventory: () => void; muted: boolean; onToggleMute: () => void; bag?: boolean }) {
  const s = useGameState()
  const low = s.energy < 25
  return (
    <header className="bg-surface z-10 flex items-center gap-x-3 border-b-4 border-ink px-3 py-1.5 sm:gap-x-5">
      <Stat icon="coin" label={s.currency === 'INR' ? 'Rupees' : 'Dollars'} value={formatMoney(s)} />
      <div className="flex items-center gap-1.5" role="group" aria-label={`Energy: ${Math.floor(s.energy)} of ${MAX_ENERGY}`} title="Energy">
        <Icon name="bolt" size={20} className={low ? 'c-bad' : 'c-accent'} />
        <div className="h-3.5 w-10 border-2 border-ink bg-black sm:w-24" aria-hidden="true">
          <div className="h-full" style={{ width: `${(s.energy / MAX_ENERGY) * 100}%`, background: low ? '#e2462f' : '#f0b84a' }} />
        </div>
        <span className={`t-body tnum ${low ? 'c-bad' : ''}`}>{Math.floor(s.energy)}</span>
      </div>
      <Stat icon="terminal" label="DSA skill" value={String(s.dsa)} short="DSA" />
      <Stat icon="people" label="Network" value={String(s.network)} short="Network" />
      <div className="ml-auto flex items-center gap-4">
        <span className="t-label c-dim tnum hidden min-[480px]:inline">Day {s.day}</span>
        <span className="t-label c-dim hidden lg:inline">{CHAPTER_NAMES[s.chapter]}</span>
        <div className="hidden sm:block">
          <HudControls {...props} />
        </div>
      </div>
    </header>
  )
}
