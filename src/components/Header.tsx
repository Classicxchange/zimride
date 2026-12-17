import { ConnectKitButton } from 'connectkit'
import { shortAddress } from '@/lib/format'
import { InstallButton } from './InstallButton'

export function Header() {
  return (
    <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4">
      <div className="flex items-center gap-2.5">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden>
          <rect width="28" height="28" rx="8" fill="#c6ff3d" />
          <path d="M6 20 L14 7 L22 20 Z" fill="#0a1630" />
          <path d="M10 20 L14 13 L18 20 Z" fill="#c6ff3d" />
        </svg>
        <span className="font-display text-lg font-bold tracking-[-0.02em]">Zimride</span>
      </div>
      <div className="flex items-center gap-2">
      <InstallButton />
      <ConnectKitButton.Custom>
        {({ isConnected, show, address }) => (
          <button
            onClick={show}
            className="min-h-[44px] rounded-full border border-white/15 bg-white/5 px-4 text-sm font-medium tabular-nums transition hover:bg-white/10"
          >
            {isConnected && address ? shortAddress(address) : 'Connect wallet'}
          </button>
        )}
      </ConnectKitButton.Custom>
      </div>
    </header>
  )
}
