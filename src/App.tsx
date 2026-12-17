import { useCallback, useState } from 'react'
import { GameView } from '@/components/GameView'
import { Header } from '@/components/Header'
import { LapBoardPanel } from '@/components/LapBoardPanel'
import type { Snapshot } from '@/game/engine'

const CONTROLS: Array<[string, string]> = [
  ['Left / Right', 'Steer'],
  ['Up / Space', 'Thruster'],
  ['Down', 'Reverse (hold)'],
  ['N / Shift', 'Nitro (appears after 20s)'],
]

const IS_TOUCH = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export default function App() {
  const [best, setBest] = useState<{ ms: number | null; city: string }>({ ms: null, city: 'Reykjavik' })
  const onSnapshot = useCallback((s: Snapshot) => setBest({ ms: s.bestMs, city: s.city }), [])

  return (
    <div className="min-h-dvh bg-[#050a1c] pb-24 font-body text-[#e9f6ff]">
      <Header />
      <main className="mx-auto w-full max-w-5xl space-y-5 px-4">
        <GameView onSnapshot={onSnapshot} />

        {!IS_TOUCH && (
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-sky-200/70">
          {CONTROLS.map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-2">
              <kbd className="rounded-md border border-white/15 bg-white/5 px-2 py-1 font-mono text-[11px] text-white">{k}</kbd>
              {v}
            </span>
          ))}
        </div>
        )}

        <LapBoardPanel localBestMs={best.ms} city={best.city} />
      </main>
    </div>
  )
}
