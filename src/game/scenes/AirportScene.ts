import { Engine, VIEW_H, VIEW_W } from '../engine'
import {
  AGENT, FLOOR, OFFICER, PAL, box, drawCarousel, drawCloud, drawCounter, drawCustomsDesk, drawGate, drawInterior,
  drawOcean, drawPerson, drawPlane, drawSuitcase, drawWindow, lerpColor, skyBands, type Ctx,
} from '../art'
import { drawText, textWidth } from '../pixelFont'
import { game } from '../state'
import { sfx, type Surface } from '../audio'
import { WalkScene, type Interactable } from './WalkScene'
import { isV2 } from '../version'
import { drawFlightLabel } from '../art2'
import { drawBackdrop } from '../backdrops'

type Stage = 'checkin' | 'flight' | 'seatac'
const FLIGHT_SECONDS = 9

/** Act 2: check-in -> animated flight over the ocean -> Sea-Tac baggage claim & customs. */
export class AirportScene extends WalkScene {
  protected pagedV2 = true
  private stage: Stage = 'checkin'
  private flightT = 0
  private gotBags = false
  private thingsV2 = false

  protected get worldW(): number {
    if (isV2()) return VIEW_W // Enhanced: one painted screen per stage
    return this.stage === 'checkin' ? 520 : 560
  }

  protected onEnter(): void {
    this.setCheckin()
  }

  private setCheckin(): void {
    this.thingsV2 = isV2()
    const v2 = this.thingsV2
    this.things = [
      { id: 'counter', ...(v2 ? { x: 24, y: 110, w: 76, h: 38 } : { x: 150, y: 110, w: 70, h: 38 }), label: 'Check in bags', use: () => this.open('dialogue', { npc: 'agent' }) },
      {
        id: 'gate', ...(v2 ? { x: 236, y: 90, w: 50, h: 58 } : { x: 430, y: 90, w: 44, h: 58 }), label: 'Board flight',
        use: () => (game.flag('talkedAgent') ? this.startFlight() : this.say('Check in your bags first.')),
      },
    ]
  }

  private seaTacThings(): Interactable[] {
    const v2 = isV2()
    return [
      { id: 'bags', ...(v2 ? { x: 125, y: 110, w: 115, h: 38 } : { x: 90, y: 110, w: 130, h: 38 }), label: 'Collect bags', use: () => {
        this.gotBags = true
        this.say('Got both suitcases!\nPressure cooker survived.')
      } },
      { id: 'customs', ...(v2 ? { x: 258, y: 96, w: 62, h: 52 } : { x: 296, y: 100, w: 50, h: 48 }), label: 'Customs', use: () => (this.gotBags ? this.open('dialogue', { npc: 'customs' }) : this.say('Collect your bags first.')) },
      { id: 'exit', ...(v2 ? { x: 4, y: 90, w: 46, h: 58 } : { x: 480, y: 90, w: 44, h: 58 }), label: 'Exit to Bellevue', use: () => {
        if (!game.flag('customsDone')) return this.say('Clear customs first.')
        this.engine.goTo('bellevue')
      } },
    ]
  }

  private setSeaTac(): void {
    this.stage = 'seatac'
    game.setFlag('landedSeaTac') // passport stamp (set in both versions so the save stays portable)
    if (isV2()) {
      this.engine.camera.shake(3, 0.5)
      this.engine.hitstop(0.09)
      sfx.thud()
    }
    this.player.x = 24
    this.player.vx = 0
    this.engine.camera.snap(this.player, this.worldW, VIEW_H)
    this.thingsV2 = isV2()
    this.things = this.seaTacThings()
  }

  private startFlight(): void {
    this.stage = 'flight'
    this.hidePlayer = true
    this.flightT = 0
    this.things = []
    this.engine.input.locked = true
    sfx.seatbelt()
    sfx.setDrone(true)
  }

  protected surfaceAt(): Surface {
    return 'tile'
  }

  protected tick(dt: number, engine: Engine): void {
    if (isV2() !== this.thingsV2 && this.stage !== 'flight') {
      if (this.stage === 'checkin') this.setCheckin()
      else {
        this.thingsV2 = isV2()
        this.things = this.seaTacThings()
      }
    }
    if (this.stage !== 'flight') return
    this.flightT += dt
    if (this.flightT >= FLIGHT_SECONDS) {
      engine.input.locked = false
      this.hidePlayer = false
      sfx.setDrone(false)
      sfx.seatbelt()
      this.setSeaTac()
    }
  }

  protected drawBackground(ctx: Ctx, engine: Engine): void {
    if (this.stage === 'flight') return this.drawFlight(ctx, engine)
    if (isV2()) {
      box(ctx, 0, 0, VIEW_W, VIEW_H, '#10131f')
      drawBackdrop(ctx, this.stage === 'seatac' ? 'seatac' : 'board', Math.round(-engine.camera.ox), 0)
      return
    }
    const p = PAL.airport
    skyBands(ctx, p.skyTop, p.skyBot, FLOOR, 10)
    const ox = engine.camera.ox
    const rainy = this.stage === 'seatac'
    // windows onto the airfield
    for (let i = 0; i < 6; i++) {
      drawWindow(ctx, i * 96 - Math.round(ox * 0.9) + 20, 20, 60, 56, rainy ? '#8fa2b4' : '#5f87bb', '#12162b')
    }
  }

  protected drawWorld(ctx: Ctx, engine: Engine): void {
    if (this.stage === 'flight') return
    if (isV2()) return this.drawHallV2(ctx, engine)
    const p = PAL.airport
    const t = engine.time
    const ox = engine.camera.ox
    const sx = (x: number) => Math.round(x - ox)
    drawInterior(ctx, sx(0), sx(this.worldW), p.wall, p.wallDark, p.ground, p.groundLine)
    // windows again on top of the wall so the airfield shows through
    for (let i = 0; i < 6; i++) {
      drawWindow(ctx, sx(i * 96 + 20), 20, 60, 56, this.stage === 'seatac' ? '#8fa2b4' : '#5f87bb', '#12162b')
      if (this.stage === 'checkin' && (i === 1 || i === 4)) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(sx(i * 96 + 20), 20, 60, 56)
        ctx.clip()
        drawPlane(ctx, sx(i * 96 + 22) + ((t * 3) % 20) - 10, 48, t * 0.2)
        ctx.restore()
      }
    }
    // floor guide stripe
    for (let x = -((ox) % 32); x < VIEW_W; x += 32) box(ctx, x, FLOOR + 12, 16, 2, p.groundLine)

    if (this.stage === 'checkin') {
      drawText(ctx, 'DEPARTURES', sx(12), 10, p.light)
      drawCounter(ctx, sx(160), FLOOR, t)
      drawPerson(ctx, sx(190), FLOOR - 32, AGENT, -1, 0, false)
      drawGate(ctx, sx(430), FLOOR, t)
      drawText(ctx, 'GATE 14', sx(436), FLOOR - 76, p.light)
      // luggage trolley
      drawSuitcase(ctx, sx(60), FLOOR, false, '#d9532b')
      drawSuitcase(ctx, sx(84), FLOOR, false, '#2f7fb5')
    } else {
      drawText(ctx, 'ARRIVALS - SEATTLE', sx(12), 10, p.light)
      drawCarousel(ctx, sx(100), FLOOR, t)
      drawCustomsDesk(ctx, sx(300), FLOOR)
      drawPerson(ctx, sx(330), FLOOR - 32, OFFICER, -1, 0, false)
      drawGate(ctx, sx(480), FLOOR, t)
      drawText(ctx, 'EXIT', sx(494), FLOOR - 76, p.light)
    }
  }

  private drawFlight(ctx: Ctx, engine: Engine): void {
    if (isV2()) return this.drawFlightV2(ctx)
    const k = Math.min(1, this.flightT / FLIGHT_SECONDS)
    const warm = PAL.india
    const cool = PAL.usa
    const mid = PAL.ocean
    // palette shift: warm India -> deep ocean blue -> cool Pacific Northwest grey-blue
    const top = k < 0.5 ? lerpColor(warm.skyTop, mid.skyTop, k * 2) : lerpColor(mid.skyTop, cool.skyTop, (k - 0.5) * 2)
    const bot = k < 0.5 ? lerpColor(warm.skyBot, mid.skyBot, k * 2) : lerpColor(mid.skyBot, cool.skyBot, (k - 0.5) * 2)
    const t = engine.time
    skyBands(ctx, top, bot, VIEW_H, 14)
    const horizon = 112
    drawOcean(ctx, horizon, t, lerpColor('#c9772a', '#1f2a4c', Math.min(1, k * 1.6)), lerpColor('#f2c36a', '#4a5f98', Math.min(1, k * 1.6)))
    // clouds drifting past
    for (let i = 0; i < 5; i++) drawCloud(ctx, ((i * 90 - t * (14 + i * 6)) % (VIEW_W + 60) + VIEW_W + 60) % (VIEW_W + 60) - 30, 22 + i * 13)
    // the plane glides left -> right across the screen
    drawPlane(ctx, -70 + k * (VIEW_W + 40), 58 + Math.sin(k * 6) * 4, t)

    const label = k < 0.45 ? 'HYDERABAD' : k < 0.8 ? 'OVER THE PACIFIC' : 'SEATTLE'
    drawText(ctx, label, Math.round((VIEW_W - textWidth(label)) / 2), 8, '#ffffff')
    // route progress
    box(ctx, 60, 22, VIEW_W - 120, 2, 'rgba(255,255,255,0.35)')
    box(ctx, 60, 21, Math.round((VIEW_W - 120) * k), 4, '#f0b84a')
  }

  /** v2: you are in seat 23A looking out of the cabin window. */
  private drawFlightV2(ctx: Ctx): void {
    const k = Math.min(1, this.flightT / FLIGHT_SECONDS)
    drawBackdrop(ctx, 'flight', 0, 0)
    // the sky starts warm (leaving India) and cools towards Seattle
    const warm = Math.max(0, 1 - k * 1.7)
    if (warm > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'overlay'
      ctx.fillStyle = `rgba(255, 150, 70, ${(0.55 * warm).toFixed(3)})`
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      ctx.restore()
    }
    const label = k < 0.45 ? 'HYDERABAD' : k < 0.8 ? 'OVER THE PACIFIC' : 'SEATTLE'
    drawFlightLabel(ctx, label, k)
  }

  /** v2: characters and props on top of the painted departure board / baggage hall. */
  private drawHallV2(ctx: Ctx, engine: Engine): void {
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    if (this.stage === 'checkin') {
      // check-in desk with the agent behind it
      ctx.save()
      ctx.beginPath()
      ctx.rect(sx(20), 0, 80, 124)
      ctx.clip()
      drawPerson(ctx, sx(46), 102, AGENT, 1, 0, false)
      ctx.restore()
      box(ctx, sx(26), 124, 58, 25, '#10131f')
      box(ctx, sx(27), 125, 56, 23, '#8f99b0')
      box(ctx, sx(27), 125, 56, 2, '#c4ccdc')
      for (let i = 0; i < 4; i++) box(ctx, sx(31 + i * 13), 131, 10, 14, '#7a849c')
      box(ctx, sx(24), 122, 62, 3, '#dfe5f0')
      box(ctx, sx(58), 112, 12, 9, '#10131f') // monitor
      box(ctx, sx(59), 113, 10, 7, '#5fc8f0')
      // gate sign with an arrow
      box(ctx, sx(240), 96, 50, 16, '#10131f')
      box(ctx, sx(241), 97, 48, 14, '#1f2a4a')
      drawText(ctx, 'GATE 14', sx(246), 100, '#ffd36a')
      box(ctx, sx(268), 106, 14, 1, '#ffd36a')
      box(ctx, sx(278), 104, 1, 5, '#ffd36a')
      box(ctx, sx(279), 105, 1, 3, '#ffd36a')
      drawSuitcase(ctx, sx(112), FLOOR, false, '#d9532b')
      drawSuitcase(ctx, sx(136), FLOOR, false, '#2f7fb5')
    } else {
      // customs officer standing behind the booth counter
      ctx.save()
      ctx.beginPath()
      ctx.rect(sx(262), 0, 58, 113)
      ctx.clip()
      drawPerson(ctx, sx(279), 90, OFFICER, -1, 0, false)
      ctx.restore()
      // EXIT sign by the left doors
      box(ctx, sx(8), 66, 30, 14, '#14101c')
      box(ctx, sx(9), 67, 28, 12, '#1f8a4a')
      drawText(ctx, 'EXIT', sx(14), 70, '#e8ffe8')
    }
  }

  protected drawForeground(): void {}
}
