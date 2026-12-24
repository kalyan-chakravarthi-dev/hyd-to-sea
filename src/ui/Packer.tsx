import { useState } from 'react'
import { sfx } from '../game/audio'
import { BAG_LIMIT, PACK_ITEMS, SuitcasePacker, type Bag } from '../game/minigames/SuitcasePacker'
import { game } from '../game/state'
import { Meter, Modal, useHotkeys } from './common'

export function Packer(props: { onDone: () => void }) {
  const [p] = useState(() => new SuitcasePacker())
  const [, force] = useState(0)
  const set = (id: string, bag: Bag) => {
    p.place(id, bag)
    force((n) => n + 1)
  }
  const problem = p.problem()
  useHotkeys(null, props.onDone)

  const finish = () => {
    if (p.problem()) return
    const packed = p.packedIds()
    sfx.zip()
    game.setInventory(packed)
    game.setFlag('packed')
    if (packed.includes('textbooks')) game.addDsa(2)
    if (p.balanced()) {
      game.setFlag('balancedBags')
      game.addEnergy(10)
    }
    props.onDone()
  }

  return (
    <Modal title="Pack 23kg x 2" onClose={props.onDone} wide>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Meter label="Bag A" value={p.weight('A')} max={BAG_LIMIT} color="#e8663a" danger={p.overweight('A')} right={`${p.weight('A')}/${BAG_LIMIT}kg`} />
        <Meter label="Bag B" value={p.weight('B')} max={BAG_LIMIT} color="#4aa3e0" danger={p.overweight('B')} right={`${p.weight('B')}/${BAG_LIMIT}kg`} />
      </div>
      <ul className="grid grid-cols-1 gap-2 min-[520px]:grid-cols-2">
        {PACK_ITEMS.map((it) => {
          const at = p.placement[it.id]
          return (
            <li key={it.id} className={`border-2 p-2 ${at === 'none' ? 'border-ink-dim' : 'border-ink bg-surface-2'}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="t-label c-accent">{it.name}</span>
                <span className="t-body tnum">{it.weight}kg</span>
              </div>
              <div className="t-small c-dim mb-2">{it.perk}</div>
              <div className="flex gap-1.5" role="group" aria-label={`Place ${it.name}`}>
                {(['none', 'A', 'B'] as Bag[]).map((b) => (
                  <button key={b} className={`px-btn t-btn flex-1 justify-center ${at === b ? (b === 'none' ? 'is-quiet' : 'is-on') : ''}`} onClick={() => set(it.id, b)} aria-pressed={at === b}>
                    {b === 'none' ? 'Out' : `Bag ${b}`}
                  </button>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button className="px-btn primary t-btn" disabled={Boolean(problem)} onClick={finish}>
          Close suitcases
        </button>
        <span className={`t-body ${problem ? 'c-bad' : 'c-good'}`} role="status">
          {problem ?? (p.balanced() ? 'Balanced and ready. Easy to carry!' : 'Ready. Balanced bags give +10 energy.')}
        </span>
      </div>
    </Modal>
  )
}
