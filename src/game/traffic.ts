// Everyday traffic: slow cars, vans and trucks that share the road. They are solid, so overtake them.
import { RIVAL_PALETTES } from './rivals'
import type { CarPalette } from './draw-car'

export type VehicleKind = 'coupe' | 'sedan' | 'van' | 'truck'

export interface Vehicle {
  kind: VehicleKind
  dist: number // unwrapped distance travelled; traffic circulates round the lap
  x: number
  speed: number
  cruise: number
  body: string
  palette: CarPalette
  half: number // half width in road units
  length: number // z length in world units
  height: number // drawn height, in local car units, for hit-test-free layout
}

export const SPECS: Record<VehicleKind, { half: number; length: number }> = {
  coupe: { half: 0.105, length: 190 },
  sedan: { half: 0.097, length: 200 },
  van: { half: 0.12, length: 240 },
  truck: { half: 0.155, length: 440 },
}

const BODY = ['#e9edf2', '#c9d1db', '#2f6fb5', '#d9534f', '#e8a33a', '#3a3f4a', '#f4f4f0']
const PATTERN: VehicleKind[] = ['sedan', 'truck', 'coupe', 'van', 'sedan', 'coupe', 'truck', 'sedan', 'van', 'coupe', 'sedan', 'truck', 'coupe', 'van']

export function laneCenters(lanes: number): number[] {
  return Array.from({ length: lanes }, (_, i) => -1 + (2 * (i + 0.5)) / lanes)
}

/** Wrap a distance difference into [-len/2, len/2). */
export function wrapRel(d: number, len: number) {
  return ((((d + len / 2) % len) + len) % len) - len / 2
}

export function makeTraffic(trackLength: number, lanes: number, maxSpeed: number, count = PATTERN.length): Vehicle[] {
  const centers = laneCenters(lanes)
  const start = 5200
  const span = trackLength - start - 2500
  return Array.from({ length: count }, (_, i) => {
    const kind = PATTERN[i % PATTERN.length]
    const spec = SPECS[kind]
    const cruise = maxSpeed * (kind === 'truck' ? 0.36 : kind === 'van' ? 0.42 : 0.47 + (i % 3) * 0.04)
    return {
      kind,
      dist: start + (span * i) / count + (i % 2) * 300,
      x: centers[(i * 3 + (i >> 1)) % centers.length],
      speed: cruise,
      cruise,
      body: BODY[(i * 5) % BODY.length],
      palette: RIVAL_PALETTES[(i * 2) % RIVAL_PALETTES.length],
      half: spec.half,
      length: spec.length,
      height: kind === 'truck' ? 330 : 200,
    }
  })
}

export function updateTraffic(list: Vehicle[], dt: number, trackLength: number) {
  for (const v of list) {
    let target = v.cruise
    for (const o of list) {
      if (o === v) continue
      const rel = wrapRel(o.dist - v.dist, trackLength)
      if (rel > 0 && rel < 650 && Math.abs(o.x - v.x) < v.half + o.half + 0.05) target = Math.min(target, o.speed * 0.97)
    }
    v.speed += (target - v.speed) * Math.min(1, dt * 2)
    v.dist += v.speed * dt
  }
}
