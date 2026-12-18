import {
  CAMERA_DEPTH,
  CAMERA_HEIGHT,
  CAR_SCALE,
  FOG_DENSITY,
  HEIGHT,
  PLAYER_Z,
  WIDTH,
} from './constants'
import { drawCar } from './draw-car'
import type { Rival } from './rivals'
import { drawVehicle } from './draw-vehicles'
import { drawSprite } from './scenery'
import type { Vehicle } from './traffic'
import { drawBackdrop, type Theme } from './themes'
import { drawWeather, type Particles } from './particles'
import { LANES, ROAD_WIDTH, SEGMENT_LENGTH, type Segment, type Track } from './track'

export interface View {
  position: number // camera position along the (wrapped) track
  playerX: number
  speed: number
  maxSpeed: number
  boostLevel: number
  steerVis: number // wheel angle input
  reversing: boolean
  drawDistance: number
  dt: number
  particles: Particles
  slip: number // 0..1 sliding through a bend
  offroad: boolean
  impact: number // one-shot hit flash
  squat: number // -1..1 suspension pitch
  braking: number // 0..1
  indicator: -1 | 0 | 1
  shake: number
  skyOffset: number
  clock: number
  rivals: Rival[]
  traffic: Vehicle[]
  theme: Theme
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

function polygon(ctx: CanvasRenderingContext2D, pts: number[], color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1])
  ctx.closePath()
  ctx.fill()
}

function project(p: Segment['p1'], camX: number, camY: number, camZ: number) {
  p.camera.x = 0 - camX
  p.camera.y = p.world.y - camY
  p.camera.z = p.world.z - camZ
  p.screen.scale = CAMERA_DEPTH / p.camera.z
  p.screen.x = Math.round(WIDTH / 2 + (p.screen.scale * p.camera.x * WIDTH) / 2)
  p.screen.y = Math.round(HEIGHT / 2 - (p.screen.scale * p.camera.y * HEIGHT) / 2)
  p.screen.w = Math.round((p.screen.scale * ROAD_WIDTH * WIDTH) / 2)
}

export function renderScene(ctx: CanvasRenderingContext2D, track: Track, v: View) {
  const DRAW_DISTANCE = v.drawDistance
  const { segments, length } = track
  const at = (z: number) => segments[Math.floor(z / SEGMENT_LENGTH) % segments.length]
  const base = at(v.position)
  const basePercent = (v.position % SEGMENT_LENGTH) / SEGMENT_LENGTH
  const playerSeg = at(v.position + PLAYER_Z)
  const playerPercent = ((v.position + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH
  const playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPercent)

  // Bucket rivals by the segment they are driving on.
  const carsBySeg = new Map<number, Rival[]>()
  for (const r of v.rivals) {
    const z = (((r.dist + PLAYER_Z) % length) + length) % length
    const idx = Math.floor(z / SEGMENT_LENGTH)
    const list = carsBySeg.get(idx)
    if (list) list.push(r)
    else carsBySeg.set(idx, [r])
  }

  const trafficBySeg = new Map<number, Vehicle[]>()
  for (const t of v.traffic) {
    const z = (((t.dist + PLAYER_Z) % length) + length) % length
    const idx = Math.floor(z / SEGMENT_LENGTH)
    const list = trafficBySeg.get(idx)
    if (list) list.push(t)
    else trafficBySeg.set(idx, [t])
  }
  const lanes = v.theme.lanes ?? LANES

  ctx.save()
  if (v.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * v.shake, (Math.random() - 0.5) * 10 * v.shake)

  drawBackdrop(ctx, v.theme, WIDTH, HEIGHT, HEIGHT / 2 + 10, v.skyOffset, v.clock)
  ctx.fillStyle = v.theme.fog
  ctx.fillRect(0, HEIGHT / 2 + 8, WIDTH, HEIGHT / 2)

  let maxY = HEIGHT
  let x = 0
  let dx = -(base.curve * basePercent)
  const camX = v.playerX * ROAD_WIDTH

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = segments[(base.index + n) % segments.length]
    seg.looped = seg.index < base.index
    const camZ = v.position - (seg.looped ? length : 0)
    project(seg.p1, camX - x, playerY + CAMERA_HEIGHT, camZ)
    project(seg.p2, camX - x - dx, playerY + CAMERA_HEIGHT, camZ)
    x += dx
    dx += seg.curve
    seg.clip = maxY

    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue

    const { p1, p2 } = seg
    const s1 = p1.screen
    const s2 = p2.screen
    const start = seg.index < 2
    ctx.fillStyle = seg.dark ? v.theme.groundB : v.theme.groundA
    ctx.fillRect(0, s2.y, WIDTH, s1.y - s2.y)
    if (v.theme.groundLeft) {
      ctx.fillStyle = seg.dark ? v.theme.groundLeft[1] : v.theme.groundLeft[0]
      ctx.fillRect(0, s2.y, Math.round((s1.x + s2.x) / 2), s1.y - s2.y)
    }

    // Far road is drawn plainly: a ground band, the road, and fog.
    if (n > 110) {
      polygon(ctx, [s1.x - s1.w, s1.y, s1.x + s1.w, s1.y, s2.x + s2.w, s2.y, s2.x - s2.w, s2.y], seg.dark ? v.theme.roadB : v.theme.roadA)
      const farFog = 1 - 1 / Math.exp((n / DRAW_DISTANCE) ** 2 * FOG_DENSITY)
      if (farFog > 0.01) {
        ctx.fillStyle = `rgba(${v.theme.fogRgb},${farFog})`
        ctx.fillRect(0, s2.y, WIDTH, s1.y - s2.y)
      }
      maxY = s2.y
      continue
    }

    const r1 = s1.w / Math.max(6, 2 * lanes)
    const r2 = s2.w / Math.max(6, 2 * lanes)
    const rumble = seg.dark ? v.theme.rumbleA : v.theme.rumbleB
    polygon(ctx, [s1.x - s1.w - r1, s1.y, s1.x - s1.w, s1.y, s2.x - s2.w, s2.y, s2.x - s2.w - r2, s2.y], rumble)
    polygon(ctx, [s1.x + s1.w + r1, s1.y, s1.x + s1.w, s1.y, s2.x + s2.w, s2.y, s2.x + s2.w + r2, s2.y], rumble)
    const roadColor = start ? (seg.index === 0 ? '#f4f8ff' : '#10151f') : seg.dark ? v.theme.roadB : v.theme.roadA
    polygon(ctx, [s1.x - s1.w, s1.y, s1.x + s1.w, s1.y, s2.x + s2.w, s2.y, s2.x - s2.w, s2.y], roadColor)

    if (!seg.dark && !start) {
      const lw1 = (s1.w * 2) / lanes
      const lw2 = (s2.w * 2) / lanes
      const l1 = s1.w / Math.max(32, 8 * lanes)
      const l2 = s2.w / Math.max(32, 8 * lanes)
      let lx1 = s1.x - s1.w + lw1
      let lx2 = s2.x - s2.w + lw2
      for (let lane = 1; lane < lanes; lane++, lx1 += lw1, lx2 += lw2) {
        polygon(ctx, [lx1 - l1 / 2, s1.y, lx1 + l1 / 2, s1.y, lx2 + l2 / 2, s2.y, lx2 - l2 / 2, s2.y], v.theme.lane)
      }
    }

    // Road surface detail near the camera: wet sheen, worn tyre lanes and painted edge lines.
    const sw1 = s1.w
    const sw2 = s2.w
    if (n < 90) {
      ctx.fillStyle = `rgba(${v.theme.sheen.split(',').slice(0, 3).join(',')},${Number(v.theme.sheen.split(',')[3]) * (seg.dark ? 0.55 : 1)})`
      ctx.beginPath()
      ctx.moveTo(s1.x - sw1 * 0.34, s1.y)
      ctx.lineTo(s1.x + sw1 * 0.34, s1.y)
      ctx.lineTo(s2.x + sw2 * 0.34, s2.y)
      ctx.lineTo(s2.x - sw2 * 0.34, s2.y)
      ctx.closePath()
      ctx.fill()
    }
    if (n < 45 && !seg.dark && !start) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)'
      for (const c of [-0.5, -0.17, 0.17, 0.5]) {
        ctx.beginPath()
        ctx.moveTo(s1.x + (c - 0.045) * sw1, s1.y)
        ctx.lineTo(s1.x + (c + 0.045) * sw1, s1.y)
        ctx.lineTo(s2.x + (c + 0.045) * sw2, s2.y)
        ctx.lineTo(s2.x + (c - 0.045) * sw2, s2.y)
        ctx.closePath()
        ctx.fill()
      }
    }
    if (n < 70 && !start) {
      ctx.fillStyle = 'rgba(244,248,255,0.75)'
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(s1.x + side * sw1 * 0.93, s1.y)
        ctx.lineTo(s1.x + side * sw1 * 0.98, s1.y)
        ctx.lineTo(s2.x + side * sw2 * 0.98, s2.y)
        ctx.lineTo(s2.x + side * sw2 * 0.93, s2.y)
        ctx.closePath()
        ctx.fill()
      }
    }
    if (seg.pad !== undefined) {
      const lit = (seg.index + Math.floor(v.clock * 8)) % 2 === 0
      const c = seg.pad
      polygon(
        ctx,
        [s1.x + (c - 0.3) * sw1, s1.y, s1.x + (c + 0.3) * sw1, s1.y, s2.x + (c + 0.3) * sw2, s2.y, s2.x + (c - 0.3) * sw2, s2.y],
        lit ? '#5df0ff' : '#1aa6c4',
      )
      polygon(
        ctx,
        [s1.x + (c - 0.06) * sw1, s1.y, s1.x + (c + 0.06) * sw1, s1.y, s2.x + (c + 0.06) * sw2, s2.y, s2.x + (c - 0.06) * sw2, s2.y],
        'rgba(255,255,255,0.8)',
      )
    }

    const fogA = 1 - 1 / Math.exp((n / DRAW_DISTANCE) ** 2 * FOG_DENSITY)
    if (fogA > 0.01) {
      ctx.fillStyle = `rgba(${v.theme.fogRgb},${fogA})`
      ctx.fillRect(0, s2.y, WIDTH, s1.y - s2.y)
    }
    maxY = s2.y
  }

  // Roadside sprites and rival cars, far to near.
  for (let n = DRAW_DISTANCE - 1; n >= 0; n--) {
    const seg = segments[(base.index + n) % segments.length]
    if (seg.p1.camera.z <= CAMERA_DEPTH) continue
    const sc = seg.p1.screen.scale
    const ppu = (sc * WIDTH) / 2
    const fog = 1 / Math.exp((n / DRAW_DISTANCE) ** 2 * FOG_DENSITY)
    const clipY = seg.clip
    const needsClip = seg.p1.screen.y > clipY
    const alpha = clamp(fog * 1.1, 0.05, 1)

    const begin = () => {
      if (needsClip) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, WIDTH, clipY)
        ctx.clip()
      }
      ctx.globalAlpha = alpha
    }
    const end = () => {
      if (needsClip) ctx.restore()
      ctx.globalAlpha = 1
    }

    // Skip scenery too small to see. Road blockages are never skipped or faded out.
    const hasBlock = seg.sprites.some((sp) => sp.kind === 'block')
    if (ppu * 1300 >= 3 || hasBlock) {
      for (const sp of seg.sprites) {
        if (sp.taken) continue
        const isBlock = sp.kind === 'block'
        if (!isBlock && ppu * 1300 < 3) continue
        const sx = seg.p1.screen.x + (sc * sp.offset * ROAD_WIDTH * WIDTH) / 2
        if (sx < -300 || sx > WIDTH + 300) continue
        begin()
        if (isBlock) ctx.globalAlpha = Math.max(alpha, 0.92)
        drawSprite(ctx, v.theme.id, sp.kind, sx, seg.p1.screen.y, ppu, v.clock, seg.index)
        end()
      }
    }

    const cars = carsBySeg.get(seg.index)
    if (cars) {
      for (const r of cars) {
        const z = (((r.dist + PLAYER_Z) % length) + length) % length
        const pct = (z % SEGMENT_LENGTH) / SEGMENT_LENGTH
        const csc = lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct)
        const cx = lerp(seg.p1.screen.x, seg.p2.screen.x, pct) + (csc * r.x * ROAD_WIDTH * WIDTH) / 2
        const cy = lerp(seg.p1.screen.y, seg.p2.screen.y, pct)
        begin()
        drawCar(ctx, cx, cy, ((csc * WIDTH) / 2) * CAR_SCALE, {
          palette: r.palette,
          steer: r.steer,
          wheel: r.steer,
          boost: 0,
          hover: 0,
          time: v.clock,
          speed: clamp(r.speed / v.maxSpeed, 0, 1),
        })
        end()
      }
    }

    const traffic = trafficBySeg.get(seg.index)
    if (traffic) {
      for (const t of traffic) {
        const z = (((t.dist + PLAYER_Z) % length) + length) % length
        const pct = (z % SEGMENT_LENGTH) / SEGMENT_LENGTH
        const csc = lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct)
        const cx = lerp(seg.p1.screen.x, seg.p2.screen.x, pct) + (csc * t.x * ROAD_WIDTH * WIDTH) / 2
        const cy = lerp(seg.p1.screen.y, seg.p2.screen.y, pct)
        begin()
        drawVehicle(ctx, t, cx, cy, ((csc * WIDTH) / 2) * CAR_SCALE, v.clock)
        end()
      }
    }

    if (seg.index === track.gateIndex) drawGate(ctx, seg, ppu, clipY, v.theme.lane)
    else if (gantrySet(track).has(seg.index)) drawGantry(ctx, seg, ppu, clipY, v.theme, track)
  }

  // Boost streaks
  if (v.boostLevel > 0.05) {
    ctx.strokeStyle = `rgba(190,240,255,${0.35 * v.boostLevel})`
    ctx.lineWidth = 2
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + v.clock * 0.3
      const r0 = 200 + ((v.clock * 900 + i * 97) % 220)
      const r1 = r0 + 60 + v.boostLevel * 80
      ctx.beginPath()
      ctx.moveTo(WIDTH / 2 + Math.cos(a) * r0 * 1.5, HEIGHT / 2 + Math.sin(a) * r0)
      ctx.lineTo(WIDTH / 2 + Math.cos(a) * r1 * 1.5, HEIGHT / 2 + Math.sin(a) * r1)
      ctx.stroke()
    }
  }

  // Speed blur: re-draw the scene slightly enlarged and faint, so the edges streak.
  const speedPct = Math.abs(v.speed) / v.maxSpeed
  if (ctx.canvas && (speedPct > 0.8 || v.boostLevel > 0.2)) {
    const k = 0.012 + Math.min(1, v.boostLevel) * 0.022
    ctx.globalAlpha = 0.11 + Math.min(1, v.boostLevel) * 0.14
    ctx.drawImage(ctx.canvas, -WIDTH * k, -HEIGHT * k, WIDTH * (1 + 2 * k), HEIGHT * (1 + 2 * k))
    ctx.globalAlpha = 1
  }

  drawWeather(ctx, v.theme.weather, WIDTH, HEIGHT, v.clock, Math.abs(v.speed) / v.maxSpeed)

  // Player car
  const scale0 = CAMERA_DEPTH / PLAYER_Z
  const carY = HEIGHT / 2 - (scale0 * lerp(playerSeg.p1.camera.y, playerSeg.p2.camera.y, playerPercent) * HEIGHT) / 2
  const carScale = ((scale0 * WIDTH) / 2) * CAR_SCALE
  drawCar(ctx, WIDTH / 2, carY, carScale, {
    steer: v.steerVis,
    wheel: v.steerVis,
    reversing: v.reversing,
    squat: v.squat,
    braking: v.braking,
    indicator: v.indicator,
    boost: v.boostLevel,
    hover: v.boostLevel * 16,
    time: v.clock,
    speed: Math.abs(v.speed) / v.maxSpeed,
  })

  v.particles.step({
    dt: v.dt,
    carX: WIDTH / 2,
    carY,
    scale: carScale,
    slip: v.slip,
    steer: v.steerVis,
    offroad: v.offroad,
    groundColor: v.theme.groundA,
    boost: v.boostLevel,
    impact: v.impact,
    speed: Math.abs(v.speed) / v.maxSpeed,
    hover: v.boostLevel * 16,
  })
  v.particles.draw(ctx)

  ctx.restore()

  drawGlare(ctx, v.theme, v.skyOffset)
  drawVignette(ctx, (v.theme.daylight ? 0.34 : 0.55) + v.boostLevel * 0.2)
}

// Sunlight bloom and a few lens-flare discs, for the bright daytime cities.
function drawGlare(ctx: CanvasRenderingContext2D, theme: Theme, offset: number) {
  const sun = theme.sun
  if (!sun || !theme.daylight) return
  const sx = sun.x * WIDTH - ((offset * 0.03) % 40)
  const sy = sun.y * (HEIGHT / 2 + 10)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 380)
  g.addColorStop(0, 'rgba(255,248,210,0.42)')
  g.addColorStop(1, 'rgba(255,248,210,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  for (const [t, r, a] of [[0.35, 16, 0.1], [0.58, 30, 0.07], [0.82, 12, 0.12], [1.1, 24, 0.06]] as const) {
    const fx = sx + (WIDTH / 2 - sx) * t
    const fy = sy + (HEIGHT * 0.72 - sy) * t
    ctx.fillStyle = `rgba(255,236,190,${a})`
    ctx.beginPath()
    ctx.arc(fx, fy, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

let vignette: HTMLCanvasElement | null = null

function drawVignette(ctx: CanvasRenderingContext2D, alpha: number) {
  if (!vignette && typeof document !== 'undefined') {
    vignette = document.createElement('canvas')
    vignette.width = WIDTH
    vignette.height = HEIGHT
    const vctx = vignette.getContext('2d')
    if (vctx) {
      const vg = vctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT * 0.45, WIDTH / 2, HEIGHT / 2, HEIGHT * 1.05)
      vg.addColorStop(0, 'rgba(3,8,20,0)')
      vg.addColorStop(1, 'rgba(3,8,20,0.75)')
      vctx.fillStyle = vg
      vctx.fillRect(0, 0, WIDTH, HEIGHT)
    }
  }
  if (!vignette) return
  ctx.globalAlpha = Math.min(1, alpha / 0.75)
  ctx.drawImage(vignette, 0, 0)
  ctx.globalAlpha = 1
}

const gantrySets = new WeakMap<Track, Set<number>>()
function gantrySet(track: Track) {
  let set = gantrySets.get(track)
  if (!set) {
    set = new Set(track.gantries)
    gantrySets.set(track, set)
  }
  return set
}

function drawGantry(ctx: CanvasRenderingContext2D, seg: Segment, ppu: number, clipY: number, theme: Theme, track: Track) {
  if (ppu * 3600 < 6) return
  const y = seg.p1.screen.y
  const xl = seg.p1.screen.x - seg.p1.screen.w * 1.3
  const xr = seg.p1.screen.x + seg.p1.screen.w * 1.3
  const h = 3300 * ppu
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, WIDTH, Math.max(clipY, 0))
  ctx.clip()
  ctx.fillStyle = '#2a3347'
  ctx.fillRect(xl - 50 * ppu, y - h, 100 * ppu, h)
  ctx.fillRect(xr - 50 * ppu, y - h, 100 * ppu, h)
  ctx.fillRect(xl - 50 * ppu, y - h, xr - xl + 100 * ppu, 130 * ppu)
  const boardW = (xr - xl) * 0.3
  const boardH = 700 * ppu
  const km = Math.round((seg.index / track.segments.length) * 100) / 10
  for (const [bx, label, sub] of [
    [xl + (xr - xl) * 0.27, theme.city.toUpperCase(), `${km.toFixed(1)} km`],
    [xl + (xr - xl) * 0.73, 'ZIMRIDE', 'EXIT'],
  ] as const) {
    ctx.fillStyle = '#0d4f37'
    ctx.fillRect(bx - boardW / 2, y - h + 140 * ppu, boardW, boardH)
    ctx.fillStyle = theme.gantry
    ctx.fillRect(bx - boardW / 2, y - h + 140 * ppu + boardH - 40 * ppu, boardW, 40 * ppu)
    const fs = Math.max(6, 190 * ppu)
    if (fs > 8) {
      ctx.fillStyle = '#f4fff8'
      ctx.font = `700 ${fs}px "Space Grotesk", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, bx, y - h + 140 * ppu + boardH * 0.38)
      ctx.font = `500 ${fs * 0.7}px "DM Sans", sans-serif`
      ctx.fillText(sub, bx, y - h + 140 * ppu + boardH * 0.72)
    }
  }
  ctx.restore()
}

function drawGate(ctx: CanvasRenderingContext2D, seg: Segment, ppu: number, clipY: number, accent: string) {
  const y = seg.p1.screen.y
  const xl = seg.p1.screen.x - seg.p1.screen.w * 1.18
  const xr = seg.p1.screen.x + seg.p1.screen.w * 1.18
  const h = 3400 * ppu
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, WIDTH, Math.max(clipY, 0))
  ctx.clip()
  ctx.fillStyle = '#1b2640'
  ctx.fillRect(xl - 90 * ppu, y - h, 180 * ppu, h)
  ctx.fillRect(xr - 90 * ppu, y - h, 180 * ppu, h)
  ctx.fillStyle = '#0f1729'
  ctx.fillRect(xl - 90 * ppu, y - h, xr - xl + 180 * ppu, 620 * ppu)
  ctx.fillStyle = accent
  ctx.fillRect(xl - 90 * ppu, y - h + 620 * ppu, xr - xl + 180 * ppu, 50 * ppu)
  const fs = Math.max(8, 360 * ppu)
  ctx.fillStyle = '#e9f6ff'
  ctx.font = `700 ${fs}px "Space Grotesk", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ZIMRIDE', (xl + xr) / 2, y - h + 310 * ppu)
  ctx.restore()
}
