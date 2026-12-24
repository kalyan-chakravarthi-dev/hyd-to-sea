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
