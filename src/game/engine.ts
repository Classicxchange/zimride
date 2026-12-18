import {
  ACCEL,
  BOOST_SPEED,
  NITRO_DURATION,
  NITRO_EVERY,
  NITRO_FIRST_AT,
  NITRO_SPEED,
  BRAKING,
  CAR_GAP,
  CAR_HALF_LEN,
  CAR_HALF_WIDTH,
  CAR_LATERAL,
  CENTRIFUGAL,
  DRAW_DISTANCE,
  HEIGHT,
  LAPS,
  MAX_SPEED,
  OFFROAD_DECEL,
  OFFROAD_LIMIT,
  PLAYER_Z,
  REVERSE_SPEED,
  WIDTH,
} from './constants'
import { Particles } from './particles'
import { renderScene } from './render'
import { makeTraffic, updateTraffic, wrapRel, type Vehicle } from './traffic'
import { RIVAL_COUNT, makeRivals, updateRival, type Other, type Rival } from './rivals'
import { THEMES, type Theme, type ThemeId } from './themes'
import { SEGMENT_LENGTH, SOLID_HALF, buildTrack, type Sprite, type Track } from './track'

export { HEIGHT, LAPS, WIDTH }
export const FIELD_SIZE = RIVAL_COUNT + 1

const CHECKPOINT_EVERY = 25
// Every city has its own course, so every city keeps its own best lap.
const bestKey = (id: ThemeId) => `zimride.best.v2.${id}`

export type Phase = 'idle' | 'countdown' | 'racing' | 'finished'

export interface Standing {
  lapPos: number // 0..1 around the current lap, for the minimap
  name: string
  you: boolean
  color: string
  progress: number
  finished: boolean
}

export interface Hazard {
  dist: number
  steer: 'left' | 'right' | null
}

export interface Snapshot {
  phase: Phase
  countdown: number
  speedKmh: number
  nitroReady: boolean
  nitroActive: boolean
  blocked: boolean
  hazard: Hazard | null
  lap: number
  lapMs: number
  totalMs: number
  fuel: number
  boosting: boolean
  bestMs: number | null
  deltaMs: number | null
  lapTimes: number[]
  shards: number
  position: number
  standings: Standing[]
  city: string
  nextCity: string
  outline: Array<[number, number]>
  outlineAspect: number
  padActive: boolean
  cityId: ThemeId
  cityIndex: number
  cityCount: number
  stats: CourseStats
}

export interface Input {
  left: boolean
  right: boolean
  brake: boolean
  steer: number // analog steering from phone tilt, -1..1
  reverse: boolean
  boost: boolean
}

interface Best {
  ms: number
  cps: number[]
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const approachZero = (v: number, amount: number) => (v > 0 ? Math.max(0, v - amount) : Math.min(0, v + amount))

const trackCache = new Map<ThemeId, Track>()
function trackFor(id: ThemeId): Track {
  let t = trackCache.get(id)
  if (!t) {
    t = buildTrack(id)
    trackCache.set(id, t)
  }
  return t
}

export interface CourseStats {
  km: number
  tech: number // 0..1 how twisty
  hills: number // 0..1 how steep
  traffic: boolean
  lanes: number
  weather: string
}

const statsCache = new Map<ThemeId, CourseStats>()
function courseStats(track: Track, theme: Theme): CourseStats {
  let hit = statsCache.get(theme.id)
  if (hit) return hit
  const n = track.segments.length
  let curve = 0
  let minY = Infinity
  let maxY = -Infinity
  for (const sg of track.segments) {
    curve += Math.abs(sg.curve)
    minY = Math.min(minY, sg.p1.world.y)
    maxY = Math.max(maxY, sg.p1.world.y)
  }
  hit = {
    km: Math.round(n * 0.0023 * 10) / 10,
    tech: clamp(curve / n / 3.4, 0, 1),
    hills: clamp((maxY - minY) / 16000, 0, 1),
    traffic: theme.traffic !== false,
    lanes: theme.lanes ?? 3,
    weather: theme.weather,
  }
  statsCache.set(theme.id, hit)
  return hit
}

/** Fastest saved lap on this device for a course, or null. */
export function readBestLap(id: ThemeId): number | null {
  return loadBest(id)?.ms ?? null
}

function loadBest(id: ThemeId): Best | null {
  try {
    const raw = localStorage.getItem(bestKey(id))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Best
    return typeof parsed.ms === 'number' && Array.isArray(parsed.cps) ? parsed : null
  } catch {
    return null
  }
}

export class Engine {
  readonly input: Input = { left: false, right: false, brake: false, steer: 0, reverse: false, boost: false }
  onSnapshot: (s: Snapshot) => void = () => {}

  private ctx: CanvasRenderingContext2D
  private track: Track = trackFor(THEMES[0].id)
  private particles = new Particles()
  private traffic: Vehicle[] = []
  private attractAge = 0
  private lastDt = 0
  private padBoost = 0
  private squat = 0
  private brakeVis = 0
  private slip = 0
  private prevShake = 0
  private lastSpeed = 0
  private raf = 0
  private last = 0
  private clock = 0
  private snapAt = 0

  private phase: Phase = 'idle'
  private countdown = 0
  private dist = 0 // unwrapped distance of the player's camera along the track
  private playerX = 0
  private speed = 0
  paused = false
  private nitroReady = false
  private nitroActive = 0
  private nextNitroAt = NITRO_FIRST_AT
  private drawDistance = DRAW_DISTANCE
  private frameAvg = 16.7
  private slowFor = 0
  private themeIndex = 0
  private raced = false
  private fuel = 0.5
  private boostLevel = 0
  private steerVis = 0
  private shake = 0
  private blockedTimer = 0
  private skyOffset = 0
  private shards = 0
  private rivals: Rival[] = makeRivals()

  private lap = 1
  private lapMs = 0
  private totalMs = 0
  private lapTimes: number[] = []
  private cps: number[] = []
  private best: Best | null = loadBest(THEMES[0].id)
  private delta: number | null = null
  private deltaTimer = 0
  private finishedAt: number | null = null
  private finalStandings: Standing[] | null = null

  constructor(private canvas: HTMLCanvasElement) {
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D is not available')
    this.ctx = ctx
    this.resetTraffic()
  }

  private resetTraffic() {
    this.traffic = this.theme.traffic === false ? [] : makeTraffic(this.track.length, this.theme.lanes ?? 3, MAX_SPEED)
  }

  start() {
    this.last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min((now - this.last) / 1000, 1 / 20)
      this.last = now
      if (!this.paused) {
        this.clock += dt
        this.update(dt)
      }
      this.lastDt = dt
      this.draw()
      this.adaptQuality(dt)
      if (now - this.snapAt > 100) {
        this.snapAt = now
        this.onSnapshot(this.snapshot())
      }
      this.raf = requestAnimationFrame(frame)
    }
    this.raf = requestAnimationFrame(frame)
  }

  stop() {
    cancelAnimationFrame(this.raf)
  }

  // If frames run slow for a second, shorten the view distance to keep the game smooth.
  private adaptQuality(dt: number) {
    this.frameAvg += (dt * 1000 - this.frameAvg) * 0.1
    this.slowFor = this.frameAvg > 22 ? this.slowFor + dt : 0
    if (this.slowFor > 1 && this.drawDistance > 150) {
      this.drawDistance = Math.max(150, Math.round(this.drawDistance * 0.85))
      this.slowFor = 0
    }
  }

  begin() {
    if (this.raced) this.themeIndex = (this.themeIndex + 1) % THEMES.length
    this.raced = true
    this.track = trackFor(this.theme.id)
    this.resetTraffic()
    this.padBoost = 0
    this.dist = 0
    this.playerX = 0
    this.speed = 0
    this.fuel = 0.5
    this.boostLevel = 0
    this.nitroReady = false
    this.nitroActive = 0
    this.nextNitroAt = NITRO_FIRST_AT
    this.blockedTimer = 0
    this.lap = 1
    this.lapMs = 0
    this.totalMs = 0
    this.lapTimes = []
    this.cps = []
    this.delta = null
    this.shards = 0
    this.finishedAt = null
    this.finalStandings = null
    this.rivals = makeRivals()
    this.resetShards()
    this.best = loadBest(this.theme.id)
    this.phase = 'countdown'
    this.countdown = 3.99
    this.onSnapshot(this.snapshot())
  }

  private get theme(): Theme {
    return THEMES[this.themeIndex]
  }

  private get position() {
    const len = this.track.length
    return ((this.dist % len) + len) % len
  }

  private standings(): Standing[] {
    const total = LAPS * this.track.length
    const entries = [
      { name: 'You', you: true, color: '#c6ff3d', dist: this.dist, at: this.finishedAt },
      ...this.rivals.map((r) => ({ name: r.name, you: false, color: r.palette.mid, dist: r.dist, at: r.finishedAt })),
    ]
    entries.sort((a, b) => {
      if (a.at !== null && b.at !== null) return a.at - b.at
      if (a.at !== null) return -1
      if (b.at !== null) return 1
      return b.dist - a.dist
    })
    return entries.map((e) => ({
      lapPos: (((e.dist % this.track.length) + this.track.length) % this.track.length) / this.track.length,
      name: e.name,
      you: e.you,
      color: e.color,
      progress: clamp(e.dist / total, 0, 1),
      finished: e.at !== null,
    }))
  }

  /** The nearest road blockage in the player's path, with the side to steer toward. */
  private findHazard(): Hazard | null {
    const { segments } = this.track
    const n = segments.length
    const base = Math.floor(this.position / SEGMENT_LENGTH) + 4
    const reach = SOLID_HALF.block + CAR_HALF_WIDTH + 0.3
    const blocksIn = (from: number, to: number) => {
      const out: number[] = []
      for (let k = from; k <= to; k++) for (const sp of segments[(base + k) % n].sprites) if (sp.kind === 'block') out.push(sp.offset)
      return out
    }
    let blockHazard: Hazard | null = null
    for (let k = 1; k <= 110; k++) {
      const hit = blocksIn(k, k).filter((o) => Math.abs(o - this.playerX) < reach)
      if (hit.length === 0) continue
      const all = blocksIn(k, k + 2)
      let target: number | null = null
      for (const lane of [-0.7, -0.35, 0, 0.35, 0.7]) {
        if (all.some((o) => Math.abs(o - lane) < SOLID_HALF.block + CAR_HALF_WIDTH + 0.08)) continue
        if (target === null || Math.abs(lane - this.playerX) < Math.abs(target - this.playerX)) target = lane
      }
      const steer = target === null || Math.abs(target - this.playerX) < 0.12 ? null : target < this.playerX ? 'left' : 'right'
      blockHazard = { dist: k * SEGMENT_LENGTH, steer }
      break
    }
    // Slow traffic ahead in your lane counts too.
    const len = this.track.length
    let nearest: Vehicle | null = null
    let nearestRel = Infinity
    for (const t of this.traffic) {
      const rel = wrapRel(t.dist - this.dist, len)
      if (rel > 0 && rel < 22000 && rel < nearestRel && Math.abs(t.x - this.playerX) < t.half + CAR_HALF_WIDTH + 0.3) {
        nearest = t
        nearestRel = rel
      }
    }
    if (nearest) {
      const lanes = this.theme.lanes ?? 3
      let target: number | null = null
      for (let i = 0; i < lanes; i++) {
        const lane = -1 + (2 * (i + 0.5)) / lanes
        const taken = this.traffic.some((t) => {
          const rel = wrapRel(t.dist - this.dist, len)
          return rel > -300 && rel < nearestRel + 3000 && Math.abs(t.x - lane) < t.half + CAR_HALF_WIDTH + 0.1
        })
        if (taken) continue
        if (target === null || Math.abs(lane - this.playerX) < Math.abs(target - this.playerX)) target = lane
      }
      const steer = target === null || Math.abs(target - this.playerX) < 0.12 ? null : target < this.playerX ? 'left' : 'right'
      if (!blockHazard || nearestRel < blockHazard.dist) return { dist: nearestRel, steer }
    }
    return blockHazard
  }

  private snapshot(): Snapshot {
    const standings = this.finalStandings ?? this.standings()
    return {
      phase: this.phase,
      countdown: Math.ceil(this.countdown),
      speedKmh: Math.round((Math.abs(this.speed) / MAX_SPEED) * 280),
      nitroReady: this.nitroReady,
      nitroActive: this.nitroActive > 0,
      blocked: this.blockedTimer > 0,
      hazard: this.phase === 'racing' && this.speed > 0 ? this.findHazard() : null,
      lap: this.lap,
      lapMs: this.lapMs,
      totalMs: this.totalMs,
      fuel: this.fuel,
      boosting: this.boostLevel > 0.5,
      bestMs: this.best?.ms ?? null,
      deltaMs: this.deltaTimer > 0 ? this.delta : null,
      lapTimes: this.lapTimes,
      shards: this.shards,
      position: standings.findIndex((s) => s.you) + 1,
      standings,
      city: this.theme.city,
      outline: this.track.outline,
      outlineAspect: this.track.outlineAspect,
      padActive: this.padBoost > 0,
      cityId: this.theme.id,
      cityIndex: this.themeIndex,
      cityCount: THEMES.length,
      stats: courseStats(this.track, this.theme),
      nextCity: THEMES[(this.themeIndex + (this.raced ? 1 : 0)) % THEMES.length].city,
    }
  }

  private resetShards() {
    for (const seg of this.track.segments) for (const s of seg.sprites) s.taken = false
  }

  private segmentAt(z: number) {
    const { segments } = this.track
    return segments[Math.floor((((z % this.track.length) + this.track.length) % this.track.length) / SEGMENT_LENGTH)]
  }

  /** Visit every sprite on segments touching the unwrapped z range [a, b]. */
  private eachSprite(a: number, b: number, cb: (sp: Sprite, z0: number) => void) {
    const { segments } = this.track
    const n = segments.length
    const lo = Math.floor(Math.min(a, b) / SEGMENT_LENGTH)
    const hi = Math.floor(Math.max(a, b) / SEGMENT_LENGTH)
    for (let k = lo; k <= hi; k++) {
      const seg = segments[((k % n) + n) % n]
      for (const sp of seg.sprites) cb(sp, k * SEGMENT_LENGTH)
    }
  }

  private update(dt: number) {
    if (this.phase === 'idle') {
      this.updateAttract(dt)
      return
    }
    const { input } = this
    const len = this.track.length

    if (this.phase === 'countdown') {
      this.countdown -= dt
      if (this.countdown <= 0) this.phase = 'racing'
    }

    const racing = this.phase === 'racing'
    const driving = racing || this.phase === 'finished'
    const prevDist = this.dist
    const prevX = this.playerX
    const seg = this.segmentAt(this.dist + PLAYER_Z)
    const forwardPct = Math.max(0, this.speed) / MAX_SPEED
    const movePct = Math.abs(this.speed) / MAX_SPEED
    const nitro = racing && this.nitroActive > 0 && !input.reverse
    const pad = racing && this.padBoost > 0 && !input.reverse
    const boosting = nitro || pad || (racing && !input.brake && input.boost && !input.reverse && this.fuel > 0.01)

    if (racing) {
      if (movePct > 0.02) {
        // Like a real car: turn the wheel left and the rear swings left, even in reverse.
        const dx = dt * 2 * clamp(movePct, this.speed < 0 ? 0.5 : 0.2, 1.2)
        this.playerX += dx * this.steerAxis()
        this.playerX -= dx * forwardPct * seg.curve * CENTRIFUGAL
      }

      // The car drives itself. Brake slows it to a stop; Reverse backs it up.
      if (boosting) {
        this.speed += ACCEL * (nitro ? 6 : pad ? 5 : 3) * dt
        if (!nitro && !pad) this.fuel = Math.max(0, this.fuel - 0.28 * dt)
      } else if (input.reverse) {
        this.speed -= (this.speed > 0 ? BRAKING : ACCEL) * dt
      } else if (input.brake) {
        this.speed = approachZero(this.speed, BRAKING * dt)
      } else {
        this.speed += (this.speed < 0 ? BRAKING : ACCEL) * dt
      }

      if ((this.playerX < -1 || this.playerX > 1) && Math.abs(this.speed) > OFFROAD_LIMIT) {
        this.speed = approachZero(this.speed, OFFROAD_DECEL * dt)
      }
      const cap = nitro ? NITRO_SPEED : pad ? BOOST_SPEED * 1.12 : boosting ? BOOST_SPEED : MAX_SPEED
      if (this.speed > cap) this.speed = Math.max(cap, this.speed - MAX_SPEED * 0.4 * dt)
      this.speed = clamp(this.speed, -REVERSE_SPEED, NITRO_SPEED)
    } else if (driving) {
      this.speed = approachZero(this.speed, BRAKING * 0.4 * dt)
    } else {
      this.speed = 0
    }

    this.playerX = clamp(this.playerX, -2.4, 2.4)
    if (driving) this.moveAndCollide(dt, prevDist, prevX)

    this.boostLevel += ((nitro ? 1.5 : pad ? 1.15 : boosting ? 1 : 0) - this.boostLevel) * clamp(dt * 8, 0, 1)
    // Suspension and lamps follow what the car is doing.
    const accel = dt > 0 ? (this.speed - this.lastSpeed) / dt : 0
    this.lastSpeed = this.speed
    this.squat += (clamp(accel / (MAX_SPEED * 0.7), -1, 1) - this.squat) * clamp(dt * 7, 0, 1)
    const braking = this.speed > MAX_SPEED * 0.05 && (input.reverse || input.brake || accel < -MAX_SPEED * 0.3) ? 1 : 0
    this.brakeVis += (braking - this.brakeVis) * clamp(dt * 14, 0, 1)
    const slipTarget = clamp(forwardPct * (Math.abs(this.steerAxis()) * 0.9 + (Math.abs(seg.curve) / 6) * 0.5), 0, 1.2)
    this.slip += (slipTarget - this.slip) * clamp(dt * 6, 0, 1)
    const steerTarget = this.steerAxis()
    this.steerVis += (steerTarget - this.steerVis) * clamp(dt * 10, 0, 1)
    this.shake = Math.max(0, this.shake - dt * 3)
    this.deltaTimer = Math.max(0, this.deltaTimer - dt)
    this.blockedTimer = this.speed < -MAX_SPEED * 0.03 ? 0 : Math.max(0, this.blockedTimer - dt)
    this.skyOffset += seg.curve * forwardPct * dt * 140

    if (racing || this.phase === 'finished') {
      updateTraffic(this.traffic, dt, this.track.length)
      this.updateRivals(dt)
    }
    if (racing) {
      this.nitroActive = Math.max(0, this.nitroActive - dt)
      this.padBoost = Math.max(0, this.padBoost - dt)
      this.updateRace(dt, len)
    }
  }

  /** Menu background: the car cruises the chosen course with the field, and the scene changes every so often. */
  private updateAttract(dt: number) {
    const len = this.track.length
    const seg = this.segmentAt(this.dist + PLAYER_Z)
    this.attractAge += dt
    if (this.attractAge > 18) {
      this.setCity((this.themeIndex + 1) % THEMES.length)
      return
    }
    this.speed += (MAX_SPEED * 0.72 - this.speed) * clamp(dt * 0.7, 0, 1)
    const lane = Math.sin(this.clock * 0.3) * 0.42
    this.playerX += (lane - this.playerX) * clamp(dt * 1.6, 0, 1)
    this.dist += this.speed * dt
    this.steerVis += (clamp((lane - this.playerX) * 4, -1, 1) - this.steerVis) * clamp(dt * 8, 0, 1)
    this.boostLevel *= 0.9
    this.squat *= 0.9
    this.slip *= 0.9
    this.brakeVis *= 0.9
    this.shake = 0
    this.skyOffset += seg.curve * (this.speed / MAX_SPEED) * dt * 140
    updateTraffic(this.traffic, dt, len)
    for (const r of this.rivals) {
      const others: Other[] = [{ dist: this.dist, x: this.playerX, speed: this.speed }]
      for (const o of this.rivals) if (o !== r) others.push({ dist: o.dist, x: o.x, speed: o.speed })
      for (const t of this.traffic) others.push({ dist: r.dist + wrapRel(t.dist - r.dist, len), x: t.x, speed: t.speed })
      updateRival(r, dt, { segments: this.track.segments, trackLength: len, maxSpeed: MAX_SPEED, accel: ACCEL, carZ: PLAYER_Z, playerDist: this.dist, others })
    }
  }

  private loadScene() {
    this.track = trackFor(this.theme.id)
    this.resetTraffic()
    this.rivals = makeRivals()
    this.dist = 0
    this.playerX = 0
    this.best = loadBest(this.theme.id)
    this.attractAge = 0
  }

  private setCity(index: number) {
    this.themeIndex = index
    this.raced = false
    this.loadScene()
    this.onSnapshot(this.snapshot())
  }

  /** Menu: step to the previous or next course. */
  selectCity(delta: number) {
    if (this.phase !== 'idle') return
    this.setCity((((this.themeIndex + delta) % THEMES.length) + THEMES.length) % THEMES.length)
  }

  /** Menu: jump straight to a course. */
  pickCity(index: number) {
    if (this.phase !== 'idle') return
    this.setCity(((index % THEMES.length) + THEMES.length) % THEMES.length)
  }

  /** Leave the results screen and go back to the menu, showing the next course. */
  toMenu() {
    // After a finished race the menu offers the next course; quitting mid-race keeps the same one.
    if (this.raced && this.phase === 'finished') this.themeIndex = (this.themeIndex + 1) % THEMES.length
    this.raced = false
    this.phase = 'idle'
    this.finalStandings = null
    this.lapTimes = []
    this.nitroReady = false
    this.nitroActive = 0
    this.padBoost = 0
    this.loadScene()
    this.onSnapshot(this.snapshot())
  }

  /** Spend the nitro charge: a strong, short burst of speed. */
  useNitro() {
    if (this.phase !== 'racing' || !this.nitroReady) return
    this.nitroReady = false
    this.nitroActive = NITRO_DURATION
    this.nextNitroAt = this.totalMs / 1000 + NITRO_EVERY
    this.shake = Math.max(this.shake, 0.4)
  }

  private steerAxis() {
    const keys = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0)
    return keys !== 0 ? keys : clamp(this.input.steer, -1, 1)
  }

  private moveAndCollide(dt: number, prevDist: number, prevX: number) {
    const prevZ = prevDist + PLAYER_Z
    let newZ = prevZ + this.speed * dt
    const intendedZ = newZ
    const hw = CAR_HALF_WIDTH
    let hit = false

    // 1. Sideways: never slide into a solid object.
    let sideHit = false
    this.eachSprite(prevZ - CAR_HALF_LEN, prevZ + CAR_HALF_LEN, (sp, z0) => {
      if (sp.kind !== 'block') return
      if (z0 >= prevZ + CAR_HALF_LEN || z0 + SEGMENT_LENGTH <= prevZ - CAR_HALF_LEN) return
      const reach = SOLID_HALF[sp.kind] + hw
      if (Math.abs(this.playerX - sp.offset) < reach && Math.abs(prevX - sp.offset) >= reach) sideHit = true
    })
    if (sideHit) {
      this.playerX = prevX
      this.speed *= 0.7
      this.shake = Math.max(this.shake, 0.5)
      hit = true
    }

    // 2. Forward or backward: stop against the nearest solid in the way.
    if (newZ > prevZ) {
      this.eachSprite(prevZ, newZ + CAR_HALF_LEN + 1, (sp, z0) => {
        if (sp.kind !== 'block' || z0 < prevZ + CAR_HALF_LEN - 1) return
        if (Math.abs(this.playerX - sp.offset) >= SOLID_HALF[sp.kind] + hw) return
        const stop = z0 - CAR_HALF_LEN - 1
        if (stop < newZ) {
          newZ = stop
          hit = true
        }
      })
    } else if (newZ < prevZ) {
      this.eachSprite(newZ - CAR_HALF_LEN - 1, prevZ, (sp, z0) => {
        const z1 = z0 + SEGMENT_LENGTH
        if (sp.kind !== 'block' || z1 > prevZ - CAR_HALF_LEN + 1) return
        if (Math.abs(this.playerX - sp.offset) >= SOLID_HALF[sp.kind] + hw) return
        const stop = z1 + CAR_HALF_LEN + 1
        if (stop > newZ) {
          newZ = stop
          hit = true
        }
      })
    }

    if (hit) {
      if (Math.abs(this.speed) > MAX_SPEED * 0.25) this.shake = 1
      if (newZ !== intendedZ) this.speed = 0
      this.blockedTimer = 3
    }

    this.dist = newZ - PLAYER_Z
    if (this.dist < 0) {
      this.dist = 0
      if (this.speed < 0) this.speed = 0
    }

    // Speed pads: roll over the painted chevrons for a short burst.
    const under = this.segmentAt(this.dist + PLAYER_Z)
    if (under.pad !== undefined && this.speed > 0 && Math.abs(this.playerX - under.pad) < 0.4 && this.padBoost < 0.5) {
      this.padBoost = 1.4
      this.shake = Math.max(this.shake, 0.25)
    }

    // Shards along the path travelled.
    this.eachSprite(prevZ, this.dist + PLAYER_Z, (sp) => {
      if (sp.kind === 'shard' && !sp.taken && Math.abs(this.playerX - sp.offset) < 0.3) {
        sp.taken = true
        this.shards += 1
        this.fuel = Math.min(1, this.fuel + 0.12)
      }
    })
  }

  private updateRivals(dt: number) {
    const { segments, length } = this.track
    for (const r of this.rivals) {
      const others: Other[] = [{ dist: this.dist, x: this.playerX, speed: this.speed }]
      for (const o of this.rivals) if (o !== r) others.push({ dist: o.dist, x: o.x, speed: o.speed })
      for (const t of this.traffic) others.push({ dist: r.dist + wrapRel(t.dist - r.dist, length), x: t.x, speed: t.speed })
      updateRival(r, dt, { segments, trackLength: length, maxSpeed: MAX_SPEED, accel: ACCEL, carZ: PLAYER_Z, playerDist: this.dist, others })
      if (r.finishedAt === null && r.dist >= LAPS * length) r.finishedAt = this.clock
    }

    // Cars are solid: you cannot drive through a rival.
    for (const r of this.rivals) {
      const dz = r.dist - this.dist
      const dxx = r.x - this.playerX
      if (Math.abs(dxx) >= CAR_LATERAL || Math.abs(dz) >= CAR_GAP) continue
      if (dz >= 0) {
        if (this.speed > r.speed && this.speed - r.speed > MAX_SPEED * 0.3) this.shake = Math.max(this.shake, 0.6)
        if (this.speed > r.speed) this.speed = Math.max(0, r.speed * 0.92)
        this.dist = Math.max(0, r.dist - CAR_GAP)
      } else if (this.speed < 0) {
        this.dist = r.dist + CAR_GAP
        this.speed = 0
        this.blockedTimer = 3
      } else {
        r.dist = this.dist - CAR_GAP
        r.speed = Math.min(r.speed, Math.max(0, this.speed))
      }
      if (Math.abs(dz) < 60) {
        const side = dxx > 0 ? 1 : -1
        this.playerX = clamp(this.playerX - side * 1.2 * dt, -2.4, 2.4)
        r.x += side * 1.2 * dt
      }
    }
    // Traffic is solid too: ram it and you lose speed, so pick a clear lane.
    for (const t of this.traffic) {
      const dz = wrapRel(t.dist - this.dist, length)
      const gap = t.length / 2 + CAR_HALF_LEN
      if (Math.abs(t.x - this.playerX) >= t.half + CAR_HALF_WIDTH || Math.abs(dz) >= gap) continue
      if (dz >= 0) {
        if (this.speed > t.speed) {
          if (this.speed - t.speed > MAX_SPEED * 0.25) this.shake = Math.max(this.shake, 0.8)
          this.speed = Math.max(0, t.speed * 0.6)
        }
        this.dist += dz - gap
      } else if (this.speed < 0) {
        this.dist += dz + gap
        this.speed = 0
        this.blockedTimer = 3
      } else {
        t.dist += -gap - dz
        t.speed = Math.min(t.speed, Math.max(0, this.speed))
      }
      if (this.dist < 0) this.dist = 0
    }
  }

  private updateRace(dt: number, len: number) {
    this.lapMs += dt * 1000
    this.totalMs += dt * 1000
    // A nitro charge appears after 20 seconds, then again 40 seconds after each use.
    if (!this.nitroReady && this.nitroActive <= 0 && this.totalMs / 1000 >= this.nextNitroAt) this.nitroReady = true

    // Checkpoints for the live delta against your best lap.
    const local = this.dist - (this.lap - 1) * len
    const cpIndex = Math.floor(local / SEGMENT_LENGTH / CHECKPOINT_EVERY)
    if (local > 0 && cpIndex > 0 && this.cps.length < cpIndex && cpIndex <= Math.floor(this.track.segments.length / CHECKPOINT_EVERY)) {
      this.cps.push(this.lapMs)
      const ref = this.best?.cps[this.cps.length - 1]
      if (ref !== undefined) {
        this.delta = this.lapMs - ref
        this.deltaTimer = 3
      }
    }

    if (this.dist >= this.lap * len) this.finishLap()
  }

  private finishLap() {
    const ms = Math.round(this.lapMs)
    this.lapTimes = [...this.lapTimes, ms]
    if (!this.best || ms < this.best.ms) {
      this.best = { ms, cps: [...this.cps] }
      try {
        localStorage.setItem(bestKey(this.theme.id), JSON.stringify(this.best))
      } catch {
        /* storage unavailable */
      }
    }
    this.lapMs = 0
    this.cps = []
    this.resetShards()
    if (this.lap >= LAPS) {
      this.phase = 'finished'
      this.finishedAt = this.clock
      this.finalStandings = this.standings()
    } else {
      this.lap += 1
    }
  }

  private draw() {
    const impact = this.shake > 0.5 && this.prevShake <= 0.5 ? 1 : 0
    this.prevShake = this.shake
    renderScene(this.ctx, this.track, {
      dt: this.paused ? 0 : this.lastDt,
      particles: this.particles,
      slip: this.slip,
      offroad: Math.abs(this.playerX) > 1 && this.phase === 'racing',
      impact,
      squat: this.squat,
      braking: this.brakeVis,
      indicator: Math.abs(this.steerVis) > 0.55 && this.speed > MAX_SPEED * 0.1 ? (this.steerVis > 0 ? 1 : -1) : 0,
      position: this.position,
      playerX: this.playerX,
      speed: this.speed,
      maxSpeed: MAX_SPEED,
      boostLevel: this.boostLevel,
      steerVis: this.steerVis,
      shake: this.shake,
      skyOffset: this.skyOffset,
      clock: this.clock,
      rivals: this.rivals,
      traffic: this.traffic,
      theme: this.theme,
      reversing: this.speed < -MAX_SPEED * 0.01,
      drawDistance: this.drawDistance,
    })
  }
}
