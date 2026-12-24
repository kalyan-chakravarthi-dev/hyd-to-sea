import story from '../../data/story.json'

export const BAG_LIMIT = 23
export type Bag = 'none' | 'A' | 'B'

export interface PackItem {
  id: string
  name: string
  desc: string
  weight: number
  required: boolean
  perk: string
}

const itemDefs = story.items as Record<string, { name: string; desc: string }>

export const PACK_ITEMS: PackItem[] = story.packItems.map((p) => ({
  id: p.id,
  name: itemDefs[p.id].name,
  desc: itemDefs[p.id].desc,
  weight: p.weight,
  required: 'required' in p ? Boolean(p.required) : false,
  perk: p.perk,
}))

/** 23kg x 2 weight-balance puzzle. Pure logic: the UI calls cycle() and finish(). */
export class SuitcasePacker {
  placement: Record<string, Bag> = {}

  constructor() {
    for (const i of PACK_ITEMS) this.placement[i.id] = 'none'
  }

  weight(bag: 'A' | 'B'): number {
    return Math.round(PACK_ITEMS.filter((i) => this.placement[i.id] === bag).reduce((s, i) => s + i.weight, 0) * 10) / 10
  }

  /** none -> A -> B -> none */
  cycle(id: string): void {
    const next: Record<Bag, Bag> = { none: 'A', A: 'B', B: 'none' }
    this.placement[id] = next[this.placement[id]]
  }

  /** Put an item in a specific bag (or take it out). */
  place(id: string, bag: Bag): void {
    this.placement[id] = bag
  }

  overweight(bag: 'A' | 'B'): boolean {
    return this.weight(bag) > BAG_LIMIT
  }

  balanced(): boolean {
    return Math.abs(this.weight('A') - this.weight('B')) <= 4
  }

  missingRequired(): PackItem[] {
    return PACK_ITEMS.filter((i) => i.required && this.placement[i.id] === 'none')
  }

  /** null when the bags can be closed, else a reason. */
  problem(): string | null {
    if (this.overweight('A')) return `Bag A is ${(this.weight('A') - BAG_LIMIT).toFixed(1)}kg over the ${BAG_LIMIT}kg limit.`
    if (this.overweight('B')) return `Bag B is ${(this.weight('B') - BAG_LIMIT).toFixed(1)}kg over the ${BAG_LIMIT}kg limit.`
    const m = this.missingRequired()
    if (m.length) return `You still need: ${m.map((i) => i.name).join(', ')}.`
    return null
  }

  packedIds(): string[] {
    return PACK_ITEMS.filter((i) => this.placement[i.id] !== 'none').map((i) => i.id)
  }
}
