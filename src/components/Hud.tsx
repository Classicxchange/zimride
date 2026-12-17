import { ArrowLeft, ArrowRight, TriangleAlert, Zap } from 'lucide-react'
import { FIELD_SIZE, LAPS, type Snapshot } from '@/game/engine'
import { formatDelta, formatLap } from '@/lib/format'

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}

function Minimap({ snap }: { snap: Snapshot }) {
  const { outline, outlineAspect, standings } = snap
  if (outline.length < 4) return null
  const wide = outlineAspect >= 1
  const w = wide ? 1 : outlineAspect
  const h = wide ? 1 / outlineAspect : 1
  const pad = 0.1
  const d = outline.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`).join(' ')
  const at = (lapPos: number) => outline[Math.min(outline.length - 1, Math.floor(lapPos * (outline.length - 1)))]
  const me = standings.find((s) => s.you)
  return (
    <div className="pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 rounded-xl border border-white/10 bg-[#050a1c]/75 p-1.5 sm:top-16">
      <svg viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`} className="h-[62px] w-[100px] sm:h-[78px] sm:w-[124px]" aria-label="Course map">
        <path d={d + ' Z'} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.085" strokeLinejoin="round" />
        <path d={d + ' Z'} fill="none" stroke="rgba(190,210,240,0.7)" strokeWidth="0.04" strokeLinejoin="round" />
        {standings
          .filter((s) => !s.you)
          .map((s) => {
            const [x, y] = at(s.lapPos)
            return <circle key={s.name} cx={x} cy={y} r="0.035" fill={s.color} />
          })}
        {me && (
          <circle cx={at(me.lapPos)[0]} cy={at(me.lapPos)[1]} r="0.055" fill="#c6ff3d" stroke="#ffffff" strokeWidth="0.015" />
        )}
      </svg>
    </div>
  )
}

export function Hud({ snap, touch }: { snap: Snapshot; touch: boolean }) {
  if (snap.phase === 'idle') return null
  return (
    <div className="pointer-events-none absolute inset-0 select-none font-body text-white">
      <div className="absolute left-3 top-3 flex gap-2 sm:left-5 sm:top-5">
        <div className="rounded-2xl border border-white/10 bg-[#050a1c]/75 px-4 py-2">
          <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-sky-200/70">Position</div>
          <div className="font-display text-2xl font-bold tabular-nums leading-none">
            {snap.position}
            <span className="text-sm text-sky-200/60">{ordinal(snap.position)}</span>
            <span className="text-sm text-sky-200/50"> / {FIELD_SIZE}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#050a1c]/75 px-4 py-2">
          <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-sky-200/70">Lap</div>
          <div className="font-display text-2xl font-bold tabular-nums leading-none">
            {Math.min(snap.lap, LAPS)}
            <span className="text-sky-200/50">/{LAPS}</span>
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-3 text-right sm:right-5 sm:top-5">
        <div className="rounded-2xl border border-white/10 bg-[#050a1c]/75 px-4 py-2">
          <div className="font-display text-2xl font-bold tabular-nums leading-none">{formatLap(snap.lapMs)}</div>
          <div className="mt-1 text-xs tabular-nums text-sky-200/70">Best {formatLap(snap.bestMs)}</div>
          {snap.deltaMs !== null && (
            <div className={`mt-1 text-sm font-semibold tabular-nums ${snap.deltaMs <= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              {formatDelta(snap.deltaMs)}
            </div>
          )}
        </div>
      </div>

      {snap.blocked && snap.phase === 'racing' && (
        <div className="absolute inset-x-0 top-[8.6rem] flex justify-center px-4">
          <div className="rounded-full border border-amber-300/40 bg-amber-400/15 px-4 py-2 text-sm font-medium text-amber-100">
            {touch ? 'Blocked. Hold Reverse to back up, then tilt to steer around.' : 'Blocked. Hold the Down arrow to back up, then steer around.'}
          </div>
        </div>
      )}

      <Minimap snap={snap} />

      {!snap.nitroActive && snap.padActive && (
        <div className="absolute inset-x-0 bottom-12 flex justify-center sm:bottom-14">
          <div className="rounded-full border border-cyan-200/70 bg-cyan-400/25 px-4 py-1 font-display text-sm font-bold uppercase tracking-[0.12em] text-cyan-50">
            Speed pad
          </div>
        </div>
      )}

      {snap.nitroActive && (
        <div className="absolute inset-x-0 bottom-12 flex justify-center sm:bottom-14">
          <div className="animate-pulse rounded-full border border-cyan-200/70 bg-cyan-400/30 px-5 py-1.5 font-display text-lg font-bold uppercase tracking-[0.12em] text-cyan-50">
            Nitro!
          </div>
        </div>
      )}

      {!snap.blocked && snap.hazard && snap.phase === 'racing' && (
        <div className="absolute inset-x-0 top-[8.6rem] flex justify-center px-4">
          <div
            className={`flex animate-pulse items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${
              snap.hazard.dist < 9000 ? 'border-red-300/60 bg-red-600/80 text-white' : 'border-amber-300/50 bg-amber-500/25 text-amber-100'
            }`}
          >
            <TriangleAlert size={16} />
            Blockage ahead
            {snap.hazard.steer === 'left' && (
              <span className="inline-flex items-center gap-1">
                · steer <ArrowLeft size={16} />
              </span>
            )}
            {snap.hazard.steer === 'right' && (
              <span className="inline-flex items-center gap-1">
                · steer <ArrowRight size={16} />
              </span>
            )}
          </div>
        </div>
      )}

      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5">
        <div className="rounded-2xl border border-white/10 bg-[#050a1c]/75 px-4 py-3">
          <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-sky-200/70">
            <Zap size={12} className={snap.boosting ? 'text-[#c6ff3d]' : ''} />
            {touch ? 'Thruster · hold screen' : 'Thruster'}
          </div>
          <div className="mt-1.5 h-2 w-32 overflow-hidden rounded-full bg-white/10 sm:w-40">
            <div className="h-full rounded-full bg-[#c6ff3d] transition-[width] duration-100" style={{ width: `${Math.round(snap.fuel * 100)}%` }} />
          </div>
          <div className="mt-1.5 text-xs tabular-nums text-sky-200/70">{snap.shards} shards</div>
        </div>
      </div>

      <div className="absolute bottom-3 right-3 text-right sm:bottom-5 sm:right-5">
        <div className="rounded-2xl border border-white/10 bg-[#050a1c]/75 px-4 py-2">
          <div className="font-display text-4xl font-bold tabular-nums leading-none sm:text-5xl">{snap.speedKmh}</div>
          <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-sky-200/70">km/h</div>
        </div>
      </div>
    </div>
  )
}
