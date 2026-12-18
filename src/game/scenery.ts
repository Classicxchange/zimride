// Roadside sprites, themed per city. Origin is bottom centre; s = pixels per world unit.
import type { SpriteKind } from './track'
import type { ThemeId } from './themes'
import { drawObstacle } from './obstacles'

const NEON = ['#ff3d9a', '#3de6ff', '#ffe14d', '#b6ff3d']

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function pine(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#3a2a22'
  ctx.fillRect(x - w * 0.06, y - h * 0.18, w * 0.12, h * 0.18)
  for (let i = 0; i < 3; i++) {
    const bw = w * (1 - i * 0.26)
    const by = y - h * (0.12 + i * 0.28)
    const bh = h * 0.4
    ctx.fillStyle = i % 2 ? '#14573f' : '#0f4a37'
    ctx.beginPath()
    ctx.moveTo(x - bw / 2, by)
    ctx.lineTo(x + bw / 2, by)
    ctx.lineTo(x, by - bh)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(235,245,255,0.9)'
    ctx.beginPath()
    ctx.moveTo(x - bw * 0.24, by - bh * 0.52)
    ctx.lineTo(x + bw * 0.24, by - bh * 0.52)
    ctx.lineTo(x, by - bh)
    ctx.closePath()
    ctx.fill()
  }
}

function roundTree(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, dark: string, light: string) {
  ctx.fillStyle = '#4a3326'
  ctx.fillRect(x - w * 0.05, y - h * 0.4, w * 0.1, h * 0.4)
  circle(ctx, x, y - h * 0.62, w * 0.42, dark)
  circle(ctx, x - w * 0.18, y - h * 0.7, w * 0.3, light)
  circle(ctx, x + w * 0.2, y - h * 0.58, w * 0.28, light)
}

function palm(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.strokeStyle = '#8a6a43'
  ctx.lineWidth = Math.max(2, w * 0.09)
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + w * 0.12, y - h * 0.5, x + w * 0.05, y - h * 0.88)
  ctx.stroke()
  const tx = x + w * 0.05
  const ty = y - h * 0.88
  ctx.strokeStyle = '#2f6b3a'
  ctx.lineWidth = Math.max(2, w * 0.06)
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI
    const lx = tx + Math.cos(a) * w * 0.55
    const ly = ty + Math.sin(a) * h * 0.1 + h * 0.12
    ctx.beginPath()
    ctx.moveTo(tx, ty)
    ctx.quadraticCurveTo(tx + Math.cos(a) * w * 0.3, ty - h * 0.1, lx, ly)
    ctx.stroke()
  }
  circle(ctx, tx, ty, w * 0.07, '#5a4528')
}

function tower(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, body: string, win: string[], neon: string | null, variant: number) {
  const bw = w * 0.6
  ctx.fillStyle = body
  ctx.fillRect(x - bw / 2, y - h, bw, h)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fillRect(x - bw / 2, y - h, bw * 0.18, h)
  const rows = 9
  const cols = 3
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r * 7 + c * 3 + variant) % 4 === 0) continue
      ctx.fillStyle = win[(r + c + variant) % win.length]
      ctx.fillRect(x - bw / 2 + bw * (0.12 + c * 0.3), y - h + h * (0.06 + r * 0.1), bw * 0.18, h * 0.05)
    }
  }
  if (neon) {
    ctx.fillStyle = neon
    ctx.globalAlpha *= 0.3
    ctx.fillRect(x + bw / 2 - bw * 0.2, y - h * 0.94, bw * 0.24, h * 0.59)
    ctx.globalAlpha /= 0.3
    ctx.fillRect(x + bw / 2 - bw * 0.08, y - h * 0.92, bw * 0.08, h * 0.55)
  }
}

const BOX_COLORS = ['#d9534f', '#2f6fb5', '#e8a33a', '#3aa56b', '#8a5cc2', '#e6e8ea']

function containerStack(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, variant: number) {
  const levels = 3
  const bh = h / levels
  const bw = w * 0.78
  for (let i = 0; i < levels; i++) {
    const c = BOX_COLORS[(variant + i * 2) % BOX_COLORS.length]
    const top = y - bh * (i + 1)
    ctx.fillStyle = c
    ctx.fillRect(x - bw / 2, top, bw, bh - 2)
    ctx.fillStyle = 'rgba(0,0,0,0.18)'
    for (let k = 1; k < 8; k++) ctx.fillRect(x - bw / 2 + (bw / 8) * k, top, Math.max(1, bw * 0.02), bh - 2)
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fillRect(x - bw / 2, top, bw, Math.max(1, bh * 0.08))
  }
}

function fir(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#3a2a22'
  ctx.fillRect(x - w * 0.05, y - h * 0.16, w * 0.1, h * 0.16)
  for (let i = 0; i < 4; i++) {
    const bw = w * (1 - i * 0.2)
    const by = y - h * (0.1 + i * 0.22)
    ctx.fillStyle = i % 2 ? '#1f6a30' : '#17572a'
    ctx.beginPath()
    ctx.moveTo(x - bw / 2, by)
    ctx.lineTo(x + bw / 2, by)
    ctx.lineTo(x, by - h * 0.32)
    ctx.closePath()
    ctx.fill()
  }
}

function cactus(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#3f7d3a'
  ctx.beginPath()
  ctx.roundRect(x - w * 0.09, y - h * 0.9, w * 0.18, h * 0.9, w * 0.09)
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(x - w * 0.34, y - h * 0.6, w * 0.14, h * 0.28, w * 0.07)
  ctx.roundRect(x - w * 0.34, y - h * 0.36, w * 0.3, h * 0.1, w * 0.05)
  ctx.roundRect(x + w * 0.2, y - h * 0.7, w * 0.14, h * 0.3, w * 0.07)
  ctx.roundRect(x + w * 0.04, y - h * 0.44, w * 0.3, h * 0.1, w * 0.05)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.fillRect(x - w * 0.06, y - h * 0.86, w * 0.03, h * 0.8)
}

function hoodoo(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const tiers: Array<[number, number, string]> = [[0.7, 0.32, '#a85d3f'], [0.5, 0.26, '#b86a47'], [0.64, 0.14, '#9a5236'], [0.42, 0.28, '#b86a47']]
  let top = y
  for (const [tw, th, c] of tiers) {
    ctx.fillStyle = c
    ctx.fillRect(x - (w * tw) / 2, top - h * th, w * tw, h * th)
    ctx.fillStyle = 'rgba(0,0,0,0.18)'
    ctx.fillRect(x + w * tw * 0.1, top - h * th, w * tw * 0.4, h * th)
    top -= h * th
  }
}

function tallBirch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#e8e4d8'
  ctx.fillRect(x - w * 0.04, y - h * 0.7, w * 0.08, h * 0.7)
  ctx.fillStyle = '#2a2018'
  for (let i = 0; i < 4; i++) ctx.fillRect(x - w * 0.04, y - h * (0.1 + i * 0.16), w * 0.08, h * 0.015)
  ctx.fillStyle = '#e8a23a'
  ctx.beginPath()
  ctx.ellipse(x, y - h * 0.72, w * 0.3, h * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f5c45a'
  ctx.beginPath()
  ctx.ellipse(x - w * 0.08, y - h * 0.78, w * 0.16, h * 0.16, 0, 0, Math.PI * 2)
  ctx.fill()
}

function lamp(ctx: CanvasRenderingContext2D, id: ThemeId, x: number, y: number, s: number) {
  const h = 1500 * s
  const color = id === 'harbor' ? '#fff6d6' : id === 'tokyo' ? '#ff3d6e' : id === 'dubai' ? '#ffd27a' : id === 'paris' ? '#ffe3a0' : id === 'newyork' ? '#fff2c9' : '#ffbe6e'
  ctx.fillStyle = id === 'paris' ? '#1f2a2a' : '#26324a'
  ctx.fillRect(x - 40 * s, y - h, 80 * s, h)
  ctx.fillRect(x - 40 * s, y - h, 380 * s, 70 * s)
  const gx = x + 300 * s
  const gy = y - h + 90 * s
  if (h > 40) {
    const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, 520 * s)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(255,190,110,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(gx, gy, 520 * s, 0, Math.PI * 2)
    ctx.fill()
  } else {
    circle(ctx, gx, gy, 200 * s, color)
  }
  if (id === 'tokyo') circle(ctx, gx, gy + 70 * s, 130 * s, color)
  if (id === 'paris') circle(ctx, x, y - h - 60 * s, 110 * s, color)
}

function crystalLike(ctx: CanvasRenderingContext2D, id: ThemeId, x: number, y: number, s: number, variant: number) {
  const h = 1300 * s
  const w = 520 * s
  if (id === 'reykjavik') {
    const g = ctx.createLinearGradient(x, y - h, x, y)
    g.addColorStop(0, 'rgba(210,255,255,0.95)')
    g.addColorStop(1, 'rgba(60,170,255,0.8)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x - w * 0.5, y)
    ctx.lineTo(x - w * 0.3, y - h * 0.6)
    ctx.lineTo(x, y - h)
    ctx.lineTo(x + w * 0.25, y - h * 0.55)
    ctx.lineTo(x + w * 0.5, y)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.lineWidth = Math.max(1, w * 0.03)
    ctx.beginPath()
    ctx.moveTo(x, y - h)
    ctx.lineTo(x - w * 0.05, y)
    ctx.stroke()
  } else if (id === 'harbor') {
    // A cluster of traffic cones.
    for (const dx of [-0.28, 0.02, 0.3]) {
      const cx = x + dx * w
      ctx.fillStyle = '#ff7a1a'
      ctx.beginPath()
      ctx.moveTo(cx - w * 0.12, y)
      ctx.lineTo(cx + w * 0.12, y)
      ctx.lineTo(cx + w * 0.03, y - h * 0.55)
      ctx.lineTo(cx - w * 0.03, y - h * 0.55)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(cx - w * 0.07, y - h * 0.3, w * 0.14, h * 0.07)
    }
  } else if (id === 'tokyo') {
    const c = NEON[variant % NEON.length]
    ctx.fillStyle = '#140a2b'
    ctx.fillRect(x - w * 0.5, y - h * 0.85, w, h * 0.85)
    ctx.strokeStyle = c
    ctx.lineWidth = Math.max(2, w * 0.05)
    ctx.strokeRect(x - w * 0.42, y - h * 0.78, w * 0.84, h * 0.7)
    ctx.fillStyle = c
    ctx.fillRect(x - w * 0.28, y - h * 0.62, w * 0.56, h * 0.07)
    ctx.fillRect(x - w * 0.28, y - h * 0.44, w * 0.38, h * 0.07)
  } else if (id === 'autumn') {
    for (const [dx, r, c] of [[-0.2, 0.28, '#c24a1f'], [0.12, 0.34, '#d9662a'], [0.34, 0.22, '#e8a23a']] as const) {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(x + dx * w, y - h * r * 0.9, h * r * 0.5, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (id === 'tropic') {
    // Beach umbrella
    ctx.fillStyle = '#e8e4d8'
    ctx.fillRect(x - w * 0.025, y - h * 0.8, w * 0.05, h * 0.8)
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : variant % 2 ? '#ff5a4d' : '#ffb020'
      ctx.beginPath()
      ctx.moveTo(x, y - h * 0.8)
      ctx.arc(x, y - h * 0.8, w * 0.5, Math.PI + (i * Math.PI) / 4, Math.PI + ((i + 1) * Math.PI) / 4)
      ctx.closePath()
      ctx.fill()
    }
  } else if (id === 'dubai' || id === 'canyon' || id === 'alps') {
    ctx.fillStyle = id === 'canyon' ? '#a85d3f' : id === 'alps' ? '#8a8f98' : '#b98a52'
    ctx.beginPath()
    ctx.moveTo(x - w * 0.55, y)
    ctx.lineTo(x - w * 0.4, y - h * 0.45)
    ctx.lineTo(x - w * 0.05, y - h * 0.62)
    ctx.lineTo(x + w * 0.35, y - h * 0.4)
    ctx.lineTo(x + w * 0.55, y)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(80,40,20,0.3)'
    ctx.fillRect(x, y - h * 0.5, w * 0.55, h * 0.5)
  } else if (id === 'paris') {
    ctx.fillStyle = '#2e6a3b'
    ctx.beginPath()
    ctx.roundRect(x - w * 0.5, y - h * 0.55, w, h * 0.55, w * 0.2)
    ctx.fill()
    for (let i = 0; i < 5; i++) circle(ctx, x - w * 0.36 + i * w * 0.18, y - h * 0.45 + (i % 2) * h * 0.1, w * 0.05, i % 2 ? '#ff9fb8' : '#fff2c9')
  } else {
    ctx.fillStyle = '#2b5fa8'
    ctx.beginPath()
    ctx.roundRect(x - w * 0.4, y - h * 0.7, w * 0.8, h * 0.62, w * 0.3)
    ctx.fill()
    ctx.fillStyle = '#1b3f78'
    ctx.fillRect(x - w * 0.34, y - h * 0.4, w * 0.68, h * 0.06)
    ctx.fillStyle = '#26324a'
    ctx.fillRect(x - w * 0.3, y - h * 0.1, w * 0.6, h * 0.1)
  }
}

function blockSprite(ctx: CanvasRenderingContext2D, id: ThemeId, x: number, y: number, s: number, t: number) {
  const top = drawObstacle(ctx, id, x, y, s, t)
  beacon(ctx, x, y - top, s, t)
}

// A tall striped pole with a flashing light, so a blockage can be spotted from far away
// and still shows above a hill crest.
function beacon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  const poleH = 2600 * s
  const poleW = Math.max(2, 80 * s)
  const seg = Math.max(3, 340 * s)
  for (let yy = 0, i = 0; yy < poleH; yy += seg, i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#ff3b30'
    ctx.fillRect(x - poleW / 2, y - yy - Math.min(seg, poleH - yy), poleW, Math.min(seg, poleH - yy))
  }
  const on = Math.floor(t * 4) % 2 === 0
  const r = Math.max(3, 140 * s)
  const ly = y - poleH - r * 0.4
  if (r > 6) {
    ctx.globalAlpha *= on ? 0.35 : 0.15
    circle(ctx, x, ly, r * 2.4, '#ff3b30')
    ctx.globalAlpha /= on ? 0.35 : 0.15
  }
  circle(ctx, x, ly, r, on ? '#ffe14d' : '#ff3b30')
}

function rail(ctx: CanvasRenderingContext2D, id: ThemeId, x: number, y: number, s: number) {
  if (id === 'alps') {
    // Chain-link fence: slim posts with wire.
    const fh = 520 * s
    ctx.fillStyle = '#8a9099'
    ctx.fillRect(x - 16 * s, y - fh, 32 * s, fh)
    ctx.fillStyle = 'rgba(210,218,228,0.75)'
    ctx.fillRect(x - 170 * s, y - fh, 340 * s, Math.max(1, 26 * s))
    ctx.fillRect(x - 170 * s, y - fh * 0.5, 340 * s, Math.max(1, 18 * s))
    if (s * 1300 > 14) {
      ctx.fillStyle = 'rgba(210,218,228,0.22)'
      ctx.fillRect(x - 170 * s, y - fh, 340 * s, fh * 0.9)
    }
    return
  }
  const h = 380 * s
  const w = 300 * s
  ctx.fillStyle = '#3b4252'
  ctx.fillRect(x - 24 * s, y - h, 48 * s, h)
  ctx.fillStyle = id === 'dubai' ? '#d8c39a' : id === 'newyork' ? '#9aa3b2' : '#c3cbd8'
  ctx.fillRect(x - w / 2, y - h * 0.95, w, 120 * s)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fillRect(x - w / 2, y - h * 0.95 + 80 * s, w, 40 * s)
  if (s * 1300 > 12) {
    ctx.fillStyle = id === 'tokyo' ? '#3de6ff' : '#ff7a3d'
    ctx.fillRect(x - 24 * s, y - h * 0.8, 48 * s, 70 * s)
  }
}

function shard(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  const r = 160 * s
  const cy = y - r * 1.4
  const pulse = 1 + Math.sin(t * 6) * 0.08
  if (r > 5) {
    const g = ctx.createRadialGradient(x, cy, 1, x, cy, r * 1.7 * pulse)
    g.addColorStop(0, 'rgba(198,255,61,0.4)')
    g.addColorStop(1, 'rgba(198,255,61,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, cy, r * 1.7 * pulse, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#e8ff9a'
  ctx.beginPath()
  ctx.moveTo(x, cy - r)
  ctx.lineTo(x + r * 0.6, cy)
  ctx.lineTo(x, cy + r)
  ctx.lineTo(x - r * 0.6, cy)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#c6ff3d'
  ctx.beginPath()
  ctx.moveTo(x, cy - r)
  ctx.lineTo(x + r * 0.6, cy)
  ctx.lineTo(x, cy + r * 0.2)
  ctx.closePath()
  ctx.fill()
}

export function drawSprite(ctx: CanvasRenderingContext2D, id: ThemeId, kind: SpriteKind, x: number, y: number, s: number, t: number, variant: number) {
  switch (kind) {
    case 'pine':
    case 'pineTall': {
      const tall = kind === 'pineTall'
      const h = (tall ? 2400 : 1500) * s
      const w = (tall ? 1100 : 900) * s
      if (id === 'reykjavik') pine(ctx, x, y, w, h)
      else if (id === 'alps') {
        if (tall) fir(ctx, x, y, w, h)
        else roundTree(ctx, x, y, w, h, '#3d8a2a', '#6bbf3f')
      } else if (id === 'canyon') {
        if (tall) hoodoo(ctx, x, y, w, h)
        else cactus(ctx, x, y, w, h)
      } else if (id === 'autumn') {
        if (tall) tallBirch(ctx, x, y, w, h)
        else roundTree(ctx, x, y, w, h, variant % 2 ? '#d9662a' : '#c24a1f', variant % 3 ? '#f0a33a' : '#f5c45a')
      } else if (id === 'tropic') palm(ctx, x, y, w, h)
      else if (id === 'harbor') {
        if (tall) containerStack(ctx, x, y, w * 1.1, h, variant)
        else palm(ctx, x, y, w, h)
      }
      else if (id === 'tokyo') {
        if (tall) tower(ctx, x, y, w, h, '#140a2b', ['#ffe14d', '#3de6ff', '#ff5fb7'], NEON[variant % NEON.length], variant)
        else roundTree(ctx, x, y, w, h, '#ff7ab8', '#ffb3d6')
      } else if (id === 'dubai') palm(ctx, x, y, w, h)
      else if (id === 'paris') {
        if (tall) {
          ctx.fillStyle = '#4a3326'
          ctx.fillRect(x - w * 0.03, y - h * 0.15, w * 0.06, h * 0.15)
          ctx.fillStyle = '#2f6b3a'
          ctx.beginPath()
          ctx.ellipse(x, y - h * 0.55, w * 0.22, h * 0.42, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#3d7e46'
          ctx.beginPath()
          ctx.ellipse(x - w * 0.06, y - h * 0.6, w * 0.1, h * 0.32, 0, 0, Math.PI * 2)
          ctx.fill()
        } else roundTree(ctx, x, y, w, h, '#2f6b3a', '#3d7e46')
      } else {
        if (tall) tower(ctx, x, y, w * 1.1, h, variant % 2 ? '#5d6f88' : '#7a5a4c', ['#dff0ff', '#ffe9b0'], null, variant)
        else roundTree(ctx, x, y, w * 0.85, h * 0.85, '#4c8a4a', '#66a85f')
      }
      break
    }
    case 'crystal':
      crystalLike(ctx, id, x, y, s, variant)
      break
    case 'lamp':
      lamp(ctx, id, x, y, s)
      break
    case 'block':
      blockSprite(ctx, id, x, y, s, t)
      break
    case 'rail':
      rail(ctx, id, x, y, s)
      break
    case 'shard':
      shard(ctx, x, y, s, t)
      break
  }
}
