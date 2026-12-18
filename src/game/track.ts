// Zimride tracks: segment data for the pseudo-3D road renderer. Every city has its own course.
import type { ThemeId } from './themes'

export const SEGMENT_LENGTH = 200
export const RUMBLE_LENGTH = 3
export const ROAD_WIDTH = 2000
export const LANES = 3

export type SpriteKind = 'pine' | 'pineTall' | 'crystal' | 'lamp' | 'shard' | 'block' | 'rail'

// Half-widths (in road units) of solid roadside and road objects.
export const SOLID_HALF: Record<SpriteKind, number> = {
  pine: 0.225,
  pineTall: 0.275,
  crystal: 0.13,
  lamp: 0.05,
  block: 0.16,
  shard: 0,
  rail: 0,
}

export interface Sprite {
  kind: SpriteKind
  offset: number
  taken?: boolean
}

export interface Point {
  world: { y: number; z: number }
  camera: { x: number; y: number; z: number }
  screen: { x: number; y: number; w: number; scale: number }
}

export interface Segment {
  index: number
  p1: Point
  p2: Point
  curve: number
  sprites: Sprite[]
  dark: boolean
  clip: number
  looped: boolean
  /** A speed pad painted on the road: lateral centre in road units. */
  pad?: number
}

const ease = (a: number, b: number, t: number) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5)
const easeIn = (a: number, b: number, t: number) => a + (b - a) * t * t

// length (segments), hill (segments of rise, signed)
const NONE = 0
const SHORT = 25
const MED = 50
const LONG = 100
const EASY = 2
const MID = 4
const HARD = 6
const LOW = 20
const HIGH = 55

type Piece = [enter: number, hold: number, leave: number, curve: number, hill: number]

function makePoint(y: number, z: number): Point {
  return {
    world: { y, z },
    camera: { x: 0, y: 0, z: 0 },
    screen: { x: 0, y: 0, w: 0, scale: 0 },
  }
}

const START: Piece = [MED, MED, MED, NONE, NONE]

const LAYOUTS: Record<ThemeId, Piece[]> = {
  // Alpine Circuit: a flowing mountain race circuit with a fast straight and a hairpin.
  alps: [
    START,
    [MED, MED, MED, EASY, LOW],
    [SHORT, MED, SHORT, -MID, NONE],
    [MED, LONG, MED, NONE, HIGH],
    [SHORT, SHORT, SHORT, HARD, -LOW],
    [MED, MED, MED, -EASY, -HIGH],
    [SHORT, MED, SHORT, MID, LOW],
    [MED, SHORT, MED, -HARD, NONE],
    [SHORT, LONG, SHORT, EASY, -LOW],
    [SHORT, SHORT, SHORT, -MID, LOW],
    [MED, LONG, MED, NONE, HIGH],
    [SHORT, MED, SHORT, HARD, -HIGH],
    [MED, MED, MED, -EASY, NONE],
    [SHORT, LONG, SHORT, MID, LOW],
    [MED, SHORT, MED, -MID, -LOW],
    [MED, MED, MED, NONE, NONE],
  ],
  // Red Canyon: huge crests and wide desert bends.
  canyon: [
    START,
    [MED, LONG, MED, EASY, HIGH],
    [MED, MED, MED, -MID, -HIGH],
    [SHORT, LONG, SHORT, NONE, LOW],
    [MED, SHORT, MED, HARD, -LOW],
    [MED, LONG, MED, -EASY, HIGH],
    [SHORT, MED, SHORT, MID, -HIGH],
    [MED, LONG, MED, NONE, NONE],
    [SHORT, SHORT, SHORT, -HARD, LOW],
    [MED, LONG, MED, MID, LOW],
    [SHORT, MED, SHORT, -HARD, -LOW],
    [MED, LONG, MED, NONE, HIGH],
    [MED, SHORT, MED, EASY, -HIGH],
    [MED, MED, MED, NONE, -LOW],
  ],
  // Autumn Valley: a curly forest road over small hills.
  autumn: [
    START,
    [MED, MED, MED, MID, LOW],
    [SHORT, MED, SHORT, -MID, -LOW],
    [MED, SHORT, MED, EASY, LOW],
    [SHORT, SHORT, SHORT, -HARD, NONE],
    [MED, MED, MED, MID, -LOW],
    [SHORT, LONG, SHORT, NONE, LOW],
    [MED, SHORT, MED, -EASY, -LOW],
    [SHORT, MED, SHORT, HARD, NONE],
    [SHORT, MED, SHORT, -MID, LOW],
    [MED, SHORT, MED, HARD, -LOW],
    [SHORT, LONG, SHORT, EASY, NONE],
    [MED, MED, MED, -HARD, LOW],
    [SHORT, MED, SHORT, MID, -LOW],
    [MED, LONG, MED, NONE, NONE],
    [MED, MED, MED, NONE, NONE],
  ],
  // Tropic Isle: a sweeping coast road with a headland climb.
  tropic: [
    START,
    [MED, LONG, MED, EASY, NONE],
    [MED, MED, MED, -MID, LOW],
    [MED, LONG, MED, NONE, -LOW],
    [SHORT, MED, SHORT, MID, NONE],
    [MED, MED, MED, -EASY, HIGH],
    [MED, SHORT, MED, EASY, -HIGH],
    [MED, LONG, MED, -MID, LOW],
    [MED, MED, MED, EASY, -LOW],
    [SHORT, LONG, SHORT, -EASY, NONE],
    [MED, LONG, MED, MID, HIGH],
    [MED, SHORT, MED, -MID, -HIGH],
    [MED, LONG, MED, NONE, NONE],
    [MED, LONG, MED, NONE, NONE],
  ],
  // Seaport: a wide coastal highway with sweeping bends and one big bridge crest.
  harbor: [
    START,
    [MED, LONG, MED, NONE, LOW],
    [MED, MED, MED, EASY, NONE],
    [MED, LONG, MED, NONE, HIGH],
    [MED, SHORT, MED, -EASY, -HIGH],
    [MED, LONG, MED, NONE, NONE],
    [MED, MED, MED, MID, LOW],
    [MED, MED, MED, -MID, -LOW],
    [MED, LONG, MED, NONE, NONE],
    [SHORT, MED, SHORT, EASY, NONE],
    [MED, LONG, MED, NONE, NONE],
  ],
  reykjavik: [
    START,
    [SHORT, SHORT, SHORT, EASY, LOW],
    [SHORT, MED, SHORT, -MID, NONE],
    [MED, LONG, MED, NONE, HIGH],
    [SHORT, SHORT, SHORT, HARD, -LOW],
    [MED, MED, MED, -EASY, -HIGH],
    [SHORT, SHORT, SHORT, NONE, LOW],
    [SHORT, MED, SHORT, MID, NONE],
    [MED, SHORT, MED, -HARD, LOW],
    [SHORT, LONG, SHORT, EASY, -LOW],
    [SHORT, SHORT, SHORT, -MID, HIGH],
    [MED, MED, MED, HARD, NONE],
    [SHORT, SHORT, SHORT, NONE, -HIGH],
    [MED, LONG, MED, -EASY, LOW],
    [SHORT, MED, SHORT, MID, -LOW],
    [SHORT, SHORT, SHORT, NONE, NONE],
  ],
  // Tokyo: tight, technical S-bends through the city.
  tokyo: [
    START,
    [SHORT, SHORT, SHORT, HARD, NONE],
    [SHORT, SHORT, SHORT, -HARD, LOW],
    [SHORT, MED, SHORT, MID, -LOW],
    [SHORT, SHORT, SHORT, -MID, NONE],
    [MED, SHORT, MED, HARD, LOW],
    [SHORT, SHORT, SHORT, NONE, NONE],
    [SHORT, SHORT, SHORT, -HARD, -LOW],
    [SHORT, MED, SHORT, HARD, NONE],
    [MED, SHORT, MED, -MID, LOW],
    [SHORT, SHORT, SHORT, MID, -LOW],
    [SHORT, LONG, SHORT, NONE, NONE],
    [SHORT, SHORT, SHORT, -HARD, NONE],
    [SHORT, SHORT, SHORT, HARD, NONE],
    [SHORT, MED, SHORT, -MID, LOW],
    [SHORT, SHORT, SHORT, HARD, -LOW],
    [SHORT, SHORT, SHORT, -HARD, NONE],
    [MED, MED, MED, NONE, NONE],
  ],
  // Dubai: long straights with huge crests and wide bends.
  dubai: [
    START,
    [MED, LONG, MED, NONE, HIGH],
    [MED, SHORT, MED, EASY, -HIGH],
    [MED, LONG, MED, NONE, NONE],
    [MED, MED, MED, -EASY, HIGH],
    [SHORT, LONG, SHORT, MID, -HIGH],
    [MED, LONG, MED, NONE, LOW],
    [MED, MED, MED, EASY, -LOW],
    [MED, LONG, MED, -MID, HIGH],
    [SHORT, MED, SHORT, NONE, -HIGH],
    [MED, LONG, MED, EASY, NONE],
    [MED, MED, MED, NONE, NONE],
  ],
  // Paris: flowing, rolling boulevards.
  paris: [
    START,
    [MED, MED, MED, EASY, LOW],
    [MED, MED, MED, -EASY, -LOW],
    [MED, LONG, MED, MID, LOW],
    [MED, MED, MED, -MID, NONE],
    [MED, SHORT, MED, EASY, -LOW],
    [MED, LONG, MED, -EASY, LOW],
    [SHORT, MED, SHORT, MID, -LOW],
    [MED, MED, MED, -EASY, NONE],
    [MED, MED, MED, EASY, LOW],
    [SHORT, MED, SHORT, -MID, -LOW],
    [MED, MED, MED, NONE, NONE],
  ],
  // New York: long avenues broken by sharp corners.
  newyork: [
    START,
    [MED, LONG, MED, NONE, NONE],
    [SHORT, SHORT, SHORT, HARD, NONE],
    [MED, LONG, MED, NONE, LOW],
    [SHORT, SHORT, SHORT, -HARD, -LOW],
    [MED, LONG, MED, NONE, NONE],
    [SHORT, SHORT, SHORT, HARD, NONE],
    [MED, MED, MED, NONE, LOW],
    [SHORT, SHORT, SHORT, HARD, -LOW],
    [MED, LONG, MED, NONE, NONE],
    [SHORT, SHORT, SHORT, -HARD, NONE],
    [MED, MED, MED, NONE, NONE],
  ],
}

const THEME_SEED: Record<ThemeId, number> = { alps: 83, canyon: 97, autumn: 101, tropic: 113, harbor: 71, reykjavik: 7, tokyo: 19, dubai: 31, paris: 43, newyork: 59 }

export interface Track {
  id: ThemeId
  segments: Segment[]
  length: number
  gateIndex: number
  /** Segment indices that carry an overhead highway sign. */
  gantries: number[]
  /** Closed outline of the course for the minimap, scaled into a 0..1 box. */
  outline: Array<[number, number]>
  outlineAspect: number
}

export function buildTrack(id: ThemeId = 'reykjavik'): Track {
  const segments: Segment[] = []
  const lastY = () => (segments.length ? segments[segments.length - 1].p2.world.y : 0)

  const addSegment = (curve: number, y: number) => {
    const n = segments.length
    segments.push({
      index: n,
      p1: makePoint(lastY(), n * SEGMENT_LENGTH),
      p2: makePoint(y, (n + 1) * SEGMENT_LENGTH),
      curve,
      sprites: [],
      dark: Math.floor(n / RUMBLE_LENGTH) % 2 === 1,
      clip: 0,
      looped: false,
    })
  }

  const addRoad = ([enter, hold, leave, curve, hill]: Piece) => {
    const startY = lastY()
    const endY = startY + hill * SEGMENT_LENGTH
    const total = enter + hold + leave
    for (let n = 0; n < enter; n++) addSegment(easeIn(0, curve, n / enter), ease(startY, endY, n / total))
    for (let n = 0; n < hold; n++) addSegment(curve, ease(startY, endY, (enter + n) / total))
    for (let n = 0; n < leave; n++) addSegment(ease(curve, 0, n / leave), ease(startY, endY, (enter + hold + n) / total))
  }

  const pieces = LAYOUTS[id]
  pieces.forEach(addRoad)

  // Bring elevation back to zero so the lap closes seamlessly.
  const remaining = -lastY() / SEGMENT_LENGTH
  addRoad([MED, MED, MED, NONE, remaining])
  // Final pad on flat ground, last segment lands exactly on y = 0.
  segments[segments.length - 1].p2.world.y = 0

  // Decorate the roadside deterministically.
  let seed = THEME_SEED[id]
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const total = segments.length
  for (let n = 10; n < total; n += 4) {
    const r = rand()
    const side = rand() < 0.5 ? -1 : 1
    if (r < 0.55) {
      segments[n].sprites.push({ kind: r < 0.18 ? 'pineTall' : 'pine', offset: side * (1.35 + rand() * 2.2) })
    } else if (r < 0.7) {
      segments[n].sprites.push({ kind: 'crystal', offset: side * (1.3 + rand() * 1.4) })
    }
    if (n % 40 === 0) segments[n].sprites.push({ kind: 'lamp', offset: -1.25 })
  }
  // Shard arcs: weaving lines of collectible shards.
  for (let n = 60; n < total - 40; n += 150) {
    const phase = rand() * Math.PI * 2
    for (let k = 0; k < 8; k++) {
      segments[n + k * 6].sprites.push({ kind: 'shard', offset: Math.sin(phase + k * 0.6) * 0.65 })
    }
  }

  // Road blockages sit on calm stretches only, never inside a hard bend, so you always have time to react.
  const calm = (k: number) => {
    for (let j = -10; j <= 10; j++) if (Math.abs(segments[(k + j + total) % total].curve) > 2.6) return false
    return true
  }
  for (let m = 0, n = 180; n < total - 60; m++, n += 290 + (m % 3) * 45) {
    let at = n
    while (at < n + 140 && !calm(at)) at++
    if (!calm(at)) continue
    if (m % 3 === 0) {
      segments[at].sprites.push({ kind: 'block', offset: -0.6 }, { kind: 'block', offset: 0.6 })
    } else {
      segments[at].sprites.push({ kind: 'block', offset: (m % 2 ? -1 : 1) * (0.15 + rand() * 0.5) })
    }
  }

  // Guardrails line the bends (scenery only: you can drive through them).
  for (let n = 12; n < total - 6; n += 2) {
    if (id === 'alps' || Math.abs(segments[n].curve) >= 2.2) segments[n].sprites.push({ kind: 'rail', offset: -1.14 }, { kind: 'rail', offset: 1.14 })
  }

  // Speed pads: painted chevrons that kick you forward.
  const blockNear = (n: number, offset: number) => {
    for (let k = n - 14; k <= n + 18; k++) {
      for (const sp of segments[(k + total) % total].sprites) if (sp.kind === 'block' && Math.abs(sp.offset - offset) < 0.75) return true
    }
    return false
  }
  const padLanes = [-0.4, 0.4, 0, 0.4, -0.4]
  for (let m = 0, n = 90; n < total - 40; m++, n += 250 + (m % 2) * 40) {
    const offset = padLanes[m % padLanes.length]
    if (blockNear(n, offset)) continue
    for (let k = 0; k < 4; k++) segments[n + k].pad = offset
  }

  // Overhead highway signs.
  const gantries: number[] = []
  for (let n = 330; n < total - 120; n += 410) gantries.push(n)

  // Course outline for the minimap: integrate the bends, then pull the end back onto the start.
  const raw: Array<[number, number]> = []
  let heading = 0
  let px = 0
  let py = 0
  // Spread a full turn over the lap so the outline reads as a loop, then let the bends reshape it.
  const sumCurve = segments.reduce((sum, seg) => sum + seg.curve, 0)
  const baseTurn = (Math.PI * 2 - sumCurve * 0.0019) / total
  for (let n = 0; n < total; n++) {
    heading += segments[n].curve * 0.0019 + baseTurn
    px += Math.cos(heading)
    py += Math.sin(heading)
    if (n % 6 === 0) raw.push([px, py])
  }
  const [ex, ey] = raw[raw.length - 1]
  const closed = raw.map(([x, y], i) => [x - (ex * i) / (raw.length - 1), y - (ey * i) / (raw.length - 1)] as [number, number])
  const xs = closed.map((p) => p[0])
  const ys = closed.map((p) => p[1])
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY, 1)
  const outline = closed.map(([x, y]) => [(x - minX) / span, (y - minY) / span] as [number, number])
  const outlineAspect = (Math.max(...xs) - minX) / span / ((Math.max(...ys) - minY) / span || 1)

  return { id, segments, length: total * SEGMENT_LENGTH, gateIndex: 4, gantries, outline, outlineAspect }
}
