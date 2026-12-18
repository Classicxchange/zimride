import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => typeof window !== 'undefined' && isStandalone())
  const [help, setHelp] = useState(false)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setPrompt(e as InstallPromptEvent)
    }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const install = async () => {
    if (!prompt) {
      setHelp(true)
      return
    }
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') setInstalled(true)
    setPrompt(null)
  }

  return (
    <>
      <button
        onClick={() => void install()}
        className="btn-ghost cut-sm inline-flex h-10 items-center gap-2 px-4 text-xs text-lime"
      >
        <Download size={15} /> Install app
      </button>

      {help && (
        <div className="fixed inset-0 z-[200] flex items-end justify-center bg-ink/80 p-4 st-sm:items-center" onClick={() => setHelp(false)}>
          <div className="panel cut w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display text-xl font-bold uppercase italic">Install Zimride</div>
                <div className="mt-1 text-sm text-steel">Add it to your home screen and it opens full screen like an app.</div>
              </div>
              <button aria-label="Close" onClick={() => setHelp(false)} className="flex h-10 w-10 items-center justify-center hover:bg-white/10">
                <X size={18} />
              </button>
            </div>
            {isIos() ? (
              <ol className="mt-4 space-y-2 text-sm text-white/90">
                <li className="flex items-center gap-2">
                  1. Open this page in Safari, then tap <Share size={16} className="text-lime" /> Share.
                </li>
                <li>2. Choose Add to Home Screen.</li>
                <li>3. Tap Add. Zimride appears on your home screen.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2 text-sm text-white/90">
                <li>1. Open this page in Chrome on your phone.</li>
                <li>2. Tap the menu (three dots) at the top right.</li>
                <li>3. Choose Install app or Add to Home screen.</li>
              </ol>
            )}
          </div>
        </div>
      )}
    </>
  )
}
