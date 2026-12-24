/**
 * Procedural pixel art: palettes per act and prop/character drawing helpers.
 * Every helper takes SCREEN coordinates (world x minus camera) and uses only fillRect,
 * so output stays on the pixel grid. No images, no fillText.
 */
import { VIEW_H, VIEW_W } from './engine'
import { isV2 } from './version'
import { drawPersonHD } from './art4'

export type Ctx = CanvasRenderingContext2D

/** World y of the walkable floor line. */
export const FLOOR = 148

// ---------------------------------------------------------------- colour

export function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  const k = Math.max(0, Math.min(1, t))
  const c = (x: number, y: number) => Math.round(x + (y - x) * k)
  const h = (n: number) => n.toString(16).padStart(2, '0')
  return `#${h(c(ar, br))}${h(c(ag, bg))}${h(c(ab, bb))}`
}

export interface Palette {
  skyTop: string
  skyBot: string
  far: string
  mid: string
  near: string
  ground: string
  groundLine: string
  wall: string
  wallDark: string
  accent: string
  accent2: string
  ink: string
  light: string
}

export const PAL: Record<'india' | 'airport' | 'ocean' | 'usa', Palette> = {
  // Act 1: warm saffron / amber
  india: {
    skyTop: '#f2a93b', skyBot: '#fbd98a', far: '#d9822b', mid: '#b8601f', near: '#8a4118',
    ground: '#7a3b17', groundLine: '#a65a26', wall: '#f3c77a', wallDark: '#d9a257',
    accent: '#e2462f', accent2: '#2f8f5b', ink: '#2a1608', light: '#fff3d6',
  },
  // Act 2: indigo / slate
  airport: {
    skyTop: '#2b3a6b', skyBot: '#6f86b8', far: '#4a5a8c', mid: '#3a476f', near: '#2a3454',
    ground: '#38405a', groundLine: '#56607f', wall: '#7d89ab', wallDark: '#5f6b8f',
    accent: '#f0b84a', accent2: '#4fb3c8', ink: '#12162b', light: '#e6ecff',
  },
  ocean: {
    skyTop: '#1b2550', skyBot: '#5a74b0', far: '#3b4d82', mid: '#2c3a66', near: '#1f2a4c',
    ground: '#1f2a4c', groundLine: '#3b4d82', wall: '#5a74b0', wallDark: '#3b4d82',
    accent: '#f0b84a', accent2: '#4fb3c8', ink: '#0c1024', light: '#e6ecff',
  },
  // Act 3: cool rainy blue-grey
  usa: {
    skyTop: '#5b6b7c', skyBot: '#9fb0be', far: '#6f8191', mid: '#566677', near: '#3e4c5c',
    ground: '#3b4552', groundLine: '#586575', wall: '#a9b7c4', wallDark: '#8696a6',
    accent: '#3f8fd0', accent2: '#7fb069', ink: '#141b24', light: '#e8eef4',
  },
}

// ---------------------------------------------------------------- basics

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, c: string): void {
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}

/** Banded (pixel-friendly) vertical gradient filling the top `h` rows. */
export function skyBands(ctx: Ctx, top: string, bot: string, h = VIEW_H, bands = 10): void {
  const bh = Math.ceil(h / bands)
  for (let i = 0; i < bands; i++) {
    box(ctx, 0, i * bh, VIEW_W, bh, lerpColor(top, bot, i / (bands - 1)))
  }
}

/** Tiny deterministic random so scenery doesn't flicker. */
export function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// ---------------------------------------------------------------- people

/** v2 only: extra traits for the high-resolution character rig. */
export interface HDStyle {
  hair?: 'short' | 'bun' | 'long' | 'cap' | 'bald'
  glasses?: boolean
  long?: boolean
  hat?: string
  vest?: string
  dupatta?: string
  beard?: boolean
  sleeves?: 'short' | 'long'
  tie?: string
  badge?: boolean
  shoe?: string
}

export interface PersonLook {
  skin: string
  hair: string
  shirt: string
  pants: string
  pack?: string
  hd?: HDStyle
}

export const STUDENT: PersonLook = { skin: '#c68a5a', hair: '#1c120c', shirt: '#2f7fb5', pants: '#2b2f45', pack: '#d9532b', hd: { glasses: true, shoe: '#6b3f1d' } }

/** Person drawn on a 10x16 grid at 2x (20x32 px). (x,y) = top-left. frame 0..3 walk cycle. */
export function drawPerson(ctx: Ctx, x: number, y: number, look: PersonLook, facing: 1 | -1, frame: number, moving: boolean): void {
  if (isV2()) return drawPersonHD(ctx, x, y, look, facing, frame, moving)
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(2, 2)
  const bob = moving && (frame === 1 || frame === 3) ? -1 : 0
  const f = facing
  if (look.pack) box(ctx, f === 1 ? -2 : 9, 5 + bob, 3, 6, look.pack)
  const swing = moving ? [0, 2, 0, -2][frame % 4] : 0
  box(ctx, 2 + swing, 11, 3, 5, look.pants)
  box(ctx, 5 - swing, 11, 3, 5, look.pants)
  box(ctx, 2 + swing, 15, 3, 1, '#1a1410')
  box(ctx, 5 - swing, 15, 3, 1, '#1a1410')
  box(ctx, 1, 5 + bob, 8, 6, look.shirt)
  box(ctx, f === 1 ? 7 : 0, 6 + bob + (moving ? frame % 2 : 0), 2, 4, lerpColor(look.shirt, '#000000', 0.2))
  box(ctx, 2, bob, 6, 5, look.skin)
  box(ctx, 2, bob, 6, 2, look.hair)
  box(ctx, f === 1 ? 6 : 2, 2 + bob, 1, 1, '#1a1410')
  ctx.restore()
}

export const ROOMMATE: PersonLook = { skin: '#e0b48a', hair: '#7a4a1e', shirt: '#7fb069', pants: '#4a4a5a', hd: { shoe: '#e8e8e8' } }
export const MOM: PersonLook = { skin: '#c68a5a', hair: '#2a1a12', shirt: '#c0392b', pants: '#a52f23', hd: { hair: 'bun', long: true, dupatta: '#7a1f1a', shoe: '#8a5a30' } }
export const VENDOR: PersonLook = { skin: '#b9794f', hair: '#1a1a1a', shirt: '#f2efe4', pants: '#4a4a3a', hd: { beard: true } }
export const OFFICER: PersonLook = { skin: '#d9a77a', hair: '#2a2a2a', shirt: '#25364f', pants: '#1c2535', hd: { hair: 'cap', hat: '#25364f', badge: true, tie: '#101826', shoe: '#14100c' } }
export const AGENT: PersonLook = { skin: '#b9794f', hair: '#14100c', shirt: '#c0392b', pants: '#2b2b38', hd: { hair: 'cap', hat: '#c0392b', tie: '#f2efe4', shoe: '#14100c' } }
export const INTERVIEWER: PersonLook = { skin: '#c99870', hair: '#3a3a3a', shirt: '#4a4f6a', pants: '#26293a', hd: { glasses: true, tie: '#8a2a2a', shoe: '#14100c' } }

// ---------------------------------------------------------------- act 1 props

/** Ceiling fan seen from the side. cx = pole x, y = ceiling y. */
export function drawFan(ctx: Ctx, cx: number, y: number, t: number): void {
  box(ctx, cx, y, 1, 6, '#3a3a3a')
  box(ctx, cx - 3, y + 6, 7, 3, '#4a4a4a')
  const a = t * 12
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3
    const bx = Math.cos(ang) * 22
    const depth = Math.sin(ang)
    const by = y + 8 + depth * 2
    const x0 = Math.round(Math.min(cx, cx + bx))
    box(ctx, x0, by, Math.max(2, Math.round(Math.abs(bx))), 2, depth > 0 ? '#2b2b2b' : '#555555')
  }
}

export function drawDesk(ctx: Ctx, x: number, y: number, t: number): void {
  // y = floor line
  box(ctx, x, y - 20, 44, 3, '#6b3f1d')
  box(ctx, x + 2, y - 17, 3, 17, '#55311a')
  box(ctx, x + 39, y - 17, 3, 17, '#55311a')
  // laptop
  box(ctx, x + 6, y - 27, 14, 7, '#1d2433')
  box(ctx, x + 7, y - 26, 12, 5, '#6fd0ff')
  box(ctx, x + 4, y - 21, 18, 1, '#9aa3b5')
  // code lines on the screen
  for (let i = 0; i < 3; i++) box(ctx, x + 8, y - 25 + i * 2, 4 + ((i * 3 + Math.floor(t * 2)) % 6), 1, '#1d2433')
  // books and a chai glass
  box(ctx, x + 26, y - 25, 10, 2, '#e2462f')
  box(ctx, x + 27, y - 23, 9, 2, '#2f8f5b')
  box(ctx, x + 38, y - 24, 3, 4, '#f6e7b4')
  box(ctx, x + 38, y - 24, 3, 1, '#b36a2c')
  // steam from the chai
  if (Math.floor(t * 3) % 2 === 0) box(ctx, x + 39, y - 27, 1, 2, 'rgba(255,255,255,0.6)')
  else box(ctx, x + 40, y - 28, 1, 2, 'rgba(255,255,255,0.6)')
}

export function drawBed(ctx: Ctx, x: number, y: number): void {
  box(ctx, x, y - 14, 56, 4, '#5c3a1e')
  box(ctx, x, y - 10, 3, 10, '#5c3a1e')
  box(ctx, x + 53, y - 10, 3, 10, '#5c3a1e')
  box(ctx, x + 3, y - 20, 50, 6, '#f1e4c8')
  box(ctx, x + 22, y - 20, 31, 6, '#2f8f5b')
  box(ctx, x + 4, y - 23, 14, 4, '#fff7e0')
  box(ctx, x - 2, y - 34, 4, 34, '#4a2e17') // headboard
  box(ctx, x - 2, y - 36, 5, 2, '#6b4424')
}

export function drawSuitcase(ctx: Ctx, x: number, y: number, open: boolean, color: string): void {
  box(ctx, x, y - 12, 22, 12, color)
  box(ctx, x + 1, y - 11, 20, 1, 'rgba(255,255,255,0.3)')
  if (open) {
    box(ctx, x, y - 22, 22, 10, lerpColor(color, '#000000', 0.25))
    box(ctx, x + 3, y - 9, 6, 6, '#f2c14e') // folded clothes
    box(ctx, x + 11, y - 9, 8, 5, '#e2462f')
  } else {
    box(ctx, x + 9, y - 14, 4, 2, '#222222')
  }
  box(ctx, x + 3, y, 3, 1, '#111111')
  box(ctx, x + 16, y, 3, 1, '#111111')
}

/** Auto-rickshaw drawn at 2x (about 52px wide). (x, y) = left edge, ground line. dir: 1 = moving right. */
export function drawRickshaw(ctx: Ctx, x: number, y: number, t: number, dir: 1 | -1): void {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(2, 2)
  const bob = Math.floor(t * 8) % 2
  const flip = (ox: number, w: number) => (dir === 1 ? ox : 26 - ox - w)
  box(ctx, flip(4, 20), -14 - bob, 20, 9, '#2f8f5b')
  box(ctx, flip(4, 20), -14 - bob, 20, 2, '#1d5e3b')
  box(ctx, flip(2, 22), -19 - bob, 22, 5, '#f2c230')
  box(ctx, flip(2, 22), -15 - bob, 22, 1, '#a87d10')
  box(ctx, flip(dir === 1 ? 16 : 3, 7), -14 - bob, 7, 5, '#bfe6f5')
  box(ctx, flip(10, 4), -13 - bob, 4, 4, '#2b2b38')
  for (const wx of [5, 19]) {
    box(ctx, flip(wx, 5), -5, 5, 5, '#161616')
    box(ctx, flip(wx + 2, 1), -3 + (Math.floor(t * 14) % 2), 1, 1, '#8a8a8a')
  }
  ctx.restore()
}

export function drawBuilding(ctx: Ctx, x: number, baseY: number, w: number, h: number, body: string, win: string, seed: number): void {
  const r = rng(seed)
  box(ctx, x, baseY - h, w, h, body)
  box(ctx, x, baseY - h, w, 2, lerpColor(body, '#ffffff', 0.2))
  for (let wy = baseY - h + 6; wy < baseY - 8; wy += 9) {
    for (let wx = x + 4; wx < x + w - 5; wx += 8) {
      box(ctx, wx, wy, 4, 5, r() > 0.55 ? win : lerpColor(body, '#000000', 0.35))
    }
  }
}

export function drawConsulate(ctx: Ctx, x: number, y: number): void {
  // y = floor line. ~110 wide.
  box(ctx, x, y - 62, 110, 62, '#e9e1cf')
  box(ctx, x - 4, y - 66, 118, 6, '#c9bfa6')
  box(ctx, x + 38, y - 80, 34, 16, '#d6ccb2') // pediment
  box(ctx, x + 44, y - 74, 22, 3, '#8b7f63')
  for (let i = 0; i < 5; i++) box(ctx, x + 8 + i * 22, y - 56, 6, 56, '#f7f1e2') // columns
  box(ctx, x + 47, y - 34, 16, 34, '#3a2f22') // door
  box(ctx, x + 50, y - 31, 4, 31, '#55452f')
  box(ctx, x + 56, y - 31, 4, 31, '#55452f')
  box(ctx, x + 28, y - 52, 54, 9, '#27395c') // plaque
}

export function drawStreetLamp(ctx: Ctx, x: number, y: number): void {
  box(ctx, x, y - 40, 2, 40, '#3a3a3a')
  box(ctx, x - 3, y - 42, 8, 3, '#3a3a3a')
  box(ctx, x - 2, y - 39, 6, 2, '#ffe9a8')
}

// ---------------------------------------------------------------- act 2 props

export function drawCounter(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 22, 52, 22, '#d9dfef')
  box(ctx, x, y - 24, 52, 3, '#9aa6c4')
  box(ctx, x + 4, y - 40, 44, 10, '#2b3a6b')
  box(ctx, x + 6, y - 38, 40, 1, '#4a5a8c')
  box(ctx, x + 8, y - 30, 9, 6, '#6fd0ff') // screen
  // conveyor belt
  box(ctx, x + 56, y - 8, 30, 8, '#262d44')
  for (let i = 0; i < 6; i++) box(ctx, x + 56 + ((i * 6 + Math.floor(t * 12)) % 30), y - 8, 1, 8, '#3d4666')
}

export function drawGate(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 52, 40, 52, '#3a476f')
  box(ctx, x + 4, y - 48, 32, 28, '#8fb8e8')
  box(ctx, x + 4, y - 48, 32, 3, '#5f87bb')
  box(ctx, x + 6, y - 66, 28, 12, '#12162b')
  box(ctx, x + 8, y - 63, 24, 2, Math.floor(t * 2) % 2 ? '#f0b84a' : '#a07a28')
  box(ctx, x + 8, y - 59, 14, 2, '#e6ecff')
}

export function drawPlane(ctx: Ctx, x: number, y: number, t: number): void {
  const px = Math.round(x)
  const py = Math.round(y + Math.sin(t * 2) * 1.5)
  box(ctx, px, py, 56, 9, '#eef2fb')
  box(ctx, px + 46, py - 1, 10, 5, '#eef2fb')
  box(ctx, px + 52, py + 1, 4, 3, '#2b3a6b') // cockpit
  box(ctx, px, py + 6, 56, 2, '#c4cde4')
  box(ctx, px + 4, py - 8, 12, 8, '#e0b13a') // tail
  box(ctx, px + 22, py + 8, 20, 3, '#c4cde4') // wing
  for (let i = 0; i < 7; i++) box(ctx, px + 8 + i * 5, py + 2, 2, 2, '#3b4d82')
  // engine trail
  box(ctx, px - 8 - Math.floor(t * 20) % 6, py + 4, 8, 1, 'rgba(255,255,255,0.5)')
}

export function drawCloud(ctx: Ctx, x: number, y: number, c = 'rgba(255,255,255,0.75)'): void {
  box(ctx, x + 4, y, 16, 4, c)
  box(ctx, x, y + 3, 28, 4, c)
  box(ctx, x + 8, y - 3, 10, 4, c)
}

export function drawOcean(ctx: Ctx, y: number, t: number, a: string, b: string): void {
  box(ctx, 0, y, VIEW_W, VIEW_H - y, a)
  for (let row = 0; row < 8; row++) {
    const ry = y + 4 + row * 8
    for (let x = -10; x < VIEW_W; x += 14) {
      const ox = x + ((row * 7 + Math.floor(t * (6 + row))) % 14)
      box(ctx, ox, ry, 6, 1, b)
    }
  }
}

export function drawCarousel(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 10, 120, 10, '#2a3454')
  box(ctx, x, y - 12, 120, 3, '#56607f')
  const colors = ['#d9532b', '#2f7fb5', '#7fb069', '#f0b84a']
  for (let i = 0; i < 4; i++) {
    const bx = x + ((i * 32 + Math.floor(t * 14)) % 112)
    box(ctx, bx, y - 22, 12, 10, colors[i])
    box(ctx, bx + 4, y - 24, 4, 2, '#12162b')
  }
}

export function drawCustomsDesk(ctx: Ctx, x: number, y: number): void {
  box(ctx, x, y - 20, 40, 20, '#4a5a8c')
  box(ctx, x - 2, y - 22, 44, 3, '#8fa0cc')
  box(ctx, x + 6, y - 32, 18, 10, '#12162b')
  box(ctx, x + 8, y - 30, 14, 6, '#4fb3c8')
  box(ctx, x + 28, y - 26, 8, 4, '#f6e7b4')
}

// ---------------------------------------------------------------- act 3 props

export function drawStove(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 22, 30, 22, '#cfd6de')
  box(ctx, x, y - 24, 30, 3, '#8a95a3')
  box(ctx, x + 4, y - 14, 22, 9, '#2a323c')
  for (const kx of [5, 12, 19]) box(ctx, x + kx, y - 20, 3, 2, '#3b4450')
  // pressure cooker
  box(ctx, x + 6, y - 34, 14, 10, '#b8c2cc')
  box(ctx, x + 5, y - 36, 16, 3, '#8a95a3')
  box(ctx, x + 12, y - 39, 3, 3, '#3b4450')
  // steam
  const s = Math.floor(t * 4) % 4
  box(ctx, x + 13 + (s % 2), y - 43 - s, 2, 2, 'rgba(255,255,255,0.55)')
  box(ctx, x + 11 - (s % 2), y - 48 - (s % 3), 2, 2, 'rgba(255,255,255,0.35)')
}

export function drawMonitors(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 20, 52, 3, '#3b4450') // desk
  box(ctx, x + 3, y - 17, 3, 17, '#2a323c')
  box(ctx, x + 46, y - 17, 3, 17, '#2a323c')
  for (const mx of [4, 28]) {
    box(ctx, x + mx, y - 40, 20, 14, '#11161d')
    box(ctx, x + mx + 1, y - 39, 18, 12, '#16202c')
    for (let i = 0; i < 4; i++) {
      const w = 5 + ((i * 5 + (mx > 10 ? 3 : 0) + Math.floor(t * 1.5)) % 9)
      box(ctx, x + mx + 3 + (i % 2) * 2, y - 37 + i * 3, w, 1, i % 2 ? '#7fb069' : '#6fd0ff')
    }
    box(ctx, x + mx + 8, y - 26, 4, 6, '#2a323c')
  }
}

export function drawBusStop(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 52, 2, 52, '#4a5a6a')
  box(ctx, x - 8, y - 56, 20, 12, '#3f8fd0')
  box(ctx, x - 6, y - 54, 16, 8, '#e8eef4')
  box(ctx, x - 4, y - 52, 5, 4, '#3f8fd0')
  // shelter
  box(ctx, x + 12, y - 40, 40, 3, '#5a6a7a')
  box(ctx, x + 14, y - 38, 2, 38, '#5a6a7a')
  box(ctx, x + 50, y - 38, 2, 38, '#5a6a7a')
  box(ctx, x + 14, y - 12, 38, 2, '#7a8a9a')
  // arrival board blink
  box(ctx, x + 22, y - 36, 22, 6, '#0d1117')
  box(ctx, x + 24, y - 34, 6 + (Math.floor(t * 2) % 2) * 2, 2, '#f0b84a')
}

/** City bus at 2x (about 184px long). (x, y) = left edge, ground line. */
export function drawBus(ctx: Ctx, x: number, y: number, t: number): void {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(2, 2)
  box(ctx, 0, -30, 92, 28, '#2f6fb0')
  box(ctx, 0, -30, 92, 4, '#1f4f82')
  box(ctx, 0, -12, 92, 3, '#e8eef4')
  for (let i = 0; i < 6; i++) box(ctx, 6 + i * 13, -25, 10, 9, '#bfe0f0')
  box(ctx, 80, -25, 9, 20, '#bfe0f0')
  box(ctx, 76, -34, 14, 4, '#0d1117')
  box(ctx, 78, -33, 8, 2, '#f0b84a')
  for (const wx of [12, 64]) {
    box(ctx, wx, -8, 11, 8, '#12161c')
    box(ctx, wx + 4, -5 + (Math.floor(t * 10) % 2), 3, 1, '#8a8a8a')
  }
  ctx.restore()
}

export function drawWhiteboard(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 54, 64, 38, '#eef2f6')
  box(ctx, x - 2, y - 56, 68, 2, '#8a95a3')
  box(ctx, x - 2, y - 18, 68, 2, '#8a95a3')
  const blink = Math.floor(t * 2) % 2
  // scribbled tree / boxes / arrows
  box(ctx, x + 6, y - 48, 12, 7, '#3f8fd0')
  box(ctx, x + 26, y - 48, 12, 7, '#7fb069')
  box(ctx, x + 46, y - 48, 12, 7, '#e2462f')
  box(ctx, x + 18, y - 45, 8, 1, '#141b24')
  box(ctx, x + 38, y - 45, 8, 1, '#141b24')
  box(ctx, x + 11, y - 40, 1, 8, '#141b24')
  box(ctx, x + 6, y - 32, 12, 7, '#f0b84a')
  box(ctx, x + 26, y - 30, 24, 1, '#141b24')
  box(ctx, x + 26, y - 27, 16, 1, '#141b24')
  if (blink) box(ctx, x + 44, y - 27, 1, 3, '#141b24')
}

export function drawBoardTable(ctx: Ctx, x: number, y: number): void {
  box(ctx, x, y - 18, 56, 3, '#4a3b2e')
  box(ctx, x + 3, y - 15, 3, 15, '#3a2d22')
  box(ctx, x + 50, y - 15, 3, 15, '#3a2d22')
  box(ctx, x + 8, y - 22, 12, 4, '#e8eef4') // papers
  box(ctx, x + 36, y - 25, 8, 7, '#11161d') // laptop
}

/** Room interior between screen x0..x1: wall, baseboard, floor. */
export function drawInterior(ctx: Ctx, x0: number, x1: number, wall: string, wallDark: string, floor: string, floorLine: string): void {
  const l = Math.max(0, x0)
  const r = Math.min(VIEW_W, x1)
  if (r <= l) return
  box(ctx, l, 0, r - l, FLOOR, wall)
  box(ctx, l, FLOOR - 10, r - l, 10, wallDark)
  box(ctx, l, FLOOR - 11, r - l, 1, floorLine)
  box(ctx, l, FLOOR, r - l, VIEW_H - FLOOR, floor)
  box(ctx, l, FLOOR, r - l, 2, floorLine)
}

export function drawWindow(ctx: Ctx, x: number, y: number, w: number, h: number, sky: string, frame: string): void {
  box(ctx, x - 2, y - 2, w + 4, h + 4, frame)
  box(ctx, x, y, w, h, sky)
  box(ctx, x + Math.floor(w / 2), y, 1, h, frame)
  box(ctx, x, y + Math.floor(h / 2), w, 1, frame)
}

/** Roadside chai stall at 2x-ish scale. (x, y) = left edge, ground line. */
export function drawChaiStall(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 20, 50, 20, '#8a4118')
  box(ctx, x, y - 22, 50, 3, '#a65a26')
  box(ctx, x - 4, y - 44, 58, 6, '#e2462f')
  for (let i = 0; i < 6; i++) box(ctx, x - 4 + i * 10, y - 44, 5, 6, '#fff3d6')
  box(ctx, x + 2, y - 42, 2, 22, '#5a2a0c')
  box(ctx, x + 46, y - 42, 2, 22, '#5a2a0c')
  box(ctx, x + 8, y - 32, 12, 10, '#b8c2cc') // kettle
  box(ctx, x + 6, y - 34, 16, 3, '#8a95a3')
  for (let i = 0; i < 4; i++) box(ctx, x + 28 + i * 5, y - 26, 3, 4, '#f6e7b4') // glasses
  if (Math.floor(t * 3) % 2 === 0) box(ctx, x + 13, y - 38, 2, 3, 'rgba(255,255,255,0.7)')
  else box(ctx, x + 14, y - 40, 2, 3, 'rgba(255,255,255,0.5)')
}

export function drawCoffeeCart(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x, y - 22, 40, 22, '#5a6a7a')
  box(ctx, x - 2, y - 24, 44, 3, '#3a4654')
  box(ctx, x - 2, y - 46, 44, 5, '#3f8fd0')
  box(ctx, x + 2, y - 42, 2, 20, '#3a4654')
  box(ctx, x + 36, y - 42, 2, 20, '#3a4654')
  box(ctx, x + 8, y - 34, 10, 10, '#d9d2c3') // espresso machine
  box(ctx, x + 10, y - 36, 6, 3, '#8a8478')
  box(ctx, x + 24, y - 30, 8, 6, '#f6e7b4') // cups
  box(ctx, x + 6, y - 14, 28, 6, '#e8eef4') // menu board
  if (Math.floor(t * 3) % 2 === 0) box(ctx, x + 12, y - 40, 2, 3, 'rgba(255,255,255,0.6)')
}
