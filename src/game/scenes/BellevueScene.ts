import { Engine, Rain, VIEW_W } from '../engine'
import {
  FLOOR, PAL, ROOMMATE, box, drawBuilding, drawBus, drawCoffeeCart, drawBusStop, drawInterior, drawMonitors, drawPerson,
  drawStove, drawStreetLamp, drawWindow, lerpColor, skyBands, type Ctx,
} from '../art'
import { isV2 } from '../version'
import {
  drawCook, drawGlow, drawMist, drawNight, drawPines, drawPuddle, drawReader, drawReflection,
} from '../art2'
import { drawText } from '../pixelFont'
import { game } from '../state'
import { sfx, type Surface } from '../audio'
import { WalkScene } from './WalkScene'

const APT_W = 420

/** Act 3: apartment hub -> rainy street -> B Line bus stop. */
export class BellevueScene extends WalkScene {
  protected readonly worldW = 900
  private pal = PAL.usa
  private busX = -200
  // v2 state
  private rm = { x: 122, st: 'cook' as 'cook' | 'toCouch' | 'read' | 'toStove', t: 0 }
  private splashCd = 0
  private static readonly PUDDLES = [505, 575, 700, 790]
  private static readonly LAMPS = [500, 700, 800, 870]

  protected cold(): boolean {
    return isV2() && this.player.x > APT_W && game.has('winter_jacket')
  }

  protected onEnter(engine: Engine): void {
    if (isV2()) window.setTimeout(() => sfx.keys(), 400) // keys in the apartment door
    this.rain = new Rain(engine.reducedMotion ? 60 : 110)
    this.rainMinX = APT_W
    this.things = [
      {
        id: 'roommate', x: 62, y: 106, w: 54, h: 42, label: 'Talk',
        use: () => {
          if (!game.flag('talkedRoommate') && game.has('pickles') && !game.flag('gavePickles')) {
            game.setFlag('gavePickles')
            game.addNetwork(1)
          }
          this.open('dialogue', { npc: 'roommate' })
        },
      },
      {
        id: 'stove', x: 136, y: 106, w: 48, h: 42, label: 'Cook',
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
              this.engine.particles.burst(158, FLOOR - 40, 10, 'rgba(240,244,250,0.8)', 26, 0.8)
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
        id: 'sofa', x: 326, y: 112, w: 64, h: 36, label: 'Rest',
        use: () => {
          game.sleep(game.has('bedding') ? 15 : 0)
          this.say(`Day ${game.get().day}. Rested up.`)
        },
      },
      {
        id: 'monitors', x: 248, y: 106, w: 62, h: 42, label: 'Code',
        use: () => {
          if (game.flag('bugFixed')) return this.say('Already shipped. Tests are green.')
          if (game.get().energy < 10) return this.say('Too tired to debug.\nEat, rest, or grab coffee.')
          this.open('code')
        },
      },
      {
        id: 'coffee', x: 436, y: 104, w: 56, h: 44, label: 'Coffee ($4)',
        use: () => {
          if (!game.spend(4)) return this.say('Not enough dollars for coffee.')
          game.addEnergy(25)
          sfx.sip()
          this.say('Flat white. Energy +25')
        },
      },
      {
        id: 'busstop', x: 600, y: 90, w: 62, h: 58, label: 'Board B Line',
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
    return x < APT_W ? 'carpet' : 'wet'
  }

  protected onExit(): void {
    this.rain = null
  }

  protected tick(dt: number): void {
    // standing outside without a winter jacket drains energy
    if (this.player.x > APT_W && !game.has('winter_jacket')) {
      game.addEnergy(-0.8 * dt)
      if (!this.freezeWarned) {
        this.freezeWarned = true
        this.say('Brr! No winter jacket.\nYou lose energy outside.')
      }
    }
    // rain ambience: muffled while you are indoors
    sfx.setRain(1, this.player.x < APT_W - 10 ? 0.85 : 0)
    // the bus arrives, waits at the stop, then leaves
    const cycle = this.sceneT % 16
    const near = Math.max(0.15, 1 - Math.abs(this.player.x - 610) / 520)
    if (this.lastCycle < 5 && cycle >= 5) {
      sfx.busChime(near)
      if (isV2() && near > 0.45) this.engine.camera.shake(1.6, 0.4) // the bus rumbles in
    }
    if (this.lastCycle < 10.2 && cycle >= 10.2) sfx.busDoor(near)
    this.lastCycle = cycle
    if (isV2()) this.tickV2(dt)
    const stopX = 470
    if (cycle < 5) this.busX = -200 + (stopX + 200) * (cycle / 5)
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
      if (rm.x >= 346) { rm.x = 346; rm.st = 'read'; rm.t = 0 }
    } else if (rm.st === 'read' && rm.t > 18) { rm.st = 'toStove'; rm.t = 0 }
    else if (rm.st === 'toStove') {
      rm.x -= 34 * dt
      if (rm.x <= 122) { rm.x = 122; rm.st = 'cook'; rm.t = 0 }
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
    const p = this.pal
    const ox = engine.camera.ox
    skyBands(ctx, p.skyTop, p.skyBot, FLOOR, 10)
    if (isV2()) drawPines(ctx, ox, 0.18, FLOOR, 46, 78, lerpColor(p.far, p.skyBot, 0.35), lerpColor(p.far, '#ffffff', 0.12), 11)
    for (let i = 0; i < 14; i++) {
      drawBuilding(ctx, i * 64 - Math.round(ox * 0.25) - 20, FLOOR, 30 + ((i * 9) % 22), 70 + ((i * 19) % 60), p.far, '#c9d7e2', 300 + i)
    }
    for (let i = 0; i < 10; i++) {
      drawBuilding(ctx, i * 92 - Math.round(ox * 0.55) - 30, FLOOR, 38 + ((i * 13) % 20), 44 + ((i * 23) % 40), p.mid, '#dfe9f1', 400 + i)
    }
    if (isV2()) {
      drawPines(ctx, ox, 0.42, FLOOR, 26, 48, '#33414f', '#455667', 29)
      drawMist(ctx, ox, engine.time, FLOOR - 40, 0.3, '200, 214, 228', 0.22)
      drawMist(ctx, ox, engine.time * 1.4, FLOOR - 14, 0.6, '210, 222, 234', 0.18)
    }
  }

  protected drawWorld(ctx: Ctx, engine: Engine): void {
    const p = this.pal
    const t = engine.time
    const ox = engine.camera.ox
    const sx = (x: number) => Math.round(x - ox)

    // wet street
    box(ctx, 0, FLOOR, VIEW_W, 40, p.ground)
    box(ctx, 0, FLOOR, VIEW_W, 2, p.groundLine)
    for (let x = -(ox % 30); x < VIEW_W; x += 30) box(ctx, x, FLOOR + 16, 14, 2, '#cdd8e2')
    box(ctx, 0, FLOOR - 7, VIEW_W, 7, '#2f3944')
    if (isV2()) {
      // wet asphalt: lights and the bus smear down into the road
      for (const lx of BellevueScene.LAMPS) {
        drawStreetLamp(ctx, sx(lx), FLOOR)
        drawReflection(ctx, sx(lx) + 1, 6, '255, 233, 168', 0.4, t, 26)
      }
      drawReflection(ctx, sx(458), 26, '255, 190, 110', 0.25, t, 18)
      drawReflection(ctx, sx(this.busX) + 92, 120, '110, 170, 230', 0.22, t, 16)
      drawReflection(ctx, sx(630), 40, '240, 184, 74', 0.2, t, 14)
      for (const px of BellevueScene.PUDDLES) drawPuddle(ctx, sx(px), 34, t, px)
    }
    drawCoffeeCart(ctx, sx(438), FLOOR, t)
    drawBus(ctx, sx(this.busX), FLOOR - 1, t)
    drawBusStop(ctx, sx(610), FLOOR, t)

    // apartment interior
    drawInterior(ctx, sx(0), sx(APT_W), '#b9c6d2', '#8fa0b0', '#6a6258', '#857b6e')
    drawWindow(ctx, sx(214), 26, 40, 32, '#8ea1b3', '#4a5866')
    for (let i = 0; i < 5; i++) box(ctx, sx(218 + i * 8), 28 + ((i * 7 + Math.floor(t * 30)) % 24), 1, 4, '#d5e2ee') // rain on glass
    drawWindow(ctx, sx(40), 26, 40, 32, '#8ea1b3', '#4a5866')
    if (isV2()) this.drawRoommateV2(ctx, sx, t)
    else drawPerson(ctx, sx(80), FLOOR - 32, ROOMMATE, 1, 0, false)
    if (isV2()) this.drawApartmentPropsV2(ctx, sx)
    drawStove(ctx, sx(142), FLOOR, t)
    drawMonitors(ctx, sx(252), FLOOR, t)
    // couch
    box(ctx, sx(330), FLOOR - 32, 56, 16, '#7a6a8a')
    box(ctx, sx(330), FLOOR - 24, 56, 8, '#8f7fa0')
    box(ctx, sx(APT_W) - 3, 0, 3, FLOOR, '#4a5866')
    box(ctx, sx(603), FLOOR - 70, 44, 11, '#14101c')
    drawText(ctx, 'B LINE', sx(607), FLOOR - 68, '#ffe9a8')
  }

  private drawRoommateV2(ctx: Ctx, sx: (x: number) => number, t: number): void {
    const rm = this.rm
    if (rm.st === 'cook') drawCook(ctx, sx(rm.x), FLOOR - 32, ROOMMATE, t)
    else if (rm.st === 'read') drawReader(ctx, sx(rm.x), FLOOR - 40, ROOMMATE, t)
    else drawPerson(ctx, sx(rm.x), FLOOR - 32, ROOMMATE, rm.st === 'toCouch' ? 1 : -1, Math.floor(t * 8) % 4, true)
  }

  private drawApartmentPropsV2(ctx: Ctx, sx: (x: number) => number): void {
    // coat on the wall hook and the school backpack by the door
    box(ctx, sx(8), 52, 18, 3, '#4a3b2e')
    box(ctx, sx(14), 55, 2, 2, '#2a2218')
    box(ctx, sx(8), 56, 16, 22, '#2b3440')
    box(ctx, sx(8), 56, 16, 5, '#3b4654')
    box(ctx, sx(10), 66, 12, 1, '#1d242d')
    box(ctx, sx(10), 72, 12, 1, '#1d242d')
    box(ctx, sx(14), FLOOR - 20, 12, 20, '#d9532b')
    box(ctx, sx(14), FLOOR - 20, 12, 3, '#f08a4b')
    box(ctx, sx(17), FLOOR - 9, 6, 5, '#a83c1c')
    // refrigerator behind the stove, hood light above
    box(ctx, sx(176), FLOOR - 60, 22, 60, '#c9d2dc')
    box(ctx, sx(176), FLOOR - 60, 22, 2, '#e6ecf2')
    box(ctx, sx(176), FLOOR - 36, 22, 1, '#8a95a3')
    box(ctx, sx(193), FLOOR - 52, 2, 10, '#6a7582')
    box(ctx, sx(193), FLOOR - 30, 2, 10, '#6a7582')
    box(ctx, sx(142), FLOOR - 62, 30, 6, '#6a5a4a') // range hood
    // floor lamp by the couch
    box(ctx, sx(405), FLOOR - 50, 2, 50, '#4a4038')
    box(ctx, sx(399), FLOOR - 58, 14, 9, '#f2c36a')
    box(ctx, sx(399), FLOOR - 58, 14, 2, '#ffe2a0')
  }

  protected drawForeground(ctx: Ctx, engine: Engine): void {
    if (!isV2()) return
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    const dark = this.darkness()
    drawNight(ctx, dark)
    // lights punch through the dusk
    const k = 0.5 + dark
    drawGlow(ctx, sx(406), FLOOR - 54, 46, '255, 200, 110', 0.4 * k)
    drawGlow(ctx, sx(157), FLOOR - 50, 26, '255, 210, 130', 0.3 * k)
    drawGlow(ctx, sx(278), FLOOR - 32, 34, '111, 208, 255', 0.4 * k) // the monitors
    // cyan spill onto the desk and floor
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = `rgba(111, 208, 255, ${(0.07 * k).toFixed(3)})`
    for (let i = 0; i < 24; i++) ctx.fillRect(sx(262) - i * 2, FLOOR - 26 + i, 40 + i * 3, 1)
    ctx.restore()
    for (const lx of BellevueScene.LAMPS) drawGlow(ctx, sx(lx) + 1, FLOOR - 40, 24, '255, 226, 150', 0.5 * k)
  }
}
