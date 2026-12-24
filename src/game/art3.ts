/**
 * Enhanced (v2) set dressing: street furniture, shops, consulate, airport and
 * Bellevue props, drawn from fillRect only. Used behind isV2() in the scenes.
 */
import { VIEW_H, VIEW_W } from './engine'
import { FLOOR, box, lerpColor, rng, drawPerson, type Ctx, type PersonLook } from './art'
import { drawGlow } from './art2'

// ---------------------------------------------------------------- primitives

function blob(ctx: Ctx, cx: number, cy: number, r: number, c: string): void {
  cx = Math.round(cx)
  cy = Math.round(cy)
  r = Math.max(1, Math.round(r))
  for (let dy = -r; dy <= r; dy++) {
    const h = Math.floor(Math.sqrt(r * r - dy * dy))
    box(ctx, cx - h, cy + dy, h * 2, 1, c)
  }
}

/** Round-canopy tree. */
export function drawTree(ctx: Ctx, x: number, base: number, h: number, c: string, hi: string, dark: string): void {
  const tr = Math.round(h * 0.45)
  box(ctx, x - 1, base - tr, 3, tr, '#4a3322')
  const R = Math.round(h * 0.34)
  const cy = base - h + Math.round(h * 0.34)
  const parts: Array<[number, number, number]> = [[0, 0, R], [-R * 0.7, R * 0.3, R * 0.7], [R * 0.7, R * 0.35, R * 0.68], [0, -R * 0.5, R * 0.7], [-R * 0.25, R * 0.7, R * 0.6]]
  for (const [dx, dy, rr] of parts) blob(ctx, x + dx, cy + dy + 2, rr, dark)
  for (const [dx, dy, rr] of parts) blob(ctx, x + dx, cy + dy, rr, c)
  blob(ctx, x - R * 0.3, cy - R * 0.45, R * 0.5, hi)
  blob(ctx, x + R * 0.5, cy - R * 0.1, R * 0.28, hi)
}

export interface HouseOpts {
  tank?: boolean
  dish?: boolean
  balcony?: boolean
  ac?: boolean
  lit?: number
  winLit?: string
  winDark?: string
}

/** Flat-roofed apartment block with windows and rooftop clutter. */
export function drawHouse(ctx: Ctx, x: number, base: number, w: number, h: number, body: string, trim: string, seed: number, o: HouseOpts = {}): void {
  const r = rng(seed)
  box(ctx, x, base - h, w, h, body)
  box(ctx, x - 1, base - h - 2, w + 2, 3, trim)
  box(ctx, x, base - h + 1, w, 1, lerpColor(body, '#ffffff', 0.15))
  box(ctx, x + w - 2, base - h, 2, h, lerpColor(body, '#000000', 0.14))
  const cols = Math.max(1, Math.floor((w - 6) / 13))
  const gap = (w - cols * 8) / (cols + 1)
  for (let wy = base - h + 8; wy < base - 16; wy += 18) {
    for (let c = 0; c < cols; c++) {
      const wx = Math.round(x + gap + c * (8 + gap))
      const lit = r() < (o.lit ?? 0.35)
      box(ctx, wx - 1, wy - 1, 10, 13, trim)
      box(ctx, wx, wy, 8, 11, lit ? (o.winLit ?? '#f4c76e') : (o.winDark ?? '#3c2f33'))
      box(ctx, wx + 3, wy, 1, 11, trim)
      box(ctx, wx, wy + 5, 8, 1, trim)
    }
  }
  if (o.balcony && h >= 44) {
    const by = base - h + 8 + 18 + 12
    box(ctx, x + 2, by, w - 4, 1, '#2a2024')
    for (let px = x + 3; px < x + w - 3; px += 3) box(ctx, px, by + 1, 1, 4, '#2a2024')
    box(ctx, x + 2, by + 5, w - 4, 1, '#2a2024')
  }
  if (o.tank) {
    const tx = x + w - 18
    box(ctx, tx, base - h - 13, 11, 11, '#2d3b4c')
    box(ctx, tx, base - h - 14, 11, 2, '#46586e')
    box(ctx, tx + 1, base - h - 2, 1, 2, '#1d2630')
    box(ctx, tx + 9, base - h - 2, 1, 2, '#1d2630')
  }
  if (o.dish) {
    box(ctx, x + 5, base - h - 9, 7, 5, '#cdd1d8')
    box(ctx, x + 6, base - h - 8, 5, 3, '#a9aeb8')
    box(ctx, x + 8, base - h - 4, 1, 3, '#6a6e76')
  }
  if (o.ac) {
    box(ctx, x + 3, base - h + 22, 9, 7, '#c6cad0')
    box(ctx, x + 5, base - h + 24, 5, 3, '#3a3e46')
  }
}

export function drawAwning(ctx: Ctx, x: number, y: number, w: number, c1: string, c2: string): void {
  for (let i = 0; i < w; i += 5) {
    const c = (i / 5) % 2 === 0 ? c1 : c2
    box(ctx, x + i, y, Math.min(5, w - i), 6, c)
    box(ctx, x + i, y + 6, Math.min(5, w - i), (i / 5) % 2 === 0 ? 3 : 2, c)
  }
  box(ctx, x, y - 1, w, 1, lerpColor(c1, '#ffffff', 0.3))
}

// ---------------------------------------------------------------- street furniture

/** Curved-arm street lamp with a light cone. */
export function drawLampV2(ctx: Ctx, x: number, base: number, lit: boolean, t: number): void {
  box(ctx, x, base - 60, 3, 60, '#3a3a42')
  box(ctx, x - 1, base - 5, 5, 5, '#2c2c34')
  box(ctx, x, base - 62, 12, 3, '#3a3a42')
  box(ctx, x + 10, base - 61, 8, 4, '#4a4a54')
  box(ctx, x + 11, base - 57, 6, 1, lit ? '#fff4b8' : '#8a8a92')
  if (!lit) return
  const flick = 1 + Math.sin(t * 17 + x) * 0.03
  ctx.save()
  for (let i = 0; i < 52; i++) {
    const half = 3 + Math.round(i * 0.5)
    ctx.fillStyle = `rgba(255, 232, 160, ${(0.12 * (1 - i / 62) * flick).toFixed(3)})`
    ctx.fillRect(x + 14 - half, base - 56 + i, half * 2, 1)
  }
  ctx.restore()
  drawGlow(ctx, x + 14, base - 56, 12, '255, 230, 150', 0.4)
}

export function drawElecBox(ctx: Ctx, x: number, base: number): void {
  box(ctx, x, base - 28, 18, 28, '#7c8896')
  box(ctx, x, base - 28, 18, 2, '#9aa6b4')
  box(ctx, x + 2, base - 24, 14, 20, '#6a7684')
  box(ctx, x + 4, base - 20, 6, 8, '#d9d2c0')
  box(ctx, x + 11, base - 18, 4, 5, '#b8a074')
  box(ctx, x + 14, base - 10, 2, 8, '#8a5a3a') // rust
}

export function drawBin(ctx: Ctx, x: number, base: number, c = '#7a8088'): void {
  box(ctx, x, base - 18, 14, 18, c)
  box(ctx, x - 1, base - 20, 16, 3, lerpColor(c, '#ffffff', 0.2))
  for (let i = 2; i < 13; i += 3) box(ctx, x + i, base - 15, 1, 12, lerpColor(c, '#000000', 0.25))
  box(ctx, x + 3, base - 23, 4, 3, '#e8e2d0') // litter
  box(ctx, x + 8, base - 22, 3, 2, '#b9c2cc')
}

export function drawDog(ctx: Ctx, x: number, base: number, t: number): void {
  const wag = Math.floor(t * 6) % 2
  box(ctx, x, base - 10, 10, 9, '#c9955a') // body
  box(ctx, x + 1, base - 2, 3, 2, '#a97840') // paws
  box(ctx, x + 7, base - 2, 3, 2, '#a97840')
  box(ctx, x + 7, base - 17, 7, 7, '#d6a468') // head
  box(ctx, x + 13, base - 14, 3, 3, '#7a4a2a') // snout
  box(ctx, x + 7, base - 19, 2, 3, '#9a6a3a') // ear
  box(ctx, x + 11, base - 15, 1, 1, '#1a1008')
  box(ctx, x - 3, base - 4 - wag * 2, 3, 2, '#c9955a') // tail
}

export function drawStool(ctx: Ctx, x: number, base: number, c: string): void {
  box(ctx, x, base - 9, 9, 2, c)
  box(ctx, x + 1, base - 7, 1, 7, lerpColor(c, '#000000', 0.3))
  box(ctx, x + 7, base - 7, 1, 7, lerpColor(c, '#000000', 0.3))
}

/** Seated person on a stool. facing = which way they look. */
export function drawSitter(ctx: Ctx, x: number, base: number, look: PersonLook, facing: 1 | -1, t: number, seed: number): void {
  const sip = Math.floor(t * 0.6 + seed) % 3 === 0 && Math.floor(t * 4) % 2 === 0
  ctx.save()
  ctx.translate(Math.round(x), Math.round(base - 9))
  ctx.scale(facing, 1)
  ctx.translate(facing === 1 ? 0 : -9, 0)
  ctx.scale(2, 2)
  const sx = 0
  box(ctx, sx + 4, 0, 3, 2, look.pants) // thigh
  box(ctx, sx + 5, 2, 2, 4, look.pants) // shin down to the ground
  box(ctx, sx + 5, 5, 3, 1, '#2a1a12') // shoe
  box(ctx, sx, -5, 5, 5, look.shirt) // torso on the seat
  box(ctx, sx + 1, -9, 4, 4, look.skin)
  box(ctx, sx + 1, -9, 4, 2, look.hair)
  box(ctx, sx + 3, sip ? -7 : -4, 3, 2, look.skin) // arm with glass
  box(ctx, sx + 5, sip ? -8 : -5, 1, 2, '#f6e7b4')
  ctx.restore()
}

// ---------------------------------------------------------------- Hyderabad street

export function drawChaiStallV2(ctx: Ctx, x: number, base: number, t: number, behindCounter?: () => void): void {
  // raised plinth + steps
  box(ctx, x - 6, base - 3, 104, 3, '#8a7d68')
  box(ctx, x - 6, base - 3, 104, 1, '#a89a82')
  // structure
  box(ctx, x, base - 66, 92, 63, '#d4b078')
  box(ctx, x, base - 66, 92, 2, '#e4c892')
  box(ctx, x + 88, base - 66, 4, 63, '#b89458')
  // corrugated roof
  box(ctx, x - 6, base - 74, 104, 6, '#8d939c')
  for (let i = 0; i < 104; i += 3) box(ctx, x - 6 + i, base - 74, 1, 6, '#aab0b8')
  box(ctx, x - 6, base - 69, 104, 1, '#5a6068')
  // dark interior
  box(ctx, x + 6, base - 58, 78, 52, '#3a2a1e')
  box(ctx, x + 6, base - 58, 78, 3, '#2a1c12')
  // shelf with jars + paper notes
  box(ctx, x + 10, base - 48, 28, 1, '#6a4a2a')
  for (let i = 0; i < 5; i++) box(ctx, x + 11 + i * 5, base - 52, 3, 4, i % 2 ? '#c8a040' : '#a84a2a')
  box(ctx, x + 56, base - 54, 9, 11, '#d8c9a0')
  box(ctx, x + 58, base - 51, 5, 1, '#8a7a50')
  box(ctx, x + 58, base - 48, 5, 1, '#8a7a50')
  // hanging lamp
  box(ctx, x + 40, base - 58, 1, 8, '#2a2a2a')
  box(ctx, x + 37, base - 50, 7, 3, '#3a3a40')
  box(ctx, x + 38, base - 47, 5, 1, '#ffe9a8')
  drawGlow(ctx, x + 40, base - 44, 16, '255, 214, 130', 0.45)
  // stove with fire and kettle
  box(ctx, x + 4, base - 24, 22, 21, '#4a4a52')
  box(ctx, x + 6, base - 22, 18, 17, '#2a2a30')
  const f = Math.floor(t * 9) % 3
  box(ctx, x + 10, base - 18, 10, 5, '#d9532b')
  box(ctx, x + 12, base - 20 - f, 6, 6 + f, '#f0a030')
  box(ctx, x + 14, base - 22 - f, 2, 4, '#ffe08a')
  drawGlow(ctx, x + 15, base - 16, 14, '255, 140, 50', 0.35)
  box(ctx, x + 8, base - 36, 14, 12, '#c8d0d8') // kettle
  box(ctx, x + 8, base - 36, 14, 2, '#e4eaf0')
  box(ctx, x + 22, base - 33, 5, 2, '#c8d0d8') // spout
  box(ctx, x + 10, base - 39, 10, 3, '#a8b0b8')
  box(ctx, x + 14, base - 41, 2, 2, '#3a3a40')
  const s = Math.floor(t * 4) % 4
  box(ctx, x + 27 + (s % 2), base - 38 - s * 2, 2, 2, 'rgba(255,255,255,0.6)')
  box(ctx, x + 25 - (s % 2), base - 44 - s, 2, 2, 'rgba(255,255,255,0.4)')
  behindCounter?.()
  // wooden counter
  box(ctx, x + 32, base - 24, 52, 22, '#9a6a3a')
  box(ctx, x + 30, base - 26, 56, 3, '#b8824a')
  for (let i = 34; i < 84; i += 5) box(ctx, x + i, base - 22, 1, 18, '#7a4e28')
  for (let i = 0; i < 6; i++) {
    box(ctx, x + 36 + i * 5, base - 31, 3, 5, '#f6e7b4')
    box(ctx, x + 36 + i * 5, base - 31, 3, 2, '#b36a2c')
  }
  box(ctx, x + 70, base - 38, 12, 12, '#c8d0d8') // glass case
  box(ctx, x + 71, base - 37, 10, 9, '#4a4036')
  box(ctx, x + 73, base - 34, 6, 1, '#d9b070')
  box(ctx, x + 74, base - 4, 7, 4, '#9a6a3a') // front step crate
}

export function drawShopV2(ctx: Ctx, x: number, base: number, w: number, h: number, wall: string, a1: string, a2: string, t: number, seed: number, keeper?: PersonLook): void {
  const r = rng(seed)
  box(ctx, x, base - h, w, h, wall)
  box(ctx, x, base - h, w, 2, lerpColor(wall, '#ffffff', 0.2))
  box(ctx, x + w - 2, base - h, 2, h, lerpColor(wall, '#000000', 0.18))
  // sign board
  box(ctx, x + 4, base - h + 4, w - 8, 11, '#8a5a34')
  box(ctx, x + 5, base - h + 5, w - 10, 9, '#d9b878')
  for (let i = 0; i < w - 18; i += 4) box(ctx, x + 9 + i, base - h + 8, 3, 3, r() < 0.5 ? '#2a5a8a' : '#a83a2a')
  // opening + interior
  box(ctx, x + 4, base - 38, w - 8, 38, '#2e2018')
  box(ctx, x + 4, base - 38, w - 8, 4, '#1c130e')
  // hanging goods / shelves
  for (let i = 0; i < w - 14; i += 5) {
    const c = ['#e2462f', '#2f8f5b', '#f0b84a', '#3f6fc0'][Math.floor(r() * 4)]
    box(ctx, x + 7 + i, base - 34, 3, 8 + Math.floor(r() * 4), c)
  }
  box(ctx, x + 5, base - 20, w - 10, 1, '#6a4a2a')
  for (let i = 0; i < w - 14; i += 6) box(ctx, x + 7 + i, base - 25, 4, 5, ['#c8a040', '#a84a2a', '#5a8a4a'][Math.floor(r() * 3)])
  // lantern
  box(ctx, x + w - 12, base - 34, 1, 5, '#2a2a2a')
  box(ctx, x + w - 14, base - 29, 5, 6, '#f2b050')
  drawGlow(ctx, x + w - 12, base - 26, 14, '255, 190, 90', 0.38 + Math.sin(t * 5 + seed) * 0.04)
  // counter + keeper
  if (keeper) drawPerson(ctx, x + w / 2 - 6, base - 32, keeper, -1, 0, false)
  box(ctx, x + 6, base - 14, w - 12, 14, '#b8c0c8')
  box(ctx, x + 6, base - 15, w - 12, 2, '#d8e0e8')
  drawAwning(ctx, x - 2, base - 44, w + 4, a1, a2)
  // fruit crates outside
  box(ctx, x - 8, base - 9, 10, 9, '#8a4a2a')
  box(ctx, x - 7, base - 13, 8, 4, '#e8892a')
  box(ctx, x - 5, base - 14, 4, 2, '#f0a040')
}

export function drawShutterShop(ctx: Ctx, x: number, base: number, w: number, h: number, wall: string): void {
  box(ctx, x, base - h, w, h, wall)
  box(ctx, x, base - h, w, 2, lerpColor(wall, '#ffffff', 0.2))
  box(ctx, x + 5, base - 36, w - 10, 36, '#4a4e58')
  for (let y = base - 36; y < base; y += 3) box(ctx, x + 5, y, w - 10, 1, '#5a5e68')
  box(ctx, x + 5, base - 38, w - 10, 3, '#8a4a2a')
  box(ctx, x + w - 12, base - 14, 3, 2, '#c8a040') // lock
}

/** Autorickshaw at 1x with a driver. (x, base) = left edge on the road; dir 1 faces right. */
export function drawRickshawV2(ctx: Ctx, x: number, base: number, t: number, dir: 1 | -1): void {
  ctx.save()
  ctx.translate(Math.round(x) + (dir === -1 ? 58 : 0), Math.round(base))
  if (dir === -1) ctx.scale(-1, 1)
  const bob = Math.floor(t * 9) % 2
  // exhaust puffs trailing behind
  for (let i = 0; i < 3; i++) {
    const k = (t * 1.3 + i * 0.33) % 1
    box(ctx, -5 - Math.round(k * 16), -7 - Math.round(k * 7), 2 + Math.round(k * 3), 2 + Math.round(k * 2), `rgba(220,220,220,${(0.45 * (1 - k)).toFixed(2)})`)
  }
  // body
  box(ctx, 3, -17 - bob, 46, 12, '#2f9a5b')
  box(ctx, 3, -8 - bob, 46, 3, '#1f6e3e')
  box(ctx, 47, -14 - bob, 9, 9, '#2f9a5b')
  box(ctx, 52, -9 - bob, 6, 3, '#1f6e3e')
  box(ctx, 55, -11 - bob, 2, 2, '#fff4b8') // headlamp
  box(ctx, 8, -15 - bob, 9, 1, '#46b878')
  // seat back + passenger bench
  box(ctx, 6, -24 - bob, 12, 8, '#3a4a5a')
  // canopy + posts
  box(ctx, 3, -37 - bob, 44, 4, '#f2c230')
  box(ctx, 1, -34 - bob, 3, 4, '#f2c230')
  box(ctx, 46, -35 - bob, 6, 4, '#f2c230')
  box(ctx, 3, -37 - bob, 44, 1, '#ffe07a')
  box(ctx, 3, -33 - bob, 44, 1, '#a87d10')
  box(ctx, 5, -32 - bob, 2, 16, '#3a3a3a')
  box(ctx, 45, -32 - bob, 2, 17, '#3a3a3a')
  box(ctx, 47, -31 - bob, 3, 15, '#bfe6f5') // windscreen
  // driver
  box(ctx, 32, -29 - bob, 6, 6, '#c68a5a')
  box(ctx, 32, -29 - bob, 6, 2, '#2a1a12')
  box(ctx, 30, -23 - bob, 9, 9, '#8a8a58')
  box(ctx, 38, -22 - bob, 8, 2, '#c68a5a') // arm to handlebar
  box(ctx, 46, -24 - bob, 2, 4, '#3a3a3a')
  // wheels
  for (const wx of [14, 52]) {
    box(ctx, wx - 4, -9, 9, 9, '#181818')
    box(ctx, wx - 3, -10, 7, 1, '#181818')
    box(ctx, wx - 1, -5, 3, 3, '#8a8a8a')
    box(ctx, wx - 1 + (Math.floor(t * 14) % 3) - 1, -8, 1, 6, '#4a4a4a')
  }
  ctx.restore()
}

// ---------------------------------------------------------------- consulate

export function drawFlagUS(ctx: Ctx, x: number, y: number, t: number): void {
  box(ctx, x - 1, y - 4, 2, 62, '#9aa0aa')
  box(ctx, x - 2, y - 6, 4, 3, '#d8c070')
  for (let c = 0; c < 30; c++) {
    const off = Math.round(Math.sin(t * 3.2 + c * 0.3) * 1.6 * (c / 30))
    for (let r = 0; r < 14; r++) {
      const inCanton = c < 12 && r < 8
      let col = r % 2 === 0 ? '#c8323a' : '#f4f0e6'
      if (inCanton) col = (c % 3 === 1 && r % 2 === 1) ? '#f4f0e6' : '#2a3f7a'
      box(ctx, x + 1 + c, y + r + off, 1, 1, col)
    }
  }
}

export function drawFence(ctx: Ctx, x: number, w: number, base: number, wire = true): void {
  box(ctx, x, base - 12, w, 12, '#c4a888') // low wall
  box(ctx, x, base - 12, w, 2, '#d9c0a0')
  for (let i = 0; i < w; i += 4) box(ctx, x + i, base - 40, 1, 28, '#2a2630')
  box(ctx, x, base - 40, w, 1, '#2a2630')
  box(ctx, x, base - 14, w, 2, '#2a2630')
  if (wire) {
    for (let i = 0; i < w; i += 6) {
      box(ctx, x + i, base - 44 + (i / 6 % 2), 3, 1, '#2a2630')
      box(ctx, x + i + 3, base - 43 - (i / 6 % 2), 3, 1, '#2a2630')
    }
    for (let i = 0; i < w; i += 22) box(ctx, x + i, base - 48, 1, 9, '#2a2630')
  }
}

export function drawGateDoubles(ctx: Ctx, x: number, base: number): void {
  box(ctx, x - 6, base - 54, 8, 54, '#cdb08a') // pillars
  box(ctx, x + 56, base - 54, 8, 54, '#cdb08a')
  box(ctx, x - 7, base - 57, 10, 3, '#e0c8a4')
  box(ctx, x + 55, base - 57, 10, 3, '#e0c8a4')
  box(ctx, x - 5, base - 64, 6, 7, '#efe8d6') // lamp globes
  box(ctx, x + 57, base - 64, 6, 7, '#efe8d6')
  box(ctx, x + 2, base - 46, 54, 46, '#1a1820')
  for (let i = 0; i < 54; i += 4) box(ctx, x + 2 + i, base - 46, 2, 46, '#33303c')
  box(ctx, x + 2, base - 18, 54, 6, '#2a2830') // lower plate
  box(ctx, x + 28, base - 46, 1, 46, '#0e0c12')
  box(ctx, x + 2, base - 46, 54, 2, '#4a4654')
}

export function drawGuardBooth(ctx: Ctx, x: number, base: number, t: number): void {
  box(ctx, x, base - 40, 46, 40, '#b4aa98')
  box(ctx, x - 6, base - 48, 58, 8, '#9a9486')
  box(ctx, x - 6, base - 48, 58, 2, '#b8b2a2')
  box(ctx, x + 8, base - 34, 30, 20, '#2a3a46')
  box(ctx, x + 9, base - 33, 28, 18, '#7a98a8')
  box(ctx, x + 14, base - 30, 6, 6, '#c68a5a') // guard inside
  box(ctx, x + 12, base - 24, 10, 10, '#6a6a48')
  box(ctx, x + 22, base - 33, 1, 18, '#4a5a66')
  box(ctx, x + 9, base - 33, 10, 1, '#a8c0cc')
  // crow, hopping on the roof
  const hop = Math.floor(t * 0.7) % 4 === 0 && Math.floor(t * 6) % 2 === 0 ? 1 : 0
  const cx = x + 30
  box(ctx, cx, base - 55 - hop, 8, 4, '#1a1a26')
  box(ctx, cx + 6, base - 57 - hop, 4, 4, '#1a1a26')
  box(ctx, cx + 10, base - 56 - hop, 3, 1, '#c8a040')
  box(ctx, cx - 4, base - 53 - hop, 5, 2, '#1a1a26')
  box(ctx, cx + 7, base - 56 - hop, 1, 1, '#f0f0f0')
}

export function drawStanchions(ctx: Ctx, xs: number[], base: number): void {
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]
    box(ctx, x - 3, base - 2, 7, 2, '#8a929c')
    box(ctx, x, base - 17, 2, 15, '#aab2bc')
    box(ctx, x - 1, base - 19, 4, 3, '#c8d0d8')
    if (i < xs.length - 1) {
      const nx = xs[i + 1]
      for (let s = 0; s <= nx - x; s += 2) {
        const u = s / (nx - x)
        box(ctx, x + s, base - 16 + Math.round(3 * 4 * u * (1 - u)), 2, 1, '#8a2a2a')
      }
    }
  }
}

export const QUEUE_LOOKS: PersonLook[] = [
  { skin: '#c68a5a', hair: '#1c120c', shirt: '#4a6fa5', pants: '#2b3556', pack: '#d9532b' },
  { skin: '#b9794f', hair: '#2a1a12', shirt: '#9a78b8', pants: '#3a4a6a' },
  { skin: '#c99870', hair: '#9a9a9a', shirt: '#b8995a', pants: '#7a4a3a' },
  { skin: '#d9a77a', hair: '#1a1a1a', shirt: '#f2efe4', pants: '#2b3556', pack: '#3a4a6a' },
  { skin: '#b9794f', hair: '#14100c', shirt: '#a85a8a', pants: '#3a3a4a' },
]

// ---------------------------------------------------------------- bedroom props

export function drawIndiaMap(ctx: Ctx, x: number, y: number): void {
  box(ctx, x, y, 24, 30, '#e8d8b0')
  box(ctx, x, y, 24, 1, '#b8a070')
  box(ctx, x, y + 29, 24, 1, '#b8a070')
  box(ctx, x + 2, y + 2, 20, 26, '#f4e8c4')
  const rows = [[8, 8], [6, 12], [4, 14], [3, 16], [3, 16], [4, 14], [6, 11], [8, 8], [9, 6], [10, 4], [10, 3], [11, 2], [11, 2]]
  rows.forEach(([off, w], i) => box(ctx, x + 2 + off, y + 5 + i * 2, w, 2, i < 6 ? '#e0a860' : '#d49a54'))
  box(ctx, x + 14, y + 9, 2, 2, '#c8322a')
}

export function drawFanV2(ctx: Ctx, cx: number, y: number, t: number): void {
  box(ctx, cx, y, 2, 9, '#3a2a1e')
  box(ctx, cx - 4, y + 9, 10, 5, '#5a3a22')
  box(ctx, cx - 3, y + 9, 8, 1, '#7a5232')
  const a = t * 14
  // blurred motion ellipse + three wide blades in perspective
  ctx.save()
  ctx.fillStyle = 'rgba(255,255,255,0.10)'
  ctx.fillRect(cx - 28, y + 12, 58, 2)
  ctx.restore()
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3
    const bx = Math.cos(ang) * 28
    const depth = Math.sin(ang)
    const by = y + 12 + depth * 2
    const x0 = bx > 0 ? cx + 3 : cx + bx
    box(ctx, x0, by, Math.max(3, Math.round(Math.abs(bx)) - 3), 3, depth > 0 ? '#4a2e1a' : '#6a4426')
    box(ctx, x0, by, Math.max(3, Math.round(Math.abs(bx)) - 3), 1, depth > 0 ? '#6a4426' : '#8a5a34')
  }
}

export function drawCandle(ctx: Ctx, x: number, base: number, t: number): void {
  box(ctx, x, base - 7, 3, 7, '#f0e8d0')
  box(ctx, x - 1, base - 1, 5, 1, '#c8b890')
  const f = Math.floor(t * 8) % 3
  box(ctx, x + 1, base - 10 - (f === 0 ? 1 : 0), 1, 3, '#ffd36a')
  box(ctx, x + 1, base - 9, 1, 1, '#fff4c8')
  drawGlow(ctx, x + 1, base - 9, 12, '255, 190, 90', 0.35)
}

export function drawPlantPot(ctx: Ctx, x: number, base: number): void {
  box(ctx, x, base - 9, 10, 9, '#a85a30')
  box(ctx, x - 1, base - 10, 12, 2, '#c8723c')
  blob(ctx, x + 5, base - 16, 5, '#3f8f4a')
  blob(ctx, x + 3, base - 19, 3, '#5ab060')
  blob(ctx, x + 8, base - 18, 3, '#2f7a3a')
}

// ---------------------------------------------------------------- airport

export function drawTruss(ctx: Ctx, ox: number, y: number, h: number, c: string, hi: string): void {
  box(ctx, 0, y, VIEW_W, 2, hi)
  box(ctx, 0, y + h - 2, VIEW_W, 2, c)
  const step = 16
  const first = Math.floor(ox / step) - 1
  for (let i = first; i < first + VIEW_W / step + 3; i++) {
    const sx = i * step - ox
    for (let k = 0; k < h - 4; k++) {
      box(ctx, sx + (i % 2 === 0 ? k : step - k), y + 2 + k, 1, 1, c)
    }
  }
}

/** Hanging dome lamp with a cone and a floor pool. */
export function drawHangLamp(ctx: Ctx, x: number, top: number, drop: number, floorY: number, rgb = '255, 230, 170'): void {
  box(ctx, x, top, 1, drop, '#2a2e3a')
  box(ctx, x - 5, top + drop, 11, 2, '#4a5060')
  box(ctx, x - 4, top + drop + 2, 9, 2, '#cfd6e0')
  box(ctx, x - 3, top + drop + 4, 7, 1, '#fff2c0')
  ctx.save()
  const len = floorY - (top + drop + 5)
  for (let i = 0; i < len; i++) {
    const half = 4 + Math.round(i * 0.42)
    ctx.fillStyle = `rgba(${rgb}, ${(0.085 * (1 - i / (len * 1.3))).toFixed(3)})`
    ctx.fillRect(x - half, top + drop + 5 + i, half * 2 + 1, 1)
  }
  ctx.restore()
  drawGlow(ctx, x, top + drop + 4, 9, rgb, 0.35)
}

/** Reflective tiled floor with perspective lines. cx = vanishing x in screen space. */
export function drawTiles(ctx: Ctx, ox: number, base: string, line: string, cx: number): void {
  box(ctx, 0, FLOOR, VIEW_W, VIEW_H - FLOOR, base)
  box(ctx, 0, FLOOR, VIEW_W, 2, line)
  for (const dy of [9, 20, 34]) box(ctx, 0, FLOOR + dy, VIEW_W, 1, line)
  const step = 42
  const first = Math.floor((ox - 200) / step)
  for (let i = first; i < first + 16; i++) {
    const wx = i * step - ox
    for (let y = FLOOR; y < VIEW_H; y++) {
      const k = (y - FLOOR) / 46
      box(ctx, Math.round(wx + (wx - cx) * k * 0.55), y, 1, 1, line)
    }
  }
}

/** One continuous airfield seen through windows. night=true for the dusk departure hall. */
export function drawAirfield(ctx: Ctx, wx0: number, wx1: number, y0: number, y1: number, ox: number, t: number, night: boolean, rainy: boolean): void {
  const sx0 = Math.round(wx0 - ox)
  const w = Math.round(wx1 - wx0)
  const top = night ? '#1c2548' : '#7d8fa0'
  const bot = night ? '#4a5a8a' : '#b4c2ce'
  const bands = 8
  const sky = Math.floor((y1 - y0) * 0.62)
  for (let i = 0; i < bands; i++) box(ctx, sx0, y0 + Math.floor((sky / bands) * i), w, Math.ceil(sky / bands) + 1, lerpColor(top, bot, i / (bands - 1)))
  // distant treeline
  const rr = rng(5)
  for (let x = 0; x < w; x += 6) box(ctx, sx0 + x, y0 + sky - 4 - Math.floor(rr() * 4), 6, 8, night ? '#1a2540' : '#6a7c70')
  // apron
  const apron = night ? '#2a3250' : '#8e98a4'
  box(ctx, sx0, y0 + sky, w, y1 - y0 - sky, apron)
  box(ctx, sx0, y0 + sky, w, 1, night ? '#3a4468' : '#aab4be')
  for (let x = 0; x < w; x += 22) box(ctx, sx0 + ((x - Math.round(ox * 0.1)) % w + w) % w, y0 + sky + 14, 10, 1, night ? '#e0b84a' : '#d0c060')
  // wet shine
  if (rainy) {
    ctx.fillStyle = 'rgba(220,235,250,0.16)'
    ctx.fillRect(sx0, y0 + sky + 4, w, 3)
    ctx.fillRect(sx0 + 20, y0 + sky + 10, w - 60, 2)
  }
  // parked plane (white fuselage, tail, windows)
  const px = Math.round(sx0 + 36)
  const py = y0 + sky - 12
  box(ctx, px, py, 66, 11, '#e8eef4')
  box(ctx, px + 58, py + 1, 10, 6, '#e8eef4')
  box(ctx, px + 62, py + 2, 5, 2, '#2a3a5a')
  box(ctx, px, py + 8, 66, 3, '#b8c4d0')
  box(ctx, px + 2, py - 12, 11, 12, '#d9a030')
  for (let i = 0; i < 9; i++) box(ctx, px + 10 + i * 5, py + 3, 2, 2, '#3a4a6a')
  box(ctx, px + 24, py + 11, 22, 3, '#b8c4d0')
  // jet bridge
  const jx = Math.round(sx0 + w * 0.7)
  box(ctx, jx, y0 + sky - 18, 34, 12, '#a8b4c0')
  box(ctx, jx, y0 + sky - 18, 34, 2, '#c8d4de')
  box(ctx, jx + 6, y0 + sky - 6, 2, 8, '#6a7480')
  box(ctx, jx + 28, y0 + sky - 6, 2, 8, '#6a7480')
  // baggage carts + tug
  const cart = (x: number) => {
    box(ctx, x, y0 + sky + 8, 22, 10, '#c8d0d8')
    box(ctx, x, y0 + sky + 8, 22, 2, '#e0e6ec')
    box(ctx, x + 2, y0 + sky + 18, 4, 3, '#1a1a1a')
    box(ctx, x + 16, y0 + sky + 18, 4, 3, '#1a1a1a')
  }
  cart(Math.round(sx0 + w * 0.12))
  cart(Math.round(sx0 + w * 0.12) + 26)
  const tug = Math.round(sx0 + ((t * 8) % (w + 30)) - 20)
  box(ctx, tug, y0 + sky + 9, 14, 8, '#e8e8e8')
  box(ctx, tug + 9, y0 + sky + 6, 5, 4, '#9ac0d8')
  box(ctx, tug + 1, y0 + sky + 17, 4, 3, '#1a1a1a')
  box(ctx, tug + 9, y0 + sky + 17, 4, 3, '#1a1a1a')
  if (night) {
    for (let i = 0; i < 9; i++) {
      if ((Math.floor(t * 2) + i) % 3) box(ctx, sx0 + 10 + i * Math.floor(w / 9), y0 + sky + 5, 2, 2, i % 2 ? '#4fb3c8' : '#f0b84a')
    }
  }
  if (rainy) {
    ctx.fillStyle = 'rgba(210,225,240,0.5)'
    for (let i = 0; i < 26; i++) {
      const rx = (i * 37 + Math.floor(t * 70)) % (w + 20)
      const ry = (i * 53 + Math.floor(t * 150)) % (y1 - y0)
      ctx.fillRect(sx0 + w - rx, y0 + ry, 1, 4)
      ctx.fillRect(sx0 + w - rx - 1, y0 + ry + 4, 1, 2)
    }
  }
}

export function drawWindowMullions(ctx: Ctx, x: number, y: number, w: number, h: number, cols: number, frame: string): void {
  box(ctx, x - 3, y - 3, w + 6, 3, frame)
  box(ctx, x - 3, y + h, w + 6, 3, frame)
  for (let i = 0; i <= cols; i++) box(ctx, Math.round(x + (w / cols) * i) - 1, y, 3, h, frame)
  box(ctx, x, y + Math.round(h * 0.55), w, 2, frame)
  box(ctx, x, y + Math.round(h * 0.2), w, 1, frame)
}

export function drawCarouselV2(ctx: Ctx, x: number, base: number, t: number): void {
  // outer skirt
  box(ctx, x + 2, base - 4, 126, 7, '#8d96a6')
  box(ctx, x + 2, base - 4, 126, 1, '#c0c8d4')
  for (let i = 14; i < 120; i += 36) box(ctx, x + i, base - 1, 1, 1, '#4a5260')
  // rim (rounded ends)
  box(ctx, x + 6, base - 24, 118, 22, '#b4bcc8')
  box(ctx, x + 2, base - 20, 126, 16, '#b4bcc8')
  box(ctx, x + 6, base - 24, 118, 1, '#dde3ea')
  // belt
  box(ctx, x + 8, base - 21, 114, 16, '#2e3440')
  box(ctx, x + 5, base - 17, 120, 9, '#2e3440')
  for (let i = 0; i < 128; i += 6) box(ctx, x + 4 + ((i + Math.floor(t * 18)) % 120), base - 9, 1, 4, '#454d5c')
  // island + sign pole
  box(ctx, x + 30, base - 21, 70, 7, '#98a2b2')
  box(ctx, x + 30, base - 21, 70, 1, '#c0c8d4')
  box(ctx, x + 64, base - 62, 2, 42, '#8d96a6')
  box(ctx, x + 55, base - 74, 20, 18, '#14161e')
  box(ctx, x + 56, base - 73, 18, 16, '#eef2f6')
  box(ctx, x + 58, base - 72, 14, 14, '#14161e')
  box(ctx, x + 61, base - 69, 8, 7, '#e6ecf2')
  box(ctx, x + 63, base - 71, 4, 2, '#e6ecf2')
  // luggage riding the belt (front lane moves right, back lane left)
  const bag = (bx: number, by: number, c: string, w = 14, h = 9) => {
    box(ctx, bx, by, w, h, c)
    box(ctx, bx, by, w, 1, lerpColor(c, '#ffffff', 0.3))
    box(ctx, bx + 4, by - 2, w - 8, 2, '#1a1a22')
    box(ctx, bx + 2, by + h, 2, 1, '#111')
    box(ctx, bx + w - 4, by + h, 2, 1, '#111')
  }
  const cols = ['#d63a3a', '#2f5fc0', '#7a4a2a', '#c8a468']
  for (let i = 0; i < 4; i++) {
    const p = (t * 12 + i * 32) % 128
    bag(x + 2 + Math.round(p), base - 16, cols[i], 15, 9)
  }
  const back = [['#6a5a4a', 1], ['#8a8a96', 2]] as const
  for (const [c, k] of back) {
    const p = (128 - ((t * 9 + k * 50) % 128))
    bag(x + 6 + Math.round(p) - 14, base - 25, c, 10, 6)
  }
}

export function drawCustomsBoothV2(ctx: Ctx, x: number, base: number, officer: PersonLook): void {
  box(ctx, x - 2, base - 66, 66, 7, '#3a4254')
  box(ctx, x - 2, base - 66, 66, 1, '#5a647a')
  box(ctx, x + 2, base - 60, 60, 38, '#8a98a8')
  drawPerson(ctx, x + 22, base - 54, officer, -1, 0, false)
  box(ctx, x + 40, base - 40, 14, 10, '#14161e') // monitor
  box(ctx, x + 41, base - 39, 12, 8, '#4fb3c8')
  box(ctx, x + 2, base - 60, 60, 38, 'rgba(190,225,240,0.22)')
  box(ctx, x + 2, base - 60, 2, 38, '#4a5468')
  box(ctx, x + 60, base - 60, 2, 38, '#4a5468')
  box(ctx, x + 30, base - 60, 2, 38, '#4a5468')
  for (let i = 0; i < 14; i++) box(ctx, x + 8 + i * 2, base - 58 + i * 2, 5, 1, 'rgba(255,255,255,0.12)')
  box(ctx, x, base - 24, 64, 24, '#b8c0cc')
  box(ctx, x - 1, base - 26, 66, 3, '#dde3ea')
  box(ctx, x + 6, base - 32, 12, 6, '#f4f0e6') // paper stack
  box(ctx, x + 6, base - 30, 12, 1, '#c8c0a8')
}

export function drawPillar(ctx: Ctx, x: number, top: number, base: number, c: string, dark: string): void {
  box(ctx, x, top, 14, base - top, c)
  box(ctx, x + 11, top, 3, base - top, dark)
  box(ctx, x, base - 24, 14, 24, dark)
  box(ctx, x - 1, top, 16, 3, lerpColor(c, '#ffffff', 0.2))
}

export function drawAirportChairs(ctx: Ctx, x: number, base: number): void {
  for (let i = 0; i < 4; i++) {
    box(ctx, x + i * 9, base - 14, 8, 8, '#2f4f8a')
    box(ctx, x + i * 9, base - 22, 8, 8, '#3a5fa0')
    box(ctx, x + i * 9 + 3, base - 6, 2, 6, '#4a5260')
  }
}

// ---------------------------------------------------------------- Bellevue

export function drawBrickBlock(ctx: Ctx, x: number, base: number, w: number, h: number, wall: string, trim: string, seed: number, siding = false): void {
  const r = rng(seed)
  box(ctx, x, base - h, w, h, wall)
  if (siding) for (let y = base - h + 3; y < base; y += 4) box(ctx, x, y, w, 1, lerpColor(wall, '#000000', 0.12))
  else {
    for (let y = base - h + 2; y < base; y += 4) {
      box(ctx, x, y, w, 1, lerpColor(wall, '#000000', 0.18))
      for (let bx = (y / 4) % 2 ? 3 : 0; bx < w; bx += 8) box(ctx, x + bx, y + 1, 1, 3, lerpColor(wall, '#000000', 0.12))
    }
  }
  box(ctx, x - 2, base - h - 3, w + 4, 4, trim)
  box(ctx, x - 2, base - h - 3, w + 4, 1, lerpColor(trim, '#ffffff', 0.2))
  const cols = Math.max(1, Math.floor((w - 8) / 20))
  const gap = (w - cols * 13) / (cols + 1)
  for (let wy = base - h + 8; wy < base - 20; wy += 28) {
    for (let c = 0; c < cols; c++) {
      const wx = Math.round(x + gap + c * (13 + gap))
      const lit = r() < 0.62
      box(ctx, wx - 2, wy - 2, 17, 19, trim)
      box(ctx, wx, wy, 13, 15, lit ? '#e8b868' : '#4a5a6a')
      if (lit) box(ctx, wx + 1, wy + 8, 11, 7, '#f4cc88')
      box(ctx, wx + 6, wy, 1, 15, trim)
      box(ctx, wx, wy + 7, 13, 1, trim)
      box(ctx, wx - 2, wy + 17, 17, 2, lerpColor(trim, '#ffffff', 0.15))
    }
  }
}

export function drawSkyscraper(ctx: Ctx, x: number, base: number, w: number, h: number, c: string, seed: number): void {
  const r = rng(seed)
  box(ctx, x, base - h, w, h, c)
  box(ctx, x, base - h, w, 2, lerpColor(c, '#ffffff', 0.15))
  for (let y = base - h + 5; y < base - 4; y += 5) {
    for (let wx = x + 3; wx < x + w - 3; wx += 5) {
      if (r() < 0.45) box(ctx, wx, y, 3, 3, '#e8c27a')
    }
  }
}

export function drawBusShelter(ctx: Ctx, x: number, base: number, t: number, lampOn: boolean): void {
  // glass back + posts
  box(ctx, x, base - 36, 70, 36, 'rgba(160,190,210,0.22)')
  for (const px of [x, x + 34, x + 68]) box(ctx, px, base - 48, 3, 48, '#3a4452')
  // curved roof (stepped)
  const roof = ['#46566a', '#566a80']
  box(ctx, x - 6, base - 52, 82, 4, roof[0])
  box(ctx, x - 4, base - 55, 78, 3, roof[1])
  box(ctx, x, base - 57, 70, 2, roof[1])
  box(ctx, x - 6, base - 49, 82, 1, '#2a323e')
  for (let i = 0; i < 70; i += 14) box(ctx, x + i, base - 57, 1, 5, '#2a323e')
  // ceiling light + cone
  box(ctx, x + 28, base - 47, 14, 2, '#ffe9a8')
  if (lampOn) {
    ctx.save()
    for (let i = 0; i < 40; i++) {
      const half = 6 + Math.round(i * 0.5)
      ctx.fillStyle = `rgba(255, 226, 150, ${(0.09 * (1 - i / 50)).toFixed(3)})`
      ctx.fillRect(x + 35 - half, base - 45 + i, half * 2, 1)
    }
    ctx.restore()
    drawGlow(ctx, x + 35, base - 44, 14, '255, 220, 140', 0.4)
  }
  // timetable board + bench
  box(ctx, x + 6, base - 30, 12, 16, '#d8e0e8')
  box(ctx, x + 8, base - 28, 8, 2, '#3f8fd0')
  for (let i = 0; i < 4; i++) box(ctx, x + 8, base - 24 + i * 3, 8, 1, '#8a96a4')
  box(ctx, x + 38, base - 12, 26, 2, '#8a5a30')
  box(ctx, x + 38, base - 17, 26, 2, '#8a5a30')
  box(ctx, x + 40, base - 10, 2, 10, '#3a3a42')
  box(ctx, x + 60, base - 10, 2, 10, '#3a3a42')
  // route sign
  box(ctx, x + 80, base - 40, 2, 40, '#3a4452')
  box(ctx, x + 72, base - 50, 42, 12, '#2a5aa8')
  box(ctx, x + 73, base - 49, 40, 10, '#3a6ab8')
  void t
}

/** Modern city bus at 1x (about 120 px long). (x, base) = left edge on the road. */
export function drawBusV2(ctx: Ctx, x: number, base: number, t: number): void {
  const w = 124
  box(ctx, x, base - 36, w, 30, '#c4ccd6')
  box(ctx, x, base - 36, w, 3, '#e4eaf0')
  box(ctx, x, base - 14, w, 5, '#3a78a8') // blue stripe
  box(ctx, x, base - 9, w, 3, '#9aa4b0')
  // dark window band + yellow poles
  box(ctx, x + 18, base - 32, w - 24, 14, '#1c2430')
  for (let i = 0; i < 5; i++) {
    box(ctx, x + 22 + i * 21, base - 31, 17, 12, '#2c3a4c')
    box(ctx, x + 22 + i * 21, base - 31, 17, 3, '#4a5e74')
    box(ctx, x + 29 + i * 21, base - 31, 1, 12, '#d8a840')
  }
  // front: windscreen + destination board + lights
  box(ctx, x, base - 36, 16, 30, '#aab4c0')
  box(ctx, x + 1, base - 32, 13, 14, '#1c2430')
  box(ctx, x + 2, base - 31, 11, 12, '#34465a')
  box(ctx, x + 2, base - 39, 12, 3, '#14161e')
  box(ctx, x + 3, base - 38, 8, 1, '#f0b84a')
  box(ctx, x, base - 11, 3, 3, '#fff4b8')
  box(ctx, x + 6, base - 11, 3, 3, '#fff4b8')
  box(ctx, x + w - 2, base - 22, 2, 4, '#d63a3a')
  box(ctx, x + 28, base - 38, 80, 3, '#b8c0cc') // roof vents
  // wheels with splashes
  for (const wx of [x + 24, x + 94]) {
    box(ctx, wx - 8, base - 12, 17, 5, '#14161e')
    box(ctx, wx - 7, base - 7, 15, 7, '#1a1a1e')
    box(ctx, wx - 3, base - 5, 7, 4, '#7a828c')
    box(ctx, wx - 1, base - 4, 3, 2, '#4a525c')
  }
  void t
}

export function drawBenchSitter(ctx: Ctx, x: number, base: number, look: PersonLook): void {
  box(ctx, x, base - 28, 9, 12, look.shirt)
  box(ctx, x + 1, base - 36, 8, 8, look.skin)
  box(ctx, x + 1, base - 36, 8, 3, look.hair)
  box(ctx, x, base - 16, 10, 5, look.pants)
  box(ctx, x + 8, base - 12, 3, 12, look.pants)
}

export function drawSidewalk(ctx: Ctx, ox: number, paver: string, line: string, kerb: string, road: string): void {
  box(ctx, 0, FLOOR, VIEW_W, 10, paver)
  box(ctx, 0, FLOOR, VIEW_W, 1, lerpColor(paver, '#ffffff', 0.2))
  for (let x = -(ox % 22); x < VIEW_W; x += 22) box(ctx, x, FLOOR + 1, 1, 9, line)
  box(ctx, 0, FLOOR + 5, VIEW_W, 1, line)
  box(ctx, 0, FLOOR + 10, VIEW_W, 3, kerb)
  box(ctx, 0, FLOOR + 10, VIEW_W, 1, lerpColor(kerb, '#ffffff', 0.25))
  box(ctx, 0, FLOOR + 13, VIEW_W, VIEW_H - FLOOR - 13, road)
}
