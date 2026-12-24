/**
 * Enhanced (v2) scene art: painted 640x360 backdrops, one per screen. They are drawn 1:1 into the
 * 640x360 canvas (320x180 logical units at 2x), so they stay crisp. Characters and props that
 * move are still drawn in code on top.
 */
import bedroom from '../assets/scenes/bedroom.jpg'
import street from '../assets/scenes/street.jpg'
import consulate from '../assets/scenes/consulate.jpg'
import board from '../assets/scenes/board.jpg'
import flight from '../assets/scenes/flight.jpg'
import seatac from '../assets/scenes/seatac.jpg'
import bstreet from '../assets/scenes/bstreet.jpg'
import apartment from '../assets/scenes/apartment.jpg'
import type { Ctx } from './art'

const URLS = { bedroom, street, consulate, board, flight, seatac, bstreet, apartment }
export type BackdropKey = keyof typeof URLS

const images = new Map<BackdropKey, HTMLImageElement>()

export function preloadBackdrops(): void {
  if (typeof Image === 'undefined') return
  for (const k of Object.keys(URLS) as BackdropKey[]) {
    if (images.has(k)) continue
    const img = new Image()
    img.src = URLS[k]
    images.set(k, img)
  }
}

preloadBackdrops()

/** Draws a backdrop with its top-left at logical (x, y). Letterboxed art (the apartment) is shorter than the screen. */
export function drawBackdrop(ctx: Ctx, key: BackdropKey, x = 0, y = 0): boolean {
  const img = images.get(key)
  if (!img || !img.complete || img.naturalWidth === 0) return false
  ctx.drawImage(img, x, y, img.naturalWidth / 2, img.naturalHeight / 2)
  return true
}
