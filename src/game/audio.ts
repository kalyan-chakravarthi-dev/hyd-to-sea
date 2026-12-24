/**
 * Synthesized retro audio (Web Audio API). No audio files.
 *
 * Buses (per the game-audio skill): sfx / ui / ambient -> master -> compressor.
 * - The AudioContext is created lazily on the first user gesture (browser autoplay rules).
 * - Everything is a no-op until unlocked, so scenes can call it freely.
 * - Mute is persisted; ambient ducks under dialogue; context suspends when the tab is hidden.
 */

const MUTE_KEY = 'hydsea.muted'

export type Surface = 'wood' | 'stone' | 'tile' | 'wet' | 'carpet'

interface ToneOpts {
  type?: OscillatorType
  freq: number
  freqEnd?: number
  dur: number
  vol?: number
  attack?: number
  delay?: number
  bus?: GainNode
}

interface NoiseOpts {
  dur: number
  vol?: number
  type?: BiquadFilterType
  freq: number
  freqEnd?: number
  q?: number
  delay?: number
  attack?: number
  bus?: GainNode
}

class Sound {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private sfxBus!: GainNode
  private uiBus!: GainNode
  private ambBus!: GainNode
  private white!: AudioBuffer
  private brown!: AudioBuffer
  private _muted = false
  private ducked = false
  private suspendedByTab = false
  private listeners = new Set<() => void>()

  // ambient layers
  private rain: { gain: GainNode; filter: BiquadFilterNode; gust: OscillatorNode; patter: GainNode; patterSrc: AudioBufferSourceNode; src: AudioBufferSourceNode } | null = null
  private drone: { gain: GainNode; src: AudioBufferSourceNode; osc: OscillatorNode } | null = null
  private beatTimer = 0

  constructor() {
    try {
      this._muted = localStorage.getItem(MUTE_KEY) === '1'
    } catch {
      /* ignore */
    }
  }

  // ------------------------------------------------------------ lifecycle

  /** Call from any user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) this.build()
    const c = this.ctx
    if (c && c.state === 'suspended' && !this.suspendedByTab) void c.resume()
  }

  private build(): void {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const c = new Ctor()
    this.ctx = c

    const comp = c.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 6
    this.master = c.createGain()
    this.master.gain.value = this._muted ? 0 : 0.7
    this.master.connect(comp).connect(c.destination)

    const mk = (v: number) => {
      const g = c.createGain()
      g.gain.value = v
      g.connect(this.master)
      return g
    }
    this.sfxBus = mk(0.9)
    this.uiBus = mk(0.7)
    this.ambBus = mk(0.6)

    // 1s white noise and 2s brown noise, looped / reused
    this.white = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const w = this.white.getChannelData(0)
    for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1
    this.brown = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const b = this.brown.getChannelData(0)
    let last = 0
    for (let i = 0; i < b.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      b[i] = last * 3.5
    }
  }

  /** Pause everything while the tab is hidden. */
  setPaused(paused: boolean): void {
    this.suspendedByTab = paused
    const c = this.ctx
    if (!c) return
    if (paused) void c.suspend()
    else void c.resume()
  }

  // ------------------------------------------------------------ mute / duck

  get muted(): boolean {
    return this._muted
  }

  setMuted(m: boolean): void {
    this._muted = m
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0')
    } catch {
      /* ignore */
    }
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.03)
    this.listeners.forEach((l) => l())
  }

  toggleMute(): void {
    this.setMuted(!this._muted)
  }

  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l)
    return () => this.listeners.delete(l)
  }

  /** Voice/dialogue has priority: pull ambient down while it is on screen. */
  duck(on: boolean): void {
    this.ducked = on
    if (this.ctx) this.ambBus.gain.setTargetAtTime(on ? 0.2 : 0.6, this.ctx.currentTime, 0.15)
  }

  // ------------------------------------------------------------ primitives

  private get ready(): AudioContext | null {
    return this.ctx && this.ctx.state === 'running' && !this._muted ? this.ctx : null
  }

  private tone(o: ToneOpts): void {
    const c = this.ready
    if (!c) return
    const t = c.currentTime + (o.delay ?? 0)
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = o.type ?? 'square'
    osc.frequency.setValueAtTime(o.freq, t)
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.dur)
    const vol = o.vol ?? 0.1
    const a = o.attack ?? 0.004
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + a)
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur)
    osc.connect(g).connect(o.bus ?? this.sfxBus)
    osc.start(t)
    osc.stop(t + o.dur + 0.02)
  }

  private noise(o: NoiseOpts): void {
    const c = this.ready
    if (!c) return
    const t = c.currentTime + (o.delay ?? 0)
    const src = c.createBufferSource()
    src.buffer = this.white
    src.loop = true
    const f = c.createBiquadFilter()
    f.type = o.type ?? 'bandpass'
    f.frequency.setValueAtTime(o.freq, t)
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.dur)
    f.Q.value = o.q ?? 1
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(o.vol ?? 0.1, t + (o.attack ?? 0.003))
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur)
    src.connect(f).connect(g).connect(o.bus ?? this.sfxBus)
    src.start(t, Math.random() * 0.5)
    src.stop(t + o.dur + 0.02)
  }

  // ------------------------------------------------------------ movement

  footstep(surface: Surface, sprint: boolean): void {
    const v = (sprint ? 1.25 : 1) * (0.85 + Math.random() * 0.3)
    const j = 0.85 + Math.random() * 0.3
    switch (surface) {
      case 'wood':
        this.noise({ dur: 0.06, vol: 0.09 * v, type: 'bandpass', freq: 420 * j, q: 1.2 })
        this.tone({ type: 'sine', freq: 130 * j, freqEnd: 80, dur: 0.07, vol: 0.09 * v })
        break
      case 'stone':
        this.noise({ dur: 0.045, vol: 0.1 * v, type: 'bandpass', freq: 1300 * j, q: 0.9 })
        this.tone({ type: 'sine', freq: 110 * j, freqEnd: 70, dur: 0.05, vol: 0.05 * v })
        break
      case 'tile':
        this.noise({ dur: 0.035, vol: 0.09 * v, type: 'highpass', freq: 2200 * j })
        this.tone({ type: 'triangle', freq: 700 * j, freqEnd: 400, dur: 0.03, vol: 0.03 * v })
        break
      case 'wet':
        this.noise({ dur: 0.1, vol: 0.1 * v, type: 'bandpass', freq: 800 * j, freqEnd: 400, q: 0.7 })
        this.noise({ dur: 0.04, vol: 0.05 * v, type: 'highpass', freq: 3000, delay: 0.03 })
        break
      case 'carpet':
        this.noise({ dur: 0.07, vol: 0.06 * v, type: 'lowpass', freq: 380 * j, q: 0.5 })
        break
    }
  }

  jump(): void {
    this.tone({ type: 'square', freq: 220, freqEnd: 520, dur: 0.1, vol: 0.05 })
  }

  land(): void {
    this.noise({ dur: 0.07, vol: 0.08, type: 'lowpass', freq: 500, q: 0.6 })
  }

  // ------------------------------------------------------------ dialogue & UI

  /** One typewriter blip. pitch ~0.7..1.5 gives each speaker a voice. */
  blip(pitch = 1): void {
    const f = (300 + Math.random() * 70) * pitch
    this.tone({ type: 'square', freq: f, dur: 0.045, vol: 0.035, bus: this.uiBus })
  }

  /** v2: per-role dialogue voice so each speaker sounds like a different person. */
  blipRole(role: string, pitch = 1): void {
    const j = Math.random() * 0.12
    switch (role) {
      case 'mom': // warm, soft, a little sing-song
        this.tone({ type: 'triangle', freq: (330 + j * 400) * pitch, freqEnd: 300 * pitch, dur: 0.07, vol: 0.06, bus: this.uiBus })
        break
      case 'roommate': // casual, mid, slightly bouncy
        this.tone({ type: 'square', freq: (250 + j * 300) * pitch, freqEnd: 280 * pitch, dur: 0.05, vol: 0.03, bus: this.uiBus })
        break
      case 'agent': // bright and clipped
        this.tone({ type: 'square', freq: (520 + j * 300) * pitch, dur: 0.03, vol: 0.028, bus: this.uiBus })
        break
      case 'customs': // low and gruff
        this.tone({ type: 'sawtooth', freq: (130 + j * 150) * pitch, freqEnd: 105, dur: 0.07, vol: 0.035, bus: this.uiBus })
        break
      case 'interviewer': // flat, even, precise
        this.tone({ type: 'sine', freq: 392 * pitch, dur: 0.06, vol: 0.06, bus: this.uiBus })
        break
      default:
        this.blip(pitch)
    }
  }

  click(): void {
    this.tone({ type: 'square', freq: 880, freqEnd: 660, dur: 0.03, vol: 0.04, bus: this.uiBus })
  }

  open(): void {
    this.tone({ type: 'triangle', freq: 440, freqEnd: 880, dur: 0.09, vol: 0.06, bus: this.uiBus })
  }

  error(): void {
    this.tone({ type: 'square', freq: 150, freqEnd: 110, dur: 0.14, vol: 0.07, bus: this.uiBus })
  }

  good(): void {
    this.tone({ type: 'square', freq: 660, dur: 0.07, vol: 0.06, bus: this.uiBus })
    this.tone({ type: 'square', freq: 990, dur: 0.12, vol: 0.06, delay: 0.07, bus: this.uiBus })
  }

  bad(): void {
    this.tone({ type: 'sawtooth', freq: 330, freqEnd: 180, dur: 0.22, vol: 0.06, bus: this.uiBus })
  }

  /** Suitcase zip. */
  zip(): void {
    this.noise({ dur: 0.35, vol: 0.07, type: 'bandpass', freq: 800, freqEnd: 4500, q: 4 })
  }

  // ------------------------------------------------------------ money & items

  coin(): void {
    this.tone({ type: 'square', freq: 988, dur: 0.07, vol: 0.07 })
    this.tone({ type: 'square', freq: 1319, dur: 0.22, vol: 0.07, delay: 0.07 })
  }

  /** Cash register: currency conversion. */
  cash(): void {
    this.noise({ dur: 0.05, vol: 0.08, type: 'highpass', freq: 3500 })
    this.tone({ type: 'triangle', freq: 1568, dur: 0.12, vol: 0.09, delay: 0.05 })
    this.tone({ type: 'triangle', freq: 2093, dur: 0.5, vol: 0.09, delay: 0.14 })
    this.tone({ type: 'square', freq: 1047, dur: 0.1, vol: 0.04, delay: 0.14 })
  }

  pickup(): void {
    ;[523, 659, 784].forEach((f, i) => this.tone({ type: 'square', freq: f, dur: 0.08, vol: 0.06, delay: i * 0.07 }))
  }

  sip(): void {
    this.noise({ dur: 0.18, vol: 0.06, type: 'bandpass', freq: 1500, freqEnd: 700, q: 2 })
    this.tone({ type: 'sine', freq: 900, freqEnd: 500, dur: 0.1, vol: 0.04, delay: 0.1 })
  }

  /** Pressure cooker whistles. */
  whistle(count = 3): void {
    for (let i = 0; i < count; i++) this.tone({ type: 'sine', freq: 1900, freqEnd: 2400, dur: 0.28, vol: 0.06, attack: 0.03, delay: i * 0.42 })
  }

  sleep(): void {
    ;[392, 330, 262].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.5, vol: 0.07, attack: 0.05, delay: i * 0.3 }))
  }

  // ------------------------------------------------------------ transit

  /** Bus arriving ding-dong. volume 0..1 lets distance fade it. */
  busChime(volume = 1): void {
    const v = 0.12 * Math.max(0, Math.min(1, volume))
    if (v < 0.005) return
    this.tone({ type: 'triangle', freq: 659, dur: 0.7, vol: v, attack: 0.01 })
    this.tone({ type: 'triangle', freq: 523, dur: 0.9, vol: v, attack: 0.01, delay: 0.32 })
  }

  /** Doors closing beeps. */
  busDoor(volume = 1): void {
    const v = 0.06 * Math.max(0, Math.min(1, volume))
    if (v < 0.004) return
    for (let i = 0; i < 3; i++) this.tone({ type: 'square', freq: 1000, dur: 0.07, vol: v, delay: i * 0.13 })
  }

  orcaTap(): void {
    this.tone({ type: 'sine', freq: 1760, dur: 0.09, vol: 0.1 })
    this.tone({ type: 'sine', freq: 2349, dur: 0.18, vol: 0.1, delay: 0.1 })
  }

  /** Seatbelt-sign chime. */
  seatbelt(): void {
    this.tone({ type: 'sine', freq: 880, dur: 0.5, vol: 0.08, attack: 0.01 })
    this.tone({ type: 'sine', freq: 660, dur: 0.6, vol: 0.08, attack: 0.01, delay: 0.1 })
  }

  // ------------------------------------------------------------ v2 juice

  /** Rubber stamp thunk onto paper. */
  stamp(): void {
    this.tone({ type: 'sine', freq: 120, freqEnd: 48, dur: 0.16, vol: 0.2 })
    this.noise({ dur: 0.09, vol: 0.12, type: 'lowpass', freq: 900, q: 0.6 })
    this.noise({ dur: 0.05, vol: 0.05, type: 'highpass', freq: 2600, delay: 0.015 })
  }

  /** Keyring jingle at the apartment door. */
  keys(): void {
    ;[2637, 3136, 2349, 3520].forEach((f, i) => this.tone({ type: 'triangle', freq: f * (0.98 + Math.random() * 0.04), dur: 0.12, vol: 0.045, delay: i * 0.045 }))
    this.noise({ dur: 0.1, vol: 0.03, type: 'highpass', freq: 5000, delay: 0.02 })
  }

  /** Foot into a puddle. */
  splash(): void {
    this.noise({ dur: 0.18, vol: 0.12, type: 'bandpass', freq: 1400, freqEnd: 500, q: 0.8 })
    this.noise({ dur: 0.06, vol: 0.06, type: 'highpass', freq: 3500, delay: 0.02 })
    this.tone({ type: 'sine', freq: 520, freqEnd: 180, dur: 0.1, vol: 0.05 })
  }

  /** One split-flap tick. */
  flap(): void {
    this.noise({ dur: 0.012, vol: 0.035, type: 'highpass', freq: 3000 })
  }

  /** Heavy touchdown thump. */
  thud(): void {
    this.tone({ type: 'sine', freq: 90, freqEnd: 40, dur: 0.25, vol: 0.2 })
    this.noise({ dur: 0.2, vol: 0.1, type: 'lowpass', freq: 400 })
  }

  // ------------------------------------------------------------ stingers

  start(): void {
    ;[262, 330, 392, 523].forEach((f, i) => this.tone({ type: 'square', freq: f, dur: 0.12, vol: 0.06, delay: i * 0.08 }))
  }

  /** Offer fanfare: rising arpeggio then a held major chord with sparkle. */
  fanfare(): void {
    const notes = [523, 659, 784, 1047]
    notes.forEach((f, i) => this.tone({ type: 'square', freq: f, dur: 0.16, vol: 0.08, delay: i * 0.13 }))
    const t = 0.6
    ;[523, 659, 784, 1047].forEach((f) => {
      this.tone({ type: 'sawtooth', freq: f, dur: 1.4, vol: 0.045, attack: 0.02, delay: t })
      this.tone({ type: 'square', freq: f * 2, dur: 1.0, vol: 0.02, attack: 0.02, delay: t })
    })
    ;[1568, 2093, 2637, 3136].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.25, vol: 0.04, delay: t + 0.1 + i * 0.09 }))
  }

  fail(): void {
    ;[440, 349, 294].forEach((f, i) => this.tone({ type: 'sawtooth', freq: f, dur: 0.3, vol: 0.06, delay: i * 0.22 }))
  }

  // ------------------------------------------------------------ heartbeat

  /** Visa interview pulse: call every frame with dt and the current bpm. */
  heartbeat(dt: number, bpm: number): void {
    this.beatTimer += dt
    if (this.beatTimer < 60 / bpm) return
    this.beatTimer = 0
    this.tone({ type: 'sine', freq: 70, freqEnd: 40, dur: 0.12, vol: 0.14, bus: this.uiBus })
    this.tone({ type: 'sine', freq: 62, freqEnd: 38, dur: 0.1, vol: 0.1, delay: 0.16, bus: this.uiBus })
  }

  // ------------------------------------------------------------ ambience

  /**
   * Rain loop. level 0 fades it out; muffle 0..1 lowpasses it (indoors = ~0.85).
   * Safe to call every frame.
   */
  setRain(level: number, muffle = 0): void {
    const c = this.ctx
    if (!c) return
    if (!this.rain) {
      if (level <= 0) return
      const src = c.createBufferSource()
      src.buffer = this.brown
      src.loop = true
      const hp = c.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 300
      const lp = c.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 7000
      const gain = c.createGain()
      gain.gain.value = 0
      // slow gusts modulate the level
      const gust = c.createOscillator()
      gust.frequency.value = 0.13
      const gustAmt = c.createGain()
      gustAmt.gain.value = 0.03
      gust.connect(gustAmt).connect(gain.gain)
      gust.start()
      src.connect(hp).connect(lp).connect(gain)
      // bright patter layer: the part that muffling removes indoors
      const pSrc = c.createBufferSource()
      pSrc.buffer = this.white
      pSrc.loop = true
      const pf = c.createBiquadFilter()
      pf.type = 'bandpass'
      pf.frequency.value = 4200
      pf.Q.value = 0.6
      const patter = c.createGain()
      patter.gain.value = 0.5
      pSrc.connect(pf).connect(patter).connect(lp)
      gain.connect(this.ambBus)
      src.start()
      pSrc.start()
      this.rain = { gain, filter: lp, gust, patter, patterSrc: pSrc, src }
    }
    const r = this.rain
    const now = c.currentTime
    r.gain.gain.setTargetAtTime(level * 0.28 * (1 - muffle * 0.5), now, 0.4)
    r.filter.frequency.setTargetAtTime(9000 - muffle * 8500, now, 0.25)
    if (level <= 0) {
      window.setTimeout(() => {
        if (this.rain === r && r.gain.gain.value < 0.01) {
          r.gust.stop()
          r.src.stop()
          r.patterSrc.stop()
          this.rain = null
        }
      }, 1500)
    }
  }

  /** Plane engine drone during the flight cutscene. */
  setDrone(on: boolean): void {
    const c = this.ctx
    if (!c) return
    if (on && !this.drone) {
      const src = c.createBufferSource()
      src.buffer = this.brown
      src.loop = true
      const lp = c.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 380
      const osc = c.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = 84
      const og = c.createGain()
      og.gain.value = 0.012
      const gain = c.createGain()
      gain.gain.value = 0
      src.connect(lp).connect(gain)
      osc.connect(og).connect(gain)
      gain.connect(this.ambBus)
      src.start()
      osc.start()
      gain.gain.setTargetAtTime(0.5, c.currentTime, 0.6)
      this.drone = { gain, src, osc }
    } else if (!on && this.drone) {
      const d = this.drone
      this.drone = null
      d.gain.gain.setTargetAtTime(0, c.currentTime, 0.4)
      window.setTimeout(() => {
        d.src.stop()
        d.osc.stop()
      }, 1800)
    }
  }

  /** Stop all ambience (scene change). */
  stopAmbience(): void {
    this.setRain(0)
    this.setDrone(false)
  }

  get isDucked(): boolean {
    return this.ducked
  }
}

export const sfx = new Sound()
