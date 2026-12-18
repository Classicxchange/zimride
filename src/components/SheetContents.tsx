import { Hand, Keyboard, Smartphone } from 'lucide-react'
import { readBestLap } from '@/game/engine'
import { CITY_INFO } from '@/game/cities'
import { THEMES } from '@/game/themes'
import { formatLap } from '@/lib/format'

const KEYBOARD: Array<[string[], string]> = [
  [['←', '→'], 'Steer (or A / D)'],
  [['↓'], 'Reverse, hold (or S)'],
  [['↑', 'Space'], 'Thruster (or W)'],
  [['N', 'Shift'], 'Nitro when it appears'],
]

const PHONE: Array<[string, string]> = [
  ['Tilt', 'Turn the phone like a steering wheel to steer'],
  ['Hold screen', 'Fire the thruster while a finger rests on the screen'],
  ['Nitro button', 'Tap it when it lights up on the left'],
  ['Reverse button', 'Hold it on the right to back up'],
]

function Kbd({ children }: { children: string }) {
  return <kbd className="num min-w-9 border border-white/25 bg-white/5 px-2 py-1 text-center text-xs not-italic">{children}</kbd>
}

export function ControlsContent({ coarse }: { coarse: boolean }) {
  return (
    <div className="space-y-6">
      <section>
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-lime">
          {coarse ? <Smartphone size={14} /> : <Keyboard size={14} />} {coarse ? 'Phone' : 'Keyboard'}
        </div>
        <ul className="mt-3 divide-y divide-white/10">
          {coarse
            ? PHONE.map(([k, v]) => (
                <li key={k} className="flex items-center gap-4 py-2.5">
                  <span className="num w-32 shrink-0 text-sm uppercase">{k}</span>
                  <span className="text-sm text-steel">{v}</span>
                </li>
              ))
            : KEYBOARD.map(([keys, v]) => (
                <li key={v} className="flex items-center gap-4 py-2.5">
                  <span className="flex w-32 shrink-0 gap-1.5">
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                  <span className="text-sm text-steel">{v}</span>
                </li>
              ))}
        </ul>
      </section>

      <section>
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-lime">
          <Hand size={14} /> On the road
        </div>
        <ul className="mt-3 space-y-2 text-sm text-steel">
          <li>The car drives itself. You choose the line.</li>
          <li>Cyan chevrons on the road are speed pads. Roll over them for a burst of speed.</li>
          <li>Collect lime shards to refill the thruster. A nitro charge appears 20 seconds into a race.</li>
          <li>Ice blocks, barriers and other cars are solid. Reverse out if you get stuck.</li>
        </ul>
      </section>
    </div>
  )
}

export function RecordsContent({ onPick }: { onPick: (index: number) => void }) {
  return (
    <div>
      <p className="text-sm text-steel">Fastest lap on this device for every course. Tap a row to race it.</p>
      <ul className="mt-3 grid gap-1.5 st-sm:grid-cols-2">
        {THEMES.map((t, i) => {
          const best = readBestLap(t.id)
          return (
            <li key={t.id}>
              <button
                onClick={() => onPick(i)}
                className="group flex w-full items-center gap-3 bg-white/5 px-3 py-2.5 text-left transition hover:bg-white/10"
              >
                <span className="num w-6 text-steel">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-sm font-bold uppercase italic leading-tight">{t.city}</span>
                  <span className="block truncate text-[11px] uppercase tracking-[0.16em] text-steel">{CITY_INFO[t.id].mood}</span>
                </span>
                <span className={`num text-base ${best === null ? 'text-steel/50' : 'text-lime'}`}>{formatLap(best)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
