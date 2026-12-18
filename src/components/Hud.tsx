import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, TriangleAlert, Zap } from 'lucide-react'
import { FIELD_SIZE, LAPS, type Snapshot } from '@/game/engine'
import { formatDelta, formatLap } from '@/lib/format'

const suffix = (n: number) => {
  const v = n % 100
  return ['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th'
}

const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const [x1, y1] = polar(cx, cy, r, from)
  const [x2, y2] = polar(cx, cy, r, to)
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

/** 270 degree gauge with a lit arc, tick marks and a digital readout. */
function SpeedGauge({ kmh, hot }: { kmh: number; hot: boolean }) {
  const max = 420
  const pct = Math.min(1, kmh / max)
  const start = 135
  const sweep = 270
  const ticks = Array.from({ length: 8 }, (_, i) => start + (sweep * i) / 7)
  return (
    <div className="relative h-[116px] w-[132px] tall:h-[150px] tall:w-[170px]">
      <svg viewBox="0 0 160 150" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d={arc(80, 80, 62, start, start + sweep)} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="9" strokeLinecap="butt" />
        {pct > 0.005 && (
          <path d={arc(80, 80, 62, start, start + sweep * pct)} fill="none" stroke={hot ? '#5df0ff' : '#c6ff3d'} strokeWidth="9" strokeLinecap="butt" />
        )}
        {ticks.map((deg, i) => {
          const [x1, y1] = polar(80, 80, 51, deg)
          const [x2, y2] = polar(80, 80, 46, deg)
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-3">
        <div className="num text-[42px] leading-none tall:text-[52px]">{kmh}</div>
        <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-steel">km/h</div>
      </div>
    </div>
  )
}

function Callout({ tone, children, pulse }: { tone: 'warn' | 'danger' | 'boost'; children: ReactNode; pulse?: boolean }) {
  const styles = {
    warn: 'bg-amber-400/20 text-amber-100 shadow-[inset_3px_0_0_#fbbf24]',
    danger: 'bg-red-600/80 text-white shadow-[inset_3px_0_0_#fecaca]',
    boost: 'bg-cyan-400/25 text-cyan-50 shadow-[inset_3px_0_0_#5df0ff]',
  }[tone]
  return (
    <div className={`cut-sm flex items-center gap-2 px-5 py-2 font-display text-sm font-bold uppercase italic tracking-[0.14em] ${styles} ${pulse ? 'animate-pulse' : ''}`}>
      {children}
    </div>
  )
}

function Minimap({ snap }: { snap: Snapshot }) {
  const { outline, outlineAspect, standings } = snap
  if (outline.length < 4) return null
  const wide = outlineAspect >= 1
  const w = wide ? 1 : outlineAspect
  const h = wide ? 1 / outlineAspect : 1
  const pad = 0.1
  const d = outline.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`).join(' ') + ' Z'
  const at = (lapPos: number) => outline[Math.min(outline.length - 1, Math.floor(lapPos * (outline.length - 1)))]
  const me = standings.find((s) => s.you)
  return (
    <div className="panel-quiet cut-sm pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 p-1.5 tall:top-16">
      <svg viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`} className="h-[60px] w-[96px] tall:h-[76px] tall:w-[120px]" aria-label="Course map">
        <path d={d} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.09" strokeLinejoin="round" />
        <path d={d} fill="none" stroke="rgba(190,210,240,0.75)" strokeWidth="0.035" strokeLinejoin="round" />
        {standings
          .filter((s) => !s.you)
          .map((s) => {
            const [x, y] = at(s.lapPos)
            return <circle key={s.name} cx={x} cy={y} r="0.035" fill={s.color} />
          })}
        {me && <circle cx={at(me.lapPos)[0]} cy={at(me.lapPos)[1]} r="0.055" fill="#c6ff3d" stroke="#fff" strokeWidth="0.015" />}
      </svg>
    </div>
  )
}

export function Hud({ snap, touch }: { snap: Snapshot; touch: boolean }) {
  if (snap.phase === 'idle') return null
  const fuelSegments = 12
  const lit = Math.round(snap.fuel * fuelSegments)
  const racing = snap.phase === 'racing'

  return (
    <div className="pointer-events-none absolute inset-0 select-none font-body text-white">
      <div className="absolute left-3 top-3 flex items-stretch gap-2 tall:left-5 tall:top-5">
        <div className="panel cut-sm px-4 py-2 pl-5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.26em] text-steel">Position</div>
          <div className="flex items-baseline leading-none">
            <span className="num text-4xl">{snap.position}</span>
            <span className="num ml-0.5 text-sm text-steel">{suffix(snap.position)}</span>
            <span className="num ml-1.5 text-sm text-steel/70">/{FIELD_SIZE}</span>
          </div>
        </div>
        <div className="panel-quiet cut-sm px-4 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-[0.26em] text-steel">Lap</div>
          <div className="num text-4xl leading-none">
            {Math.min(snap.lap, LAPS)}
            <span className="text-sm text-steel/70">/{LAPS}</span>
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-3 tall:right-5 tall:top-5">
        <div className="panel-quiet cut-sm min-w-[148px] px-4 py-2 text-right">
          <div className="text-[10px] font-semibold uppercase tracking-[0.26em] text-steel">Lap time</div>
          <div className="num text-3xl leading-none">{formatLap(snap.lapMs)}</div>
          <div className="mt-1 flex items-center justify-end gap-3 text-xs text-steel">
            <span className="uppercase tracking-[0.16em]">Best</span>
            <span className="num text-sm text-white/90">{formatLap(snap.bestMs)}</span>
          </div>
          {snap.deltaMs !== null && (
            <div className={`num mt-0.5 text-sm ${snap.deltaMs <= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{formatDelta(snap.deltaMs)}</div>
          )}
        </div>
      </div>

      <Minimap snap={snap} />

      <div className="absolute inset-x-0 top-[8.6rem] flex justify-center px-4">
        {snap.blocked && racing ? (
          <Callout tone="warn">
            <TriangleAlert size={16} /> {touch ? 'Blocked. Hold Reverse, then tilt around it' : 'Blocked. Hold Down to reverse, then steer around'}
          </Callout>
        ) : (
          snap.hazard &&
          racing && (
            <Callout tone={snap.hazard.dist < 9000 ? 'danger' : 'warn'} pulse>
              <TriangleAlert size={16} /> Blockage ahead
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
            </Callout>
          )
        )}
      </div>

      <div className="absolute inset-x-0 bottom-12 flex justify-center tall:bottom-14">
        {snap.nitroActive ? (
          <Callout tone="boost" pulse>
            <Zap size={16} /> Nitro
          </Callout>
        ) : (
          snap.padActive && (
            <Callout tone="boost">
              <Zap size={16} /> Speed pad
            </Callout>
          )
        )}
      </div>

      <div className="absolute bottom-3 left-3 tall:bottom-5 tall:left-5">
        <div className="panel cut-sm px-4 py-3 pl-5">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-steel">
            <Zap size={12} className={snap.boosting ? 'text-lime' : ''} />
            {touch ? 'Thruster · hold screen' : 'Thruster'}
          </div>
          <div className="mt-2 flex gap-[3px]" aria-label={`Thruster ${Math.round(snap.fuel * 100)} percent`}>
            {Array.from({ length: fuelSegments }, (_, i) => (
              <span
                key={i}
                className={`h-3.5 w-2.5 -skew-x-[20deg] transition-colors duration-100 tall:w-3 ${i < lit ? (snap.boosting ? 'bg-cyan-300' : 'bg-lime') : 'bg-white/12'}`}
              />
            ))}
          </div>
          <div className="mt-1.5 text-[11px] uppercase tracking-[0.18em] text-steel">
            <span className="num text-sm text-white">{snap.shards}</span> shards
          </div>
        </div>
      </div>

      <div className="absolute bottom-1 right-2 tall:bottom-3 tall:right-4">
        <SpeedGauge kmh={snap.speedKmh} hot={snap.boosting} />
      </div>
    </div>
  )
}
