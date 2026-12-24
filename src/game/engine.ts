/**
 * Engine: fixed-timestep loop, input (keyboard + virtual/touch), AABB physics
 * and collision, camera, particles (rain), integer-scaled canvas.
 * Pure game logic: React only mounts the canvas and listens to events.
 */

import { isV2 } from './version'

export const VIEW_W = 320
export const VIEW_H = 180
const STEP = 1 / 60
const MAX_FRAME = 0.1

// ---------------------------------------------------------------- types

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'sprint' | 'interact' | 'inventory' | 'newgame'

export interface Scene {
  enter(engine: Engine): void
  update(dt: number, engine: Engine): void
  render(ctx: CanvasRenderingContext2D, engine: Engine): void
  exit?(engine: Engine): void
}

export type EngineEvent =
  | { type: 'scene'; name: string }
  | { type: 'pause'; paused: boolean }
  | { type: 'custom'; name: string; data?: unknown }

type Listener = (e: EngineEvent) => void

// ---------------------------------------------------------------- input

const KEY_MAP: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  KeyE: 'interact',
  Enter: 'interact',
  KeyI: 'inventory',
  KeyN: 'newgame',
}

export class Input {
  private pressed = new Set<Action>()
  private virtual = new Set<Action>()
  private keyDown = new Set<Action>()

  /** When true (dialogue/modal open) game actions are ignored. */
  locked = false

  attach(target: Window): () => void {
    const down = (e: KeyboardEvent) => {
      const a = KEY_MAP[e.code]
      if (!a) return
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
      if (!e.repeat) this.press(a)
      this.keyDown.add(a)
    }
    const up = (e: KeyboardEvent) => {
      const a = KEY_MAP[e.code]
      if (a) this.keyDown.delete(a)
    }
    const blur = () => {
      this.keyDown.clear()
      this.virtual.clear()
    }
    target.addEventListener('keydown', down)
    target.addEventListener('keyup', up)
    target.addEventListener('blur', blur)
    return () => {
      target.removeEventListener('keydown', down)
      target.removeEventListener('keyup', up)
      target.removeEventListener('blur', blur)
    }
  }

  /** Touch buttons call this. */
  setVirtual(action: Action, isDown: boolean): void {
    if (isDown) {
      if (!this.virtual.has(action)) this.press(action)
      this.virtual.add(action)
    } else {
      this.virtual.delete(action)
    }
  }

  private press(a: Action): void {
    this.pressed.add(a)
  }

  isDown(a: Action): boolean {
    if (this.locked && a !== 'inventory') return false
    return this.keyDown.has(a) || this.virtual.has(a)
  }

  /** True once per press, cleared at end of the frame. */
  wasPressed(a: Action): boolean {
    if (this.locked && a !== 'inventory') return false
    return this.pressed.has(a)
  }

  /** -1, 0 or 1 */
  axisX(): number {
    return (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0)
  }

  endFrame(): void {
    this.pressed.clear()
  }

  reset(): void {
    this.pressed.clear()
    this.keyDown.clear()
    this.virtual.clear()
  }
}

// ---------------------------------------------------------------- physics

export interface Body extends Rect {
  vx: number
  vy: number
  onGround: boolean
  /** seconds since last on ground (coyote time) */
  groundTimer: number
  /** seconds since jump pressed (jump buffering) */
  jumpBuffer: number
  facing: 1 | -1
}

export function createBody(x: number, y: number, w: number, h: number): Body {
  return { x, y, w, h, vx: 0, vy: 0, onGround: false, groundTimer: 99, jumpBuffer: 99, facing: 1 }
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export const GRAVITY = 900
export const MAX_FALL = 420
const COYOTE = 0.1
const JUMP_BUFFER = 0.12

export interface MoveOptions {
  speed: number
  jumpSpeed?: number
  gravity?: number
}

/** Horizontal run + jump (coyote time, jump buffering, variable height) with solid collision. */
export function stepPlayer(body: Body, input: Input, solids: Rect[], dt: number, opts: MoveOptions): void {
  const axis = input.axisX()
  body.vx = axis * opts.speed
  if (axis !== 0) body.facing = axis > 0 ? 1 : -1

  body.groundTimer = body.onGround ? 0 : body.groundTimer + dt
  body.jumpBuffer += dt
  if (input.wasPressed('jump') || input.wasPressed('up')) body.jumpBuffer = 0

  const jumpSpeed = opts.jumpSpeed ?? 280
  if (body.jumpBuffer < JUMP_BUFFER && body.groundTimer < COYOTE) {
    body.vy = -jumpSpeed
    body.jumpBuffer = 99
    body.groundTimer = 99
  }
  // variable jump height: release early to cut the jump
  if (body.vy < 0 && !input.isDown('jump') && !input.isDown('up')) body.vy += (opts.gravity ?? GRAVITY) * dt * 1.5

  body.vy = Math.min(body.vy + (opts.gravity ?? GRAVITY) * dt, MAX_FALL)
  moveAndCollide(body, solids, body.vx * dt, body.vy * dt)
}

/** Axis-separated AABB resolution. Updates onGround. */
export function moveAndCollide(body: Body, solids: Rect[], dx: number, dy: number): void {
  body.x += dx
  for (const s of solids) {
    if (!overlaps(body, s)) continue
    if (dx > 0) body.x = s.x - body.w
    else if (dx < 0) body.x = s.x + s.w
    body.vx = 0
  }
  body.y += dy
  body.onGround = false
  for (const s of solids) {
    if (!overlaps(body, s)) continue
    if (dy > 0) {
      body.y = s.y - body.h
      body.onGround = true
    } else if (dy < 0) {
      body.y = s.y + s.h
    }
    body.vy = 0
  }
}

// ---------------------------------------------------------------- camera

export class Camera {
  x = 0
  y = 0
  private shakeT = 0
  private shakeMag = 0

  follow(target: Rect, worldW: number, worldH: number, dt: number): void {
    const tx = target.x + target.w / 2 - VIEW_W / 2
    const ty = target.y + target.h / 2 - VIEW_H / 2
    const k = 1 - Math.pow(0.001, dt) // smooth, framerate independent
    this.x += (tx - this.x) * k
    this.y += (ty - this.y) * k
    this.x = Math.max(0, Math.min(this.x, Math.max(0, worldW - VIEW_W)))
    this.y = Math.max(0, Math.min(this.y, Math.max(0, worldH - VIEW_H)))
  }

  snap(target: Rect, worldW: number, worldH: number): void {
    this.x = target.x + target.w / 2 - VIEW_W / 2
    this.y = target.y + target.h / 2 - VIEW_H / 2
    this.x = Math.max(0, Math.min(this.x, Math.max(0, worldW - VIEW_W)))
    this.y = Math.max(0, Math.min(this.y, Math.max(0, worldH - VIEW_H)))
  }

  shake(mag: number, seconds: number): void {
    this.shakeMag = mag
    this.shakeT = seconds
  }

  update(dt: number): void {
    if (this.shakeT > 0) this.shakeT -= dt
  }

  /** Integer pixel offset to subtract when drawing world objects. */
  get ox(): number {
    return Math.round(this.x + this.shakeOffset())
  }
  get oy(): number {
    return Math.round(this.y + this.shakeOffset())
  }

  private shakeOffset(): number {
    return this.shakeT > 0 ? (Math.random() * 2 - 1) * this.shakeMag * Math.min(1, this.shakeT * 6) : 0
  }
}

// ---------------------------------------------------------------- particles

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
  size: number
}

export class Particles {
  private items: Particle[] = []

  emit(p: Particle): void {
    if (this.items.length < 600) this.items.push(p)
  }

  /** Short burst, e.g. dust or sparkles. */
  burst(x: number, y: number, count: number, color: string, speed = 40, life = 0.5): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const s = speed * (0.4 + Math.random() * 0.6)
      this.emit({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, life: life * (0.6 + Math.random() * 0.4), color, size: 1 })
    }
  }

  update(dt: number): void {
    for (const p of this.items) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt
    }
    this.items = this.items.filter((p) => p.life > 0)
  }

  render(ctx: CanvasRenderingContext2D, ox = 0, oy = 0): void {
    for (const p of this.items) {
      ctx.fillStyle = p.color
      ctx.fillRect(Math.round(p.x - ox), Math.round(p.y - oy), p.size, p.size)
    }
  }
}

/** Screen-space diagonal rain. Pass reducedMotion to draw it static and sparse. */
export class Rain {
  private drops: { x: number; y: number; speed: number; len: number }[] = []

  constructor(
    count = 90,
    private color = 'rgba(180, 205, 230, 0.55)',
    private wind = -38,
  ) {
    for (let i = 0; i < count; i++) this.drops.push(this.spawn(true))
  }

  private spawn(anywhere: boolean) {
    return {
      x: Math.random() * (VIEW_W + 80),
      y: anywhere ? Math.random() * VIEW_H : -6,
      speed: 150 + Math.random() * 110,
      len: 3 + Math.floor(Math.random() * 4),
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i]
      d.y += d.speed * dt
      d.x += this.wind * dt
      if (d.y > VIEW_H || d.x < -10) this.drops[i] = this.spawn(false)
    }
  }

  render(ctx: CanvasRenderingContext2D, reducedMotion = false): void {
    ctx.fillStyle = this.color
    const n = reducedMotion ? Math.floor(this.drops.length / 4) : this.drops.length
    for (let i = 0; i < n; i++) {
      const d = this.drops[i]
      // diagonal streak drawn as stepped pixels
      for (let k = 0; k < d.len; k++) {
        ctx.fillRect(Math.round(d.x - k * 0.6), Math.round(d.y - k), 1, 1)
      }
    }
  }
}

// ---------------------------------------------------------------- engine

export class Engine {
  readonly canvas: HTMLCanvasElement
  readonly ctx: CanvasRenderingContext2D
  readonly input = new Input()
  readonly camera = new Camera()
  readonly particles = new Particles()
  /** seconds of running (non-paused) time */
  time = 0
  reducedMotion = false
  sceneName = ''
  /** True on touch devices: scenes show tap prompts instead of key hints. */
  touch = false

  private scene: Scene | null = null
  private raf = 0
  private last = 0
  private acc = 0
  private running = false
  private paused = false
  private listeners = new Set<Listener>()
  private detach: Array<() => void> = []
  private container: HTMLElement | null = null
  /** Maps a scene name to a fresh Scene. Set once by the app. */
  sceneFactory: ((name: string) => Scene) | null = null
  private fade = 0
  private fadeDir: 0 | 1 | -1 = 0
  private pendingScene: string | null = null
  private hitstopT = 0
  /** v2 renders at 2x the physical pixels (640x360) while scenes keep 320x180 logical units. */
  hires = false

  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = VIEW_W
    this.canvas.height = VIEW_H
    this.canvas.style.imageRendering = 'pixelated'
    this.canvas.style.display = 'block'
    const ctx = this.canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Canvas 2D not supported')
    ctx.imageSmoothingEnabled = false
    this.ctx = ctx
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  }

  // -- lifecycle

  mount(container: HTMLElement): void {
    this.container = container
    container.appendChild(this.canvas)
    this.detach.push(this.input.attach(window))

    const ro = new ResizeObserver(() => this.fit())
    ro.observe(container)
    this.detach.push(() => ro.disconnect())

    const vis = () => this.setPaused(document.hidden)
    document.addEventListener('visibilitychange', vis)
    this.detach.push(() => document.removeEventListener('visibilitychange', vis))

    this.fit()
  }

  start(): void {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  destroy(): void {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.scene?.exit?.(this)
    this.scene = null
    this.detach.forEach((d) => d())
    this.detach = []
    this.listeners.clear()
    this.canvas.remove()
  }

  setPaused(p: boolean): void {
    if (this.paused === p) return
    this.paused = p
    if (!p) this.last = performance.now()
    this.input.reset()
    this.emit({ type: 'pause', paused: p })
  }

  /** v2 juice: freeze scene updates for a few frames on impact (rendering continues). */
  hitstop(seconds: number): void {
    this.hitstopT = Math.max(this.hitstopT, seconds)
  }

  // -- scenes & events

  setScene(name: string, scene: Scene): void {
    this.scene?.exit?.(this)
    this.scene = scene
    this.sceneName = name
    this.camera.x = 0
    this.camera.y = 0
    this.input.reset()
    scene.enter(this)
    this.emit({ type: 'scene', name })
  }

  /** Fade to black, swap scene by name, fade back in. */
  goTo(name: string): void {
    if (this.fadeDir !== 0 || !this.sceneFactory) return
    this.pendingScene = name
    this.fadeDir = 1
  }

  private stepFade(dt: number): void {
    if (this.fadeDir === 0) return
    this.fade += this.fadeDir * dt * 4
    if (this.fadeDir === 1 && this.fade >= 1) {
      this.fade = 1
      if (this.pendingScene && this.sceneFactory) this.setScene(this.pendingScene, this.sceneFactory(this.pendingScene))
      this.pendingScene = null
      this.fadeDir = -1
    } else if (this.fadeDir === -1 && this.fade <= 0) {
      this.fade = 0
      this.fadeDir = 0
    }
  }

  on(l: Listener): () => void {
    this.listeners.add(l)
    return () => this.listeners.delete(l)
  }

  emit(e: EngineEvent): void {
    this.listeners.forEach((l) => l(e))
  }

  /** Switch the backing store between 320x180 (Classic) and 640x360 (Enhanced). */
  private syncResolution(): void {
    const want = isV2()
    if (want === this.hires) return
    this.hires = want
    this.canvas.width = want ? VIEW_W * 2 : VIEW_W
    this.canvas.height = want ? VIEW_H * 2 : VIEW_H
    this.ctx.imageSmoothingEnabled = false
    this.fit()
  }

  // -- sizing: integer scale so pixels stay crisp

  fit(): void {
    if (!this.container) return
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    if (w === 0 || h === 0) return
    const dpr = window.devicePixelRatio || 1
    // Prefer integer multiples of the device pixel grid; fall back to fractional on tiny screens.
    const cw = this.canvas.width
    const ch = this.canvas.height
    const ideal = Math.min(w / cw, h / ch)
    let scale = Math.floor(ideal * dpr) / dpr
    // keep a whole number of device pixels per canvas pixel unless that would shrink the game a lot
    if (scale < 1 || this.hires) scale = ideal // 640x360 is fine-grained: fill the space instead
    this.canvas.style.width = `${cw * scale}px`
    this.canvas.style.height = `${ch * scale}px`
  }

  // -- loop

  private frame = (now: number): void => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.frame)
    if (this.paused) {
      this.last = now
      return
    }
    const dt = Math.min((now - this.last) / 1000, MAX_FRAME)
    this.last = now
    this.acc += dt
    while (this.acc >= STEP) {
      if (this.hitstopT > 0) {
        // frozen: only the fade and the shake timer keep running
        this.hitstopT -= STEP
        this.camera.update(STEP)
        this.stepFade(STEP)
        this.acc -= STEP
        continue
      }
      this.scene?.update(STEP, this)
      this.camera.update(STEP)
      this.particles.update(STEP)
      this.input.endFrame()
      this.time += STEP
      this.stepFade(STEP)
      this.acc -= STEP
    }
    this.syncResolution()
    const k = this.hires ? 2 : 1
    this.ctx.setTransform(k, 0, 0, k, 0, 0)
    if (this.scene) this.scene.render(this.ctx, this)
    if (this.fade > 0) {
      this.ctx.fillStyle = `rgba(10, 6, 16, ${Math.min(1, this.fade)})`
      this.ctx.fillRect(0, 0, VIEW_W, VIEW_H)
    }
  }
}
