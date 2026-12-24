import { Engine, VIEW_W, VIEW_H } from '../engine'
import {
  FLOOR, MOM, PAL, VENDOR, box, drawChaiStall, drawPerson, drawBed, drawBuilding, drawConsulate, drawDesk, drawFan, drawInterior, drawRickshaw,
  drawStreetLamp, drawSuitcase, drawWindow, skyBands, OFFICER, type Ctx, type PersonLook,
} from '../art'
import { drawText } from '../pixelFont'
import { isV2 } from '../version'
import { QUEUE_LOOKS, drawSitter } from '../art3'
import { drawRickshawHD } from '../art4'
import { drawBackdrop, type BackdropKey } from '../backdrops'
import { game } from '../state'
import { sfx, type Surface } from '../audio'
import { STUDY_ENERGY } from '../minigames/Flashcards'
import { WalkScene, type Interactable } from './WalkScene'

const ROOM_W = 300
const ARMY_GUARD: PersonLook = { skin: '#b9794f', hair: '#14100c', shirt: '#8a8a58', pants: '#6a6a42', hd: { hair: 'cap', hat: '#8a8a58', badge: true, beard: true, shoe: '#14100c' } }

/** Act 1: bedroom -> bustling street -> US Consulate. */
export class IndiaScene extends WalkScene {
  protected pagedV2 = true
  private thingsV2 = false

  protected get worldW(): number {
    return isV2() ? 960 : 980
  }
  private pal = PAL.india
  private rickshaws = [
    { x: 340, speed: 34, dir: 1 as 1 | -1 },
    { x: 780, speed: 46, dir: -1 as 1 | -1 },
    { x: 560, speed: 28, dir: 1 as 1 | -1 },
  ]

  protected onEnter(): void {
    this.thingsV2 = isV2()
    this.things = this.makeThings()
  }

  /** Interactable hot spots. Enhanced mode lines them up with the painted backdrops. */
  private makeThings(): Interactable[] {
    const v2 = isV2()
    return [
      { id: 'mom', ...(v2 ? { x: 205, y: 110, w: 58, h: 38 } : { x: 236, y: 110, w: 56, h: 38 }), label: 'Talk to Mom', use: () => this.open('dialogue', { npc: 'mom' }) },
      {
        id: 'bed', ...(v2 ? { x: 18, y: 112, w: 94, h: 36 } : { x: 36, y: 112, w: 116, h: 36 }),
        label: () => (game.flag('packed') ? 'Sleep' : 'Pack suitcases'),
        use: () => {
          if (!game.flag('packed')) return this.open('packer')
          game.sleep(game.has('bedding') ? 15 : 0)
          this.say(`Day ${game.get().day}. Energy restored.`)
        },
      },
      {
        id: 'desk', ...(v2 ? { x: 114, y: 112, w: 52, h: 36 } : { x: 188, y: 112, w: 48, h: 36 }), label: 'Study',
        use: () => (game.get().energy < STUDY_ENERGY ? this.say('Too tired to study.\nGet some chai or sleep.') : this.open('study')),
      },
      {
        id: 'chai', ...(v2 ? { x: 372, y: 100, w: 70, h: 48 } : { x: 452, y: 106, w: 70, h: 42 }), label: 'Chai (Rs 20)',
        use: () => {
          if (!game.spend(20)) return this.say('Not enough rupees for chai.')
          game.addEnergy(20)
          sfx.sip()
          this.say('Hot chai! Energy +20')
        },
      },
      {
        id: 'consulate', ...(v2 ? { x: 712, y: 100, w: 62, h: 48 } : { x: 842, y: 110, w: 26, h: 38 }), label: 'Visa interview',
        use: () => (game.flag('packed') ? this.open('visa') : this.say('Pack your suitcases first.\nCheck the bed.')),
      },
    ]
  }

  protected surfaceAt(x: number): Surface {
    return x < (isV2() ? VIEW_W : ROOM_W) ? 'wood' : 'stone'
  }

  protected tick(dt: number): void {
    if (isV2() !== this.thingsV2) {
      this.thingsV2 = isV2()
      this.things = this.makeThings()
    }
    const lo = isV2() ? VIEW_W : ROOM_W
    for (const r of this.rickshaws) {
      r.x += r.speed * r.dir * dt
      if (r.dir === 1 && r.x > this.worldW + 60) r.x = lo + 10
      if (r.dir === -1 && r.x < lo - 30) r.x = this.worldW + 30
    }
  }

  protected drawBackground(ctx: Ctx, engine: Engine): void {
    if (isV2()) return this.drawBackgroundV2(ctx, engine)
    const p = this.pal
    const ox = engine.camera.ox
    skyBands(ctx, p.skyTop, p.skyBot, FLOOR, 10)
    box(ctx, 250 - ox * 0.1, 26, 26, 26, '#fff0b8')
    // far + mid skyline parallax
    for (let i = 0; i < 14; i++) {
      const w = 26 + ((i * 7) % 18)
      drawBuilding(ctx, i * 60 - Math.round(ox * 0.3) - 20, FLOOR, w, 48 + ((i * 13) % 30), p.far, '#ffd98a', 100 + i)
    }
    for (let i = 0; i < 10; i++) {
      const w = 34 + ((i * 11) % 20)
      drawBuilding(ctx, i * 96 - Math.round(ox * 0.6) - 30, FLOOR, w, 38 + ((i * 17) % 26), p.mid, '#ffe3a0', 200 + i)
    }
  }

  // ------------------------------------------------------------ v2
  // Enhanced mode: three painted screens (bedroom | street | consulate), characters drawn on top.

  private static readonly SCREENS: BackdropKey[] = ['bedroom', 'street', 'consulate']

  private screen(engine: Engine): number {
    return Math.max(0, Math.min(2, Math.round(engine.camera.x / VIEW_W)))
  }

  private drawBackgroundV2(ctx: Ctx, engine: Engine): void {
    box(ctx, 0, 0, VIEW_W, VIEW_H, '#1a1118')
    const pg = this.screen(engine)
    drawBackdrop(ctx, IndiaScene.SCREENS[pg], Math.round(pg * VIEW_W - engine.camera.ox), 0)
  }

  /** Draws `fn` clipped to the area above `clipY` (a character standing behind a counter). */
  private behind(ctx: Ctx, x0: number, clipY: number, w: number, fn: () => void): void {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x0, 0, w, clipY)
    ctx.clip()
    fn()
    ctx.restore()
  }

  private drawWorldV2(ctx: Ctx, engine: Engine): void {
    const t = engine.time
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    const pg = this.screen(engine)
    if (pg === 0) {
      drawPerson(ctx, sx(225), FLOOR - 32, MOM, -1, 0, false)
    } else if (pg === 1) {
      // vendor behind the chai counter, shopkeeper behind his counter
      this.behind(ctx, sx(340), 118, 130, () => drawPerson(ctx, sx(396), 96, VENDOR, 1, 0, false))
      this.behind(ctx, sx(480), 127, 100, () => drawPerson(ctx, sx(521), 105, { ...VENDOR, shirt: '#d9c8a0', pants: '#4a4636' }, -1, 0, false))
      const [a, b] = [QUEUE_LOOKS[3], QUEUE_LOOKS[1]]
      drawSitter(ctx, sx(430), 144, a, 1, t, 1)
      drawSitter(ctx, sx(449), 144, b, -1, t, 2)
    } else {
      // officer in the guard booth window, a guard at the turnstile, the visa queue along the ropes
      this.behind(ctx, 0, 124, VIEW_W, () => {
        ctx.save()
        ctx.beginPath()
        ctx.rect(sx(640 + 181), 100, 23, 24)
        ctx.clip()
        drawPerson(ctx, sx(822), 96, OFFICER, -1, 0, false)
        ctx.restore()
      })
      drawPerson(ctx, sx(778), 118, ARMY_GUARD, -1, 0, false)
      for (let i = 0; i < 4; i++) drawPerson(ctx, sx(842 + i * 18), 118, QUEUE_LOOKS[(i + 1) % 5], -1, 0, false)
    }
  }

  protected drawForeground(ctx: Ctx, engine: Engine): void {
    if (!isV2()) return
    const t = engine.time
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    // autorickshaws drive along the road in front of the pavement (not through the bedroom)
    ctx.save()
    ctx.beginPath()
    ctx.rect(Math.max(0, sx(VIEW_W)), 0, VIEW_W, VIEW_H)
    ctx.clip()
    for (const r of this.rickshaws) drawRickshawHD(ctx, sx(r.x) - 33, VIEW_H - 2, t, r.dir)
    ctx.restore()
  }

  protected drawWorld(ctx: Ctx, engine: Engine): void {
    if (isV2()) return this.drawWorldV2(ctx, engine)
    const p = this.pal
    const t = engine.time
    const ox = engine.camera.ox
    const sx = (x: number) => Math.round(x - ox)

    // street ground
    box(ctx, 0, FLOOR, VIEW_W, 40, p.ground)
    box(ctx, 0, FLOOR, VIEW_W, 2, p.groundLine)
    for (let x = -((ox) % 24); x < VIEW_W; x += 24) box(ctx, x, FLOOR + 14, 12, 2, p.groundLine)
    // road lane (behind the player) with moving rickshaws
    box(ctx, 0, FLOOR - 9, VIEW_W, 9, '#6a3216')
    for (const r of this.rickshaws) drawRickshaw(ctx, sx(r.x), FLOOR - 1, t, r.dir)

    drawChaiStall(ctx, sx(460), FLOOR, t)
    drawPerson(ctx, sx(512), FLOOR - 32, VENDOR, -1, 0, false)
    for (const lx of [380, 520, 690, 780]) drawStreetLamp(ctx, sx(lx), FLOOR)
    drawConsulate(ctx, sx(790), FLOOR)
    drawText(ctx, 'CONSULATE', sx(790) + 29, FLOOR - 51, '#f6e7b4')

    // bedroom interior, drawn over the street so it reads as a room
    drawInterior(ctx, sx(0), sx(ROOM_W), p.wall, p.wallDark, '#8a5a30', '#a8743f')
    drawWindow(ctx, sx(214), 28, 34, 30, '#ffd98a', '#8a4118')
    drawFan(ctx, sx(120), 0, t)
    drawBed(ctx, sx(40), FLOOR)
    drawSuitcase(ctx, sx(112), FLOOR, true, '#d9532b')
    drawSuitcase(ctx, sx(142), FLOOR, true, '#2f7fb5')
    drawDesk(ctx, sx(190), FLOOR, t)
    // poster
    box(ctx, sx(12), 34, 20, 26, '#2f7fb5')
    box(ctx, sx(14), 36, 16, 12, '#f0b84a')
    box(ctx, sx(14), 50, 16, 2, '#fff3d6')
    box(ctx, sx(14), 54, 10, 2, '#fff3d6')
    drawPerson(ctx, sx(254), FLOOR - 32, MOM, -1, 0, false)
    // doorway frame at the room's edge
    box(ctx, sx(ROOM_W) - 3, 0, 3, FLOOR, '#6b3a1d')
  }
}
