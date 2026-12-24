import { Engine, Rain, VIEW_H, VIEW_W } from '../engine'
import {
  FLOOR, PAL, ROOMMATE, box, drawBuilding, drawBus, drawCoffeeCart, drawBusStop, drawInterior, drawMonitors, drawPerson,
  drawStove, drawWindow, skyBands, type Ctx,
} from '../art'
import { isV2 } from '../version'
import {
  drawCook, drawGlow, drawNight, drawReader,
} from '../art2'
import { drawBusV2 } from '../art3'
import { drawCoffeeCartHD } from '../art4'
import { drawText } from '../pixelFont'
import { game } from '../state'
import { sfx, type Surface } from '../audio'
import { WalkScene, type Interactable } from './WalkScene'
import { drawBackdrop } from '../backdrops'

const APT_W = 420

/** Act 3: apartment hub -> rainy street -> B Line bus stop. */
export class BellevueScene extends WalkScene {
  protected pagedV2 = true
  private thingsV2 = false

  protected get worldW(): number {
    return isV2() ? 640 : 900
  }

  /** Where the apartment ends and the street begins. */
  private get aptW(): number {
    return isV2() ? VIEW_W : APT_W
  }
  private pal = PAL.usa
  private busX = -200
  // v2 state
  private rm = { x: 70, st: 'cook' as 'cook' | 'toCouch' | 'read' | 'toStove', t: 0 }
  private splashCd = 0
  private static readonly PUDDLES = [380, 470, 560]

  protected cold(): boolean {
    return isV2() && this.player.x > this.aptW && game.has('winter_jacket')
  }

  protected onEnter(engine: Engine): void {
    if (isV2()) window.setTimeout(() => sfx.keys(), 400) // keys in the apartment door
    this.rain = new Rain(engine.reducedMotion ? 60 : 110)
    this.rainMinX = this.aptW
    this.things = this.makeThings()
  }

  /** Hot spots. Enhanced mode lines them up with the painted apartment and bus stop. */
  private makeThings(): Interactable[] {
    this.thingsV2 = isV2()
    const v2 = isV2()
    return [
      {
        id: 'roommate', ...(v2 ? { x: this.rm.x - 14, y: 106, w: 54, h: 42 } : { x: 62, y: 106, w: 54, h: 42 }), label: 'Talk',
        use: () => {
          if (!game.flag('talkedRoommate') && game.has('pickles') && !game.flag('gavePickles')) {
            game.setFlag('gavePickles')
            game.addNetwork(1)
          }
          this.open('dialogue', { npc: 'roommate' })
        },
      },
      {
        id: 'stove', ...(v2 ? { x: 68, y: 106, w: 56, h: 42 } : { x: 136, y: 106, w: 48, h: 42 }), label: 'Cook',
        use: () => {
          if (game.has('pressure_cooker')) {
            if (!game.spend(3)) return this.say('Not enough dollars for groceries.')
            const gain = 30 + (game.has('spice_box') ? 10 : 0)
            game.addEnergy(gain)
            game.incFlag('cookCount')
            sfx.whistle(3)
            if (isV2()) {
              this.engine.camera.shake(1.2, 0.25)
              this.engine.hitstop(0.06)
              this.engine.particles.burst(v2 ? 90 : 158, FLOOR - 40, 10, 'rgba(240,244,250,0.8)', 26, 0.8)
            }
            this.say(`Three whistles! Dinner for $3.\nEnergy +${gain}`)
          } else {
            if (!game.spend(15)) return this.say('Not enough dollars for takeout.')
            game.addEnergy(25)
            this.say('No cooker, so takeout: $15.\nEnergy +25')
          }
        },
      },
      {
        id: 'sofa', ...(v2 ? { x: 134, y: 112, w: 76, h: 36 } : { x: 326, y: 112, w: 64, h: 36 }), label: 'Rest',
        use: () => {
          game.sleep(game.has('bedding') ? 15 : 0)
          this.say(`Day ${game.get().day}. Rested up.`)
        },
      },
      {
        id: 'monitors', ...(v2 ? { x: 250, y: 106, w: 68, h: 42 } : { x: 248, y: 106, w: 62, h: 42 }), label: 'Code',
        use: () => {
          if (game.flag('bugFixed')) return this.say('Already shipped. Tests are green.')
          if (game.get().energy < 10) return this.say('Too tired to debug.\nEat, rest, or grab coffee.')
          this.open('code')
        },
      },
      {
        id: 'coffee', ...(v2 ? { x: 548, y: 104, w: 56, h: 44 } : { x: 436, y: 104, w: 56, h: 44 }), label: 'Coffee ($4)',
        use: () => {
          if (!game.spend(4)) return this.say('Not enough dollars for coffee.')
          game.addEnergy(25)
          sfx.sip()
          this.say('Flat white. Energy +25')
        },
      },
      {
        id: 'busstop', ...(v2 ? { x: 380, y: 90, w: 84, h: 58 } : { x: 600, y: 90, w: 62, h: 58 }), label: 'Board B Line',
        use: () => {
          if (!game.flag('bugFixed')) return this.say('Fix the bug on your desk\nbefore the interview.')
          if (!this.busAtStop()) return this.say('The B Line is not here.\nWait for it to arrive.')
          if (!game.has('orca_card')) return this.say('You need an ORCA card.')
          if (!game.spend(2.75)) return this.say('Not enough dollars for the fare.')
          sfx.orcaTap()
          this.say('Beep! ORCA tapped. $2.75')
          this.engine.goTo('interview')
        },
      },
    ]
  }

  private busAtStop(): boolean {
    const c = this.sceneT % 16
    return c >= 5 && c < 11
  }

  private freezeWarned = false
  private lastCycle = 0

  protected surfaceAt(x: number): Surface {
    return x < this.aptW ? 'carpet' : 'wet'
  }

  protected onExit(): void {
    this.rain = null
  }

  protected tick(dt: number): void {
    if (isV2() !== this.thingsV2) {
      this.things = this.makeThings()
      this.rainMinX = this.aptW
    }
    // standing outside without a winter jacket drains energy
    if (this.player.x > this.aptW && !game.has('winter_jacket')) {
      game.addEnergy(-0.8 * dt)
      if (!this.freezeWarned) {
        this.freezeWarned = true
        this.say('Brr! No winter jacket.\nYou lose energy outside.')
      }
    }
    // rain ambience: muffled while you are indoors
    sfx.setRain(1, this.player.x < this.aptW - 10 ? 0.85 : 0)
    // the bus arrives, waits at the stop, then leaves
    const cycle = this.sceneT % 16
    const near = Math.max(0.15, 1 - Math.abs(this.player.x - (isV2() ? 424 : 610)) / 520)
    if (this.lastCycle < 5 && cycle >= 5) {
      sfx.busChime(near)
      if (isV2() && near > 0.45) this.engine.camera.shake(1.6, 0.4) // the bus rumbles in
    }
    if (this.lastCycle < 10.2 && cycle >= 10.2) sfx.busDoor(near)
    this.lastCycle = cycle
    if (isV2()) this.tickV2(dt)
    const stopX = isV2() ? 284 : 470
    const startX = isV2() ? 118 : -200
    if (cycle < 5) this.busX = startX + (stopX - startX) * (cycle / 5)
    else if (cycle < 11) this.busX = stopX
    else this.busX = stopX + (this.worldW + 200 - stopX) * ((cycle - 11) / 5)
  }

  private tickV2(dt: number): void {
    // roommate loop: cook -> walk to the couch -> read -> walk back
    const rm = this.rm
    rm.t += dt
    if (rm.st === 'cook' && rm.t > 14) { rm.st = 'toCouch'; rm.t = 0 }
    else if (rm.st === 'toCouch') {
      rm.x += 34 * dt
      if (rm.x >= 150) { rm.x = 150; rm.st = 'read'; rm.t = 0 }
    } else if (rm.st === 'read' && rm.t > 18) { rm.st = 'toStove'; rm.t = 0 }
    else if (rm.st === 'toStove') {
      rm.x -= 34 * dt
      if (rm.x <= 70) { rm.x = 70; rm.st = 'cook'; rm.t = 0 }
    }
    const th = this.things.find((x) => x.id === 'roommate')
    if (th) th.x = rm.x - 14
    // puddles splash
    this.splashCd -= dt
    const pcx = this.player.x + this.player.w / 2
    const moving = this.engine.input.axisX() !== 0 && this.player.onGround
    if (moving && this.splashCd <= 0) {
      for (const px of BellevueScene.PUDDLES) {
        if (Math.abs(pcx - px) < 15) {
          this.splashCd = 0.26
          sfx.splash()
          this.engine.particles.burst(pcx, FLOOR + 5, 9, '#cfe3f5', 42, 0.45)
          break
        }
      }
    }
  }

  /** 0 = early evening, higher as the days tick over. */
  private darkness(): number {
    return Math.min(0.58, 0.12 + (game.get().day - 1) * 0.07)
  }

  protected drawBackground(ctx: Ctx, engine: Engine): void {
    if (isV2()) return this.drawBackgroundV2(ctx, engine)
    const p = this.pal
    const ox = engine.camera.ox
    skyBands(ctx, p.skyTop, p.skyBot, FLOOR, 10)
    for (let i = 0; i < 14; i++) {
      drawBuilding(ctx, i * 64 - Math.round(ox * 0.25) - 20, FLOOR, 30 + ((i * 9) % 22), 70 + ((i * 19) % 60), p.far, '#c9d7e2', 300 + i)
    }
    for (let i = 0; i < 10; i++) {
      drawBuilding(ctx, i * 92 - Math.round(ox * 0.55) - 30, FLOOR, 38 + ((i * 13) % 20), 44 + ((i * 23) % 40), p.mid, '#dfe9f1', 400 + i)
    }
  }

  protected drawWorld(ctx: Ctx, engine: Engine): void {
    if (isV2()) return this.drawWorldV2(ctx, engine)
    const p = this.pal
    const t = engine.time
    const ox = engine.camera.ox
    const sx = (x: number) => Math.round(x - ox)

    // wet street
    box(ctx, 0, FLOOR, VIEW_W, 40, p.ground)
    box(ctx, 0, FLOOR, VIEW_W, 2, p.groundLine)
    for (let x = -(ox % 30); x < VIEW_W; x += 30) box(ctx, x, FLOOR + 16, 14, 2, '#cdd8e2')
    box(ctx, 0, FLOOR - 7, VIEW_W, 7, '#2f3944')
    drawCoffeeCart(ctx, sx(438), FLOOR, t)
    drawBus(ctx, sx(this.busX), FLOOR - 1, t)
    drawBusStop(ctx, sx(610), FLOOR, t)

    // apartment interior
    drawInterior(ctx, sx(0), sx(APT_W), '#b9c6d2', '#8fa0b0', '#6a6258', '#857b6e')
    drawWindow(ctx, sx(214), 26, 40, 32, '#8ea1b3', '#4a5866')
    for (let i = 0; i < 5; i++) box(ctx, sx(218 + i * 8), 28 + ((i * 7 + Math.floor(t * 30)) % 24), 1, 4, '#d5e2ee') // rain on glass
    drawWindow(ctx, sx(40), 26, 40, 32, '#8ea1b3', '#4a5866')
    drawPerson(ctx, sx(80), FLOOR - 32, ROOMMATE, 1, 0, false)
    drawStove(ctx, sx(142), FLOOR, t)
    drawMonitors(ctx, sx(252), FLOOR, t)
    // couch
    box(ctx, sx(330), FLOOR - 32, 56, 16, '#7a6a8a')
    box(ctx, sx(330), FLOOR - 24, 56, 8, '#8f7fa0')
    box(ctx, sx(APT_W) - 3, 0, 3, FLOOR, '#4a5866')
    box(ctx, sx(603), FLOOR - 70, 44, 11, '#14101c')
    drawText(ctx, 'B LINE', sx(607), FLOOR - 68, '#ffe9a8')
  }

  private screen(engine: Engine): number {
    return Math.max(0, Math.min(1, Math.round(engine.camera.x / VIEW_W)))
  }

  private drawBackgroundV2(ctx: Ctx, engine: Engine): void {
    box(ctx, 0, 0, VIEW_W, VIEW_H, '#0b111c')
    const x = Math.round(this.screen(engine) * VIEW_W - engine.camera.ox)
    if (this.screen(engine) === 0) drawBackdrop(ctx, 'apartment', x, 19)
    else drawBackdrop(ctx, 'bstreet', x, 0)
  }

  private drawWorldV2(ctx: Ctx, engine: Engine): void {
    const t = engine.time
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    if (this.screen(engine) === 0) {
      this.drawRoommateV2(ctx, sx, t)
    } else {
      drawCoffeeCartHD(ctx, sx(556), FLOOR, t)
      // the B Line pulls in on the far lane, nose to the right (behind the student)
      ctx.save()
      ctx.beginPath()
      ctx.rect(Math.max(0, sx(VIEW_W)), 0, VIEW_W, VIEW_H)
      ctx.clip()
      ctx.translate(sx(this.busX + 78) + 124, 0)
      ctx.scale(-1, 1)
      drawBusV2(ctx, 0, 171, t)
      ctx.restore()
    }
  }

  private drawRoommateV2(ctx: Ctx, sx: (x: number) => number, t: number): void {
    const rm = this.rm
    if (rm.st === 'cook') drawCook(ctx, sx(rm.x), FLOOR - 32, ROOMMATE, t)
    else if (rm.st === 'read') drawReader(ctx, sx(rm.x), 102, ROOMMATE, t)
    else drawPerson(ctx, sx(rm.x), FLOOR - 32, ROOMMATE, rm.st === 'toCouch' ? 1 : -1, Math.floor(t * 8) % 4, true)
  }

  protected drawForeground(ctx: Ctx, engine: Engine): void {
    if (!isV2()) return
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    if (this.screen(engine) === 1) drawGlow(ctx, sx(this.busX + 78) + 120, 160, 12, '255, 240, 190', 0.45) // headlights
    // later days are darker
    drawNight(ctx, this.darkness() * 0.7)
  }
}
