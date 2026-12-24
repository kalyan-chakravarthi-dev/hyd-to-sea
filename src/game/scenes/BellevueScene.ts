import { Engine, Rain, VIEW_H, VIEW_W } from '../engine'
import {
  FLOOR, PAL, ROOMMATE, box, drawBuilding, drawBus, drawCoffeeCart, drawBusStop, drawInterior, drawMonitors, drawPerson,
  drawStove, drawWindow, lerpColor, rng, skyBands, type Ctx,
} from '../art'
import { isV2 } from '../version'
import {
  drawCook, drawGlow, drawMist, drawNight, drawPines, drawPuddle, drawReader, drawReflection,
} from '../art2'
import { drawBin, drawBrickBlock, drawBusShelter, drawBusV2, drawLampV2, drawSidewalk, drawSkyscraper, drawTree } from '../art3'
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

  private drawBackgroundV2(ctx: Ctx, engine: Engine): void {
    const ox = engine.camera.ox
    const t = engine.time
    // heavy rain-cloud sky
    const bands = 16
    for (let i = 0; i < bands; i++) box(ctx, 0, Math.floor((FLOOR / bands) * i), VIEW_W, Math.ceil(FLOOR / bands) + 1, lerpColor('#4a5a6c', '#8ea0b0', i / (bands - 1)))
    const cr = rng(3)
    for (let i = 0; i < 9; i++) {
      const cx = ((i * 83 - Math.round(ox * 0.04) - t * 3) % (VIEW_W + 120) + VIEW_W + 120) % (VIEW_W + 120) - 60
      const cy = 12 + Math.floor(cr() * 40)
      box(ctx, cx, cy, 70, 8, 'rgba(60,74,90,0.35)')
      box(ctx, cx + 10, cy - 4, 46, 6, 'rgba(60,74,90,0.3)')
    }
    drawPines(ctx, ox, 0.12, FLOOR, 60, 96, '#566a72', '#6a808a', 11)
    // downtown towers in the haze
    for (let i = Math.floor((ox * 0.22) / 54) - 1; i < Math.floor((ox * 0.22) / 54) + 8; i++) {
      drawSkyscraper(ctx, i * 54 - Math.round(ox * 0.22), FLOOR, 22 + ((i * 7) % 3) * 6, 54 + ((i * 29) % 5) * 12, '#5e7080', 300 + i)
    }
    ctx.fillStyle = 'rgba(150, 170, 188, 0.35)'
    ctx.fillRect(0, 60, VIEW_W, FLOOR - 60)
    drawPines(ctx, ox, 0.26, FLOOR, 44, 80, '#465a64', '#5a707a', 29)
    drawMist(ctx, ox, t, FLOOR - 60, 0.2, '190, 206, 220', 0.2)
    // brick + clapboard blocks
    const walls: Array<[string, string, boolean]> = [['#7a4a46', '#4a3a3e', false], ['#8a7a68', '#4a4a50', true], ['#5a6a7c', '#3a4654', true], ['#7a4a46', '#4a3a3e', false]]
    for (let i = Math.floor((ox * 0.5) / 100) - 1; i < Math.floor((ox * 0.5) / 100) + 5; i++) {
      const [wall, trim, siding] = walls[((i % 4) + 4) % 4]
      drawBrickBlock(ctx, i * 100 - Math.round(ox * 0.5), FLOOR, 92, 70 + ((i * 13) % 3) * 12, wall, trim, 500 + i, siding)
    }
    ctx.fillStyle = 'rgba(150, 170, 188, 0.2)'
    ctx.fillRect(0, 80, VIEW_W, FLOOR - 80)
    for (let i = Math.floor((ox * 0.72) / 120) - 1; i < Math.floor((ox * 0.72) / 120) + 5; i++) {
      drawTree(ctx, i * 120 + 40 - Math.round(ox * 0.72), FLOOR, 64 + ((i * 7) % 3) * 8, '#2f4a3c', '#46644c', '#223a2e')
    }
    drawMist(ctx, ox, t * 1.3, FLOOR - 26, 0.6, '200, 214, 228', 0.16)
  }

  private drawWorldV2(ctx: Ctx, engine: Engine): void {
    const t = engine.time
    const ox = engine.camera.ox
    const sx = (x: number) => Math.round(x - ox)
    drawSidewalk(ctx, ox, '#6c7a88', '#56626f', '#4a5460', '#2a323c')
    for (let x = -(ox % 44); x < VIEW_W; x += 44) box(ctx, x, FLOOR + 30, 20, 1, '#aab8c6')
    // road shine, lamp + shelter + bus reflections
    for (const lx of BellevueScene.LAMPS) drawReflection(ctx, sx(lx) + 14, 8, '255, 230, 160', 0.35, t, 26, FLOOR + 14)
    drawReflection(ctx, sx(633), 40, '255, 226, 150', 0.3, t, 22, FLOOR + 14)
    const bx = sx(this.busX + 78)
    drawReflection(ctx, bx + 62, 120, '120, 170, 220', 0.2, t, 16, VIEW_H - 14)
    drawReflection(ctx, bx + 4, 8, '255, 240, 180', 0.35, t, 10, VIEW_H - 12)
    drawReflection(ctx, bx + 120, 6, '255, 60, 60', 0.3, t, 10, VIEW_H - 12)
    for (const px of BellevueScene.PUDDLES) drawPuddle(ctx, sx(px), 34, t, px)
    for (const px of [470, 640, 760]) drawPuddle(ctx, sx(px), 44, t, px + 3, FLOOR + 22)
    // street-front: coffee cart, shelter, waiting rider, bin, lamps
    drawCoffeeCart(ctx, sx(438), FLOOR, t)
    drawBusShelter(ctx, sx(598), FLOOR, t, true)
    drawText(ctx, 'B LINE', sx(598) + 74, FLOOR - 47, '#ffffff')
    drawPerson(ctx, sx(652), FLOOR - 32, { skin: '#c99870', hair: '#4a3020', shirt: '#6a6a4a', pants: '#2a2a34' }, -1, 0, false)
    drawBin(ctx, sx(574), FLOOR, '#5a646e')
    for (const lx of BellevueScene.LAMPS) drawLampV2(ctx, sx(lx), FLOOR, true, t)

    this.drawApartmentV2(ctx, sx, t)
  }

  private drawApartmentV2(ctx: Ctx, sx: (x: number) => number, t: number): void {
    const x0 = Math.max(0, sx(0))
    const x1 = Math.min(VIEW_W, sx(APT_W))
    if (x1 <= x0) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(x0, 0, x1 - x0, VIEW_H)
    ctx.clip()
    box(ctx, sx(0), 0, APT_W, FLOOR, '#5e6e82')
    box(ctx, sx(0), 0, APT_W, 8, '#4a586a')
    box(ctx, sx(0), FLOOR - 4, APT_W, 4, '#46546a')
    box(ctx, sx(0), FLOOR, APT_W, VIEW_H - FLOOR, '#6a4a30')
    for (let x = 0; x < APT_W; x += 22) box(ctx, sx(x), FLOOR, 1, VIEW_H - FLOOR, '#563a24')
    box(ctx, sx(0), FLOOR + 10, APT_W, 1, '#563a24')
    box(ctx, sx(0), FLOOR + 22, APT_W, 1, '#563a24')
    // front door, coat and backpack
    box(ctx, sx(2), 44, 24, FLOOR - 44, '#7a4a26')
    box(ctx, sx(5), 48, 18, 40, '#8a5a30')
    box(ctx, sx(5), 94, 18, 46, '#8a5a30')
    box(ctx, sx(21), 92, 3, 3, '#d8c070')
    box(ctx, sx(30), 50, 18, 3, '#4a3b2e')
    box(ctx, sx(32), 53, 14, 24, '#2b3440')
    box(ctx, sx(32), 53, 14, 6, '#3b4654')
    box(ctx, sx(34), 62, 10, 1, '#1d242d')
    box(ctx, sx(34), 69, 10, 1, '#1d242d')
    box(ctx, sx(36), FLOOR - 20, 12, 20, '#d9532b')
    box(ctx, sx(36), FLOOR - 20, 12, 3, '#f08a4b')
    box(ctx, sx(39), FLOOR - 9, 6, 5, '#a83c1c')
    // windows (rain, lit skyline) with curtains
    const win = (wx: number, w: number) => {
      box(ctx, sx(wx - 3), 22, w + 6, 40, '#2a323e')
      box(ctx, sx(wx), 25, w, 34, '#1c2a3e')
      for (let i = 0; i < 9; i++) box(ctx, sx(wx + 3 + i * 4), 44 + ((i * 7) % 12), 3, 15 - ((i * 7) % 12), '#14202e')
      for (let i = 0; i < 7; i++) box(ctx, sx(wx + 4 + i * 5), 46 + ((i * 5) % 11), 1, 1, '#e8c27a')
      for (let i = 0; i < 12; i++) {
        const rx = (i * 11 + Math.floor(t * 40)) % w
        const ry = (i * 17 + Math.floor(t * 90)) % 34
        box(ctx, sx(wx + rx), 25 + ry, 1, 4, 'rgba(190,210,230,0.6)')
      }
      box(ctx, sx(wx + Math.floor(w / 2)), 25, 1, 34, '#2a323e')
      box(ctx, sx(wx - 3), 22, 8, 40, '#6a4a7a')
      box(ctx, sx(wx + w - 5), 22, 8, 40, '#6a4a7a')
      for (let i = 0; i < 40; i += 4) {
        box(ctx, sx(wx - 2), 22 + i, 1, 3, '#503a60')
        box(ctx, sx(wx + w - 3), 22 + i, 1, 3, '#503a60')
      }
    }
    win(58, 38)
    win(214, 44)
    box(ctx, sx(224), 55, 8, 5, '#a85a30') // plant on the sill
    box(ctx, sx(226), 49, 4, 6, '#3f8f4a')
    // kitchen: upper cabinets, hood, backsplash, counter, shelf, fridge
    box(ctx, sx(100), 34, 50, 22, '#6a4a2e')
    for (let i = 0; i < 3; i++) box(ctx, sx(102 + i * 16), 36, 14, 18, '#7a5632')
    box(ctx, sx(120), 56, 40, 4, '#8a7a68')
    for (let ty = 62; ty < FLOOR - 30; ty += 5) {
      for (let tx = 104; tx < 178; tx += 6) box(ctx, sx(tx), ty, 5, 4, '#e8e4d8')
    }
    box(ctx, sx(98), FLOOR - 24, 82, 24, '#8a6a42')
    for (let i = 0; i < 4; i++) box(ctx, sx(100 + i * 20), FLOOR - 21, 18, 18, '#9a7a50')
    box(ctx, sx(96), FLOOR - 26, 86, 3, '#b8b0a0')
    box(ctx, sx(176), FLOOR - 62, 22, 62, '#c9d2dc')
    box(ctx, sx(176), FLOOR - 62, 22, 2, '#e6ecf2')
    box(ctx, sx(176), FLOOR - 38, 22, 1, '#8a95a3')
    box(ctx, sx(193), FLOOR - 54, 2, 10, '#6a7582')
    box(ctx, sx(193), FLOOR - 32, 2, 10, '#6a7582')
    box(ctx, sx(180), FLOOR - 52, 5, 6, '#e8d8a0')
    box(ctx, sx(142), FLOOR - 64, 30, 6, '#7a6a5a') // hood
    box(ctx, sx(140), FLOOR - 58, 34, 2, '#ffe9a8')
    drawStove(ctx, sx(142), FLOOR, t)
    // desk corner
    box(ctx, sx(232), FLOOR - 30, 8, 3, '#2a2a34') // chair
    box(ctx, sx(232), FLOOR - 28, 3, 22, '#2a2a34')
    box(ctx, sx(231), FLOOR - 8, 12, 2, '#2a2a34')
    drawMonitors(ctx, sx(252), FLOOR, t)
    box(ctx, sx(262), 44, 44, 2, '#6a4a2a')
    for (let i = 0; i < 7; i++) box(ctx, sx(264 + i * 5), 36, 4, 8, ['#a84a2a', '#3a6a9a', '#c8a040', '#5a8a4a'][i % 4])
    box(ctx, sx(298), FLOOR - 25, 5, 5, '#e8e4d8') // mug
    box(ctx, sx(302), FLOOR - 24, 2, 3, '#e8e4d8')
    // couch with cushions and a low table
    box(ctx, sx(326), FLOOR - 36, 66, 22, '#6a4a7a')
    box(ctx, sx(326), FLOOR - 36, 66, 3, '#7e5e8e')
    box(ctx, sx(322), FLOOR - 26, 10, 24, '#5a3c6a')
    box(ctx, sx(386), FLOOR - 26, 10, 24, '#5a3c6a')
    box(ctx, sx(332), FLOOR - 20, 54, 12, '#7a5a8a')
    box(ctx, sx(334), FLOOR - 28, 12, 10, '#a8854a')
    box(ctx, sx(372), FLOOR - 28, 12, 10, '#b8955a')
    box(ctx, sx(340), FLOOR - 7, 44, 3, '#5a3c26') // coffee table top
    box(ctx, sx(342), FLOOR - 4, 2, 4, '#4a2e1c')
    box(ctx, sx(380), FLOOR - 4, 2, 4, '#4a2e1c')
    this.drawRoommateV2(ctx, sx, t)
    // floor lamp
    box(ctx, sx(405), FLOOR - 50, 2, 50, '#4a4038')
    box(ctx, sx(399), FLOOR - 58, 14, 9, '#f2c36a')
    box(ctx, sx(399), FLOOR - 58, 14, 2, '#ffe2a0')
    box(ctx, sx(APT_W) - 3, 0, 3, FLOOR, '#3a4654')
    ctx.restore()
  }

  private drawRoommateV2(ctx: Ctx, sx: (x: number) => number, t: number): void {
    const rm = this.rm
    if (rm.st === 'cook') drawCook(ctx, sx(rm.x), FLOOR - 32, ROOMMATE, t)
    else if (rm.st === 'read') drawReader(ctx, sx(rm.x), FLOOR - 40, ROOMMATE, t)
    else drawPerson(ctx, sx(rm.x), FLOOR - 32, ROOMMATE, rm.st === 'toCouch' ? 1 : -1, Math.floor(t * 8) % 4, true)
  }

  protected drawForeground(ctx: Ctx, engine: Engine): void {
    if (!isV2()) return
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    // the B Line pulls in along the road, nose to the right
    ctx.save()
    ctx.translate(sx(this.busX + 78) + 124, 0)
    ctx.scale(-1, 1)
    drawBusV2(ctx, 0, VIEW_H - 3, engine.time)
    ctx.restore()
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
    for (const lx of BellevueScene.LAMPS) drawGlow(ctx, sx(lx) + 14, FLOOR - 52, 26, '255, 226, 150', 0.5 * k)
    drawGlow(ctx, sx(633), FLOOR - 44, 28, '255, 220, 140', 0.4 * k)
    drawGlow(ctx, sx(this.busX + 78) + 120, VIEW_H - 12, 12, '255, 240, 190', 0.5) // headlights
  }
}
