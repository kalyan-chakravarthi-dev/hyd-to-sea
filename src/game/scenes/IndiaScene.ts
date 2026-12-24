import { Engine, VIEW_W } from '../engine'
import {
  FLOOR, MOM, PAL, VENDOR, box, drawChaiStall, drawPerson, drawBed, drawBuilding, drawConsulate, drawDesk, drawFan, drawInterior, drawRickshaw,
  drawStreetLamp, drawSuitcase, drawWindow, skyBands, type Ctx,
} from '../art'
import { drawText } from '../pixelFont'
import { isV2 } from '../version'
import { drawCharminar, drawDustShaft, drawGlow, drawPowerLines } from '../art2'
import { game } from '../state'
import { sfx, type Surface } from '../audio'
import { STUDY_ENERGY } from '../minigames/Flashcards'
import { WalkScene } from './WalkScene'

const ROOM_W = 300

/** Act 1: bedroom -> bustling street -> US Consulate. */
export class IndiaScene extends WalkScene {
  protected readonly worldW = 980
  private pal = PAL.india
  private rickshaws = [
    { x: 340, speed: 34, dir: 1 as 1 | -1 },
    { x: 780, speed: 46, dir: -1 as 1 | -1 },
    { x: 560, speed: 28, dir: 1 as 1 | -1 },
  ]

  protected onEnter(): void {
    this.things = [
      { id: 'mom', x: 236, y: 110, w: 56, h: 38, label: 'Talk to Mom', use: () => this.open('dialogue', { npc: 'mom' }) },
      {
        id: 'bed', x: 36, y: 112, w: 116, h: 36,
        label: () => (game.flag('packed') ? 'Sleep' : 'Pack suitcases'),
        use: () => {
          if (!game.flag('packed')) return this.open('packer')
          game.sleep(game.has('bedding') ? 15 : 0)
          this.say(`Day ${game.get().day}. Energy restored.`)
        },
      },
      {
        id: 'desk', x: 188, y: 112, w: 48, h: 36, label: 'Study',
        use: () => (game.get().energy < STUDY_ENERGY ? this.say('Too tired to study.\nGet some chai or sleep.') : this.open('study')),
      },
      {
        id: 'chai', x: 452, y: 106, w: 70, h: 42, label: 'Chai (Rs 20)',
        use: () => {
          if (!game.spend(20)) return this.say('Not enough rupees for chai.')
          game.addEnergy(20)
          sfx.sip()
          this.say('Hot chai! Energy +20')
        },
      },
      {
        id: 'consulate', x: 842, y: 110, w: 26, h: 38, label: 'Visa interview',
        use: () => (game.flag('packed') ? this.open('visa') : this.say('Pack your suitcases first.\nCheck the bed.')),
      },
    ]
  }

  protected surfaceAt(x: number): Surface {
    return x < ROOM_W ? 'wood' : 'stone'
  }

  protected tick(dt: number): void {
    for (const r of this.rickshaws) {
      r.x += r.speed * r.dir * dt
      if (r.dir === 1 && r.x > this.worldW + 60) r.x = ROOM_W + 10
      if (r.dir === -1 && r.x < ROOM_W - 30) r.x = this.worldW + 30
    }
  }

  protected drawBackground(ctx: Ctx, engine: Engine): void {
    const p = this.pal
    const ox = engine.camera.ox
    skyBands(ctx, p.skyTop, p.skyBot, FLOOR, 10)
    box(ctx, 250 - ox * 0.1, 26, 26, 26, '#fff0b8')
    // far + mid skyline parallax
    for (let i = 0; i < 14; i++) {
      const w = 26 + ((i * 7) % 18)
      drawBuilding(ctx, i * 60 - Math.round(ox * 0.3) - 20, FLOOR, w, 48 + ((i * 13) % 30), p.far, '#ffd98a', 100 + i)
    }
    if (isV2()) {
      // v2: Charminar hangs in the haze behind the nearer blocks
      drawCharminar(ctx, 170 - Math.round(ox * 0.15), FLOOR, '#c98240', '#e0a05c', '#94521f')
    }
    for (let i = 0; i < 10; i++) {
      const w = 34 + ((i * 11) % 20)
      drawBuilding(ctx, i * 96 - Math.round(ox * 0.6) - 30, FLOOR, w, 38 + ((i * 17) % 26), p.mid, '#ffe3a0', 200 + i)
    }
    if (isV2()) drawPowerLines(ctx, ox, engine.time, 0.85, '#3a2414', '#4a2c18')
  }

  protected drawForeground(ctx: Ctx, engine: Engine): void {
    if (!isV2()) return
    const t = engine.time
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    if (sx(ROOM_W) <= 0) return
    // late-afternoon light pours through the window and catches the dust
    drawDustShaft(ctx, sx(214), 28, 34, 30, t)
    // the laptop screen throws a little cool light over the desk
    drawGlow(ctx, sx(203), FLOOR - 24, 16, '111, 208, 255', 0.22)
    // warm wash over the room
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = 'rgba(255, 160, 60, 0.05)'
    ctx.fillRect(Math.max(0, sx(0)), 0, Math.max(0, Math.min(VIEW_W, sx(ROOM_W)) - Math.max(0, sx(0))), FLOOR)
    ctx.restore()
  }

  protected drawWorld(ctx: Ctx, engine: Engine): void {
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
