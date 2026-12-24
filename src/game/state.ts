/**
 * Game state: a tiny observable store persisted to localStorage.
 * Scenes and minigames read/write it; React subscribes via useGameState.
 */
import story from '../data/story.json'
import { sfx } from './audio'

const KEY = 'hydsea.save.v1'
const VERSION = 1
export const MAX_ENERGY = 100

export type ChapterId = 'act1' | 'act2' | 'act3'
export const CHAPTER_NAMES: Record<ChapterId, string> = {
  act1: 'Act 1 - Hyderabad',
  act2: 'Act 2 - Flight & Sea-Tac',
  act3: 'Act 3 - Bellevue',
}

export interface GameState {
  version: number
  scene: string
  chapter: ChapterId
  currency: 'INR' | 'USD'
  inr: number
  usd: number
  energy: number
  dsa: number
  network: number
  day: number
  inventory: string[]
  flags: Record<string, boolean | number>
  endings: string[]
}

type Listener = () => void

function fresh(): GameState {
  return {
    version: VERSION,
    scene: 'india',
    chapter: 'act1',
    currency: 'INR',
    inr: story.start.inr,
    usd: 0,
    energy: story.start.energy,
    dsa: 0,
    network: 0,
    day: 1,
    inventory: ['passport', 'i20'],
    flags: {},
    endings: [],
  }
}

function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Partial<GameState>
    if (s.version !== VERSION || typeof s.energy !== 'number' || !Array.isArray(s.inventory)) return null
    return { ...fresh(), ...s, flags: { ...(s.flags ?? {}) }, endings: [...(s.endings ?? [])] }
  } catch {
    return null
  }
}

class Store {
  private state: GameState
  private listeners = new Set<Listener>()
  private saveTimer = 0
  /** endings persist even across "new game" */
  private persistentEndings: string[]

  constructor() {
    const saved = load()
    this.state = saved ?? fresh()
    this.persistentEndings = [...this.state.endings]
  }

  // ---- core
  get(): GameState {
    return this.state
  }

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l)
    return () => this.listeners.delete(l)
  }

  /** Immutable update so React notices; saves are debounced. */
  private set(patch: Partial<GameState>): void {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((l) => l())
    this.queueSave()
  }

  private queueSave(): void {
    window.clearTimeout(this.saveTimer)
    this.saveTimer = window.setTimeout(() => this.saveNow(), 400)
  }

  saveNow(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state))
    } catch {
      /* storage full or blocked: play on without saving */
    }
  }

  hasSave(): boolean {
    return load() !== null
  }

  newGame(): void {
    const endings = [...this.persistentEndings]
    this.state = { ...fresh(), endings }
    this.listeners.forEach((l) => l())
    this.saveNow()
  }

  // ---- queries
  has(item: string): boolean {
    return this.state.inventory.includes(item)
  }
  flag(name: string): boolean | number {
    return this.state.flags[name] ?? false
  }
  money(): number {
    return this.state.currency === 'INR' ? this.state.inr : this.state.usd
  }
  canAfford(amount: number): boolean {
    return this.money() >= amount - 1e-9
  }

  // ---- actions
  setScene(scene: string): void {
    const chapter: ChapterId = scene === 'india' ? 'act1' : scene === 'airport' ? 'act2' : scene === 'title' ? this.state.chapter : 'act3'
    this.set({ scene: scene === 'title' ? this.state.scene : scene, chapter })
  }

  addItem(id: string): void {
    if (!this.has(id)) {
      this.set({ inventory: [...this.state.inventory, id] })
      sfx.pickup()
    }
  }

  setInventory(ids: string[]): void {
    this.set({ inventory: Array.from(new Set(['passport', 'i20', ...this.state.inventory.filter((i) => i === 'orca_card'), ...ids])) })
  }

  addEnergy(delta: number): void {
    const energy = Math.max(0, Math.min(MAX_ENERGY, this.state.energy + delta))
    if (energy !== this.state.energy) this.set({ energy })
  }

  addDsa(n: number): void {
    this.set({ dsa: Math.max(0, this.state.dsa + n) })
  }

  addNetwork(n: number): void {
    this.set({ network: Math.max(0, this.state.network + n) })
  }

  addDay(n = 1): void {
    this.set({ day: this.state.day + n })
  }

  setFlag(name: string, value: boolean | number = true): void {
    this.set({ flags: { ...this.state.flags, [name]: value } })
  }

  incFlag(name: string, by = 1): number {
    const v = (typeof this.state.flags[name] === 'number' ? (this.state.flags[name] as number) : 0) + by
    this.setFlag(name, v)
    return v
  }

  /** Spend in the current currency. Returns false (and changes nothing) if you can't afford it. */
  spend(amount: number): boolean {
    if (!this.canAfford(amount)) {
      sfx.error()
      return false
    }
    sfx.coin()
    if (this.state.currency === 'INR') this.set({ inr: Math.round(this.state.inr - amount) })
    else this.set({ usd: Math.round((this.state.usd - amount) * 100) / 100 })
    return true
  }

  /** Converts remaining rupees to dollars (3% fee), switching the HUD currency. */
  convertToUsd(): number {
    if (this.state.currency === 'USD') return this.state.usd
    const usd = Math.floor((this.state.inr / story.rate) * 0.97 * 100) / 100
    this.set({ currency: 'USD', usd, inr: 0 })
    sfx.cash()
    return usd
  }

  sleep(extra = 0): void {
    this.set({ energy: MAX_ENERGY, day: this.state.day + 1 })
    sfx.sleep()
    if (extra) this.addEnergy(extra)
  }

  unlockEnding(id: string): boolean {
    if (this.state.endings.includes(id)) return false
    this.persistentEndings = [...this.persistentEndings, id]
    this.set({ endings: [...this.state.endings, id] })
    this.saveNow()
    return true
  }
}

export const game = new Store()

export function formatMoney(s: Pick<GameState, 'currency' | 'inr' | 'usd'>): string {
  return s.currency === 'INR' ? `₹${s.inr.toLocaleString('en-IN')}` : `$${s.usd.toFixed(2)}`
}
