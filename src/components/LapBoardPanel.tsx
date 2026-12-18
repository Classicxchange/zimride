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
    <section>
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-lime">
        <Flag size={14} /> Onchain lap board
      </div>
      <div className="mt-3 grid gap-6 st-md:grid-cols-[1fr_1.2fr]">
        <div>
          <div className="text-xs text-steel">Your fastest lap in {city} (this device)</div>
          <div className="mt-1 num text-4xl leading-none">{formatLap(localBestMs)}</div>
          <div className="mt-1 text-xs tabular-nums text-steel">
            {onchainBest ? `Onchain ${formatLap(onchainBest)}` : 'Nothing posted yet'}
          </div>

          <button
            onClick={submit}
            disabled={disabled}
            className="btn-race slant mt-4 inline-flex h-12 w-full items-center justify-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-x-0"
          >
            {(isPending || confirming || switching) && <Loader2 size={16} className="animate-spin" />}
            {label}
          </button>

          {!LAPBOARD_ADDRESS && (
            <p className="mt-3 text-xs text-pretty text-steel">
              The lap board contract is not deployed yet, so posting is switched off. Racing works without it.
            </p>
          )}
          {error && <p className="mt-3 text-sm text-rose-300">{friendlyError(error)}</p>}
          {receipt.isSuccess && hash && (
            <a
              href={buildTxExplorerUrl(LAPBOARD_CHAIN_ID, hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm text-lime hover:underline"
            >
              Lap posted. View transaction <ExternalLink size={14} />
            </a>
          )}
          <p className="mt-3 text-xs text-pretty text-steel">
            Times are self-reported by players and are not verified onchain. The network fee is paid in USDC on Arc Testnet.
          </p>
        </div>

        <div>
          <div className="text-xs text-steel">Fastest drivers</div>
          <ol className="mt-2 space-y-1.5">
            {board.isLoading && LAPBOARD_ADDRESS && <li className="text-sm text-steel">Loading board...</li>}
            {LAPBOARD_ADDRESS && !board.isLoading && rows.length === 0 && (
              <li className="bg-white/5 px-3 py-3 text-sm text-steel">No laps posted yet. Be the first.</li>
            )}
            {rows.map((r, i) => (
              <li
                key={r.addr}
                className={`flex items-center justify-between px-3 py-2 text-sm tabular-nums ${
                  r.addr.toLowerCase() === address?.toLowerCase() ? 'bg-lime/15 text-lime-soft' : 'bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="num w-5 text-steel">{i + 1}</span>
                  <span>{shortAddress(r.addr)}</span>
                </span>
                <span className="num text-base">{formatLap(r.ms)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
