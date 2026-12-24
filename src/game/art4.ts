/**
 * Enhanced (v2) high-resolution characters. The canvas is 640x360 in v2 while scenes
 * still use 320x180 logical units, so every coordinate here may land on a half pixel.
 * A small parametric rig (limbs, head, hair, clothes) replaces the blocky 10x16 sprites.
 */
import { lerpColor, type Ctx, type PersonLook } from './art'

const r2 = (n: number): number => Math.round(n * 2) / 2

/** Half-pixel-precise rectangle. */
export function hb(ctx: Ctx, x: number, y: number, w: number, h: number, c: string): void {
  ctx.fillStyle = c
  ctx.fillRect(r2(x), r2(y), Math.max(0.5, r2(w)), Math.max(0.5, r2(h)))
}

export function hellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, c: string): void {
  ctx.fillStyle = c
  for (let yy = -ry; yy < ry; yy += 0.5) {
    const dy = (yy + 0.25) / ry
    const half = rx * Math.sqrt(Math.max(0, 1 - dy * dy))
    ctx.fillRect(r2(cx - half), r2(cy + yy), Math.max(0.5, r2(half * 2)), 0.5)
  }
}

/** Thick line made of half-pixel squares. */
export function hline(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, c: string): void {
  ctx.fillStyle = c
  const len = Math.hypot(x1 - x0, y1 - y0)
  const n = Math.max(1, Math.ceil(len * 2))
  for (let i = 0; i <= n; i++) {
    const k = i / n
    ctx.fillRect(r2(x0 + (x1 - x0) * k - w / 2), r2(y0 + (y1 - y0) * k - w / 2), r2(w), r2(w))
  }
}

const dark = (c: string, k = 0.55): string => lerpColor(c, '#0a0608', k)
const lite = (c: string, k = 0.22): string => lerpColor(c, '#ffffff', k)

function limb(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, c: string): void {
  hline(ctx, x0, y0, x1, y1, w + 1, dark(c))
  hline(ctx, x0, y0, x1, y1, w, c)
}

export type Pose = 'stand' | 'cook' | 'sit' | 'read'

export interface HDOpts {
  pose?: Pose
  /** hip height above the floor when seated (legs hang this far) */
  seatH?: number
  tired?: boolean
  cold?: boolean
  t?: number
  sip?: boolean
}

/**
 * Draws a person into the same 20x32 logical box the old sprites used.
 * (x, y) = top-left; feet land on y + 32. facing 1 = right.
 */
export function drawPersonHD(ctx: Ctx, x: number, y: number, look: PersonLook, facing: 1 | -1, _frame: number, moving: boolean, o: HDOpts = {}): void {
  const st = look.hd ?? {}
  const t = o.t ?? performance.now() / 1000
  const pose = o.pose ?? 'stand'
  const walking = moving && pose === 'stand'
  const phase = walking ? t * 14 : 0
  const tired = Boolean(o.tired)
  const cold = Boolean(o.cold)
  const bob = walking ? -Math.abs(Math.sin(phase)) * 0.8 : 0
  const slump = tired ? 1 : 0
  const skin = look.skin
  const skinD = lerpColor(skin, '#3a1a10', 0.28)
  const shirt = cold ? '#1d2a46' : look.shirt
  const pants = look.pants
  const shoe = st.shoe ?? '#3a2616'
  const hipY = 22 + bob
  const shY = 12 + bob + slump * 0.8

  ctx.save()
  ctx.translate(Math.round(x + 10), Math.round(y))
  if (facing === -1) ctx.scale(-1, 1)

  // ---- legs
  const leg = (far: boolean): void => {
    const ph = phase + (far ? Math.PI : 0)
    const hx = far ? -1.2 : 1
    const col = far ? dark(pants, 0.25) : pants
    if (pose === 'sit' || pose === 'read') {
      const drop = Math.min(o.seatH ?? 10, 11)
      const kx = 6.5 + (far ? 0.8 : 0)
      limb(ctx, hx, hipY - 0.5, kx, hipY + 0.5, 3.6, col)
      limb(ctx, kx, hipY + 0.5, kx + 0.5, hipY + 0.5 + drop, 3.4, col)
      hb(ctx, kx - 1, hipY + drop - 0.5, 5, 2, shoe)
      return
    }
    const a = Math.sin(ph) * 0.62
    const lift = walking ? Math.max(0, Math.cos(ph)) * 1.6 : 0
    const fx = hx + Math.sin(a) * 10
    const fy = hipY + Math.cos(a) * 10 - lift
    limb(ctx, hx, hipY, fx, fy - 1.5, 3.6, col)
    hb(ctx, fx - 1.5, fy - 2, 5, 2.5, dark(shoe, 0.1))
    hb(ctx, fx - 1.5, fy - 0.5, 5, 0.5, '#1a1410')
  }

  // ---- arms
  const arm = (far: boolean): void => {
    const ph = phase + (far ? 0 : Math.PI)
    const sx = far ? -1 : 0.5
    const sy = shY + 1.6
    const sleeve = far ? dark(shirt, 0.25) : shirt
    let ex: number, ey: number, hx: number, hy: number
    if (!far && pose === 'cook') {
      ex = 4.5
      ey = sy + 3.5
      hx = 9 + Math.sin((o.t ?? t) * 5) * 1.2
      hy = sy + 2.5
    } else if (!far && (pose === 'read' || (pose === 'sit' && !o.sip))) {
      ex = 3
      ey = sy + 4.5
      hx = 6
      hy = sy + 4
    } else if (!far && pose === 'sit') {
      ex = 3.5
      ey = sy + 3
      hx = 6.5
      hy = sy - 0.5
    } else if (cold && !far) {
      ex = 2.5
      ey = sy + 4.5
      hx = 1
      hy = sy + 8
    } else {
      const a = Math.sin(ph) * 0.55
      ex = sx + Math.sin(a) * 4.8
      ey = sy + Math.cos(a) * 4.8
      const b = a + (walking ? 0.55 : 0.18)
      hx = ex + Math.sin(b) * 4.6
      hy = ey + Math.cos(b) * 4.6
    }
    const fore = st.sleeves === 'long' || cold
    limb(ctx, sx, sy, ex, ey, 3, sleeve)
    limb(ctx, ex, ey, hx, hy, 2.6, fore ? sleeve : skin)
    hellipse(ctx, hx, hy + 0.8, 1.4, 1.4, skin)
    if (!far && pose === 'cook') {
      hline(ctx, hx, hy, hx + 4, hy - 7, 1, '#a8743f') // spoon handle
      hb(ctx, hx + 3, hy - 9, 2, 2, '#a8743f')
    }
    if (!far && pose === 'sit') {
      const cy = hy - 3
      hb(ctx, hx - 0.5, cy, 2.5, 3.5, '#f6e7b4')
      hb(ctx, hx - 0.5, cy, 2.5, 1.2, '#b36a2c')
    }
    if (!far && pose === 'read') {
      hb(ctx, 4.5, sy + 1, 6.5, 6, '#3a2d22')
      hb(ctx, 5.5, sy + 1.5, 5.5, 5, '#f4efe2')
      hb(ctx, 5.5 + (Math.floor((o.t ?? t) / 2.5) % 2) * 2, sy + 1.5, 3, 5, '#e2dccb')
      hb(ctx, 7.8, sy + 1.5, 0.5, 5, '#8a8068')
    }
  }

  // ---- hair behind (long)
  const hx = 0.5 + slump * 1.2
  const hy = 5.5 + bob + slump * 1.2
  if (st.hair === 'long') hb(ctx, hx - 5.5, hy - 3, 4.5, 14, look.hair)

  arm(true)
  leg(true)

  // ---- backpack (on the back, behind the torso)
  if (look.pack) {
    const pk = look.pack
    const py = shY - 0.5
    hb(ctx, -9, py, 6, 11, dark(pk, 0.5))
    hb(ctx, -8.5, py + 0.5, 5.5, 10, pk)
    hb(ctx, -8.5, py + 0.5, 5.5, 2, lite(pk, 0.25))
    hb(ctx, -8, py + 6, 4, 3.5, dark(pk, 0.25))
    hb(ctx, -8, py + 6, 4, 0.5, lite(pk, 0.2))
    hb(ctx, -7, py + 3, 2, 0.5, dark(pk, 0.4))
  }

  // ---- torso
  const tw = 4.5
  const bot = st.long ? 28 : hipY + 1
  hb(ctx, -tw - 0.5, shY - 0.5, tw * 2 + 1, bot - shY + 1, dark(shirt))
  hb(ctx, -tw, shY, tw * 2, bot - shY, shirt)
  hb(ctx, -tw, shY, tw * 2, 1, lite(shirt, 0.2))
  hb(ctx, tw - 1.5, shY + 1, 1.5, bot - shY - 1, dark(shirt, 0.2)) // front shade
  if (st.long) hb(ctx, -tw - 0.5, 28, tw * 2 + 1, 1, dark(shirt, 0.3)) // hem
  if (st.long) {
    hb(ctx, -tw, 28.5, tw * 2, 3.5, pants) // salwar below the kurta
    hb(ctx, -tw, 31.5, tw * 2, 0.5, dark(pants))
  }
  if (cold) {
    for (const sy of [shY + 3, shY + 6.5, shY + 10]) hb(ctx, -tw, sy, tw * 2, 0.5, '#2f4068')
    hb(ctx, 2, shY + 1, 0.5, bot - shY - 1, '#5a6c9a') // zipper
    hellipse(ctx, 0, shY, 4.2, 2.2, '#33446e') // collar / hood bunched
  } else if (st.vest) {
    hb(ctx, -tw, shY, tw * 2, 5, st.vest)
    hb(ctx, 0.5, shY, 0.5, 5, dark(st.vest))
  } else {
    // collar
    hb(ctx, 0, shY - 0.5, 4, 1.5, lite(shirt, 0.3))
  }
  if (st.tie) hb(ctx, 1.5, shY + 1, 1, 5, st.tie)
  if (st.badge) hb(ctx, -2.5, shY + 3, 1.5, 1.5, '#f0c040')
  if (st.dupatta) {
    hline(ctx, -3, shY + 0.5, 3.5, hipY + 3, 2.4, st.dupatta)
    hb(ctx, -4, shY, 8, 1.5, st.dupatta)
  }

  leg(false)
  // lower hem of a long garment hides the thighs again
  if (st.long) {
    hb(ctx, -tw - 0.5, hipY, tw * 2 + 1, 6.5, dark(shirt))
    hb(ctx, -tw, hipY, tw * 2, 6, shirt)
  }
  arm(false)

  // ---- neck + head
  hb(ctx, hx - 2, 9.5 + bob + slump * 0.5, 3.4, 3.2, skinD)
  if (cold) hellipse(ctx, hx - 0.5, 11.5 + bob + slump, 4, 1.8, '#33446e')
  hellipse(ctx, hx, hy, 5.3, 5.8, dark(skin, 0.6))
  hellipse(ctx, hx, hy, 4.8, 5.3, skin)
  hb(ctx, hx + 0.8, hy + 3.2, 3.6, 1.2, lite(skin, 0.05)) // chin light
  hb(ctx, hx - 4.6, hy - 0.5, 1.6, 2.6, skinD) // ear
  hb(ctx, hx - 4, hy + 0.2, 0.8, 1.2, dark(skin, 0.4))

  // hair
  const hair = look.hair
  if (st.hair === 'bald') {
    /* none */
  } else {
    hellipse(ctx, hx - 1.4, hy - 1.4, 4.6, 4.6, hair)
    hb(ctx, hx - 4.2, hy - 1, 3, 4, hair) // sideburn/back
    hellipse(ctx, hx + 1.4, hy + 0.6, 3.5, 3.6, skin) // face re-cut
    hb(ctx, hx - 0.5, hy - 4.8, 5.6, 1.6, hair) // fringe
    hb(ctx, hx + 3.8, hy - 3.6, 1.2, 1.2, hair)
    hb(ctx, hx - 1.5, hy - 6.2, 2.5, 1.5, hair) // tuft
    hb(ctx, hx + 0.5, hy - 5.6, 1.5, 0.8, lite(hair, 0.25))
    if (st.hair === 'bun') {
      hellipse(ctx, hx - 4.8, hy - 3.2, 2.6, 2.6, hair)
      hb(ctx, hx - 5.8, hy - 4.2, 1.2, 1, lite(hair, 0.3))
    }
    if (st.hair === 'long') hb(ctx, hx - 1, hy - 3.8, 1, 9, hair)
  }
  if (st.hair === 'cap' || st.hat) {
    const hc = st.hat ?? '#25364f'
    hb(ctx, hx - 4.8, hy - 6.4, 9.6, 3.4, dark(hc, 0.4))
    hb(ctx, hx - 4.3, hy - 6, 8.6, 3, hc)
    hb(ctx, hx + 1.5, hy - 3.4, 6.5, 1.1, dark(hc, 0.3)) // brim
    hb(ctx, hx - 0.5, hy - 5.6, 1.2, 1.2, '#f0c040') // badge
  }

  // face
  const tiredLid = tired
  if (tiredLid) {
    hb(ctx, hx + 1.4, hy - 0.2, 2.4, 0.6, dark(skin, 0.7))
  } else {
    hb(ctx, hx + 2, hy - 0.8, 1.1, 1.6, '#1b1410')
    hb(ctx, hx + 2.2, hy - 0.8, 0.5, 0.5, '#ffffff')
  }
  hb(ctx, hx + 1.4, hy - 2.1, 2.6, 0.6, st.hair === 'cap' || !st.hair ? dark(hair, 0.1) : hair) // brow
  hb(ctx, hx + 4.4, hy + 0.5, 1, 1.4, skinD) // nose
  hb(ctx, hx + 2.4, hy + 2.8, 1.8, 0.5, tired ? '#5a2a20' : '#8a4030') // mouth
  if (tired) hb(ctx, hx + 1.4, hy + 0.9, 2.2, 0.5, lerpColor(skin, '#5a3a60', 0.5)) // eye bag
  if (st.beard) {
    hb(ctx, hx + 0.5, hy + 2.6, 4, 2.4, dark(look.hair, 0.0))
    hb(ctx, hx + 2.4, hy + 2.8, 1.8, 0.5, '#8a4030')
  }
  if (st.glasses) {
    hb(ctx, hx + 0.8, hy - 1.7, 4, 3.3, '#0e0e16')
    hb(ctx, hx + 1.3, hy - 1.2, 3, 2.3, tiredLid ? '#5a88a8' : '#cfeaff')
    if (!tiredLid) {
      hb(ctx, hx + 2.2, hy - 0.8, 1.1, 1.5, '#1b1410')
      hb(ctx, hx + 1.5, hy - 1.1, 1, 0.5, '#ffffff')
    } else hb(ctx, hx + 1.3, hy - 1.2, 3, 1, '#2a2a3a')
    hb(ctx, hx - 3.5, hy - 1.5, 4.5, 0.6, '#0e0e16') // temple arm
  }
  if (tired) {
    const k = Math.floor(t * 3) % 3
    hb(ctx, hx + 5, hy - 2 + k * 1.5, 1, 2, '#8fd0ff')
    hb(ctx, hx + 5, hy - 2 + k * 1.5, 1, 0.5, '#e4f6ff')
  }
  ctx.restore()
}

// ---------------------------------------------------------------- auto-rickshaw

const DRIVER: PersonLook = { skin: '#b9794f', hair: '#14100c', shirt: '#8a8a58', pants: '#5a5a40', hd: { shoe: '#2a2018' } }

/** Hyderabad auto-rickshaw in the painted-street style (yellow hood, green body). x = left edge, base = ground. */
export function drawRickshawHD(ctx: Ctx, x: number, base: number, t: number, dir: 1 | -1): void {
  ctx.save()
  ctx.translate(Math.round(x), base)
  if (dir === -1) {
    ctx.translate(66, 0)
    ctx.scale(-1, 1)
  }
  const wob = Math.sin(t * 24 + x * 0.1) * 0.25 // engine rattle
  // exhaust puffs trail behind (left when facing right)
  for (let i = 0; i < 4; i++) {
    const k = ((t * 0.9 + i * 0.25) % 1)
    ctx.fillStyle = `rgba(214, 214, 220, ${(0.38 * (1 - k)).toFixed(2)})`
    hellipse(ctx, -2 - k * 14, -4 - k * 5, 1.5 + k * 2.5, 1.2 + k * 1.8, ctx.fillStyle as string)
  }
  ctx.translate(0, wob)
  // rear wheel
  const wheel = (cx: number, r: number): void => {
    hellipse(ctx, cx, -r, r + 0.5, r + 0.5, '#101014')
    hellipse(ctx, cx, -r, r - 1.5, r - 1.5, '#2a2a30')
    hellipse(ctx, cx, -r, r * 0.45, r * 0.45, '#9a9aa6')
    const a = t * 14
    hline(ctx, cx, -r, cx + Math.cos(a) * (r - 2), -r + Math.sin(a) * (r - 2), 0.5, '#6a6a74')
  }
  wheel(15, 7)
  // green body
  hb(ctx, 4, -23, 46, 13, '#0e3a20')
  hb(ctx, 5, -22.5, 44, 11.5, '#2a8f4a')
  hb(ctx, 5, -22.5, 44, 2, '#46b266')
  hb(ctx, 5, -13, 44, 1.5, '#1d6a37')
  hellipse(ctx, 50, -14, 6.5, 8, '#2a8f4a') // rounded nose
  hellipse(ctx, 50, -15, 4, 5.5, '#46b266')
  // dark seat + interior
  hb(ctx, 8, -30, 24, 8, '#143a24')
  hb(ctx, 8, -23.5, 22, 3, '#2a2420')
  // driver, a little smaller so head and shoulders sit under the hood
  ctx.save()
  ctx.translate(35, -36)
  ctx.scale(0.72, 0.72)
  drawPersonHD(ctx, 0, 0, DRIVER, 1, 0, false, { pose: 'sit', seatH: 6, t })
  ctx.restore()
  hb(ctx, 4, -24, 48, 2, '#0e3a20') // body panel in front of the driver
  hb(ctx, 5, -23, 46, 1, '#2a8f4a')
  // posts + yellow hood (flat arch with a front visor)
  hb(ctx, 5.5, -34, 1, 11, '#1a1a1e')
  hb(ctx, 47.5, -34, 1, 11, '#1a1a1e')
  hellipse(ctx, 29, -35.5, 26, 3.5, '#9a7a14')
  hb(ctx, 4, -36, 50, 3.5, '#9a7a14')
  hellipse(ctx, 29, -36.5, 25, 3, '#f2c92e')
  hb(ctx, 5, -36.5, 48, 2.5, '#f2c92e')
  hb(ctx, 8, -38, 34, 1, '#ffe36a')
  hline(ctx, 52, -35, 58, -28, 2, '#9a7a14')
  hline(ctx, 52, -35.5, 57.5, -29, 1.2, '#f2c92e')
  // windshield
  hline(ctx, 56, -30, 57, -23, 1.2, 'rgba(180, 225, 245, 0.6)')
  // headlamp + front wheel
  hb(ctx, 56, -20, 2, 2.5, '#fff0b0')
  wheel(55, 6)
  ctx.restore()
}

// ---------------------------------------------------------------- coffee cart

/** Rainy-street coffee cart (blue awning, espresso machine, warm lantern). x = left edge, base = ground. */
export function drawCoffeeCartHD(ctx: Ctx, x: number, base: number, t: number): void {
  ctx.save()
  ctx.translate(Math.round(x), base)
  // wheels
  hellipse(ctx, 8, -3, 3.5, 3.5, '#101418')
  hellipse(ctx, 8, -3, 1.5, 1.5, '#7a8590')
  hellipse(ctx, 40, -3, 3.5, 3.5, '#101418')
  hellipse(ctx, 40, -3, 1.5, 1.5, '#7a8590')
  // counter body
  hb(ctx, 2, -24, 44, 20, '#1b232c')
  hb(ctx, 3, -23, 42, 18, '#3a4a5a')
  hb(ctx, 3, -23, 42, 2, '#566a7e')
  hb(ctx, 6, -18, 16, 10, '#2c3a48')
  hb(ctx, 26, -18, 16, 10, '#2c3a48')
  hb(ctx, 0, -26, 48, 3, '#d8dde4') // counter top
  hb(ctx, 0, -26, 48, 0.5, '#ffffff')
  // espresso machine + cups
  hb(ctx, 8, -37, 14, 11, '#1b1f26')
  hb(ctx, 9, -36, 12, 9, '#8a96a4')
  hb(ctx, 10, -35, 10, 2, '#b8c2cc')
  hb(ctx, 12, -30, 6, 3, '#2a2f38')
  hb(ctx, 26, -30, 4, 4, '#f2efe4')
  hb(ctx, 32, -30, 4, 4, '#f2efe4')
  // posts and striped awning
  hb(ctx, 1, -50, 1.5, 24, '#1b232c')
  hb(ctx, 45.5, -50, 1.5, 24, '#1b232c')
  for (let i = 0; i < 12; i++) hb(ctx, 0 + i * 4, -53, 4, 6, i % 2 ? '#e8eef4' : '#2f7fd0')
  hb(ctx, 0, -47, 48, 1, '#164a86')
  for (let i = 0; i < 12; i++) hb(ctx, 0 + i * 4, -47, 4, 1.5, i % 2 ? '#c8d2dc' : '#2569b0')
  // lantern glow
  const fl = 0.85 + Math.sin(t * 7) * 0.08
  hb(ctx, 23, -45, 2, 4, '#ffd98a')
  ctx.fillStyle = `rgba(255, 210, 130, ${(0.18 * fl).toFixed(3)})`
  hellipse(ctx, 24, -42, 12, 9, ctx.fillStyle as string)
  // steam
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.7 + i / 3) % 1
    ctx.fillStyle = `rgba(230, 236, 244, ${(0.45 * (1 - k)).toFixed(2)})`
    hellipse(ctx, 15 + Math.sin(k * 6 + i) * 1.5, -38 - k * 10, 1.2 + k, 1.2 + k, ctx.fillStyle as string)
  }
  ctx.restore()
}
