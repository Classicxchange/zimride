import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronsDown, Flame, Minimize2, Play, RotateCcw, Trophy } from 'lucide-react'
import { Engine, FIELD_SIZE, HEIGHT, LAPS, WIDTH, type Input, type Snapshot } from '@/game/engine'
import { formatLap } from '@/lib/format'
import { Tilt, type TiltStatus } from '@/lib/tilt'
import { Hud } from './Hud'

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
  city: 'Reykjavik',
  nextCity: 'Reykjavik',
}

const placeLabel = (n: number) => {
  const v = n % 100
  const suffix = ['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th'
  return `${n}${suffix}`
}

type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
type OrientationLock = ScreenOrientation & { lock?: (o: string) => Promise<void> }

export function GameView({ onSnapshot }: { onSnapshot: (s: Snapshot) => void }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const nativeFs = useRef(false)
  const tiltRef = useRef<Tilt | null>(null)
  const meterRef = useRef<HTMLDivElement>(null)
  const [tiltStatus, setTiltStatus] = useState<TiltStatus>('off')
  const [snap, setSnap] = useState<Snapshot>(INITIAL)
  const [coarse] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)
  // Phones open straight into the full-screen landscape game.
  const [immersive, setImmersive] = useState(coarse)
  const [portrait, setPortrait] = useState(false)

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
      if (s.phase !== prevPhase || s.phase === 'finished') {
        prevPhase = s.phase
        onSnapshot(s)
      }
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
  }, [onSnapshot])

  // Leave immersive mode when the browser exits native full screen (Esc, swipe, etc).
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && nativeFs.current) {
        nativeFs.current = false
        if (!coarse) setImmersive(false)
        try {
          screen.orientation.unlock()
        } catch {
          /* not supported */
        }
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
    if (!immersive) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [immersive])

  const enterFullscreen = useCallback(async () => {
    setImmersive(true)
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

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      nativeFs.current = false
      void document.exitFullscreen()
    }
    setImmersive(false)
  }, [])

  const startRace = useCallback(() => {
    // Must run inside the tap itself so iOS can show its motion-access prompt.
    if (coarse) void tiltRef.current?.enable()
    if (!immersive) void enterFullscreen()
    engineRef.current?.begin()
  }, [coarse, immersive, enterFullscreen])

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

  // On phones the thruster fires while a finger rests anywhere on the screen (the Reverse button excepted).
  const boostPointers = useRef(new Set<number>())
  const syncBoost = () => {
    if (engineRef.current) engineRef.current.input.boost = boostPointers.current.size > 0
  }
  const releaseBoost = (e: React.PointerEvent) => {
    boostPointers.current.delete(e.pointerId)
    syncBoost()
  }
  const stageHold = coarse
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

  const bestOfRun = snap.lapTimes.length ? Math.min(...snap.lapTimes) : null
  const racing = snap.phase === 'racing' || snap.phase === 'countdown'
  const myStanding = snap.standings.findIndex((s) => s.you) + 1

  const touchBtn =
    'flex h-16 w-16 touch-none select-none items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-xs font-bold active:bg-white/25'

  // Held upright, a phone still shows the game sideways: the stage is turned a quarter turn to fill the screen.
  const rotate = immersive && coarse && portrait
  const innerStyle: React.CSSProperties | undefined = !immersive
    ? undefined
    : rotate
      ? {
          position: 'fixed',
          top: 0,
          left: '100vw',
          width: '100dvh',
          height: '100dvw',
          transformOrigin: '0 0',
          transform: 'rotate(90deg)',
          containerType: 'size',
          paddingLeft: 'env(safe-area-inset-top)',
          paddingRight: 'env(safe-area-inset-bottom)',
        }
      : {
          position: 'absolute',
          inset: 0,
          containerType: 'size',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)',
        }

  useEffect(() => {
    if (tiltRef.current) tiltRef.current.contentRotated = rotate
  }, [rotate])

  return (
    <div
      ref={frameRef}
      className={
        immersive
          ? 'fixed inset-0 z-[100] bg-black'
          : 'relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-[#050a1c] shadow-[0_30px_80px_-30px_rgba(60,160,255,0.35)]'
      }
    >
      <div style={innerStyle} className={immersive ? 'flex items-center justify-center bg-black' : undefined}>
      <div
        className={`${immersive ? 'relative aspect-video w-[min(100cqw,calc(100cqh*16/9))] overflow-hidden' : 'relative'} ${coarse ? 'touch-none select-none' : ''}`}
        {...stageHold}
      >
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="block aspect-video w-full" />
        <Hud snap={snap} touch={coarse} />

        {immersive && (
          <button
            onClick={exitFullscreen}
            aria-label={coarse ? 'Menu' : 'Exit full screen'}
            className="absolute left-1/2 top-3 flex min-h-[40px] -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-[#050a1c]/75 px-3 text-xs font-medium text-sky-100/80 hover:bg-white/10 sm:top-5"
          >
            <Minimize2 size={14} /> {coarse ? 'Menu' : 'Exit full screen'}
          </button>
        )}

        {snap.phase === 'countdown' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div key={snap.countdown} className="animate-pulse font-display text-8xl font-bold text-white drop-shadow-[0_0_30px_rgba(120,220,255,0.8)]">
              {snap.countdown > 0 ? snap.countdown : 'GO'}
            </div>
            <div className="absolute bottom-[22%] rounded-full border border-white/15 bg-[#050a1c]/75 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.1em] text-sky-100">
              Now racing in {snap.city}
            </div>
          </div>
        )}

        {coarse && racing && tiltStatus === 'active' && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 h-2.5 w-28 -translate-x-1/2 rounded-full bg-white/15 sm:bottom-5">
            <div className="absolute left-1/2 top-[-3px] h-4 w-px bg-white/40" />
            <div ref={meterRef} className="absolute left-1/2 top-0 -ml-1.5 h-2.5 w-3 rounded-full bg-[#c6ff3d] shadow-[0_0_8px_rgba(198,255,61,0.8)]" />
          </div>
        )}

        {snap.phase === 'racing' && snap.nitroReady && (
          <button
            aria-label="Nitro boost"
            onPointerDown={(e) => {
              e.preventDefault()
              engineRef.current?.useNitro()
            }}
            className="absolute left-3 top-1/2 flex h-[92px] w-[92px] -translate-y-1/2 animate-pulse touch-none select-none flex-col items-center justify-center gap-0.5 rounded-full border-2 border-cyan-200 bg-cyan-400/25 text-cyan-50 shadow-[0_0_28px_rgba(80,230,255,0.7)] active:scale-95 sm:left-5"
          >
            <Flame size={30} />
            <span className="font-display text-xs font-bold uppercase tracking-[0.1em]">Nitro</span>
          </button>
        )}

        {coarse && racing && (
          <button
            aria-label="Reverse"
            {...hold('reverse')}
            className="absolute right-3 top-1/2 flex h-[84px] w-[84px] -translate-y-1/2 touch-none select-none flex-col items-center justify-center gap-0.5 rounded-2xl border border-amber-300/50 bg-amber-400/15 text-amber-200 active:bg-amber-400/35 sm:right-5"
          >
            <ChevronsDown size={24} />
            <span className="text-[10px] font-bold uppercase tracking-[0.08em]">Reverse</span>
          </button>
        )}

        {snap.phase === 'idle' && (
          <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-[#050a1c]/55 p-4">
            <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0a1630]/90 p-6 text-center">
              <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-sky-200/70">{FIELD_SIZE} car grid</div>
              <h1 className="mt-1 text-balance font-display text-4xl font-bold tracking-[-0.03em]">Zimride</h1>
              <p className="mx-auto mt-2 max-w-xs text-pretty text-sm text-sky-100/70">
                Race {FIELD_SIZE - 1} rivals over {LAPS} laps of an aurora-lit ice highway. The car drives itself and every race is in a new city. Ice blocks and cars are solid: hit one and reverse out. Trees and roadside objects are just scenery.
              </p>
              <button
                onClick={startRace}
                className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#c6ff3d] px-7 font-display text-base font-bold text-[#0a1630] transition hover:brightness-105 active:scale-[0.98]"
              >
                <Play size={18} fill="currentColor" /> Start race
              </button>
              <div className="mt-3 text-xs text-sky-200/60">First stop: {snap.nextCity}. Plays full screen in landscape.</div>
              {coarse && (
                <div className="mt-2 text-xs text-sky-200/60">Tilt to steer · Hold the screen for the thruster · Tap Nitro when it appears · Reverse on the right</div>
              )}
              {!coarse && (
                <div className="mt-2 text-xs text-sky-200/60">Left / Right steer · Up or Space thruster · Down reverse · N or Shift nitro</div>
              )}
              {snap.bestMs !== null && <div className="mt-1 text-xs tabular-nums text-sky-200/70">Your best lap in {snap.city} {formatLap(snap.bestMs)}</div>}
            </div>
          </div>
        )}

        {snap.phase === 'finished' && (
          <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-[#050a1c]/70 p-3">
            <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0a1630]/90 p-5">
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-[#c6ff3d]">
                <Trophy size={14} /> Race complete · {snap.city}
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <div className="font-display text-5xl font-bold tracking-[-0.03em]">{placeLabel(myStanding)}</div>
                <div className="text-sm text-sky-200/70">
                  of {FIELD_SIZE} · {formatLap(snap.totalMs)}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1">
                {snap.standings.map((s, i) => (
                  <div
                    key={s.name}
                    className={`flex items-center gap-2 rounded-lg px-2 py-1 text-xs ${s.you ? 'bg-[#c6ff3d]/15 font-semibold text-[#e4ff9c]' : 'bg-white/5 text-sky-100/80'}`}
                  >
                    <span className="w-4 tabular-nums text-sky-200/60">{i + 1}</span>
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                    <span className="truncate">{s.name}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-1">
                {snap.lapTimes.map((t, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs tabular-nums ${
                      t === bestOfRun ? 'bg-[#c6ff3d]/15 text-[#e4ff9c]' : 'bg-white/5 text-sky-100/80'
                    }`}
                  >
                    <span>Lap {i + 1}</span>
                    <span className="font-semibold">{formatLap(t)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-xs text-sky-200/70">Fastest lap is saved on this device. {coarse ? 'Open Menu' : 'Exit full screen'} to post it onchain.</div>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={startRace}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#c6ff3d] font-display font-bold text-[#0a1630] transition hover:brightness-105 active:scale-[0.98]"
                >
                  <RotateCcw size={16} /> Race again · {snap.nextCity}
                </button>
                {immersive && (
                  <button
                    onClick={exitFullscreen}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/20 px-4 text-sm font-medium text-sky-100 hover:bg-white/10"
                  >
                    <Minimize2 size={16} /> {coarse ? 'Menu' : 'Exit'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {coarse && racing && (tiltStatus === 'denied' || tiltStatus === 'unavailable') && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-[38%] flex justify-center px-4">
              <div className="rounded-full border border-amber-300/40 bg-amber-500/20 px-4 py-2 text-center text-xs font-medium text-amber-100">
                {tiltStatus === 'denied' ? 'Motion access was denied, so tilt steering is off.' : 'Tilt steering is not available here.'} Using on-screen steering instead.
              </div>
            </div>
            <div className="absolute bottom-20 left-3 flex gap-2 sm:bottom-24">
              <button aria-label="Steer left" {...hold('left')} className={touchBtn}>
                <ArrowLeft />
              </button>
              <button aria-label="Steer right" {...hold('right')} className={touchBtn}>
                <ArrowRight />
              </button>
            </div>
          </>
        )}
      </div>

      </div>
    </div>
  )
}
