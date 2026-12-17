import { isAddress, type Address } from 'viem'
import { arcTestnet } from 'viem/chains'

export const LAPBOARD_CHAIN_ID = arcTestnet.id

const raw = import.meta.env.VITE_LAPBOARD_ADDRESS as string | undefined
export const LAPBOARD_ADDRESS: Address | undefined = raw && isAddress(raw) ? raw : undefined

export const lapBoardAbi = [
  {
    type: 'function',
    name: 'submitLap',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'lapMs', type: 'uint32' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'bestLapMs',
    stateMutability: 'view',
    inputs: [{ name: '', type: 'address' }],
    outputs: [{ name: '', type: 'uint32' }],
  },
  {
    type: 'function',
    name: 'playerCount',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'getPlayers',
    stateMutability: 'view',
    inputs: [
      { name: 'offset', type: 'uint256' },
      { name: 'limit', type: 'uint256' },
    ],
    outputs: [
      { name: 'addrs', type: 'address[]' },
      { name: 'times', type: 'uint32[]' },
    ],
  },
] as const
