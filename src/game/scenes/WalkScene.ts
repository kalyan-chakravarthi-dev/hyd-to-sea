import { Body, Engine, Rain, Rect, Scene, VIEW_H, VIEW_W, createBody, overlaps, stepPlayer } from '../engine'
import { FLOOR, box, drawPerson, STUDENT, type Ctx } from '../art'

export { FLOOR }
import { drawText, textWidth } from '../pixelFont'
import { game } from '../state'
import { sfx, type Surface } from '../audio'
import { isV2 } from '../version'
import { THING_ICON, drawBubble, drawStudentV2 } from '../art2'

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
  /** v2: the world is a row of fixed screens (one painted backdrop each) instead of a smooth scroll. */
  protected pagedV2 = false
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
  private breathT = 0
  private sweatT = 0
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
  /** v2: true when the student should wear the winter jacket and show breath (cold outdoors). */
  protected cold(): boolean {
    return false
  }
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
    this.applyPage()
  }

  /** Index of the painted screen the player is standing in. */
  protected get page(): number {
    const last = Math.max(0, Math.floor((this.worldW - 1) / VIEW_W))
    return Math.max(0, Math.min(last, Math.floor((this.player.x + this.player.w / 2) / VIEW_W)))
  }

  protected applyPage(): void {
    if (!(isV2() && this.pagedV2)) return
    this.engine.camera.x = this.page * VIEW_W
    this.engine.camera.y = 0
  }

  // ---- Scene
  enter(engine: Engine): void {
    this.engine = engine
    this.solids.push({ x: -40, y: FLOOR, w: 4000, h: 60 })
    this.onEnter(engine)
    engine.camera.snap(this.player, this.worldW, VIEW_H)
    this.applyPage()
  }

  update(dt: number, engine: Engine): void {
    this.sceneT += dt
    const { input } = engine
    const sprint = input.isDown('sprint') && input.axisX() !== 0 && game.get().energy > 0
    if (sprint) game.addEnergy(-(game.has('shoes') ? 2.2 : 3) * dt)
    const wasGround = this.player.onGround
    const vyBefore = this.player.vy
    // v2: running on empty. Below 25 energy the student drags and sweats.
    const tired = isV2() && game.get().energy < 25
    stepPlayer(this.player, input, this.solids, dt, { speed: (sprint ? 105 : 62) * (tired ? 0.7 : 1) })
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
    if (this.near && input.wasPressed('interact')) {
      this.near.use()
      if (isV2()) engine.hitstop(0.05) // a tiny freeze sells the button press
    }
    if (isV2()) this.v2Particles(dt, engine, tired)

    if (this.toastT > 0) this.toastT -= dt
    this.rain?.update(dt)
    this.tick(dt, engine)
    engine.camera.follow(this.player, this.worldW, VIEW_H, dt)
    this.applyPage()
  }

  private v2Particles(dt: number, engine: Engine, tired: boolean): void {
    const p = this.player
    const hx = p.x + p.w / 2 + p.facing * 5
    if (tired) {
      this.sweatT += dt
      if (this.sweatT > 0.45) {
        this.sweatT = 0
        engine.particles.emit({ x: hx - p.facing * 3, y: p.y + 4, vx: -p.facing * 8, vy: -14, life: 0.55, color: '#8fd0ff', size: 1 })
      }
    }
    if (this.cold()) {
      this.breathT += dt
      if (this.breathT > (this.moving ? 0.9 : 1.5)) {
        this.breathT = 0
        for (let i = 0; i < 4; i++) {
          engine.particles.emit({
            x: hx + p.facing * (2 + i), y: p.y + 7 - i * 0.5, vx: p.facing * (14 + i * 4), vy: -6 - i * 2,
            life: 0.5 + i * 0.12, color: i < 2 ? 'rgba(235,242,250,0.85)' : 'rgba(210,222,236,0.55)', size: i < 2 ? 2 : 1,
          })
        }
      }
    }
  }

  /** v2: icon bubbles bob over every interactable in range. */
  private drawBubbles(ctx: Ctx, engine: Engine): void {
    if (engine.input.locked) return
    const cam = engine.camera
    const pcx = this.player.x + this.player.w / 2
    this.things.forEach((th, i) => {
      const icon = THING_ICON[th.id]
      if (!icon) return
      const d = Math.abs(th.x + th.w / 2 - pcx)
      const alpha = Math.max(0, Math.min(1, (110 - d) / 40))
      const cx = Math.round(th.x + th.w / 2 - cam.ox)
      drawBubble(ctx, icon, cx, Math.round(th.y - cam.oy) - 8, engine.time, i * 1.7, alpha, th === this.near, !engine.touch)
    })
  }

  exit(): void {
    sfx.stopAmbience()
    this.onExit()
  }

  render(ctx: Ctx, engine: Engine): void {
    this.drawBackground(ctx, engine)
    this.drawWorld(ctx, engine)
    const cam = engine.camera
    if (!this.hidePlayer) {
      if (isV2()) {
        drawStudentV2(ctx, this.player.x - cam.ox - 4, this.player.y - cam.oy, this.player.facing, this.frame, this.moving, {
          tired: game.get().energy < 25, cold: this.cold(), t: engine.time,
        })
      } else {
        drawPerson(ctx, this.player.x - cam.ox - 4, this.player.y - cam.oy, STUDENT, this.player.facing, this.frame, this.moving)
      }
    }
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
    if (isV2()) {
      engine.particles.render(ctx, cam.ox, cam.oy)
      this.drawBubbles(ctx, engine)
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
