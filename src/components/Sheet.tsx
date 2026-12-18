import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface SheetProps {
  eyebrow: string
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}

/** A modal panel in the game's chamfered style. Esc or a tap outside closes it. */
export function Sheet({ eyebrow, title, onClose, children, wide }: SheetProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/75 p-3 st-sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`panel cut card-in flex max-h-full w-full flex-col ${wide ? 'max-w-4xl' : 'max-w-xl'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 pb-3 pt-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-lime">{eyebrow}</div>
            <h2 className="font-display text-2xl font-bold uppercase italic leading-tight">{title}</h2>
          </div>
          <button
            aria-label="Close"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center text-steel transition hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}
