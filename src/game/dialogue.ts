import story from '../data/story.json'
import { game, formatMoney } from './state'

export interface Effects {
  flag?: string
  energy?: number
  dsa?: number
  network?: number
  item?: string
  convert?: boolean
  day?: number
}
export interface Choice {
  text: string
  next: string
}
export interface DialogueNode {
  text: string
  choices?: Choice[]
  effects?: Effects
  then?: { open: string }
}
interface Npc {
  name: string
  first: string
  repeat: string
  flag?: string
  nodes: Record<string, DialogueNode>
}

const npcs = story.npcs as unknown as Record<string, Npc>

export function applyEffects(e: Effects | undefined): void {
  if (!e) return
  if (e.flag) game.setFlag(e.flag)
  if (e.energy) game.addEnergy(e.energy)
  if (e.dsa) game.addDsa(e.dsa)
  if (e.network) game.addNetwork(e.network)
  if (e.item) game.addItem(e.item)
  if (e.convert) {
    // missing clothes means an unplanned shopping trip
    if (!game.has('clothes') && game.get().currency === 'INR') game.setFlag('boughtClothes')
    game.convertToUsd()
    if (game.flag('boughtClothes')) game.spend(80)
  }
  if (e.day) game.addDay(e.day)
}

/**
 * Walks one NPC conversation. Effects are applied here (never in React render),
 * so StrictMode double-rendering can't apply them twice.
 */
export class DialogueRunner {
  readonly npcName: string
  node: DialogueNode
  ended = false
  openAfter: string | null = null
  private npc: Npc

  constructor(readonly npcId: string) {
    this.npc = npcs[npcId]
    this.npcName = this.npc.name
    const seen = this.npc.flag ? Boolean(game.flag(this.npc.flag)) : false
    this.node = this.npc.nodes[seen ? this.npc.repeat : this.npc.first]
    applyEffects(this.node.effects)
  }

  get text(): string {
    return this.node.text.replace('${usd}', formatMoney({ ...game.get(), currency: 'USD' }))
  }

  /** Pick a choice, or advance when the node has none. */
  advance(choice?: number): void {
    if (this.ended) return
    const n = this.node
    if (n.choices && choice !== undefined) {
      this.node = this.npc.nodes[n.choices[choice].next]
      applyEffects(this.node.effects)
      return
    }
    if (n.choices) return // must choose
    this.finish()
  }

  finish(): void {
    if (this.ended) return
    this.ended = true
    if (this.npc.flag) game.setFlag(this.npc.flag)
    this.openAfter = this.node.then?.open ?? null
  }
}
