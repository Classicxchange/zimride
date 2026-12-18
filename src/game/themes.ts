// City themes: sky, pre-rendered parallax skylines and landmarks, road palette.
import type { Weather } from './particles'
import { paintHills, paintMesas, paintPeaks } from './scenic'

export type ThemeId = 'harbor' | 'alps' | 'canyon' | 'autumn' | 'tropic' | 'reykjavik' | 'tokyo' | 'dubai' | 'paris' | 'newyork'

type Roof = 'flat' | 'pitched' | 'mansard'

interface SkylineOpts {
  par: number
  kind: 'ridge' | 'buildings' | 'peaks' | 'hills' | 'mesa'
  count?: number
  snow?: boolean
  treeColors?: string[]
  treeSize?: number
  treeDensity?: number
  strata?: string
  seed: number
  color: string
  // ridge
  amp?: number
  base?: number
  freq?: [number, number, number]
  // buildings
  minW?: number
  maxW?: number
  minH?: number
  maxH?: number
  gap?: number
  bodies?: string[]
  windows?: string[]
  density?: number
  roof?: Roof
  roofColor?: string
  neon?: string[]
}

type Landmark = 'cranes' | 'church' | 'fuji' | 'tokyoTower' | 'burj' | 'sail' | 'eiffel' | 'empire'

export interface Theme {
  id: ThemeId
  city: string
  sky: [string, string, string]
  fog: string
  fogRgb: string
  groundA: string
  groundB: string
  roadA: string
  roadB: string
  rumbleA: string
  rumbleB: string
  lane: string
  stars: number
  aurora: boolean
  /** Number of lanes painted on the road (default 3). */
  lanes?: number
  /** Different ground colours for the left of the road, e.g. the sea. */
  groundLeft?: [string, string]
  clouds?: boolean
  daylight?: boolean
  /** Set to false for closed circuits with no everyday traffic. */
  traffic?: boolean
  weather: Weather
  /** rgb + alpha of the light sheen down the middle of the road (wet streets reflect more). */
  sheen: string
  gantry: string
  sun?: { x: number; y: number; r: number; core: string; glow: string }
  layers: SkylineOpts[]
  landmarks: Array<{ kind: Landmark; x: number; layer: number; scale: number }>
}

const ALL_THEMES: Theme[] = [
  {
    id: 'alps',
    city: 'Alpine Circuit',
    weather: 'none',
    sheen: '255,230,210,0.08',
    gantry: '#ffffff',
    sky: ['#3f78c4', '#9db6dc', '#f7b9a2'],
    fog: '#c9b9cb',
    fogRgb: '201,185,203',
    groundA: '#5e9438',
    groundB: '#538a31',
    roadA: '#4b4e56',
    roadB: '#52555d',
    rumbleA: '#d63a2f',
    rumbleB: '#f6f6f6',
    lane: '#ffffff',
    stars: 0,
    aurora: false,
    clouds: true,
    daylight: true,
    traffic: false,
    sun: { x: 0.8, y: 0.78, r: 40, core: '#fff2d6', glow: 'rgba(255,186,140,' },
    layers: [
      { par: 0.07, kind: 'peaks', seed: 61, color: '#6c86b3', amp: 250, count: 6, snow: true },
      { par: 0.16, kind: 'peaks', seed: 62, color: '#4f7a8c', amp: 150, count: 8 },
      { par: 0.3, kind: 'hills', seed: 63, color: '#4f8a34', amp: 130, base: 20, freq: [1, 3, 8], treeColors: ['#2f6f2a', '#3d8a2a', '#2a5f27'], treeSize: 8, treeDensity: 1.2 },
      { par: 0.55, kind: 'hills', seed: 64, color: '#5c9a3a', amp: 70, base: 4, freq: [2, 4, 7], treeColors: ['#3d8a2a', '#5fb23a', '#2f6f2a'], treeSize: 13, treeDensity: 0.7 },
    ],
    landmarks: [],
  },
  {
    id: 'canyon',
    city: 'Red Canyon',
    weather: 'none',
    sheen: '255,220,170,0.08',
    gantry: '#ffd23f',
    sky: ['#2d74cf', '#8fb8e6', '#ffd9a8'],
    fog: '#ebbf92',
    fogRgb: '235,191,146',
    groundA: '#d9a064',
    groundB: '#cc9358',
    roadA: '#4b4a50',
    roadB: '#525157',
    rumbleA: '#d63a2f',
    rumbleB: '#f4f1ea',
    lane: '#ffd23f',
    stars: 0,
    aurora: false,
    clouds: true,
    daylight: true,
    sun: { x: 0.26, y: 0.62, r: 46, core: '#fff6d0', glow: 'rgba(255,190,110,' },
    layers: [
      { par: 0.08, kind: 'mesa', seed: 71, color: '#c27a52', amp: 150, count: 6, strata: 'rgba(255,225,190,0.16)' },
      { par: 0.2, kind: 'mesa', seed: 72, color: '#a85d3f', amp: 190, count: 5, strata: 'rgba(255,205,160,0.15)' },
      { par: 0.5, kind: 'ridge', seed: 73, color: '#8d4a33', amp: 60, base: 4, freq: [3, 7, 15] },
    ],
    landmarks: [],
  },
  {
    id: 'autumn',
    city: 'Autumn Valley',
    weather: 'leaves',
    sheen: '255,226,180,0.08',
    gantry: '#f5c26b',
    sky: ['#5b8fd0', '#e7bfa0', '#ffe2b8'],
    fog: '#e9cba6',
    fogRgb: '233,203,166',
    groundA: '#8f7a3a',
    groundB: '#836f33',
    roadA: '#403f45',
    roadB: '#47464c',
    rumbleA: '#d96a2b',
    rumbleB: '#f4f1e8',
    lane: '#f1e6b8',
    stars: 0,
    aurora: false,
    clouds: true,
    daylight: true,
    sun: { x: 0.2, y: 0.82, r: 44, core: '#fff0c8', glow: 'rgba(255,170,90,' },
    layers: [
      { par: 0.07, kind: 'hills', seed: 81, color: '#9a8bb0', amp: 160, base: 40, freq: [1, 3, 6] },
      { par: 0.2, kind: 'hills', seed: 82, color: '#a0693a', amp: 120, base: 20, freq: [2, 4, 9], treeColors: ['#d9662a', '#e8a23a', '#b8441f', '#c98a2a'], treeSize: 8, treeDensity: 1.4 },
      { par: 0.5, kind: 'hills', seed: 83, color: '#7a5a2a', amp: 70, base: 4, freq: [2, 5, 8], treeColors: ['#e0672a', '#f0b13a', '#c24a1f', '#d99a2a'], treeSize: 14, treeDensity: 0.8 },
    ],
    landmarks: [],
  },
  {
    id: 'tropic',
    city: 'Tropic Isle',
    weather: 'none',
    sheen: '255,255,255,0.1',
    gantry: '#ffffff',
    sky: ['#1b86de', '#68c4f0', '#dcf4ff'],
    fog: '#bfe6f0',
    fogRgb: '191,230,240',
    groundA: '#e8d49a',
    groundB: '#ddc88c',
    groundLeft: ['#14b4c4', '#10a6b6'],
    roadA: '#3c3f46',
    roadB: '#43464d',
    rumbleA: '#ff7a3d',
    rumbleB: '#f6f6f6',
    lane: '#ffffff',
    stars: 0,
    aurora: false,
    clouds: true,
    daylight: true,
    sun: { x: 0.55, y: 0.32, r: 36, core: '#ffffff', glow: 'rgba(255,255,220,' },
    layers: [
      { par: 0.07, kind: 'peaks', seed: 91, color: '#3a8a60', amp: 190, count: 5 },
      { par: 0.2, kind: 'hills', seed: 92, color: '#2f8f4c', amp: 110, base: 14, freq: [2, 4, 9], treeColors: ['#1f7a3a', '#2f9a48', '#3aa85a'], treeSize: 8, treeDensity: 1.1 },
      { par: 0.5, kind: 'hills', seed: 93, color: '#3da655', amp: 50, base: 2, freq: [3, 5, 8], treeColors: ['#2f9a48', '#58b865', '#e8c44a'], treeSize: 12, treeDensity: 0.6 },
    ],
    landmarks: [],
  },
  {
    id: 'harbor',
    city: 'Seaport',
    weather: 'none',
    sheen: '255,255,255,0.1',
    gantry: '#ffd23f',
    sky: ['#2f80d8', '#7fbdf0', '#e3f3ff'],
    fog: '#bcd8f0',
    fogRgb: '188,216,240',
    groundA: '#a6adb5',
    groundB: '#9aa2ab',
    groundLeft: ['#2f8fd0', '#2784c4'],
    roadA: '#3b3f48',
    roadB: '#42464f',
    rumbleA: '#d63a2f',
    rumbleB: '#f6f6f6',
    lane: '#ffffff',
    stars: 0,
    aurora: false,
    lanes: 4,
    clouds: true,
    daylight: true,
    sun: { x: 0.72, y: 0.5, r: 38, core: '#ffffff', glow: 'rgba(255,255,225,' },
    layers: [
      {
        par: 0.08, kind: 'buildings', seed: 51, color: '#9fbad6', minW: 20, maxW: 44, minH: 40, maxH: 120, gap: 3,
        bodies: ['#a9c3de', '#9fbad6', '#b4cbe3'], windows: ['#eaf4ff'], density: 0.14, roof: 'flat',
      },
      {
        par: 0.22, kind: 'buildings', seed: 52, color: '#6f7d8e', minW: 34, maxW: 74, minH: 24, maxH: 78, gap: 2,
        bodies: ['#d9534f', '#2f6fb5', '#e8a33a', '#3aa56b', '#8a5cc2', '#e6e8ea'], roof: 'flat',
      },
      {
        par: 0.5, kind: 'buildings', seed: 53, color: '#5d6672', minW: 40, maxW: 90, minH: 18, maxH: 50, gap: 6,
        bodies: ['#c4cbd4', '#e2e6ea', '#d9534f', '#2f6fb5', '#e8a33a'], roof: 'flat',
      },
    ],
    landmarks: [
      { kind: 'cranes', x: 520, layer: 1, scale: 1 },
      { kind: 'cranes', x: 1400, layer: 1, scale: 0.8 },
    ],
  },
  {
    id: 'reykjavik',
    weather: 'snow',
    sheen: '200,230,255,0.07',
    gantry: '#c6ff3d',
    city: 'Reykjavik',
    sky: ['#050a1c', '#0d2a4a', '#2a5f86'],
    fog: '#16365a',
    fogRgb: '22,54,90',
    groundA: '#d7e6f5',
    groundB: '#c4d8ee',
    roadA: '#1d2536',
    roadB: '#222c40',
    rumbleA: '#ff7a3d',
    rumbleB: '#f4f8ff',
    lane: '#c6ff3d',
    stars: 70,
    aurora: true,
    layers: [
      { par: 0.12, kind: 'ridge', seed: 1, color: '#1a3b5e', amp: 150, base: 60, freq: [2, 5, 11] },
      { par: 0.25, kind: 'ridge', seed: 2, color: '#122c49', amp: 100, base: 30, freq: [4, 9, 19] },
      {
        par: 0.5, kind: 'buildings', seed: 3, color: '#0b1e34', minW: 30, maxW: 60, minH: 22, maxH: 44, gap: 14,
        bodies: ['#e8554e', '#f2f4f8', '#3b6ea5', '#f0c04a', '#6d8f7a'], windows: ['#ffd98a'], density: 0.5, roof: 'pitched', roofColor: '#1c2a40',
      },
    ],
    landmarks: [{ kind: 'church', x: 760, layer: 1, scale: 1 }],
  },
  {
    id: 'tokyo',
    weather: 'rain',
    sheen: '255,120,220,0.18',
    gantry: '#ff3d9a',
    city: 'Tokyo',
    sky: ['#0b0620', '#2a0f4d', '#a02f95'],
    fog: '#3a1456',
    fogRgb: '58,20,86',
    groundA: '#2a1f48',
    groundB: '#231a3d',
    roadA: '#15121f',
    roadB: '#1b1828',
    rumbleA: '#ff3d9a',
    rumbleB: '#3de6ff',
    lane: '#f4f1ff',
    stars: 30,
    aurora: false,
    layers: [
      {
        par: 0.1, kind: 'buildings', seed: 11, color: '#2b1550', minW: 30, maxW: 70, minH: 70, maxH: 150, gap: 4,
        bodies: ['#2b1550', '#331a5c'], windows: ['#9d6bff', '#ff7ad9'], density: 0.18, roof: 'flat',
      },
      {
        par: 0.24, kind: 'buildings', seed: 12, color: '#1c0f3a', minW: 34, maxW: 80, minH: 90, maxH: 210, gap: 3,
        bodies: ['#1c0f3a', '#22134a', '#180c33'], windows: ['#ffe14d', '#3de6ff', '#ff5fb7'], density: 0.34, roof: 'flat', neon: ['#ff3d9a', '#3de6ff', '#ffe14d'],
      },
      {
        par: 0.5, kind: 'buildings', seed: 13, color: '#0e0720', minW: 40, maxW: 96, minH: 60, maxH: 190, gap: 6,
        bodies: ['#0e0720', '#130a2b'], windows: ['#ffe14d', '#3de6ff', '#ff5fb7', '#ffffff'], density: 0.45, roof: 'flat', neon: ['#ff3d9a', '#3de6ff', '#b6ff3d'],
      },
    ],
    landmarks: [
      { kind: 'fuji', x: 1380, layer: 0, scale: 1 },
      { kind: 'tokyoTower', x: 700, layer: 1, scale: 1 },
    ],
  },
  {
    id: 'dubai',
    weather: 'none',
    sheen: '255,220,150,0.08',
    gantry: '#ffd27a',
    city: 'Dubai',
    sky: ['#2b1b4a', '#d9633a', '#ffc468'],
    fog: '#e8a25c',
    fogRgb: '232,162,92',
    groundA: '#ecd194',
    groundB: '#dfc080',
    roadA: '#34343c',
    roadB: '#3c3c46',
    rumbleA: '#d63a2f',
    rumbleB: '#f7f3ea',
    lane: '#f7f3ea',
    stars: 0,
    aurora: false,
    sun: { x: 0.62, y: 0.86, r: 78, core: '#fff3c4', glow: 'rgba(255,170,80,' },
    layers: [
      {
        par: 0.1, kind: 'buildings', seed: 21, color: '#8a4a5e', minW: 24, maxW: 56, minH: 60, maxH: 150, gap: 6,
        bodies: ['#9a5566', '#8a4a5e'], windows: ['#ffd98a'], density: 0.15, roof: 'flat',
      },
      {
        par: 0.24, kind: 'buildings', seed: 22, color: '#4b2d5a', minW: 26, maxW: 60, minH: 80, maxH: 200, gap: 8,
        bodies: ['#5a3466', '#4b2d5a', '#3f2552'], windows: ['#ffd98a', '#fff2c9'], density: 0.3, roof: 'flat',
      },
      {
        par: 0.45, kind: 'ridge', seed: 23, color: '#c99a58', amp: 36, base: 6, freq: [3, 7, 13],
      },
    ],
    landmarks: [
      { kind: 'burj', x: 640, layer: 1, scale: 1 },
      { kind: 'sail', x: 1320, layer: 0, scale: 1 },
    ],
  },
  {
    id: 'paris',
    weather: 'none',
    sheen: '255,200,170,0.1',
    gantry: '#f6e7b4',
    city: 'Paris',
    sky: ['#161a45', '#7a4f8f', '#f4a98c'],
    fog: '#a2749a',
    fogRgb: '162,116,154',
    groundA: '#3f7050',
    groundB: '#38644a',
    roadA: '#3a3d4a',
    roadB: '#424554',
    rumbleA: '#f4f1e8',
    rumbleB: '#2f4a8f',
    lane: '#f6e7b4',
    stars: 40,
    aurora: false,
    layers: [
      {
        par: 0.1, kind: 'buildings', seed: 31, color: '#a58a9c', minW: 30, maxW: 70, minH: 30, maxH: 60, gap: 0,
        bodies: ['#b6a0ac', '#a58a9c'], windows: ['#ffd27a'], density: 0.15, roof: 'mansard', roofColor: '#6a6a85',
      },
      {
        par: 0.25, kind: 'buildings', seed: 32, color: '#8d7488', minW: 40, maxW: 86, minH: 44, maxH: 80, gap: 0,
        bodies: ['#c7b09d', '#bba08f', '#d0baa6'], windows: ['#ffd27a', '#fff0c4'], density: 0.3, roof: 'mansard', roofColor: '#4e5470',
      },
      {
        par: 0.5, kind: 'buildings', seed: 33, color: '#6a5470', minW: 50, maxW: 100, minH: 56, maxH: 96, gap: 0,
        bodies: ['#d9c3a6', '#cdb59a', '#e0cdb4'], windows: ['#ffcf70', '#ffe9a8'], density: 0.42, roof: 'mansard', roofColor: '#3c4260',
      },
    ],
    landmarks: [{ kind: 'eiffel', x: 700, layer: 1, scale: 1 }],
  },
  {
    id: 'newyork',
    weather: 'none',
    sheen: '255,255,255,0.05',
    gantry: '#f5c518',
    city: 'New York',
    sky: ['#5f98d1', '#b5d3ee', '#ffd9b5'],
    fog: '#c3cfdf',
    fogRgb: '195,207,223',
    groundA: '#9fa8b6',
    groundB: '#949dac',
    roadA: '#2c3038',
    roadB: '#33373f',
    rumbleA: '#f5c518',
    rumbleB: '#1b1b1f',
    lane: '#f5c518',
    stars: 0,
    aurora: false,
    sun: { x: 0.28, y: 0.9, r: 60, core: '#fffbe8', glow: 'rgba(255,225,170,' },
    layers: [
      {
        par: 0.1, kind: 'buildings', seed: 41, color: '#a9bad0', minW: 22, maxW: 50, minH: 80, maxH: 190, gap: 3,
        bodies: ['#b3c3d8', '#a9bad0'], windows: ['#e6f2ff'], density: 0.2, roof: 'flat',
      },
      {
        par: 0.25, kind: 'buildings', seed: 42, color: '#8398b3', minW: 28, maxW: 64, minH: 100, maxH: 240, gap: 3,
        bodies: ['#8398b3', '#7a8fab', '#91a4bd'], windows: ['#dff0ff', '#b6d4f0'], density: 0.35, roof: 'flat',
      },
      {
        par: 0.5, kind: 'buildings', seed: 43, color: '#5d6f88', minW: 36, maxW: 84, minH: 80, maxH: 220, gap: 4,
        bodies: ['#5d6f88', '#566882', '#6a7c95', '#8b6a5a'], windows: ['#dff0ff', '#ffe9b0'], density: 0.45, roof: 'flat',
      },
    ],
    landmarks: [{ kind: 'empire', x: 680, layer: 1, scale: 1 }],
  },
]

// Race order: bright and dark cities alternate so no two races feel the same.
const ORDER: ThemeId[] = ['harbor', 'alps', 'tokyo', 'canyon', 'tropic', 'reykjavik', 'autumn', 'paris', 'dubai', 'newyork']
export const THEMES: Theme[] = ORDER.map((id) => ALL_THEMES.find((t) => t.id === id) as Theme)

const PERIOD = 1920
const LAYER_H = 380

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = PERIOD
  c.height = LAYER_H
  return c
}

function paintBuildings(ctx: CanvasRenderingContext2D, o: SkylineOpts) {
  const r = rng(o.seed)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const bodies = o.bodies ?? [o.color]
  let x = -20
  while (x < PERIOD) {
    const w = (o.minW ?? 30) + r() * ((o.maxW ?? 60) - (o.minW ?? 30))
    const h = (o.minH ?? 40) + r() * ((o.maxH ?? 100) - (o.minH ?? 40))
    const body = pick(bodies)
    const neonColor = o.neon && r() < 0.35 ? pick(o.neon) : null
    const drawAt = (bx: number) => {
      const top = LAYER_H - h
      ctx.fillStyle = body
      ctx.fillRect(bx, top, w, h)
      if (o.roof === 'pitched') {
        ctx.fillStyle = o.roofColor ?? '#222'
        ctx.beginPath()
        ctx.moveTo(bx - 3, top)
        ctx.lineTo(bx + w / 2, top - w * 0.38)
        ctx.lineTo(bx + w + 3, top)
        ctx.closePath()
        ctx.fill()
      } else if (o.roof === 'mansard') {
        ctx.fillStyle = o.roofColor ?? '#445'
        ctx.beginPath()
        ctx.moveTo(bx - 2, top)
        ctx.lineTo(bx + 5, top - 12)
        ctx.lineTo(bx + w - 5, top - 12)
        ctx.lineTo(bx + w + 2, top)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = 'rgba(0,0,0,0.25)'
        for (let cx = bx + 9; cx < bx + w - 8; cx += 14) ctx.fillRect(cx, top - 9, 4, 6)
      } else if (r() < 0.25) {
        ctx.fillStyle = body
        ctx.fillRect(bx + w / 2 - 1, top - 14 - r() * 20, 2, 30)
      }
      if (o.windows && o.density) {
        const wr = rng(Math.floor(bx * 7) + o.seed)
        for (let wy = top + 8; wy < LAYER_H - 6; wy += 11) {
          for (let wx = bx + 5; wx < bx + w - 6; wx += 9) {
            if (wr() < o.density) {
              ctx.fillStyle = o.windows[Math.floor(wr() * o.windows.length)]
              ctx.fillRect(wx, wy, 4, 6)
            }
          }
        }
      }
      if (neonColor) {
        ctx.save()
        ctx.shadowColor = neonColor
        ctx.shadowBlur = 14
        ctx.fillStyle = neonColor
        ctx.fillRect(bx + w - 9, top + 12, 4, Math.min(70, h * 0.5))
        ctx.fillRect(bx + 4, top + h * 0.45, w * 0.5, 3)
        ctx.restore()
      }
    }
    drawAt(x)
    if (x + w > PERIOD) drawAt(x - PERIOD)
    x += w + (o.gap ?? 4) + r() * 4
  }
  ctx.fillStyle = o.color
  ctx.fillRect(0, LAYER_H - 6, PERIOD, 6)
}

function paintRidge(ctx: CanvasRenderingContext2D, o: SkylineOpts) {
  const [a, b, c] = o.freq ?? [2, 5, 11]
  const k = (Math.PI * 2) / PERIOD
  ctx.fillStyle = o.color
  ctx.beginPath()
  ctx.moveTo(0, LAYER_H)
  for (let x = 0; x <= PERIOD; x += 6) {
    const y =
      LAYER_H -
      (o.base ?? 0) -
      (o.amp ?? 80) * (0.55 * Math.abs(Math.sin(a * k * x)) + 0.3 * Math.abs(Math.sin(b * k * x + 1.2)) + 0.15 * Math.sin(c * k * x))
    ctx.lineTo(x, y)
  }
  ctx.lineTo(PERIOD, LAYER_H)
  ctx.closePath()
  ctx.fill()
}

function paintLandmark(ctx: CanvasRenderingContext2D, kind: Landmark, x: number, s: number) {
  const B = LAYER_H
  ctx.save()
  ctx.translate(x, B)
  ctx.scale(s, s)
  switch (kind) {
    case 'cranes': {
      // Quayside gantry crane: legs, a long boom, and a hanging container.
      ctx.fillStyle = '#e8a91a'
      ctx.fillRect(-46, -170, 8, 170)
      ctx.fillRect(34, -170, 8, 170)
      ctx.fillRect(-52, -176, 100, 10)
      ctx.fillRect(-120, -196, 220, 8)
      ctx.fillRect(-124, -212, 6, 24)
      ctx.strokeStyle = '#c98a10'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        ctx.moveTo(-46 + i * 17, -170)
        ctx.lineTo(-37 + i * 17, -128)
      }
      ctx.stroke()
      ctx.strokeStyle = '#3b4252'
      ctx.beginPath()
      ctx.moveTo(-70, -188)
      ctx.lineTo(-70, -130)
      ctx.stroke()
      ctx.fillStyle = '#d9534f'
      ctx.fillRect(-84, -130, 28, 14)
      break
    }
    case 'church': {
      ctx.fillStyle = '#0f2540'
      ctx.beginPath()
      ctx.moveTo(-60, 0)
      ctx.lineTo(-60, -70)
      ctx.lineTo(-44, -90)
      ctx.lineTo(-30, -70)
      ctx.lineTo(-30, -110)
      ctx.lineTo(-18, -130)
      ctx.lineTo(-18, -190)
      ctx.lineTo(0, -240)
      ctx.lineTo(18, -190)
      ctx.lineTo(18, -130)
      ctx.lineTo(30, -110)
      ctx.lineTo(30, -70)
      ctx.lineTo(44, -90)
      ctx.lineTo(60, -70)
      ctx.lineTo(60, 0)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(255,217,138,0.9)'
      ctx.fillRect(-3, -170, 6, 14)
      break
    }
    case 'fuji': {
      const g = ctx.createLinearGradient(0, -170, 0, 0)
      g.addColorStop(0, '#6a4a9c')
      g.addColorStop(1, '#2a1550')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-300, 0)
      ctx.lineTo(-40, -165)
      ctx.lineTo(40, -165)
      ctx.lineTo(300, 0)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#efe4ff'
      ctx.beginPath()
      ctx.moveTo(-60, -150)
      ctx.lineTo(-40, -165)
      ctx.lineTo(40, -165)
      ctx.lineTo(62, -148)
      ctx.lineTo(30, -138)
      ctx.lineTo(10, -150)
      ctx.lineTo(-12, -134)
      ctx.lineTo(-34, -148)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'tokyoTower': {
      ctx.fillStyle = '#e8412c'
      ctx.beginPath()
      ctx.moveTo(-42, 0)
      ctx.lineTo(-5, -230)
      ctx.lineTo(5, -230)
      ctx.lineTo(42, 0)
      ctx.lineTo(28, 0)
      ctx.lineTo(0, -170)
      ctx.lineTo(-28, 0)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#f4f1ff'
      for (const y of [-60, -120, -170]) ctx.fillRect(-26 + (-y - 60) * 0.12, y, 52 - (-y - 60) * 0.24, 6)
      ctx.fillStyle = '#e8412c'
      ctx.fillRect(-20, -150, 40, 12)
      ctx.fillRect(-1.5, -270, 3, 44)
      ctx.save()
      ctx.shadowColor = '#ff7a3d'
      ctx.shadowBlur = 16
      ctx.fillStyle = '#ffb36b'
      ctx.fillRect(-2, -272, 4, 6)
      ctx.restore()
      break
    }
    case 'burj': {
      const g = ctx.createLinearGradient(-20, 0, 20, 0)
      g.addColorStop(0, '#6a3a62')
      g.addColorStop(0.5, '#d49a7a')
      g.addColorStop(1, '#6a3a62')
      ctx.fillStyle = g
      const tiers: Array<[number, number]> = [[34, 90], [28, 70], [22, 60], [16, 50], [11, 40], [6, 30]]
      let y = 0
      for (const [w, h] of tiers) {
        ctx.fillRect(-w / 2, y - h, w, h)
        y -= h - 6
      }
      ctx.fillRect(-1.5, y - 40, 3, 46)
      break
    }
    case 'sail': {
      ctx.fillStyle = '#f3e8ef'
      ctx.beginPath()
      ctx.moveTo(-26, 0)
      ctx.quadraticCurveTo(-34, -110, -4, -190)
      ctx.quadraticCurveTo(40, -120, 30, 0)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(214,58,47,0.5)'
      ctx.fillRect(-20, -80, 46, 8)
      break
    }
    case 'eiffel': {
      ctx.fillStyle = '#2b1f3d'
      ctx.beginPath()
      ctx.moveTo(-70, 0)
      ctx.quadraticCurveTo(-34, -70, -18, -110)
      ctx.lineTo(-10, -190)
      ctx.lineTo(-3, -250)
      ctx.lineTo(0, -280)
      ctx.lineTo(3, -250)
      ctx.lineTo(10, -190)
      ctx.lineTo(18, -110)
      ctx.quadraticCurveTo(34, -70, 70, 0)
      ctx.lineTo(54, 0)
      ctx.quadraticCurveTo(26, -52, 0, -62)
      ctx.quadraticCurveTo(-26, -52, -54, 0)
      ctx.closePath()
      ctx.fill()
      ctx.fillRect(-40, -92, 80, 7)
      ctx.fillRect(-20, -170, 40, 6)
      ctx.fillStyle = '#ffd98a'
      for (let i = 0; i < 14; i++) ctx.fillRect(-26 + (i % 7) * 8, -90 - Math.floor(i / 7) * 80, 2, 2)
      break
    }
    case 'empire': {
      ctx.fillStyle = '#4c5d78'
      ctx.fillRect(-36, -120, 72, 120)
      ctx.fillRect(-28, -170, 56, 50)
      ctx.fillRect(-20, -210, 40, 40)
      ctx.fillRect(-12, -240, 24, 30)
      ctx.fillRect(-6, -258, 12, 18)
      ctx.fillRect(-1.5, -300, 3, 42)
      ctx.fillStyle = '#ffe9b0'
      for (let y = -110; y < -10; y += 12) for (let xx = -30; xx < 30; xx += 10) if ((xx + y) % 3 === 0) ctx.fillRect(xx, y, 3, 5)
      break
    }
  }
  ctx.restore()
}

export interface BuiltLayer {
  canvas: HTMLCanvasElement
  par: number
}

const cache = new Map<ThemeId, BuiltLayer[]>()

export function getLayers(theme: Theme): BuiltLayer[] {
  const hit = cache.get(theme.id)
  if (hit) return hit
  const built: BuiltLayer[] = []
  theme.layers.forEach((o, i) => {
    const canvas = makeCanvas()
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    if (o.kind === 'ridge') paintRidge(ctx, o)
    else if (o.kind === 'peaks') paintPeaks(ctx, o)
    else if (o.kind === 'hills') paintHills(ctx, o)
    else if (o.kind === 'mesa') paintMesas(ctx, o)
    else paintBuildings(ctx, o)
    for (const lm of theme.landmarks) if (lm.layer === i) paintLandmark(ctx, lm.kind, lm.x, lm.scale)
    built.push({ canvas, par: o.par })
  })
  cache.set(theme.id, built)
  return built
}

let cloudCanvas: HTMLCanvasElement | null = null

function getClouds() {
  if (cloudCanvas || typeof document === 'undefined') return cloudCanvas
  const c = document.createElement('canvas')
  c.width = PERIOD
  c.height = 220
  const g = c.getContext('2d')
  if (!g) return null
  const r = rng(77)
  for (let i = 0; i < 9; i++) {
    const cx = (i + 0.3 + r() * 0.4) * (PERIOD / 9)
    const cy = 50 + r() * 110
    const scale = 0.7 + r() * 0.9
    for (const dx of [0, -PERIOD]) {
      g.save()
      g.translate(cx + dx, cy)
      g.scale(scale, scale)
      g.fillStyle = 'rgba(255,255,255,0.92)'
      for (const [ox, oy, rad] of [[0, 0, 34], [38, 8, 26], [-40, 10, 28], [74, 16, 20], [-72, 18, 20], [8, 16, 30]]) {
        g.beginPath()
        g.arc(ox, oy, rad, 0, Math.PI * 2)
        g.fill()
      }
      g.fillStyle = 'rgba(190,210,235,0.5)'
      g.fillRect(-90, 28, 190, 10)
      g.restore()
    }
  }
  cloudCanvas = c
  return c
}

let auroraCanvas: HTMLCanvasElement | null = null
let auroraAt = -1

// Aurora ribbons are costly, so they render at half resolution about ten times a second.
function drawAurora(ctx: CanvasRenderingContext2D, w: number, horizon: number, offset: number, t: number) {
  if (typeof document === 'undefined') return
  if (!auroraCanvas) {
    auroraCanvas = document.createElement('canvas')
    auroraCanvas.width = Math.ceil(w / 2)
    auroraCanvas.height = Math.ceil(horizon / 2)
  }
  if (t - auroraAt > 0.1 || t < auroraAt) {
    auroraAt = t
    const a = auroraCanvas.getContext('2d')
    if (a) {
      a.setTransform(0.5, 0, 0, 0.5, 0, 0)
      a.clearRect(0, 0, w, horizon)
      a.globalCompositeOperation = 'lighter'
      const bands: Array<[string, number, number]> = [
        ['rgba(70,255,170,', 0.1, 0.0],
        ['rgba(120,140,255,', 0.075, 1.7],
        ['rgba(255,90,200,', 0.045, 3.1],
      ]
      for (const [rgb, alpha, ph] of bands) {
        for (let x = 0; x <= w; x += 12) {
          const u = (x + offset * 0.05) / w
          const top = horizon * (0.16 + 0.1 * Math.sin(u * 6 + t * 0.5 + ph) + 0.05 * Math.sin(u * 15 - t * 0.9 + ph))
          const len = horizon * (0.34 + 0.12 * Math.sin(u * 4 + t * 0.3 + ph))
          const gr = a.createLinearGradient(0, top, 0, top + len)
          gr.addColorStop(0, rgb + '0)')
          gr.addColorStop(0.3, rgb + alpha * 2.2 + ')')
          gr.addColorStop(1, rgb + '0)')
          a.fillStyle = gr
          a.fillRect(x, top, 13, len)
        }
      }
    }
  }
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.drawImage(auroraCanvas, 0, 0, w, horizon)
  ctx.restore()
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, theme: Theme, w: number, h: number, horizon: number, offset: number, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon)
  g.addColorStop(0, theme.sky[0])
  g.addColorStop(0.55, theme.sky[1])
  g.addColorStop(1, theme.sky[2])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  if (theme.stars > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    for (let i = 0; i < theme.stars; i++) {
      const x = (((i * 977 + offset * 0.02) % w) + w) % w
      const y = ((i * 613) % Math.max(1, horizon * 0.6)) + 4
      ctx.globalAlpha = 0.25 + (0.5 + 0.5 * Math.sin(t * 2 + i)) * 0.6
      ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1)
    }
    ctx.globalAlpha = 1
  }

  if (theme.sun) {
    const sx = theme.sun.x * w - ((offset * 0.03) % 40)
    const sy = theme.sun.y * horizon
    const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, theme.sun.r * 3.4)
    glow.addColorStop(0, theme.sun.glow + '0.85)')
    glow.addColorStop(1, theme.sun.glow + '0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, horizon + 4)
    ctx.fillStyle = theme.sun.core
    ctx.beginPath()
    ctx.arc(sx, sy, theme.sun.r, 0, Math.PI * 2)
    ctx.fill()
  }

  if (theme.clouds) {
    const clouds = getClouds()
    if (clouds) {
      const x0 = -((((offset * 0.04 + t * 6) % PERIOD) + PERIOD) % PERIOD)
      ctx.drawImage(clouds, x0, 18)
      ctx.drawImage(clouds, x0 + PERIOD, 18)
    }
  }

  if (theme.aurora) drawAurora(ctx, w, horizon, offset, t)

  for (const layer of getLayers(theme)) {
    const shift = (((offset * layer.par) % PERIOD) + PERIOD) % PERIOD
    const x0 = -shift
    const y = horizon + 2 - LAYER_H
    ctx.drawImage(layer.canvas, x0, y)
    ctx.drawImage(layer.canvas, x0 + PERIOD, y)
  }

  // Haze where the skyline meets the road.
  const haze = ctx.createLinearGradient(0, horizon - 60, 0, horizon + 4)
  haze.addColorStop(0, `rgba(${theme.fogRgb},0)`)
  haze.addColorStop(1, `rgba(${theme.fogRgb},0.7)`)
  ctx.fillStyle = haze
  ctx.fillRect(0, horizon - 60, w, 64)
}
