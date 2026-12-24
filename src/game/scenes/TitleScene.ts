import { Engine, Scene, VIEW_H, VIEW_W } from '../engine'
import { PAL, box, drawBuilding, drawCloud, skyBands, type Ctx } from '../art'
import { drawText, textWidth } from '../pixelFont'
import { game } from '../state'
import { sfx } from '../audio'

export class TitleScene implements Scene {
  private t = 0

  enter(): void {}

  update(dt: number, engine: Engine): void {
    this.t += dt
    this.touch = engine.touch
    const { input } = engine
    if (input.wasPressed('newgame')) {
      sfx.start()
      game.newGame()
      engine.goTo('india')
    } else if (input.wasPressed('interact') || input.wasPressed('jump')) {
      sfx.start()
      if (game.hasSave()) engine.goTo(game.get().scene)
      else {
        game.newGame()
        engine.goTo('india')
      }
    }
  }

  private touch = false

  render(ctx: Ctx): void {
    const p = PAL.india
    skyBands(ctx, p.skyTop, p.skyBot, VIEW_H, 12)
    // sun
    box(ctx, 236, 40, 28, 28, '#fff0b8')
    box(ctx, 240, 36, 20, 36, '#fff0b8')
    box(ctx, 232, 44, 36, 20, '#fff0b8')
    // clouds drift
    drawCloud(ctx, ((this.t * 6) % (VIEW_W + 60)) - 40, 24, 'rgba(255,240,210,0.8)')
    drawCloud(ctx, ((this.t * 4 + 150) % (VIEW_W + 60)) - 40, 52, 'rgba(255,240,210,0.6)')
    // skyline
    const base = 150
    drawBuilding(ctx, 6, base, 34, 40, p.far, '#ffd98a', 11)
    drawBuilding(ctx, 44, base, 28, 58, p.mid, '#ffd98a', 12)
    drawBuilding(ctx, 232, base, 36, 46, p.far, '#ffd98a', 13)
    drawBuilding(ctx, 272, base, 40, 62, p.mid, '#ffd98a', 14)
    this.drawLandmark(ctx, 110, base)
    box(ctx, 0, base, VIEW_W, VIEW_H - base, p.ground)
    box(ctx, 0, base, VIEW_W, 2, p.groundLine)

    // title
    const title = 'HYD → SEA'
    const tw = textWidth(title, 3)
    drawText(ctx, title, Math.round((VIEW_W - tw) / 2) + 2, 22, '#5a2a0c', 3)
    drawText(ctx, title, Math.round((VIEW_W - tw) / 2), 20, '#fff6dc', 3)
    const sub = "THE STUDENT'S JOURNEY"
    drawText(ctx, sub, Math.round((VIEW_W - textWidth(sub)) / 2), 48, '#2a1608')

    if (Math.floor(this.t * 2) % 2 === 0) {
      const msg = this.touch ? 'TAP A BUTTON BELOW' : game.hasSave() ? 'E: CONTINUE   N: NEW GAME' : 'PRESS E OR TAP TO START'
      const w = textWidth(msg) + 12
      const x = Math.round((VIEW_W - w) / 2)
      box(ctx, x - 1, 160, w + 2, 15, '#ffffff')
      box(ctx, x, 161, w, 13, '#14101c')
      drawText(ctx, msg, x + 6, 164, '#ffe9a8')
    }
  }

  /** A four-minaret arch monument silhouette, drawn from boxes. */
  private drawLandmark(ctx: Ctx, x: number, base: number): void {
    const c = '#8a4118'
    const hi = '#a65a26'
    box(ctx, x, base - 50, 100, 50, c) // main block
    box(ctx, x - 2, base - 52, 104, 4, hi)
    box(ctx, x + 30, base - 40, 40, 40, '#2a1608') // big arch
    box(ctx, x + 34, base - 44, 32, 6, '#2a1608')
    box(ctx, x + 38, base - 48, 24, 6, '#2a1608')
    for (const mx of [-6, 92]) {
      box(ctx, x + mx, base - 72, 14, 72, c)
      box(ctx, x + mx + 4, base - 80, 6, 8, hi)
      box(ctx, x + mx + 5, base - 84, 4, 4, hi)
      box(ctx, x + mx - 1, base - 60, 16, 3, hi)
    }
    for (const mx of [8, 78]) {
      box(ctx, x + mx, base - 74, 14, 24, c)
      box(ctx, x + mx + 4, base - 80, 6, 6, hi)
    }
    box(ctx, x + 6, base - 34, 14, 22, '#2a1608')
    box(ctx, x + 80, base - 34, 14, 22, '#2a1608')
  }
}
