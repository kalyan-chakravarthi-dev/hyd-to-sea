/**
 * Enhanced (v2) procedural art. Everything here is fillRect / bitmap-font only,
 * no images and no ctx.fillText. Called only from behind isV2() checks.
 */
import { VIEW_H, VIEW_W } from './engine'
import { FLOOR, STUDENT, box, rng, type Ctx, type PersonLook } from './art'
import { drawPersonHD } from './art4'
import { drawText, textWidth } from './pixelFont'

// ---------------------------------------------------------------- icon bubbles

const ICON_PAL: Record<string, string> = {
  k: '#14101c', w: '#e9f4f8', g: '#aab3c4', G: '#5a6272', r: '#d9532b', R: '#8f2f17', b: '#3f6fc0', B: '#1f2f5c',
  y: '#f0b84a', Y: '#b97d16', W: '#fff2a8', n: '#b8742f', N: '#6b3f1d', c: '#d98a3a', l: '#8fd0ff', e: '#3f9a5b',
  E: '#256b3a', a: '#c8f032', s: '#c9d3df',
}

/** 9-ish px wide sprites; '.' is transparent. */
const ICON_ROWS: Record<string, string[]> = {
  talk: ['.wwwwwww.', 'wwwwwwwww', 'wwkwkwkww', 'wwwwwwwww', '.wwwwwww.', '..ww.....', '..w......'],
  chai: ['.s..s....', '..s..s...', '.wwwwwww.', '.wcccccw.', '.wcccccw.', '.wcccccw.', '..wcccw..', '..wcccw..', '...www...'],
  passport: ['..BBBBB..', '..BbbbB..', '..ByyyB..', '..ByYyB..', '..ByyyB..', '..BbbbB..', '..BbyyB..', '..BBBBB..'],
  laptop: ['.kkkkkkk.', '.klllllk.', '.klwlllk.', '.klllllk.', '.kkkkkkk.', 'ggggggggg', '.GGGGGGG.'],
  suitcase: ['...kkk...', '...k.k...', '.rrrrrrr.', '.rrrrrrr.', '.ryrrryr.', '.rrrrrrr.', '.rRRRRRr.', '.kk...kk.'],
  cooker: ['....G....', '..ggggg..', '.ggggggg.', '.gwwgggg.', 'GgggggggG', '.ggggggg.', '..ggggg..', '..GGGGG..'],
  bus: ['.kkkkkkk.', '.eeeeeee.', '.lwlwlwl.', '.lwlwlwl.', '.eeeeeee.', '.wwwwwww.', '.kkGkkGk.', '..kk.kk..'],
  bed: ['.n.......', '.nwww....', '.nwwweeee', '.nwwweeee', '.nnnnnnnn', '.n......n'],
  coin: ['..yyyyy..', '.yWWyyyY.', 'yWyyyyyyY', 'yWyyyyyyY', 'yyyyyyyyY', 'yyyyyyyyY', '.yyyyyyY.', '..YYYYY..'],
  arrow: ['...aa...', '...aa...', '...aa...', '.aaaaaa.', '..aaaa..', '...aa...'],
}

export function drawIcon(ctx: Ctx, name: string, x: number, y: number): void {
  const rows = ICON_ROWS[name] ?? ICON_ROWS.talk
  const h = rows.length
  for (let r = 0; r < h; r++) {
    const row = rows[r]
    let c = 0
    while (c < row.length) {
      const ch = row[c]
      if (ch === '.') {
        c++
        continue
      }
      let w = 1
      while (c + w < row.length && row[c + w] === ch) w++
      box(ctx, x + c, y + r, w, 1, ICON_PAL[ch] ?? '#ff00ff')
      c += w
    }
  }
}

/** Which icon sits over which interactable. */
export const THING_ICON: Record<string, string> = {
  mom: 'talk', roommate: 'talk', bed: 'bed', desk: 'laptop', chai: 'chai', consulate: 'passport',
  stove: 'cooker', sofa: 'bed', monitors: 'laptop', coffee: 'chai', busstop: 'bus',
  counter: 'suitcase', gate: 'passport', bags: 'suitcase', customs: 'passport', exit: 'arrow',
}

/**
 * Bobbing icon bubble. (cx, topY) = centre-x and top of the object in screen px.
 * `active` adds the E key chip (keyboard players only).
 */
export function drawBubble(ctx: Ctx, icon: string, cx: number, topY: number, t: number, phase: number, alpha: number, active: boolean, showKey: boolean): void {
  if (alpha <= 0.02) return
  const bob = Math.round(Math.sin(t * 3.2 + phase) * 1.6) + (active ? -2 : 0)
  const w = 15
  const h = 15
  const x = Math.round(cx - w / 2)
  const y = Math.round(topY - h - 5 + bob)
  ctx.save()
  ctx.globalAlpha = Math.min(1, alpha)
  box(ctx, x - 1, y - 1, w + 2, h + 2, active ? '#ffe9a8' : '#ffffff')
  box(ctx, x, y, w, h, '#14101c')
  // tail
  box(ctx, x + 6, y + h + 1, 3, 1, active ? '#ffe9a8' : '#ffffff')
  box(ctx, x + 7, y + h + 2, 1, 1, active ? '#ffe9a8' : '#ffffff')
  box(ctx, x + 6, y + h, 3, 1, '#14101c')
  const rows = ICON_ROWS[icon] ?? ICON_ROWS.talk
  drawIcon(ctx, icon, x + 3, y + 3 + Math.floor((9 - rows.length) / 2))
  if (active && showKey) {
    const kx = x + w + 3
    box(ctx, kx - 1, y + 1, 12, 12, '#14101c')
    box(ctx, kx, y + 2, 10, 9, '#d6dbe6')
    box(ctx, kx, y + 10, 10, 1, '#8a93a6')
    drawText(ctx, 'E', kx + 2, y + 3, '#2a2f45')
  }
  ctx.restore()
}

// ---------------------------------------------------------------- student

export interface StudentOpts {
  tired: boolean
  cold: boolean
  t: number
}

/** The student: high-resolution rig with glasses, tired slump and sweat, winter jacket. */
export function drawStudentV2(ctx: Ctx, x: number, y: number, facing: 1 | -1, frame: number, moving: boolean, o: StudentOpts): void {
  drawPersonHD(ctx, x, y, STUDENT, facing, frame, moving, { tired: o.tired, cold: o.cold, t: o.t })
}

// ---------------------------------------------------------------- roommate poses

/** Roommate at the stove: one arm stirring a spoon in the pot. (x,y)=top-left of the 20x32 box. */
export function drawCook(ctx: Ctx, x: number, y: number, look: PersonLook, t: number): void {
  drawPersonHD(ctx, x, y, look, 1, 0, false, { pose: 'cook', t })
}

/** Roommate seated on the couch, reading. (x,y)=top-left of the 20x32 box. */
export function drawReader(ctx: Ctx, x: number, y: number, look: PersonLook, t: number): void {
  drawPersonHD(ctx, x, y, look, 1, 0, false, { pose: 'read', seatH: 14, t })
}

// ---------------------------------------------------------------- India background

/** Charminar-style four-minaret gateway silhouette, muted for atmospheric depth. (x, base) = left edge, ground. */
export function drawCharminar(ctx: Ctx, x: number, base: number, body: string, hi: string, dark: string): void {
  box(ctx, x, base - 56, 108, 56, body)
  box(ctx, x - 3, base - 60, 114, 5, hi)
  box(ctx, x + 2, base - 64, 104, 3, body)
  for (let i = 0; i < 13; i++) box(ctx, x + 4 + i * 8, base - 67, 3, 3, hi) // battlement
  box(ctx, x + 36, base - 46, 36, 46, dark) // main arch
  box(ctx, x + 40, base - 50, 28, 6, dark)
  box(ctx, x + 45, base - 54, 18, 6, dark)
  box(ctx, x + 50, base - 57, 8, 4, dark)
  for (const wx of [8, 82]) {
    box(ctx, x + wx, base - 40, 16, 30, dark) // side arches
    box(ctx, x + wx + 3, base - 44, 10, 5, dark)
  }
  for (const mx of [-8, 100]) {
    box(ctx, x + mx, base - 96, 16, 96, body)
    box(ctx, x + mx - 2, base - 76, 20, 3, hi)
    box(ctx, x + mx - 2, base - 56, 20, 3, hi)
    box(ctx, x + mx + 2, base - 104, 12, 8, hi) // pavilion
    box(ctx, x + mx + 4, base - 110, 8, 6, body) // dome
    box(ctx, x + mx + 6, base - 114, 4, 4, hi)
    box(ctx, x + mx + 7, base - 118, 2, 4, hi) // finial
    box(ctx, x + mx + 5, base - 92, 6, 8, dark) // window
  }
  for (const dx of [20, 76]) {
    box(ctx, x + dx, base - 72, 12, 8, body)
    box(ctx, x + dx + 2, base - 76, 8, 4, hi)
  }
}

/** Utility poles with sagging wires and perched/fleeing pigeons. k = parallax factor. */
export function drawPowerLines(ctx: Ctx, ox: number, t: number, k: number, wire: string, pole: string): void {
  const spacing = 170
  const first = Math.floor((ox * k - 40) / spacing)
  const last = Math.floor((ox * k + VIEW_W + 40) / spacing)
  for (let i = first; i <= last; i++) {
    const px = Math.round(i * spacing + 60 - ox * k)
    box(ctx, px, 30, 3, FLOOR - 30, pole)
    box(ctx, px - 9, 34, 21, 2, pole)
    box(ctx, px - 7, 42, 17, 2, pole)
    box(ctx, px - 8, 32, 2, 2, '#bfe0d0')
    box(ctx, px + 9, 32, 2, 2, '#bfe0d0')
    // wires to the next pole
    for (const [wy, dx0] of [[34, -8], [34, 10], [42, -6], [42, 9]] as const) {
      for (let s = 0; s <= spacing; s += 2) {
        const u = s / spacing
        box(ctx, px + dx0 + s, wy + 1 + Math.round(9 * 4 * u * (1 - u)), 2, 1, wire)
      }
    }
    // pigeons on the top wire between this pole and the next
    const r = rng(i * 977 + 13)
    const n = 1 + Math.floor(r() * 3)
    for (let p = 0; p < n; p++) {
      const u = 0.2 + r() * 0.6
      const cyc = (t + r() * 14) % 15
      const perch = cyc < 10
      const fly = cyc - 10
      const wx = px - 8 + u * spacing
      const wy = 35 + 9 * 4 * u * (1 - u)
      if (perch) {
        const peck = Math.floor(cyc * 2 + p) % 5 === 0 ? 1 : 0
        drawPigeon(ctx, wx, wy - 3, 0, peck)
      } else if (fly < 3.5) {
        const fx = wx + fly * 46 * (p % 2 ? 1 : -1)
        drawPigeon(ctx, fx, wy - 3 - fly * 22 + Math.sin(fly * 9) * 2, 1 + (Math.floor(t * 10) % 2), 0)
      }
    }
  }
}

function drawPigeon(ctx: Ctx, x: number, y: number, wing: number, peck: number): void {
  const px = Math.round(x)
  const py = Math.round(y)
  box(ctx, px, py + 1, 5, 2, '#8d95a6')
  box(ctx, px + 4, py + peck, 2, 2, '#5b6272')
  box(ctx, px + 6, py + peck + 1, 1, 1, '#e8b04a')
  box(ctx, px - 2, py + 2, 3, 1, '#6e7688')
  if (wing === 1) box(ctx, px + 1, py - 2, 3, 2, '#aab3c4')
  else if (wing === 2) box(ctx, px + 1, py + 3, 3, 2, '#aab3c4')
  else box(ctx, px + 1, py + 1, 3, 1, '#6e7688')
}

/** Slanted shaft of light with drifting dust. (wx, wy) window top-left on screen. */
export function drawDustShaft(ctx: Ctx, wx: number, wy: number, ww: number, wh: number, t: number, slant = 0.75): void {
  const y0 = wy + wh
  const len = FLOOR - y0
  ctx.save()
  for (let i = 0; i < len; i++) {
    const shift = Math.round(i * slant)
    const spread = Math.round(i * 0.25)
    ctx.fillStyle = 'rgba(255, 226, 150, 0.10)'
    ctx.fillRect(wx - shift - spread, y0 + i, ww + spread * 2, 1)
    ctx.fillStyle = 'rgba(255, 238, 190, 0.07)'
    ctx.fillRect(wx - shift + 4, y0 + i, Math.max(2, ww - 8), 1)
  }
  // light patch where the shaft lands
  const landX = wx - Math.round(len * slant)
  ctx.fillStyle = 'rgba(255, 226, 150, 0.14)'
  ctx.fillRect(landX - 2, FLOOR - 2, ww + 8, 2)
  ctx.fillRect(landX + 2, FLOOR - 4, ww, 2)
  // motes
  const r = rng(77)
  for (let i = 0; i < 16; i++) {
    const u = r()
    const v = r()
    const yy = (v * len + t * (3 + i % 4)) % len
    const xx = wx - Math.round(yy * slant) + u * (ww + yy * 0.4) + Math.sin(t * 0.7 + i) * 3
    const tw = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 2.1))
    ctx.fillStyle = `rgba(255, 244, 210, ${tw.toFixed(2)})`
    ctx.fillRect(Math.round(xx), Math.round(y0 + yy), 1, 1)
  }
  ctx.restore()
}

// ---------------------------------------------------------------- Bellevue background

function pine(ctx: Ctx, x: number, base: number, h: number, c: string, hi: string): void {
  box(ctx, x - 1, base - 6, 3, 6, '#2a2218')
  const tiers = Math.max(3, Math.floor(h / 9))
  for (let i = 0; i < tiers; i++) {
    const w = 4 + i * 4
    const y = base - h + i * Math.floor((h - 6) / tiers)
    box(ctx, x - Math.floor(w / 2), y + 3, w, Math.ceil((h - 6) / tiers) + 2, c)
    box(ctx, x - Math.floor(w / 2) + 1, y + 3, Math.max(1, w - 2), 1, hi)
  }
  box(ctx, x, base - h, 1, 4, c)
}

/** A parallax band of pines. */
export function drawPines(ctx: Ctx, ox: number, k: number, base: number, hMin: number, hMax: number, c: string, hi: string, seed: number): void {
  const step = 17
  const first = Math.floor((ox * k - 20) / step)
  const last = Math.floor((ox * k + VIEW_W + 20) / step)
  for (let i = first; i <= last; i++) {
    const r = rng(i * 7919 + seed)
    if (r() < 0.15) continue
    const h = hMin + Math.floor(r() * (hMax - hMin))
    pine(ctx, Math.round(i * step + r() * 8 - ox * k), base, h, c, hi)
  }
}

/** Soft mist bands drifting sideways. */
export function drawMist(ctx: Ctx, ox: number, t: number, y: number, k: number, rgb: string, a: number): void {
  const r = rng(404)
  let x = -((ox * k + t * 6) % 480)
  ctx.save()
  while (x < VIEW_W + 120) {
    const w = 50 + Math.floor(r() * 90)
    const yy = y + Math.floor(r() * 14)
    const al = a * (0.5 + r() * 0.5)
    ctx.fillStyle = `rgba(${rgb}, ${al.toFixed(3)})`
    ctx.fillRect(Math.round(x + 4), yy, w - 8, 5)
    ctx.fillRect(Math.round(x), yy + 1, w, 3)
    ctx.fillStyle = `rgba(${rgb}, ${(al * 0.6).toFixed(3)})`
    ctx.fillRect(Math.round(x + 12), yy - 2, w - 24, 2)
    ctx.fillRect(Math.round(x + 8), yy + 5, w - 16, 2)
    x += w * 0.7
  }
  ctx.restore()
}

/** Shimmering vertical reflection under a light source on a wet road. */
export function drawReflection(ctx: Ctx, cx: number, w: number, rgb: string, a: number, t: number, depth = 20, y0 = FLOOR + 4): void {
  ctx.save()
  for (let r = 0; r < depth; r += 2) {
    const fade = a * (1 - r / depth)
    const wob = Math.round(Math.sin(t * 2.4 + r * 0.9 + cx * 0.05) * 1.5)
    const ww = Math.max(1, Math.round(w * (1 - r / (depth * 1.6))))
    ctx.fillStyle = `rgba(${rgb}, ${fade.toFixed(3)})`
    ctx.fillRect(Math.round(cx - ww / 2 + wob), y0 + r, ww, 1)
  }
  ctx.restore()
}

/** Puddle with sky glint and ripples. */
export function drawPuddle(ctx: Ctx, cx: number, w: number, t: number, seed: number, y = FLOOR + 7): void {
  ctx.save()
  ctx.fillStyle = 'rgba(40, 52, 68, 0.75)'
  ctx.fillRect(Math.round(cx - w / 2 + 3), y, w - 6, 1)
  ctx.fillRect(Math.round(cx - w / 2), y + 1, w, 2)
  ctx.fillRect(Math.round(cx - w / 2 + 3), y + 3, w - 6, 1)
  ctx.fillStyle = 'rgba(190, 212, 232, 0.55)'
  ctx.fillRect(Math.round(cx - w / 2 + 5), y + 1, Math.round(w * 0.5), 1)
  ctx.fillRect(Math.round(cx - w / 2 + 4), y + 2, Math.round(w * 0.3), 1)
  // ripple rings from raindrops
  const phase = (t * 0.9 + seed * 0.37) % 1.6
  if (phase < 1) {
    const rr = Math.round(phase * 8)
    const rx = Math.round(cx + Math.sin(seed * 12.9 + Math.floor(t * 0.9 + seed * 0.37) * 3.1) * (w / 4))
    ctx.fillStyle = `rgba(220, 235, 250, ${(0.6 * (1 - phase)).toFixed(2)})`
    ctx.fillRect(rx - rr, y + 2, rr * 2 + 1, 1)
    if (rr > 2) ctx.fillRect(rx - rr + 2, y + 1, rr * 2 - 3, 1)
  }
  ctx.restore()
}

// ---------------------------------------------------------------- light

/** Pixel-stepped radial glow (additive). */
export function drawGlow(ctx: Ctx, cx: number, cy: number, radius: number, rgb: string, strength: number): void {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const rings = 9
  for (let i = 0; i < rings; i++) {
    const r = Math.round(radius * (1 - i / rings))
    ctx.fillStyle = `rgba(${rgb}, ${(strength / rings).toFixed(3)})`
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy))
      ctx.fillRect(Math.round(cx) - half, Math.round(cy) + dy, half * 2, 1)
    }
  }
  ctx.restore()
}

export function drawNight(ctx: Ctx, amount: number, rgb = '8, 12, 34'): void {
  if (amount <= 0) return
  ctx.fillStyle = `rgba(${rgb}, ${amount.toFixed(3)})`
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
}

// ---------------------------------------------------------------- split-flap board

const FLAP_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '
const COLS = 17
const ROWS = 5
const CELL_W = 8
const CELL_H = 11
export const BOARD_ROWS = [
  'AI 118  SEA  0615',
  'QR 548  DOH  0705',
  'HYD→ SEA·BOARDING',
  'EK 525  DXB  0740',
  'LH 0795 FRA  0805',
]
const MID = 2

export class SplitFlap {
  private shown: string[] = []
  private prev: string[] = []
  private target: string[] = []
  private wait: number[] = []
  private phase: number[] = [] // 0 = idle, else 0..1 flip progress
  private rowOffset = 0
  private nextShuffle = 7
  private clock = 0
  readonly w = COLS * CELL_W + 6
  readonly h = ROWS * CELL_H + 8

  constructor() {
    const r = rng(2024)
    for (let row = 0; row < ROWS; row++) {
      for (let c = 0; c < COLS; c++) {
        const i = row * COLS + c
        const ch = FLAP_CHARS[Math.floor(r() * FLAP_CHARS.length)]
        this.shown[i] = ch
        this.prev[i] = ch
        this.target[i] = BOARD_ROWS[row][c]
        this.wait[i] = 0.3 + c * 0.05 + row * 0.18 + r() * 0.3
        this.phase[i] = 0
      }
    }
  }

  get settled(): boolean {
    return this.shown.every((s, i) => s === this.target[i])
  }

  /** Returns the number of cells that ticked this frame (for sound). */
  update(dt: number): number {
    this.clock += dt
    let ticks = 0
    for (let i = 0; i < this.shown.length; i++) {
      if (this.phase[i] > 0) {
        this.phase[i] += dt / 0.07
        if (this.phase[i] >= 1) {
          this.phase[i] = 0
          this.prev[i] = this.shown[i]
        }
        continue
      }
      if (this.shown[i] === this.target[i]) continue
      this.wait[i] -= dt
      if (this.wait[i] > 0) continue
      // step through the drum toward the target (a few random flips, then land on it)
      const near = Math.random() < 0.35
      this.prev[i] = this.shown[i]
      this.shown[i] = near ? this.target[i] : FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)]
      this.phase[i] = 0.001
      ticks++
    }
    // every few seconds one of the secondary rows re-flips to a neighbour's text
    if (this.settled && this.clock > this.nextShuffle) {
      this.nextShuffle = this.clock + 6 + Math.random() * 3
      this.rowOffset = (this.rowOffset + 1) % 4
      const rows = [0, 1, 3, 4]
      const row = rows[Math.floor(Math.random() * rows.length)]
      const txt = BOARD_ROWS[rows[(rows.indexOf(row) + this.rowOffset) % 4]]
      for (let c = 0; c < COLS; c++) {
        const i = row * COLS + c
        if (this.target[i] !== txt[c]) {
          this.target[i] = txt[c]
          this.wait[i] = c * 0.03 + Math.random() * 0.2
        }
      }
    }
    return ticks
  }

  draw(ctx: Ctx, x: number, y: number): void {
    // frame
    box(ctx, x, y, this.w, this.h, '#1a1d28')
    box(ctx, x, y, this.w, 2, '#3a4058')
    box(ctx, x, y + this.h - 2, this.w, 2, '#0c0e15')
    box(ctx, x, y, 2, this.h, '#2c3144')
    box(ctx, x + this.w - 2, y, 2, this.h, '#0c0e15')
    for (const [bx, by] of [[1, 1], [this.w - 3, 1], [1, this.h - 3], [this.w - 3, this.h - 3]]) box(ctx, x + bx, y + by, 2, 2, '#6a7290')
    // hanging rods
    box(ctx, x + 14, y - 14, 3, 14, '#2c3144')
    box(ctx, x + this.w - 17, y - 14, 3, 14, '#2c3144')
    for (let row = 0; row < ROWS; row++) {
      for (let c = 0; c < COLS; c++) {
        const i = row * COLS + c
        const cx = x + 3 + c * CELL_W
        const cy = y + 4 + row * CELL_H
        this.cell(ctx, cx, cy, this.shown[i], this.prev[i], this.phase[i], row === MID)
      }
    }
    // soft amber spill from the message row
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = 'rgba(240, 184, 74, 0.05)'
    ctx.fillRect(x, y + 4 + MID * CELL_H - 3, this.w, CELL_H + 6)
    ctx.restore()
  }

  private cell(ctx: Ctx, x: number, y: number, ch: string, old: string, p: number, hot: boolean): void {
    const bg = '#0f1119'
    const ink = hot ? '#ffd36a' : '#b98a3c'
    const w = CELL_W - 1
    const hh = 5
    box(ctx, x, y, w, CELL_H - 1, bg)
    const glyph = (c: string, top: boolean, s: number, anchorMid: boolean) => {
      ctx.save()
      ctx.beginPath()
      if (top) ctx.rect(x, y, w, hh)
      else ctx.rect(x, y + hh + 1, w, hh)
      ctx.clip()
      if (s !== 1) {
        const my = y + hh
        ctx.translate(0, my)
        ctx.scale(1, Math.max(0.05, s))
        ctx.translate(0, -my)
      }
      void anchorMid
      drawText(ctx, c, x + 1, y + 1, ink)
      ctx.restore()
    }
    if (p <= 0) {
      glyph(ch, true, 1, true)
      glyph(ch, false, 1, true)
    } else {
      glyph(ch, true, 1, true) // new top behind the falling flap
      glyph(old, false, 1, true) // old bottom until the new one lands
      if (p < 0.5) glyph(old, true, 1 - p * 2, true)
      else glyph(ch, false, (p - 0.5) * 2, true)
    }
    box(ctx, x, y + hh, w, 1, '#050609') // hinge
    box(ctx, x, y, 1, CELL_H - 1, '#1c1f2c')
  }
}

// ---------------------------------------------------------------- cabin window

let windowPath: Path2D | null = null
export const CABIN_WIN = { x: 112, y: 32, w: 96, h: 132, r: 26 }

export function cabinWindowPath(): Path2D {
  if (windowPath) return windowPath
  const { x, y, w, h, r } = CABIN_WIN
  const p = new Path2D()
  for (let row = 0; row < h; row++) {
    let inset = 0
    if (row < r) inset = r - Math.floor(Math.sqrt(r * r - (r - row - 0.5) ** 2))
    else if (row >= h - r) inset = r - Math.floor(Math.sqrt(r * r - (row - (h - r) + 0.5) ** 2))
    p.rect(x + inset, y + row, w - inset * 2, 1)
  }
  windowPath = p
  return p
}

/** Cabin wall, seat backs and the window rim drawn around (and over the edge of) the view. */
export function drawCabinFrame(ctx: Ctx, t: number, k: number): void {
  // clip outside: paint wall everywhere except the window using evenodd
  ctx.save()
  const outer = new Path2D()
  outer.rect(0, 0, VIEW_W, VIEW_H)
  outer.addPath(cabinWindowPath())
  ctx.clip(outer, 'evenodd')
  box(ctx, 0, 0, VIEW_W, VIEW_H, '#3a3f58')
  for (let i = 0; i < VIEW_W; i += 40) box(ctx, i, 0, 1, VIEW_H, '#343950')
  box(ctx, 0, 26, VIEW_W, 1, '#2a2e44') // panel seam
  box(ctx, 0, 27, VIEW_W, 2, '#4a5070')
  // seat backs
  for (const sx of [10, 226]) {
    box(ctx, sx, 124, 84, 56, '#1f2336')
    box(ctx, sx + 6, 112, 72, 18, '#262b42')
    box(ctx, sx + 12, 106, 60, 10, '#2e3450')
    box(ctx, sx + 12, 106, 60, 2, '#454c70')
    box(ctx, sx + 30, 128, 24, 20, '#2a3050') // seat-back tray latch panel
  }
  // overhead reading light cone
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = 'rgba(255, 224, 160, 0.04)'
  for (let i = 0; i < 40; i++) ctx.fillRect(130 - i, 30 + i * 3, 60 + i * 2, 3)
  ctx.restore()
  ctx.restore()

  // window rim: two stepped rings just outside the glass
  const { x, y, w, h, r } = CABIN_WIN
  const ring = (grow: number, color: string) => {
    for (let row = -grow; row < h + grow; row++) {
      const yy = y + row
      let inset = 0
      if (row < r) inset = r - Math.floor(Math.sqrt(Math.max(0, (r + grow) ** 2 - (r - row - 0.5) ** 2))) + 0
      else if (row >= h - r) inset = r - Math.floor(Math.sqrt(Math.max(0, (r + grow) ** 2 - (row - (h - r) + 0.5) ** 2)))
      if (row < 0 || row >= h) inset = r - Math.floor(Math.sqrt(Math.max(0, (r + grow) ** 2 - (r - row - 0.5) ** 2)))
      const left = x - grow + Math.max(0, inset)
      const right = x + w + grow - Math.max(0, inset)
      if (right > left) {
        box(ctx, left, yy, 2, 1, color)
        box(ctx, right - 2, yy, 2, 1, color)
        if (row < 0 || row >= h) box(ctx, left, yy, right - left, 1, color)
      }
    }
  }
  ring(5, '#8e95b2')
  ring(3, '#c5cbe0')
  ring(1, '#1b1e2e')

  // pull-down shade, partly lowered, with a little handle
  const sh = 9 + Math.round(Math.sin(t * 0.6) * 0.4)
  ctx.save()
  ctx.clip(cabinWindowPath())
  box(ctx, x, y, w, sh, '#d9d2c0')
  for (let i = 2; i < sh; i += 3) box(ctx, x, y + i, w, 1, '#bdb6a3')
  box(ctx, x + w / 2 - 6, y + sh, 12, 2, '#a39c8a')
  ctx.restore()

  // wing + strobe, inside the glass
  ctx.save()
  ctx.clip(cabinWindowPath())
  const tipX = x + w - 6
  for (let i = 0; i < 30; i++) {
    const wy = y + h - 44 + i
    const wl = tipX - 18 - Math.round(i * 1.9)
    box(ctx, Math.max(x, wl - 40 + Math.round(i * 0.9)), wy, 200, 1, i < 2 ? '#e6ebf5' : i % 9 === 0 ? '#9aa4bb' : '#c3cbdd')
  }
  box(ctx, x + w - 22, y + h - 60, 18, 2, '#e6ebf5')
  box(ctx, x + w - 8, y + h - 66, 3, 8, '#d9d2c0') // winglet
  const strobe = Math.floor(t * 1.4) % 3 === 0
  box(ctx, x + w - 8, y + h - 68, 3, 3, strobe ? '#ffffff' : '#7a1f1f')
  if (strobe) drawGlow(ctx, x + w - 6, y + h - 66, 9, '255, 255, 255', 0.35)
  ctx.restore()
  // glass glare
  ctx.save()
  ctx.clip(cabinWindowPath())
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  for (let i = 0; i < 40; i++) ctx.fillRect(x + 8 + i, y + 14 + i * 2 - Math.round(k * 4), 3, 2)
  ctx.restore()
}

export function drawFlightLabel(ctx: Ctx, label: string, k: number): void {
  const w = textWidth(label) + 12
  const x = Math.round((VIEW_W - w) / 2)
  box(ctx, x - 1, 3, w + 2, 15, '#8e95b2')
  box(ctx, x, 4, w, 13, '#0f1119')
  drawText(ctx, label, x + 6, 7, '#ffd36a')
  box(ctx, 60, 22, VIEW_W - 120, 1, 'rgba(255,255,255,0.25)')
  box(ctx, 60, 21, Math.round((VIEW_W - 120) * k), 3, '#f0b84a')
  box(ctx, 60 + Math.round((VIEW_W - 120) * k) - 1, 19, 3, 7, '#ffffff')
}
