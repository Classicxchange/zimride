import type { CarPalette } from './draw-car'
import { SEGMENT_LENGTH, SOLID_HALF, type Segment } from './track'

export const RIVAL_COUNT = 9

export interface Rival {
  name: string
  palette: CarPalette
  skill: number
  dist: number // unwrapped distance driven
  x: number
  laneX: number
  baseLane: number
  speed: number
  steer: number
  finishedAt: number | null
}

const NAMES = ['Nova', 'Kestrel', 'Rime', 'Vex', 'Orbit', 'Juno', 'Blitz', 'Echo', 'Sable']

const pal = (top: string, mid: string, bottom: string, wing: string, wingDark: string, light: string): CarPalette => ({
  top,
  mid,
  bottom,
  wing,
  wingDark,
  stripe: wing,
  light,
})

export const RIVAL_PALETTES: CarPalette[] = [
  pal('#ffb48a', '#ff7a3d', '#a8451a', '#1b2540', '#0f1729', '#7df9ff'),
  pal('#ff9bd6', '#e0409f', '#8a1c63', '#fff1fa', '#d6c3d0', '#7df9ff'),
  pal('#9ff3e6', '#22b8a5', '#0e6459', '#10182a', '#060a14', '#ffd23f'),
  pal('#fff0a0', '#f2c230', '#9a7410', '#10182a', '#060a14', '#ff2e63'),
  pal('#ff9a9a', '#e03a3a', '#8a1515', '#f4f8ff', '#c6d0e0', '#ffe14d'),
  pal('#d2b8ff', '#8a5cf0', '#4a2a9c', '#c6ff3d', '#9ad024', '#ff7a3d'),
  pal('#b6f5a0', '#4cc24a', '#1d6a2a', '#f4f8ff', '#c6d0e0', '#ff2e63'),
  pal('#a4cdff', '#3d7fe6', '#1a418f', '#ffb347', '#c98320', '#ff2e63'),
  pal('#9aa5b8', '#4a5468', '#1c2230', '#ff2e63', '#b01a40', '#c6ff3d'),
]

const GRID_LANES = [-0.45, 0.45]
export const LANE_SLOTS = [-0.7, -0.35, 0, 0.35, 0.7]

export function makeRivals(): Rival[] {
  return Array.from({ length: RIVAL_COUNT }, (_, i) => {
    const lane = GRID_LANES[i % 2]
    return {
      name: NAMES[i],
      palette: RIVAL_PALETTES[i],
      skill: 1.04 - i * 0.02,
      dist: 380 + Math.floor(i / 2) * 420 + (i % 2) * 110,
      x: lane,
      laneX: lane,
      baseLane: lane,
      speed: 0,
      steer: 0,
      finishedAt: null,
    }
  })
}

export interface Other {
  dist: number
  x: number
  speed: number
}

interface Env {
  segments: Segment[]
  trackLength: number
  maxSpeed: number
  accel: number
  carZ: number
  playerDist: number
  others: Other[]
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export function updateRival(r: Rival, dt: number, env: Env) {
  const { segments, trackLength, maxSpeed, accel, carZ, playerDist, others } = env
  const n = segments.length
  const z = (((r.dist + carZ) % trackLength) + trackLength) % trackLength
  const idx = Math.floor(z / SEGMENT_LENGTH)
  const seg = segments[idx]

  let target = maxSpeed * r.skill * (1 - Math.min(0.3, Math.abs(seg.curve) * 0.05))
  const gap = r.dist - playerDist
  if (gap > 4500) target *= 0.93
  else if (gap < -2500) target *= 1.1

  const blocked = (lane: number) => {
    for (let k = 1; k <= 12; k++) {
      for (const sp of segments[(idx + k) % n].sprites) {
        if (sp.kind === 'block' && Math.abs(sp.offset - lane) < SOLID_HALF.block + 0.2) return true
      }
    }
    for (const o of others) {
      const dz = o.dist - r.dist
      if (dz > 0 && dz < 650 && Math.abs(o.x - lane) < 0.38) return true
    }
    return false
  }

  let lane = r.laneX
  if (blocked(lane)) {
    let best: number | null = null
    let bestD = Infinity
    for (const l of LANE_SLOTS) {
      if (blocked(l)) continue
      const d = Math.abs(l - r.x)
      if (d < bestD) {
        bestD = d
        best = l
      }
    }
    if (best !== null) lane = best
  } else if (Math.abs(lane - r.baseLane) > 0.01 && !blocked(r.baseLane)) {
    lane = r.baseLane
  }
  r.laneX = lane

  // Never drive into the back of anything.
  for (const o of others) {
    const dz = o.dist - r.dist
    if (dz > 0 && dz < 420 && Math.abs(o.x - r.x) < 0.34) target = Math.min(target, Math.max(0, o.speed) * 0.96)
  }

  r.x += clamp(r.laneX - r.x, -1.3 * dt, 1.3 * dt)
  r.steer = clamp((r.laneX - r.x) * 4, -1, 1)
  if (r.speed < target) r.speed = Math.min(target, r.speed + accel * 0.9 * dt)
  else r.speed = Math.max(target, r.speed - maxSpeed * 0.6 * dt)
  r.dist += r.speed * dt
}
