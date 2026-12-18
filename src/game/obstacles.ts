// Road blockages, a different object for every city. Origin is bottom centre,
// s = pixels per world unit. Each drawer returns the pixel height of the object so the
// warning beacon can sit on top of it.
import type { ThemeId } from './themes'

type Ctx = CanvasRenderingContext2D

const W = 640
const H = 470

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2)
  ctx.fill()
}

function iceBlock(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y - h, x, y)
  g.addColorStop(0, '#e6fbff')
  g.addColorStop(1, '#5fb6e8')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y)
  ctx.lineTo(x - w * 0.46, y - h * 0.72)
  ctx.lineTo(x - w * 0.2, y - h)
  ctx.lineTo(x + w * 0.28, y - h * 0.92)
  ctx.lineTo(x + w / 2, y - h * 0.6)
  ctx.lineTo(x + w / 2, y)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(30,90,150,0.35)'
  ctx.beginPath()
  ctx.moveTo(x + w * 0.1, y - h * 0.95)
  ctx.lineTo(x + w / 2, y - h * 0.6)
  ctx.lineTo(x + w / 2, y)
  ctx.lineTo(x + w * 0.1, y)
  ctx.closePath()
  ctx.fill()
}

// Shipping container left on the road.
function container(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const bh = h * 0.86
  ctx.fillStyle = '#d9482b'
  ctx.fillRect(x - w / 2, y - bh, w, bh)
  ctx.fillStyle = 'rgba(0,0,0,0.2)'
  for (let i = 1; i < 9; i++) ctx.fillRect(x - w / 2 + (i * w) / 9, y - bh, Math.max(1, w / 40), bh)
  ctx.fillStyle = '#f4f1ea'
  ctx.fillRect(x - w / 2, y - bh, w, bh * 0.09)
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.fillRect(x - w / 2, y - bh * 0.1, w, bh * 0.1)
  ctx.fillStyle = '#2a2d36'
  ctx.fillRect(x - w * 0.04, y - bh * 0.85, w * 0.08, bh * 0.7)
  return bh
}

// Stacked race tyres, as lined up on a real circuit.
function tyreWall(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const rows = 3
  const th = h / rows
  for (let r = 0; r < rows; r++) {
    const n = 4 - r
    const rw = w / 4.2
    const start = x - ((n - 1) * rw) / 2
    for (let c = 0; c < n; c++) {
      const cx = start + c * rw
      const cy = y - th * (r + 0.5)
      ell(ctx, cx, cy, rw * 0.52, th * 0.52, '#14161b')
      if ((r + c) % 2 === 0) ell(ctx, cx, cy, rw * 0.36, th * 0.3, '#e8e8ea')
      ell(ctx, cx, cy, rw * 0.22, th * 0.18, '#14161b')
    }
  }
  return h
}

// Road-works barricade with a flashing lamp.
function roadWorks(ctx: Ctx, x: number, y: number, w: number, h: number, t: number) {
  ctx.fillStyle = '#2b2f3a'
  ctx.fillRect(x - w * 0.42, y - h * 0.5, w * 0.06, h * 0.5)
  ctx.fillRect(x + w * 0.36, y - h * 0.5, w * 0.06, h * 0.5)
  const bh = h * 0.3
  const by = y - h * 0.82
  ctx.fillStyle = '#f4f1ea'
  ctx.fillRect(x - w / 2, by, w, bh)
  ctx.fillStyle = '#ff3d9a'
  const stripes = 8
  for (let i = 0; i < stripes; i += 2) ctx.fillRect(x - w / 2 + (i * w) / stripes, by, w / stripes, bh)
  const on = Math.floor(t * 4) % 2 === 0
  ctx.fillStyle = on ? '#ffd23f' : '#6b5a1c'
  ctx.fillRect(x - w * 0.46, by - h * 0.1, w * 0.1, h * 0.1)
  ctx.fillRect(x + w * 0.36, by - h * 0.1, w * 0.1, h * 0.1)
  return h * 0.92
}

// Rockfall.
function rocks(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const blob = (cx: number, base: number, bw: number, bh: number, c1: string, c2: string) => {
    ctx.fillStyle = c1
    ctx.beginPath()
    ctx.moveTo(cx - bw / 2, base)
    ctx.lineTo(cx - bw * 0.42, base - bh * 0.7)
    ctx.lineTo(cx - bw * 0.1, base - bh)
    ctx.lineTo(cx + bw * 0.3, base - bh * 0.86)
    ctx.lineTo(cx + bw / 2, base - bh * 0.3)
    ctx.lineTo(cx + bw * 0.45, base)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = c2
    ctx.beginPath()
    ctx.moveTo(cx + bw * 0.05, base - bh * 0.96)
    ctx.lineTo(cx + bw / 2, base - bh * 0.3)
    ctx.lineTo(cx + bw * 0.45, base)
    ctx.lineTo(cx + bw * 0.05, base)
    ctx.closePath()
    ctx.fill()
  }
  blob(x - w * 0.22, y, w * 0.62, h * 0.8, '#b0603f', 'rgba(60,20,10,0.35)')
  blob(x + w * 0.24, y, w * 0.56, h * 0.64, '#9b4f33', 'rgba(60,20,10,0.35)')
  blob(x, y - h * 0.12, w * 0.5, h * 0.9, '#c26e47', 'rgba(60,20,10,0.35)')
  return h * 0.98
}

// Round hay bales.
function hayBales(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const bale = (cx: number, cy: number, r: number) => {
    ell(ctx, cx, cy, r, r, '#d6a93c')
    ell(ctx, cx, cy, r * 0.72, r * 0.72, '#e6bf55')
    ell(ctx, cx, cy, r * 0.44, r * 0.44, '#d6a93c')
    ell(ctx, cx, cy, r * 0.16, r * 0.16, '#b98a24')
  }
  const r = h * 0.3
  bale(x - w * 0.24, y - r, r)
  bale(x + w * 0.24, y - r, r)
  bale(x, y - r * 2.6, r)
  return r * 3.6
}

// Steel crowd-control barrier.
function crowdBarrier(ctx: Ctx, x: number, y: number, w: number, h: number, s: number) {
  const lw = Math.max(1.2, 22 * s)
  ctx.strokeStyle = '#cfd6e0'
  ctx.lineWidth = lw
  ctx.strokeRect(x - w / 2, y - h * 0.85, w, h * 0.5)
  const bars = 8
  for (let i = 1; i < bars; i++) {
    ctx.beginPath()
    ctx.moveTo(x - w / 2 + (i * w) / bars, y - h * 0.85)
    ctx.lineTo(x - w / 2 + (i * w) / bars, y - h * 0.35)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y - h * 0.35)
  ctx.lineTo(x - w / 2, y)
  ctx.moveTo(x + w / 2, y - h * 0.35)
  ctx.lineTo(x + w / 2, y)
  ctx.stroke()
  ctx.fillStyle = '#2f4a8f'
  ctx.fillRect(x - w / 2, y - h * 0.62, w, h * 0.1)
  return h * 0.88
}

// Wooden crates with a palm frond on top.
function crates(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const crate = (cx: number, by: number, cw: number, ch: number) => {
    ctx.fillStyle = '#b9803d'
    ctx.fillRect(cx - cw / 2, by - ch, cw, ch)
    ctx.fillStyle = 'rgba(60,35,10,0.45)'
    ctx.fillRect(cx - cw / 2, by - ch * 0.5, cw, Math.max(1, ch * 0.06))
    ctx.fillRect(cx - cw / 2, by - ch, Math.max(1, cw * 0.08), ch)
    ctx.fillRect(cx + cw / 2 - Math.max(1, cw * 0.08), by - ch, Math.max(1, cw * 0.08), ch)
  }
  const cw = w * 0.46
  const ch = h * 0.46
  crate(x - w * 0.24, y, cw, ch)
  crate(x + w * 0.24, y, cw, ch)
  crate(x, y - ch, cw, ch)
  ctx.fillStyle = '#2f9a4a'
  for (const d of [-1, 0, 1]) {
    ctx.beginPath()
    ctx.moveTo(x, y - ch * 2)
    ctx.quadraticCurveTo(x + d * w * 0.3, y - ch * 2.5, x + d * w * 0.42, y - ch * 2 + h * 0.06)
    ctx.quadraticCurveTo(x + d * w * 0.24, y - ch * 2.2, x, y - ch * 2)
    ctx.fill()
  }
  return ch * 2.5
}

// Orange traffic drums.
function drums(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const dw = w * 0.3
  const dh = h * 0.8
  for (const dx of [-0.3, 0, 0.3]) {
    const cx = x + dx * w
    ctx.fillStyle = '#ff7a1a'
    ctx.fillRect(cx - dw / 2, y - dh, dw, dh)
    ctx.fillStyle = '#f7f3ea'
    ctx.fillRect(cx - dw / 2, y - dh * 0.8, dw, dh * 0.14)
    ctx.fillRect(cx - dw / 2, y - dh * 0.5, dw, dh * 0.14)
    ctx.fillStyle = '#1b1b1f'
    ctx.fillRect(cx - dw * 0.58, y - dh * 1.04, dw * 1.16, dh * 0.08)
  }
  return dh * 1.04
}

// Drifted sand with a pair of cones.
function sandDrift(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#e1c078'
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y)
  ctx.quadraticCurveTo(x - w * 0.3, y - h * 0.9, x, y - h * 0.8)
  ctx.quadraticCurveTo(x + w * 0.3, y - h * 0.9, x + w / 2, y)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(120,80,20,0.25)'
  ctx.beginPath()
  ctx.moveTo(x, y - h * 0.8)
  ctx.quadraticCurveTo(x + w * 0.3, y - h * 0.9, x + w / 2, y)
  ctx.lineTo(x + w * 0.08, y)
  ctx.closePath()
  ctx.fill()
  for (const dx of [-0.42, 0.42]) {
    const cx = x + dx * w
    ctx.fillStyle = '#ff7a1a'
    ctx.beginPath()
    ctx.moveTo(cx - w * 0.06, y)
    ctx.lineTo(cx, y - h * 0.5)
    ctx.lineTo(cx + w * 0.06, y)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#f7f3ea'
    ctx.fillRect(cx - w * 0.035, y - h * 0.26, w * 0.07, h * 0.07)
  }
  return h * 0.86
}

export function drawObstacle(ctx: Ctx, id: ThemeId, x: number, y: number, s: number, t: number): number {
  const w = W * s
  const h = H * s
  switch (id) {
    case 'reykjavik':
      iceBlock(ctx, x, y, w, h)
      return h
    case 'harbor':
      return container(ctx, x, y, w, h)
    case 'alps':
      return tyreWall(ctx, x, y, w, h)
    case 'tokyo':
      return roadWorks(ctx, x, y, w, h, t)
    case 'canyon':
      return rocks(ctx, x, y, w, h)
    case 'autumn':
      return hayBales(ctx, x, y, w, h)
    case 'paris':
      return crowdBarrier(ctx, x, y, w, h, s)
    case 'tropic':
      return crates(ctx, x, y, w, h)
    case 'newyork':
      return drums(ctx, x, y, w, h)
    case 'dubai':
      return sandDrift(ctx, x, y, w, h)
  }
}
