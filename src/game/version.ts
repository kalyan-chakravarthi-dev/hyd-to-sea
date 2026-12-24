/**
 * Classic (v1) vs Enhanced (v2) switch. Same save, same scenes: every v2 effect
 * sits behind isV2(), so flipping at runtime takes effect on the next frame.
 * Order of precedence: ?v=1|2 (also persisted) > localStorage > default (2).
 */
export type GameVersion = 1 | 2

const KEY = 'hydsea.version'
const listeners = new Set<() => void>()

function read(): GameVersion {
  try {
    const q = new URLSearchParams(window.location.search).get('v')
    if (q === '1' || q === '2') {
      localStorage.setItem(KEY, q)
      return Number(q) as GameVersion
    }
    const s = localStorage.getItem(KEY)
    if (s === '1' || s === '2') return Number(s) as GameVersion
  } catch {
    /* storage blocked: fall through to default */
  }
  return 2
}

let current: GameVersion = read()

export const isV2 = (): boolean => current === 2
export const getVersion = (): GameVersion => current

export function setVersion(v: GameVersion): void {
  if (v === current) return
  current = v
  try {
    localStorage.setItem(KEY, String(v))
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

export const toggleVersion = (): GameVersion => {
  setVersion(current === 2 ? 1 : 2)
  return current
}

export function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const VERSION_NAMES: Record<GameVersion, string> = { 1: 'Classic', 2: 'Enhanced' }
