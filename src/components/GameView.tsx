import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronsDown, Flame, LogOut } from 'lucide-react'
import { Engine, FIELD_SIZE, type Input, type Snapshot } from '@/game/engine'
import { Tilt, type TiltStatus } from '@/lib/tilt'
import { Hud } from './Hud'
import { LapBoardPanel } from './LapBoardPanel'
import { MainMenu, type SheetName } from './MainMenu'
import { ResultsPanel } from './ResultsPanel'
import { Sheet } from './Sheet'
import { ControlsContent, RecordsContent } from './SheetContents'

type HeldKey = Exclude<keyof Input, 'steer'>

const KEYS: Record<string, HeldKey> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'reverse',
  KeyS: 'reverse',
  ArrowUp: 'boost',
  KeyW: 'boost',
  Space: 'boost',
}

const INITIAL: Snapshot = {
  phase: 'idle',
  countdown: 0,
  speedKmh: 0,
  nitroReady: false,
  nitroActive: false,
  blocked: false,
  hazard: null,
  lap: 1,
  lapMs: 0,
  totalMs: 0,
  fuel: 0.5,
  boosting: false,
  bestMs: null,
  deltaMs: null,
  lapTimes: [],
  shards: 0,
  position: FIELD_SIZE,
  standings: [],
  outline: [],
  outlineAspect: 1,
  padActive: false,
  cityId: 'harbor',
  cityIndex: 0,
  cityCount: 10,
  stats: { km: 0, tech: 0.3, hills: 0.3, traffic: true, lanes: 3, weather: 'none' },
  city: 'Seaport',
  nextCity: 'Seaport',
}

type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
type OrientationLock = ScreenOrientation & { lock?: (o: string) => Promise<void> }

const ROTATED: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: '100vw',
  width: '100dvh',
  height: '100dvw',
  transformOrigin: '0 0',
  transform: 'rotate(90deg)',
}

const SAFE_AREA: React.CSSProperties = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 'env(safe-area-inset-left)',
  right: 'env(safe-area-inset-right)',
}

export function GameView() {
  const frameRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const nativeFs = useRef(false)
  const tiltRef = useRef<Tilt | null>(null)
  const meterRef = useRef<HTMLDivElement>(null)
  const [tiltStatus, setTiltStatus] = useState<TiltStatus>('off')
  const [snap, setSnap] = useState<Snapshot>(INITIAL)
  const [sheet, setSheet] = useState<SheetName | null>(null)
  const [coarse] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)
  const [fs, setFs] = useState(false)
  const [portrait, setPortrait] = useState(false)

  // Phones always play full screen. Computers go full screen once a race starts.
  const immersive = coarse || fs
  const rotate = coarse && portrait

  const phaseRef = useRef(snap.phase)
  const sheetRef = useRef(sheet)
  useEffect(() => {
    phaseRef.current = snap.phase
    sheetRef.current = sheet
  }, [snap.phase, sheet])

  const enterFullscreen = useCallback(async () => {
    setFs(true)
    const el = frameRef.current as FsElement | null
    if (!el) return
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' })
        nativeFs.current = true
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen()
        nativeFs.current = true
      }
    } catch {
      // Embedded previews can refuse native full screen; the page-filling view still applies.
    }
    try {
      await (screen.orientation as OrientationLock).lock?.('landscape')
    } catch {
      /* orientation lock is not available on this device */
    }
  }, [])

  const leaveFullscreen = useCallback(() => {
    nativeFs.current = false
    if (document.fullscreenElement) void document.exitFullscreen()
    setFs(false)
    try {
      screen.orientation.unlock()
    } catch {
      /* not supported */
    }
  }, [])

  const startRace = useCallback(() => {
    // Must run inside the tap itself so iOS can show its motion-access prompt.
    if (coarse) void tiltRef.current?.enable()
    setSheet(null)
    void enterFullscreen()
    engineRef.current?.begin()
  }, [coarse, enterFullscreen])

  const toMenu = useCallback(() => {
    engineRef.current?.toMenu()
    leaveFullscreen()
  }, [leaveFullscreen])

  const startRef = useRef(startRace)
  const menuRef = useRef(toMenu)
  useEffect(() => {
    startRef.current = startRace
    menuRef.current = toMenu
  }, [startRace, toMenu])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new Engine(canvas)
    engineRef.current = engine
    let prevPhase = INITIAL.phase
    engine.onSnapshot = (s) => {
      setSnap(s)
      // Whatever way the phone is held at GO becomes "straight ahead".
      if (s.phase === 'racing' && prevPhase === 'countdown') tiltRef.current?.calibrate()
      prevPhase = s.phase
    }
    engine.start()

    const tilt = new Tilt()
    tilt.onStatus = setTiltStatus
    tilt.onSteer = (v) => {
      engine.input.steer = v
      if (meterRef.current) meterRef.current.style.transform = `translateX(${v * 44}px)`
    }
    tiltRef.current = tilt

    const set = (e: KeyboardEvent, value: boolean) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      const phase = phaseRef.current

      if (value && !sheetRef.current) {
        if (phase === 'idle') {
          if (e.code === 'Enter') {
            e.preventDefault()
            startRef.current()
            return
          }
          if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
            e.preventDefault()
            engine.selectCity(e.code === 'ArrowLeft' ? -1 : 1)
            return
          }
        }
        if (phase === 'finished' && e.code === 'Enter') {
          e.preventDefault()
          startRef.current()
          return
        }
      }

      if (phase === 'idle' || phase === 'finished') return
      if (e.code === 'KeyN' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault()
        if (value) engine.useNitro()
        return
      }
      const key = KEYS[e.code]
      if (!key) return
      e.preventDefault()
      engine.input[key] = value
    }
    const down = (e: KeyboardEvent) => set(e, true)
    const up = (e: KeyboardEvent) => set(e, false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      tilt.disable()
      engine.stop()
    }
  }, [])

  // The browser left native full screen (Esc, swipe): computers fall back to the windowed view.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && nativeFs.current) {
        nativeFs.current = false
        if (!coarse) setFs(false)
      }
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [coarse])

  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)')
    const update = () => setPortrait(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (tiltRef.current) tiltRef.current.contentRotated = rotate
  }, [rotate])

  useEffect(() => {
    if (!immersive) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [immersive])

  const hold = (key: HeldKey) => {
    const release = () => {
      if (engineRef.current) engineRef.current.input[key] = false
    }
    return {
      onPointerDown: (e: React.PointerEvent) => {
        e.preventDefault()
        if (engineRef.current) engineRef.current.input[key] = true
      },
      onPointerUp: release,
      onPointerLeave: release,
      onPointerCancel: release,
    }
  }

  // On phones the thruster fires while a finger rests anywhere on the screen (buttons excepted).
  const boostPointers = useRef(new Set<number>())
  const syncBoost = () => {
    if (engineRef.current) engineRef.current.input.boost = boostPointers.current.size > 0
  }
  const releaseBoost = (e: React.PointerEvent) => {
    boostPointers.current.delete(e.pointerId)
    syncBoost()
  }
  const stageHold =
    coarse && (snap.phase === 'racing' || snap.phase === 'countdown')
      ? {
          onPointerDown: (e: React.PointerEvent) => {
            if ((e.target as HTMLElement).closest('button')) return
            boostPointers.current.add(e.pointerId)
            syncBoost()
          },
          onPointerUp: releaseBoost,
          onPointerCancel: releaseBoost,
          onPointerLeave: releaseBoost,
        }
      : {}

  // Tell the CSS how big the stage really is. Media queries look at the phone's screen,
  // which is the wrong shape when the stage is drawn rotated on an upright phone.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const apply = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      const tokens: string[] = []
      if (w >= 640) tokens.push('sm')
      if (w >= 768) tokens.push('md')
      if (w >= 1024) tokens.push('lg')
      if (h <= 520) tokens.push('short')
      if (h >= 600) tokens.push('tall')
      el.dataset.stage = tokens.join(' ') || 'xs'
    }
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const inRace = snap.phase === 'racing' || snap.phase === 'countdown'
  const touchBtn =
    'panel-quiet cut-sm flex h-16 w-16 touch-none select-none items-center justify-center text-xs font-bold active:bg-white/25'

  const closeSheet = useCallback(() => setSheet(null), [])

  return (
    <div
      ref={frameRef}
      className={immersive ? 'fixed inset-0 z-[100] bg-black' : 'relative h-dvh min-h-[540px] w-full overflow-hidden bg-ink'}
    >
      <div
        ref={stageRef}
        style={rotate ? ROTATED : immersive ? SAFE_AREA : undefined}
        className={`${rotate || immersive ? '' : 'absolute inset-0'} overflow-hidden bg-ink ${coarse ? 'touch-none select-none' : ''}`}
        {...stageHold}
      >
        <canvas ref={canvasRef} width={960} height={540} className="absolute inset-0 h-full w-full object-cover object-bottom" />
        <Hud snap={snap} touch={coarse} />

        {inRace && (
          <button
            onClick={toMenu}
            aria-label="Back to menu"
            className="panel-quiet cut-sm absolute left-1/2 top-3 flex h-9 -translate-x-1/2 items-center gap-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-steel transition hover:text-white tall:top-5"
          >
            <LogOut size={13} /> Menu
          </button>
        )}

        {snap.phase === 'countdown' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div
              key={snap.countdown}
              className="num animate-pulse text-[clamp(6rem,22vh,11rem)] leading-none text-white drop-shadow-[0_0_36px_rgba(198,255,61,0.7)]"
            >
              {snap.countdown > 0 ? snap.countdown : 'GO'}
            </div>
            <div className="cut-sm panel-quiet px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-steel">
              {snap.city} · {FIELD_SIZE} cars
            </div>
          </div>
        )}

        {snap.phase === 'racing' && snap.nitroReady && (
          <button
            aria-label="Nitro boost"
            onPointerDown={(e) => {
              e.preventDefault()
              engineRef.current?.useNitro()
            }}
            className="absolute left-3 top-1/2 flex h-[92px] w-[92px] -translate-y-1/2 animate-pulse touch-none select-none flex-col items-center justify-center gap-0.5 rounded-full border-2 border-cyan-200 bg-cyan-400/25 text-cyan-50 shadow-[0_0_28px_rgba(80,230,255,0.7)] active:scale-95 tall:left-5"
          >
            <Flame size={30} />
            <span className="font-display text-xs font-bold uppercase italic tracking-[0.12em]">Nitro</span>
          </button>
        )}

        {coarse && inRace && (
          <button
            aria-label="Reverse"
            {...hold('reverse')}
            className="panel-quiet cut-sm absolute right-3 top-1/2 flex h-[84px] w-[84px] -translate-y-1/2 touch-none select-none flex-col items-center justify-center gap-0.5 text-amber-200 active:bg-amber-400/30 tall:right-5"
          >
            <ChevronsDown size={24} />
            <span className="font-display text-[10px] font-bold uppercase italic tracking-[0.12em]">Reverse</span>
          </button>
        )}

        {coarse && inRace && tiltStatus === 'active' && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 h-2.5 w-28 -translate-x-1/2 bg-white/15 tall:bottom-5">
            <div className="absolute left-1/2 top-[-3px] h-4 w-px bg-white/40" />
            <div ref={meterRef} className="absolute left-1/2 top-0 -ml-1.5 h-2.5 w-3 bg-lime shadow-[0_0_8px_rgba(198,255,61,0.8)]" />
          </div>
        )}

        {coarse && inRace && (tiltStatus === 'denied' || tiltStatus === 'unavailable') && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-[38%] flex justify-center px-4">
              <div className="cut-sm bg-amber-500/25 px-4 py-2 text-center text-xs font-medium text-amber-100">
                {tiltStatus === 'denied' ? 'Motion access was denied, so tilt steering is off.' : 'Tilt steering is not available here.'} Using on-screen steering instead.
              </div>
            </div>
            <div className="absolute bottom-20 left-3 flex gap-2 tall:bottom-24">
              <button aria-label="Steer left" {...hold('left')} className={touchBtn}>
                <ArrowLeft />
              </button>
              <button aria-label="Steer right" {...hold('right')} className={touchBtn}>
                <ArrowRight />
              </button>
            </div>
          </>
        )}

        {snap.phase === 'idle' && (
          <MainMenu snap={snap} coarse={coarse} onStart={startRace} onCourse={(d) => engineRef.current?.selectCity(d)} onOpen={setSheet} />
        )}

        {snap.phase === 'finished' && (
          <ResultsPanel snap={snap} coarse={coarse} onAgain={startRace} onMenu={toMenu} onBoard={() => setSheet('board')} />
        )}

        {sheet === 'controls' && (
          <Sheet eyebrow="How to drive" title="Controls" onClose={closeSheet}>
            <ControlsContent coarse={coarse} />
          </Sheet>
        )}
        {sheet === 'records' && (
          <Sheet eyebrow="This device" title="Course records" onClose={closeSheet} wide>
            <RecordsContent
              onPick={(i) => {
                engineRef.current?.pickCity(i)
                setSheet(null)
              }}
            />
          </Sheet>
        )}
        {sheet === 'board' && (
          <Sheet eyebrow="Arc Testnet" title="Lap board" onClose={closeSheet} wide>
            <LapBoardPanel localBestMs={snap.bestMs} city={snap.city} />
          </Sheet>
        )}
      </div>
    </div>
  )
}
