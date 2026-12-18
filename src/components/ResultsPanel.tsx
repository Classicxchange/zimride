import { Flag, LayoutGrid, RotateCcw } from 'lucide-react'
import { FIELD_SIZE, type Snapshot } from '@/game/engine'
import { formatLap } from '@/lib/format'

const suffix = (n: number) => {
  const v = n % 100
  return ['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th'
}

interface ResultsPanelProps {
  snap: Snapshot
  coarse: boolean
  onAgain: () => void
  onMenu: () => void
  onBoard: () => void
}

export function ResultsPanel({ snap, onAgain, onMenu, onBoard }: ResultsPanelProps) {
  const place = snap.standings.findIndex((s) => s.you) + 1
  const bestOfRun = snap.lapTimes.length ? Math.min(...snap.lapTimes) : null
  const personalBest = bestOfRun !== null && bestOfRun === snap.bestMs
  const podium = place <= 3

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-ink/80 p-3 st-sm:p-6 short:p-2">
      <div className="panel cut card-in flex max-h-full w-full max-w-4xl flex-col overflow-hidden st-sm:flex-row">
        <div className="hatch flex shrink-0 flex-col justify-between gap-4 p-5 short:gap-2 short:p-3 st-sm:w-[42%] st-md:p-6">
          <div>
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-lime">
              <span className="h-px w-8 bg-lime" /> Race complete
            </div>
            <div className="mt-1 text-xs uppercase tracking-[0.2em] text-steel">{snap.city}</div>
            <div className={`mt-2 short:mt-1 flex items-start font-display font-bold uppercase italic leading-[0.8] ${podium ? 'text-lime' : 'text-white'}`}>
              <span className="text-7xl st-md:text-8xl short:!text-6xl">{place}</span>
              <span className="mt-2 text-2xl">{suffix(place)}</span>
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.2em] text-steel">of {FIELD_SIZE} cars</div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-[0.24em] text-steel">Total time</div>
            <div className="num text-3xl short:text-2xl leading-none">{formatLap(snap.totalMs)}</div>
            <div className="mt-3 short:mt-1.5 space-y-1 short:space-y-0.5">
              {snap.lapTimes.map((t, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between px-3 py-1.5 short:py-0.5 text-xs ${t === bestOfRun ? 'bg-lime/15 text-lime-soft' : 'bg-white/5 text-steel'}`}
                >
                  <span className="uppercase tracking-[0.18em]">Lap {i + 1}</span>
                  <span className="num text-sm">{formatLap(t)}</span>
                </div>
              ))}
            </div>
            {personalBest && (
              <div className="mt-3 inline-block bg-lime px-2.5 py-1 font-display text-[11px] font-bold uppercase italic tracking-[0.16em] text-[#0a1020]">
                Personal best
              </div>
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col p-5 short:p-3 st-md:p-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-steel">Final standings</div>
          <ol className="mt-2 grid min-h-0 flex-1 grid-cols-1 gap-1 overflow-y-auto short:grid-cols-2 st-sm:grid-cols-1 short:st-sm:grid-cols-2">
            {snap.standings.map((s, i) => (
              <li
                key={s.name}
                className={`flex items-center gap-3 px-3 py-1.5 short:py-0.5 text-sm short:text-xs ${s.you ? 'bg-lime/15 font-semibold text-lime-soft' : 'bg-white/5 text-white/85'}`}
              >
                <span className="num w-5 text-steel">{i + 1}</span>
                <span className="h-2.5 w-2.5 -skew-x-[20deg]" style={{ background: s.color }} />
                <span className="truncate uppercase tracking-[0.08em]">{s.name}</span>
              </li>
            ))}
          </ol>

          <div className="mt-4 short:mt-2 grid shrink-0 grid-cols-2 gap-2.5 short:gap-1.5">
            <button onClick={onAgain} className="btn-race slant col-span-2 flex h-14 short:h-11 items-center justify-center gap-2 text-lg short:text-base">
              <RotateCcw size={18} /> Race again · {snap.nextCity}
            </button>
            <button onClick={onMenu} className="btn-ghost slant flex h-11 short:h-9 items-center justify-center gap-2 text-xs">
              <LayoutGrid size={15} /> Menu
            </button>
            <button onClick={onBoard} className="btn-ghost slant flex h-11 short:h-9 items-center justify-center gap-2 text-xs">
              <Flag size={15} /> Post lap
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
