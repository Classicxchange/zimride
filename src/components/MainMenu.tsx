import { ConnectKitButton } from 'connectkit'
import { ChevronLeft, ChevronRight, Flag, Gamepad2, Play, Trophy } from 'lucide-react'
import { FIELD_SIZE, LAPS, type Snapshot } from '@/game/engine'
import { CITY_INFO } from '@/game/cities'
import { formatLap, shortAddress } from '@/lib/format'
import { InstallButton } from './InstallButton'

export type SheetName = 'controls' | 'records' | 'board'

interface MainMenuProps {
  snap: Snapshot
  coarse: boolean
  onStart: () => void
  onCourse: (delta: number) => void
  onOpen: (sheet: SheetName) => void
}

function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M4 5h24l-9 22H4z" fill="#c6ff3d" />
      <path d="M12 12h10l-6 11h-6z" fill="#070b14" />
    </svg>
  )
}

export function Pips({ value, label }: { value: number; label: string }) {
  const on = Math.max(1, Math.round(value * 5))
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[11px] uppercase tracking-[0.2em] text-steel">{label}</dt>
      <dd className="flex gap-1" aria-label={`${on} of 5`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className={`h-2 w-5 -skew-x-[20deg] ${i < on ? 'bg-lime' : 'bg-white/12'}`} />
        ))}
      </dd>
    </div>
  )
}

function CourseOutline({ snap }: { snap: Snapshot }) {
  const { outline, outlineAspect } = snap
  if (outline.length < 4) return null
  const wide = outlineAspect >= 1
  const w = wide ? 1 : outlineAspect
  const h = wide ? 1 / outlineAspect : 1
  const pad = 0.12
  const d = outline.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`).join(' ') + ' Z'
  const [sx, sy] = outline[0]
  return (
    <svg viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`} className="h-28 w-full" aria-label="Course map" role="img">
      <path d={d} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.1" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#c6ff3d" strokeWidth="0.03" strokeLinejoin="round" />
      <circle cx={sx} cy={sy} r="0.055" fill="#fff" />
    </svg>
  )
}

export function MainMenu({ snap, coarse, onStart, onCourse, onOpen }: MainMenuProps) {
  const info = CITY_INFO[snap.cityId]
  const { stats } = snap
  const index = String(snap.cityIndex + 1).padStart(2, '0')

  return (
    <div className="absolute inset-0 z-10 flex flex-col text-white">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(5,8,16,0.95)_0%,rgba(5,8,16,0.66)_38%,rgba(5,8,16,0.1)_70%,rgba(5,8,16,0)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#050810]/90 to-transparent" />
      <div key={snap.cityId} className="scene-fade absolute inset-0 bg-ink" />

      <header className="relative flex items-center justify-between px-6 st-lg:px-12 pt-4 short:pt-2">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="font-display text-sm font-bold uppercase italic tracking-[0.24em]">Zimride</span>
        </div>
        <div className="flex items-center gap-2">
          <InstallButton />
          <ConnectKitButton.Custom>
            {({ isConnected, show, address }) => (
              <button
                onClick={show}
                className="btn-ghost cut-sm flex h-10 items-center gap-2 px-4 text-xs"
              >
                <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-lime' : 'bg-steel/60'}`} />
                {isConnected && address ? shortAddress(address) : 'Connect wallet'}
              </button>
            )}
          </ConnectKitButton.Custom>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-between gap-6 px-6 st-lg:px-12 py-3 st-nlg:flex-col st-nlg:items-start st-nlg:justify-center">
        <div className="menu-in w-full max-w-[420px]">
          <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-lime">
            <span className="h-px w-10 bg-lime" /> Quick race
          </div>
          <h1 className="mt-2 font-display text-6xl st-lg:text-8xl font-bold uppercase italic leading-[0.86] tracking-[-0.02em] short:!text-5xl">
            Zim<span className="text-lime">ride</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm text-steel short:hidden">
            Ten cities. Nine rivals. One finish line.
          </p>

          <button
            onClick={onStart}
            className="btn-race slant mt-6 flex h-16 w-full items-center justify-between pl-8 pr-7 text-xl short:mt-3 short:h-12"
          >
            <span>Start race</span>
            <span className="flex items-center gap-2 text-xs opacity-70">
              {!coarse && <kbd className="rounded-sm border border-[#0a1020]/40 px-1.5 py-0.5 not-italic">Enter</kbd>}
              <Play size={18} fill="currentColor" />
            </span>
          </button>

          <div className="btn-ghost slant mt-2.5 flex h-12 items-center justify-between px-3 short:mt-2">
            <button aria-label="Previous course" onClick={() => onCourse(-1)} className="flex h-9 w-9 items-center justify-center hover:bg-white/10">
              <ChevronLeft size={20} />
            </button>
            <div className="min-w-0 text-center">
              <div className="truncate text-sm leading-none">{snap.city}</div>
              <div className="mt-1 text-[10px] tracking-[0.24em] text-steel">COURSE {index}/{snap.cityCount}</div>
            </div>
            <button aria-label="Next course" onClick={() => onCourse(1)} className="flex h-9 w-9 items-center justify-center hover:bg-white/10">
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2.5 short:mt-2">
            <button onClick={() => onOpen('controls')} className="btn-ghost slant flex h-11 items-center justify-center gap-2 text-[11px]">
              <Gamepad2 size={15} /> Controls
            </button>
            <button onClick={() => onOpen('records')} className="btn-ghost slant flex h-11 items-center justify-center gap-2 text-[11px]">
              <Trophy size={15} /> Records
            </button>
            <button onClick={() => onOpen('board')} className="btn-ghost slant flex h-11 items-center justify-center gap-2 text-[11px]">
              <Flag size={15} /> Board
            </button>
          </div>
        </div>

        <aside className="card-in panel cut w-[340px] p-5 st-nlg:hidden short:hidden">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.26em] text-steel">
            <span>Next race</span>
            <span className="num text-lime">
              {index}/{snap.cityCount}
            </span>
          </div>
          <div className="mt-2 font-display text-4xl font-bold uppercase italic leading-none">{snap.city}</div>
          <div className="mt-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-lime">{info.mood}</div>
          <p className="mt-3 text-pretty text-sm leading-relaxed text-steel">{info.tagline}</p>

          <div className="hatch mt-4 px-2 py-1">
            <CourseOutline snap={snap} />
          </div>

          <dl className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[11px] uppercase tracking-[0.2em] text-steel">Length</dt>
              <dd className="num text-base">{stats.km.toFixed(1)} km</dd>
            </div>
            <Pips value={stats.tech} label="Curves" />
            <Pips value={stats.hills} label="Climb" />
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[11px] uppercase tracking-[0.2em] text-steel">Traffic</dt>
              <dd className="num text-base">{stats.traffic ? 'On the road' : 'Closed circuit'}</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-3">
            <div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-steel">Your best lap</div>
              <div className="num text-2xl leading-tight">{formatLap(snap.bestMs)}</div>
            </div>
            <div className="text-right text-[11px] uppercase tracking-[0.18em] text-steel">
              {LAPS} laps
              <br />
              {FIELD_SIZE} cars
            </div>
          </div>
        </aside>
      </div>

      <footer className="relative flex items-center justify-between px-6 st-lg:px-12 pb-3 text-[11px] uppercase tracking-[0.2em] text-steel short:hidden">
        <span>Racing on Arc Testnet · fees in USDC</span>
        {coarse ? (
          <span>Plays in landscape · tilt to steer</span>
        ) : (
          <span className="flex items-center gap-3">
            <span>
              <kbd className="rounded-sm border border-white/20 px-1.5 py-0.5 normal-case">←</kbd> <kbd className="rounded-sm border border-white/20 px-1.5 py-0.5 normal-case">→</kbd> Course
            </span>
            <span>
              <kbd className="rounded-sm border border-white/20 px-1.5 py-0.5 normal-case">Enter</kbd> Race
            </span>
          </span>
        )}
      </footer>
    </div>
  )
}
