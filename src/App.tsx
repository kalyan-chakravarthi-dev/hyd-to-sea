import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Engine, type Scene } from './game/engine'
import { DialogueRunner } from './game/dialogue'
import { resolveEnding } from './game/endings'
import { game } from './game/state'
import { sfx } from './game/audio'
import { WalkScene } from './game/scenes/WalkScene'
import { TitleScene } from './game/scenes/TitleScene'
import { IndiaScene } from './game/scenes/IndiaScene'
import { AirportScene } from './game/scenes/AirportScene'
import { BellevueScene } from './game/scenes/BellevueScene'
import { InterviewScene } from './game/scenes/InterviewScene'
import { Hud, HudControls } from './ui/Hud'
import { useGameState } from './ui/common'
import { Dialogue } from './ui/Dialogue'
import { Inventory } from './ui/Inventory'
import { Packer } from './ui/Packer'
import { Study } from './ui/Study'
import { Visa } from './ui/Visa'
import { Code } from './ui/Code'
import { Boss } from './ui/Boss'
import { Ending } from './ui/Ending'
import { TouchControls } from './ui/TouchControls'
import { TitleActions } from './ui/TitleActions'
import { VersionSwitch } from './ui/VersionToggle'
import { VERSION_NAMES, isV2, toggleVersion } from './game/version'

const SCENES: Record<string, () => Scene> = {
  title: () => new TitleScene(),
  india: () => new IndiaScene(),
  airport: () => new AirportScene(),
  bellevue: () => new BellevueScene(),
  interview: () => new InterviewScene(),
}

type Overlay =
  | { kind: 'none' }
  | { kind: 'dialogue'; runner: DialogueRunner }
  | { kind: 'inventory' | 'packer' | 'study' | 'visa' | 'code' | 'boss' }
  | { kind: 'ending'; win: boolean; fresh: string[] }

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const [overlay, setOverlay] = useState<Overlay>({ kind: 'none' })
  const overlayRef = useRef(overlay)
  const touchRef = useRef(false)
  const [verToast, setVerToast] = useState('')
  const verTimer = useRef(0)
  const [sceneName, setSceneName] = useState('title')
  const muted = useSyncExternalStore(sfx.subscribe, () => sfx.muted)
  const chapter = useGameState().chapter
  // touch layout: coarse primary pointer, ?touch=1, or the first real touch we see
  const [touch, setTouch] = useState(
    () => window.matchMedia('(pointer: coarse)').matches || new URLSearchParams(window.location.search).get('touch') === '1',
  )
  useEffect(() => {
    if (touch) return
    const on = (e: PointerEvent) => e.pointerType === 'touch' && setTouch(true)
    window.addEventListener('pointerdown', on)
    return () => window.removeEventListener('pointerdown', on)
  }, [touch])
  useEffect(() => {
    touchRef.current = touch
    if (engineRef.current) engineRef.current.touch = touch
  }, [touch])

  const show = useCallback((o: Overlay) => {
    overlayRef.current = o
    setOverlay(o)
    sfx.duck(o.kind === 'dialogue')
    if (o.kind !== 'none' && o.kind !== 'ending') sfx.open()
    const e = engineRef.current
    if (e) e.input.locked = o.kind !== 'none'
  }, [])

  const close = useCallback(() => {
    overlayRef.current = { kind: 'none' }
    setOverlay({ kind: 'none' })
    sfx.duck(false)
    const e = engineRef.current
    if (e) {
      // clear queued presses so the key that closed the panel can't re-trigger it
      e.input.reset()
      e.input.locked = false
    }
  }, [])

  useEffect(() => {
    const el = host.current
    if (!el) return
    const engine = new Engine()
    engineRef.current = engine
    engine.mount(el)
    engine.touch = touchRef.current
    engine.sceneFactory = (name) => (SCENES[name] ?? SCENES.title)()

    // dev only: ?scene=india|airport|bellevue|interview&x=300 jumps straight to a scene
    // dev builds only: production always opens on the title screen
    const params = new URLSearchParams(import.meta.env.DEV ? window.location.search : '')
    const start = params.get('scene')
    const first = start && SCENES[start] ? start : 'title'
    const scene = SCENES[first]()
    engine.setScene(first, scene)
    setSceneName(first)
    game.setScene(first)
    const x = Number(params.get('x'))
    if (x && scene instanceof WalkScene) scene.teleport(x)

    const off = engine.on((e) => {
      if (e.type === 'pause') {
        sfx.setPaused(e.paused)
      } else if (e.type === 'scene') {
        setSceneName(e.name)
        game.setScene(e.name)
      } else if (e.type === 'custom' && e.name === 'open') {
        const d = e.data as { kind: string; npc?: string }
        if (d.kind === 'dialogue' && d.npc) show({ kind: 'dialogue', runner: new DialogueRunner(d.npc) })
        else show(d as Overlay)
      }
    })
    engine.start()

    // tapping the canvas starts the game from the title screen (in-game touch buttons come later)
    const tap = () => {
      if (overlayRef.current.kind !== 'none' || engine.sceneName !== 'title') return
      engine.input.setVirtual('interact', true)
      window.setTimeout(() => engine.input.setVirtual('interact', false), 90)
    }
    engine.canvas.addEventListener('pointerdown', tap)

    // I toggles the inventory; ignored while another panel is open
    const key = (ev: KeyboardEvent) => {
      if (ev.code !== 'KeyI' || ev.repeat) return
      const k = overlayRef.current.kind
      if (k === 'inventory') close()
      else if (k === 'none' && engine.sceneName !== 'title') show({ kind: 'inventory' })
    }
    window.addEventListener('keydown', key)

    // browsers only allow audio after a gesture: unlock on the first one
    const unlock = () => sfx.unlock()
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    // V flips between Classic and Enhanced, instantly, in any scene
    const ver = (ev: KeyboardEvent) => {
      if (ev.code !== 'KeyV' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return
      if ((ev.target as HTMLElement)?.tagName === 'INPUT') return
      const v = toggleVersion()
      sfx.click()
      setVerToast(VERSION_NAMES[v])
      window.clearTimeout(verTimer.current)
      verTimer.current = window.setTimeout(() => setVerToast(''), 1400)
    }
    window.addEventListener('keydown', ver)
    // M toggles sound
    const mute = (ev: KeyboardEvent) => {
      if (ev.code === 'KeyM' && !ev.repeat && (ev.target as HTMLElement)?.tagName !== 'INPUT') sfx.toggleMute()
    }
    window.addEventListener('keydown', mute)
    // every pixel button clicks
    const click = (ev: MouseEvent) => {
      if ((ev.target as HTMLElement)?.closest?.('.px-btn')) sfx.click()
    }
    document.addEventListener('click', click, true)

    if (import.meta.env.DEV) (window as unknown as { __hs: unknown }).__hs = { engine, game, sfx }

    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      window.removeEventListener('keydown', mute)
      window.removeEventListener('keydown', ver)
      window.clearTimeout(verTimer.current)
      document.removeEventListener('click', click, true)
      sfx.stopAmbience()
      window.removeEventListener('keydown', key)
      off()
      engine.destroy()
      engineRef.current = null
    }
  }, [show, close])

  const goto = (name: string) => engineRef.current?.goTo(name)

  return (
    <div className="relative flex h-full w-full flex-col bg-[#120b1c]" data-act={chapter}>
      {sceneName !== 'title' && <Hud
          bag={!touch}
          onInventory={() => overlay.kind === 'none' && show({ kind: 'inventory' })}
          muted={muted}
          onToggleMute={() => sfx.toggleMute()}
        />}
      <div className={`relative min-h-0 flex-1 ${touch && sceneName !== 'title' ? 'play-touch' : ''}`}>
        <div ref={host} className="flex h-full w-full items-center justify-center" />
        {sceneName !== 'title' && overlay.kind === 'none' && (
          <div className="absolute right-1 top-1 z-10 sm:hidden">
            <HudControls bag={!touch} onInventory={() => show({ kind: 'inventory' })} muted={muted} onToggleMute={() => sfx.toggleMute()} />
          </div>
        )}
        {sceneName === 'title' && overlay.kind === 'none' && (
          <div className="absolute right-1 top-1 z-10">
            <VersionSwitch />
          </div>
        )}
        {verToast && (
          <div role="status" className="px-panel t-label pointer-events-none absolute left-1/2 top-2 z-40 -translate-x-1/2 px-3 py-2">
            {verToast} mode
          </div>
        )}
        {touch && sceneName === 'title' && overlay.kind === 'none' && <TitleActions input={() => engineRef.current?.input} />}
        {overlay.kind === 'dialogue' && (
          <Dialogue
            key={overlay.runner.npcId}
            runner={overlay.runner}
            onDone={(openAfter) => {
              close()
              if (openAfter) show({ kind: openAfter } as Overlay)
            }}
          />
        )}
        {overlay.kind === 'inventory' && <Inventory onClose={close} />}
        {overlay.kind === 'packer' && <Packer onDone={close} />}
        {overlay.kind === 'study' && <Study onDone={close} />}
        {overlay.kind === 'code' && <Code onDone={close} />}
        {overlay.kind === 'visa' && (
          <Visa
            onDone={(passed) => {
              close()
              if (passed && isV2()) sfx.stamp() // VISA APPROVED thunk
              if (passed) goto('airport')
            }}
          />
        )}
        {overlay.kind === 'boss' && (
          <Boss
            onDone={(won) => {
              if (won) sfx.fanfare()
              else sfx.fail()
              show({ kind: 'ending', win: won, fresh: resolveEnding(won) })
            }}
          />
        )}
        {overlay.kind === 'ending' && (
          <Ending
            win={overlay.win}
            newlyUnlocked={overlay.fresh}
            onRetry={() => show({ kind: 'boss' })}
            onRestart={() => {
              game.newGame()
              close()
              goto('title')
            }}
          />
        )}
      </div>
      {touch && sceneName !== 'title' && (
        <TouchControls
          input={() => engineRef.current?.input}
          dimmed={overlay.kind !== 'none'}
          onInventory={() => overlayRef.current.kind === 'none' && show({ kind: 'inventory' })}
        />
      )}
    </div>
  )
}
