import story from '../data/story.json'
import { Icon } from './Icon'
import { Modal, useGameState, useHotkeys } from './common'

const defs = story.items as Record<string, { name: string; desc: string }>
const CORE = ['passport', 'i20', 'spice_box', 'pressure_cooker', 'winter_jacket', 'orca_card', 'leetcode_notes']

export function Inventory(props: { onClose: () => void }) {
  const s = useGameState()
  useHotkeys(null, props.onClose)
  const ids = [...CORE, ...Object.keys(defs).filter((k) => !CORE.includes(k))]
  const have = ids.filter((id) => s.inventory.includes(id)).length
  return (
    <Modal title="Inventory" meta={`${have}/${ids.length}`} onClose={props.onClose}>
      <ul className="grid grid-cols-1 gap-2 min-[520px]:grid-cols-2">
        {ids.map((id) => {
          const owned = s.inventory.includes(id)
          return (
            <li key={id} className={`flex gap-2 border-2 p-2 ${owned ? 'border-ink bg-surface-2' : 'border-ink-dim'}`}>
              {!owned && <Icon name="lock" size={20} className="c-dim mt-0.5" />}
              <div className={owned ? '' : 'c-dim'}>
                <div className="t-label c-accent mb-1">{owned ? defs[id].name : 'Not found yet'}</div>
                <div className="t-small">{owned ? defs[id].desc : 'Keep exploring.'}</div>
              </div>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
