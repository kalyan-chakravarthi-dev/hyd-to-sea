import { Engine, VIEW_W } from '../engine'
import { FLOOR, INTERVIEWER, PAL, box, drawBoardTable, drawInterior, drawPerson, drawWhiteboard, drawWindow, type Ctx } from '../art'
import { drawText } from '../pixelFont'
import { sfx, type Surface } from '../audio'
import { WalkScene } from './WalkScene'

/** Technical interview boss room (single screen). */
export class InterviewScene extends WalkScene {
  protected readonly worldW = VIEW_W

  protected surfaceAt(): Surface {
    return 'carpet'
  }

  protected tick(): void {
    sfx.setRain(0.7, 0.9) // rain heard faintly through the window
  }

  protected onEnter(): void {
    this.things = [
      { id: 'interviewer', x: 160, y: 100, w: 100, h: 48, label: 'Start interview', use: () => this.open('dialogue', { npc: 'interviewer' }) },
    ]
  }

  protected drawBackground(ctx: Ctx): void {
    const p = PAL.usa
    box(ctx, 0, 0, VIEW_W, FLOOR, p.wall)
  }

  protected drawWorld(ctx: Ctx, engine: Engine): void {
    const t = engine.time
    drawInterior(ctx, 0, VIEW_W, '#c3ced8', '#9eacba', '#4a4a52', '#62626c')
    drawWindow(ctx, 232, 22, 60, 40, '#8ea1b3', '#4a5866')
    drawWhiteboard(ctx, 24, FLOOR, t)
    drawBoardTable(ctx, 168, FLOOR)
    drawPerson(ctx, 206, FLOOR - 32, INTERVIEWER, -1, 0, false)
    drawText(ctx, 'ROUND 5 - ONSITE', 100, 8, '#141b24')
  }
}
