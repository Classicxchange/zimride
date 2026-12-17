import { useMemo } from 'react'
import { useAccount, useReadContract, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { ExternalLink, Flag, Loader2 } from 'lucide-react'
import { buildTxExplorerUrl } from '@/onchain-facts'
import { LAPBOARD_ADDRESS, LAPBOARD_CHAIN_ID, lapBoardAbi } from '@/contracts/lapboard'
import { formatLap, shortAddress } from '@/lib/format'

function friendlyError(err: unknown): string {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase()
  if (msg.includes('user rejected') || msg.includes('denied')) return 'Transaction cancelled.'
  if (msg.includes('notanimprovement')) return 'You already have an equal or faster lap onchain.'
  if (msg.includes('laptooshort')) return 'That lap is below the minimum the board accepts.'
  if (msg.includes('insufficient funds')) return 'Not enough USDC for the network fee. Use Get test USDC in the sidebar.'
  return 'Transaction failed. Please try again.'
}

export function LapBoardPanel({ localBestMs, city }: { localBestMs: number | null; city: string }) {
  const { address, chainId, isConnected } = useAccount()
  const { switchChain, isPending: switching } = useSwitchChain()
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash, chainId: LAPBOARD_CHAIN_ID })

  const board = useReadContract({
    address: LAPBOARD_ADDRESS,
    abi: lapBoardAbi,
    functionName: 'getPlayers',
    args: [0n, 200n],
    chainId: LAPBOARD_CHAIN_ID,
    query: { enabled: !!LAPBOARD_ADDRESS, refetchInterval: 15000 },
  })
  const mine = useReadContract({
    address: LAPBOARD_ADDRESS,
    abi: lapBoardAbi,
    functionName: 'bestLapMs',
    args: address ? [address] : undefined,
    chainId: LAPBOARD_CHAIN_ID,
    query: { enabled: !!LAPBOARD_ADDRESS && !!address },
  })

  const rows = useMemo(() => {
    if (!board.data) return []
    const [addrs, times] = board.data
    return addrs
      .map((a, i) => ({ addr: a, ms: times[i] }))
      .sort((a, b) => a.ms - b.ms)
      .slice(0, 10)
  }, [board.data])

  const onchainBest = mine.data && mine.data > 0 ? mine.data : null
  const canImprove = localBestMs !== null && (onchainBest === null || localBestMs < onchainBest)
  const wrongChain = isConnected && chainId !== LAPBOARD_CHAIN_ID
  const confirming = !!hash && receipt.isLoading

  const submit = () => {
    if (!LAPBOARD_ADDRESS || localBestMs === null) return
    if (wrongChain) {
      switchChain({ chainId: LAPBOARD_CHAIN_ID })
      return
    }
    reset()
    writeContract(
      { address: LAPBOARD_ADDRESS, abi: lapBoardAbi, functionName: 'submitLap', args: [localBestMs], chainId: LAPBOARD_CHAIN_ID },
      {
        onSuccess: () => {
          void board.refetch()
          void mine.refetch()
        },
      },
    )
  }

  let label = 'Post best lap onchain'
  if (!isConnected) label = 'Connect a wallet to post'
  else if (wrongChain) label = 'Switch to Arc Testnet'
  else if (isPending) label = 'Confirm in wallet...'
  else if (confirming) label = 'Confirming...'
  else if (localBestMs === null) label = 'Finish a lap first'
  else if (!canImprove) label = 'Already your best onchain'

  const disabled =
    !LAPBOARD_ADDRESS || !isConnected || isPending || confirming || switching || (!wrongChain && !canImprove)

  return (
    <section className="rounded-3xl border border-white/10 bg-[#0a1630]/70 p-5 backdrop-blur-xl sm:p-6">
      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-sky-200/70">
        <Flag size={14} /> Onchain lap board
      </div>
      <div className="mt-3 grid gap-5 md:grid-cols-[1fr_1.2fr]">
        <div>
          <div className="text-xs text-sky-200/70">Your fastest lap in {city} (this device)</div>
          <div className="mt-1 font-display text-4xl font-bold tabular-nums tracking-[-0.03em]">{formatLap(localBestMs)}</div>
          <div className="mt-1 text-xs tabular-nums text-sky-200/70">
            {onchainBest ? `Onchain ${formatLap(onchainBest)}` : 'Nothing posted yet'}
          </div>

          <button
            onClick={submit}
            disabled={disabled}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#c6ff3d] font-display font-bold text-[#0a1630] transition enabled:hover:brightness-105 enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {(isPending || confirming || switching) && <Loader2 size={16} className="animate-spin" />}
            {label}
          </button>

          {!LAPBOARD_ADDRESS && (
            <p className="mt-3 text-xs text-pretty text-sky-200/70">
              The lap board contract is not deployed yet, so posting is switched off. Racing works without it.
            </p>
          )}
          {error && <p className="mt-3 text-sm text-rose-300">{friendlyError(error)}</p>}
          {receipt.isSuccess && hash && (
            <a
              href={buildTxExplorerUrl(LAPBOARD_CHAIN_ID, hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm text-[#c6ff3d] hover:underline"
            >
              Lap posted. View transaction <ExternalLink size={14} />
            </a>
          )}
          <p className="mt-3 text-xs text-pretty text-sky-200/60">
            Times are self-reported by players and are not verified onchain. The network fee is paid in USDC on Arc Testnet.
          </p>
        </div>

        <div>
          <div className="text-xs text-sky-200/70">Fastest drivers</div>
          <ol className="mt-2 space-y-1.5">
            {board.isLoading && LAPBOARD_ADDRESS && <li className="text-sm text-sky-200/60">Loading board...</li>}
            {LAPBOARD_ADDRESS && !board.isLoading && rows.length === 0 && (
              <li className="rounded-xl bg-white/5 px-3 py-3 text-sm text-sky-200/70">No laps posted yet. Be the first.</li>
            )}
            {rows.map((r, i) => (
              <li
                key={r.addr}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm tabular-nums ${
                  r.addr.toLowerCase() === address?.toLowerCase() ? 'bg-[#c6ff3d]/15 text-[#e4ff9c]' : 'bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-5 text-sky-200/60">{i + 1}</span>
                  <span>{shortAddress(r.addr)}</span>
                </span>
                <span className="font-semibold">{formatLap(r.ms)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
