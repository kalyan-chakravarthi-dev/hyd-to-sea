import { Body, Engine, Rain, Rect, Scene, VIEW_H, VIEW_W, createBody, overlaps, stepPlayer } from '../engine'
import { FLOOR, box, drawPerson, STUDENT, type Ctx } from '../art'

export { FLOOR }
import { drawText, textWidth } from '../pixelFont'
import { game } from '../state'
import { sfx, type Surface } from '../audio'

export interface Interactable {
  id: string
  x: number
  y: number
  w: number
  h: number
  label: string | (() => string)
  use: () => void
}

/**
 * Shared base for walkable side-scroller scenes: player physics, camera,
 * interaction prompts, toasts and optional rain. Subclasses supply art + content.
 */
export abstract class WalkScene implements Scene {
  protected abstract readonly worldW: number
  protected player: Body
  protected solids: Rect[] = []
  protected things: Interactable[] = []
  protected rain: Rain | null = null
  protected engine!: Engine
  protected sceneT = 0
  protected hidePlayer = false
  /** Rain only falls right of this world x (so it stays outside buildings). */
  protected rainMinX = 0
  private walkT = 0
  private footT = 0.12
  private moving = false
  private near: Interactable | null = null
  private toastText = ''
  private toastT = 0

  constructor(spawnX = 24) {
    this.player = createBody(spawnX, FLOOR - 32, 12, 32)
  }

  // ---- subclass API
  protected abstract drawBackground(ctx: Ctx, engine: Engine): void
  protected abstract drawWorld(ctx: Ctx, engine: Engine): void
  protected drawForeground(_ctx: Ctx, _engine: Engine): void {}
  protected tick(_dt: number, _engine: Engine): void {}
  protected onEnter(_engine: Engine): void {}
  protected onExit(): void {}
  /** What the player is walking on at world x (drives footstep sound). */
  protected surfaceAt(_x: number): Surface {
    return 'stone'
  }

  /** Ask the React layer to open an overlay (dialogue, minigame...). */
  protected open(kind: string, extra: Record<string, unknown> = {}): void {
    this.engine.emit({ type: 'custom', name: 'open', data: { kind, ...extra } })
  }

  protected say(text: string, seconds = 2.6): void {
    this.toastText = text
    this.toastT = seconds
  }

  protected get cam(): { ox: number; oy: number } {
    return this.engine.camera
  }

  protected get frame(): number {
    return Math.floor(this.walkT * 9) % 4
  }

  /** Dev helper (?scene=..&x=..): jump the player and camera to world x. */
  teleport(x: number): void {
    this.player.x = x
    this.engine.camera.snap(this.player, this.worldW, VIEW_H)
  }

  // ---- Scene
  enter(engine: Engine): void {
    this.engine = engine
    this.solids.push({ x: -40, y: FLOOR, w: 4000, h: 60 })
    this.onEnter(engine)
    engine.camera.snap(this.player, this.worldW, VIEW_H)
  }

  update(dt: number, engine: Engine): void {
    this.sceneT += dt
    const { input } = engine
    const sprint = input.isDown('sprint') && input.axisX() !== 0 && game.get().energy > 0
    if (sprint) game.addEnergy(-(game.has('shoes') ? 2.2 : 3) * dt)
    const wasGround = this.player.onGround
    const vyBefore = this.player.vy
    stepPlayer(this.player, input, this.solids, dt, { speed: sprint ? 105 : 62 })
    if (wasGround && !this.player.onGround && this.player.vy < -50) sfx.jump()
    if (!wasGround && this.player.onGround && vyBefore > 150) sfx.land()
    this.player.x = Math.max(0, Math.min(this.player.x, this.worldW - this.player.w))
    this.moving = input.axisX() !== 0 && this.player.onGround
    if (this.moving) {
      this.walkT += dt * (sprint ? 1.6 : 1)
      this.footT += dt
      if (this.footT >= (sprint ? 0.19 : 0.3)) {
        this.footT = 0
        sfx.footstep(this.surfaceAt(this.player.x), sprint)
      }
    } else {
      this.footT = 0.12
    }

    // nearest interactable the player overlaps (with a little reach)
    const reach: Rect = { x: this.player.x - 6, y: this.player.y - 4, w: this.player.w + 12, h: this.player.h + 8 }
    this.near = this.things.find((t) => overlaps(reach, t)) ?? null
    if (this.near && input.wasPressed('interact')) this.near.use()

    if (this.toastT > 0) this.toastT -= dt
    this.rain?.update(dt)
    this.tick(dt, engine)
    engine.camera.follow(this.player, this.worldW, VIEW_H, dt)
  }

  exit(): void {
    sfx.stopAmbience()
    this.onExit()
  }

  render(ctx: Ctx, engine: Engine): void {
    this.drawBackground(ctx, engine)
    this.drawWorld(ctx, engine)
    const cam = engine.camera
    if (!this.hidePlayer) drawPerson(ctx, this.player.x - cam.ox - 4, this.player.y - cam.oy, STUDENT, this.player.facing, this.frame, this.moving)
    this.drawForeground(ctx, engine)
    if (this.rain) {
      const x0 = Math.max(0, Math.round(this.rainMinX - cam.ox))
      if (x0 < VIEW_W) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(x0, 0, VIEW_W - x0, VIEW_H)
        ctx.clip()
        this.rain.render(ctx, engine.reducedMotion)
        ctx.restore()
      }
    }
    this.drawPrompt(ctx)
    this.drawToast(ctx)
  }

  // ---- overlays
  private drawPrompt(ctx: Ctx): void {
    if (!this.near || this.engine.input.locked) return
    const label = typeof this.near.label === 'function' ? this.near.label() : this.near.label
    const text = `${this.engine.touch ? "USE" : "E"}: ${label}`
    const w = textWidth(text) + 8
    const x = Math.round(this.player.x - this.cam.ox + this.player.w / 2 - w / 2)
    const cx = Math.max(2, Math.min(x, VIEW_W - w - 2))
    const y = Math.round(this.player.y - this.cam.oy - 14)
    box(ctx, cx - 1, y - 1, w + 2, 13, '#ffffff')
    box(ctx, cx, y, w, 11, '#14101c')
    drawText(ctx, text, cx + 4, y + 2, '#ffe9a8')
  }

  private drawToast(ctx: Ctx): void {
    if (this.toastT <= 0) return
    const lines = this.toastText.split('\n')
    const w = Math.max(...lines.map((l) => textWidth(l))) + 10
    const h = lines.length * 10 + 6
    const x = Math.round((VIEW_W - w) / 2)
    const y = VIEW_H - h - 8
    box(ctx, x - 1, y - 1, w + 2, h + 2, '#ffffff')
    box(ctx, x, y, w, h, '#14101c')
    lines.forEach((l, i) => drawText(ctx, l, x + 5, y + 4 + i * 10, '#f4efe2'))
  }
}
