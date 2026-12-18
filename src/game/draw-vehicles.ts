// Rear views of traffic: sedans, vans and trucks. Local units match the hero car (a car is ~300 wide).
import { CAR_SQUEEZE, drawCar } from './draw-car'
import type { Vehicle } from './traffic'

const LITE_BELOW = 0.2

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const a = ctx.globalAlpha
  ctx.fillStyle = color
  ctx.globalAlpha = a * 0.22
  ctx.beginPath()
  ctx.arc(x, y, r * 2.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = a * 0.5
  ctx.beginPath()
  ctx.arc(x, y, r * 1.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = a
}

export function drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, cx: number, baseY: number, scale: number, time: number) {
  if (v.kind === 'coupe') {
    drawCar(ctx, cx, baseY, scale, { palette: v.palette, steer: 0, wheel: 0, boost: 0, hover: 0, time, speed: 0.4, braking: 0 })
    return
  }
  const sx = scale * CAR_SQUEEZE
  const lite = scale < LITE_BELOW
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.beginPath()
  ctx.ellipse(cx, baseY, (v.kind === 'truck' ? 240 : v.kind === 'van' ? 190 : 152) * sx, 14 * scale, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.translate(cx, baseY)
  ctx.scale(sx, scale)

  if (v.kind === 'truck') truck(ctx, v.body, lite, time)
  else if (v.kind === 'van') van(ctx, v.body, lite)
  else sedan(ctx, v.body, lite)
  ctx.restore()
}

function sedan(ctx: CanvasRenderingContext2D, body: string, lite: boolean) {
  const half = 152
  ctx.fillStyle = '#080b14'
  ctx.fillRect(-half - 6, -52, 40, 52)
  ctx.fillRect(half - 34, -52, 40, 52)
  ctx.fillStyle = body
  ctx.fillRect(-half, -92, half * 2, 70)
  if (lite) {
    ctx.fillStyle = '#1a2640'
    ctx.fillRect(-96, -146, 192, 54)
    ctx.fillStyle = '#ff2e3a'
    ctx.fillRect(-136, -80, 56, 14)
    ctx.fillRect(80, -80, 56, 14)
    return
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.fillRect(-half, -92, half * 2, 8)
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.moveTo(-104, -92)
  ctx.lineTo(-84, -142)
  ctx.lineTo(84, -142)
  ctx.lineTo(104, -92)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#16233d'
  ctx.beginPath()
  ctx.moveTo(-92, -94)
  ctx.lineTo(-76, -134)
  ctx.lineTo(76, -134)
  ctx.lineTo(92, -94)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  ctx.fillRect(-60, -132, 50, 36)
  ctx.fillStyle = '#10182a'
  ctx.fillRect(-half, -34, half * 2, 14)
  ctx.fillStyle = '#ff2e3a'
  ctx.fillRect(-140, -82, 58, 15)
  ctx.fillRect(82, -82, 58, 15)
  glow(ctx, -112, -74, 20, '#ff2e3a')
  glow(ctx, 112, -74, 20, '#ff2e3a')
  ctx.fillStyle = '#e9f0fb'
  ctx.fillRect(-24, -64, 48, 18)
}

function van(ctx: CanvasRenderingContext2D, body: string, lite: boolean) {
  const half = 190
  ctx.fillStyle = '#080b14'
  ctx.fillRect(-half - 4, -50, 42, 50)
  ctx.fillRect(half - 38, -50, 42, 50)
  ctx.fillStyle = body
  ctx.fillRect(-half, -230, half * 2, 196)
  if (lite) {
    ctx.fillStyle = '#ff2e3a'
    ctx.fillRect(-half + 6, -130, 22, 52)
    ctx.fillRect(half - 28, -130, 22, 52)
    return
  }
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  ctx.fillRect(-half, -230, 24, 196)
  ctx.fillStyle = '#16233d'
  ctx.fillRect(-120, -210, 240, 86)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(-100, -206, 70, 70)
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, -122)
  ctx.lineTo(0, -40)
  ctx.stroke()
  ctx.fillStyle = '#ff2e3a'
  ctx.fillRect(-half + 8, -150, 20, 62)
  ctx.fillRect(half - 28, -150, 20, 62)
  glow(ctx, -half + 18, -120, 22, '#ff2e3a')
  glow(ctx, half - 18, -120, 22, '#ff2e3a')
  ctx.fillStyle = '#10182a'
  ctx.fillRect(-half, -40, half * 2, 16)
  ctx.fillStyle = '#e9f0fb'
  ctx.fillRect(-26, -84, 52, 18)
}

function truck(ctx: CanvasRenderingContext2D, body: string, lite: boolean, time: number) {
  const half = 240
  ctx.fillStyle = '#080b14'
  ctx.fillRect(-half - 4, -62, 54, 62)
  ctx.fillRect(half - 50, -62, 54, 62)
  ctx.fillStyle = body
  ctx.fillRect(-half, -330, half * 2, 270)
  if (lite) {
    ctx.fillStyle = '#ff2e3a'
    ctx.fillRect(-half + 6, -110, 30, 44)
    ctx.fillRect(half - 36, -110, 30, 44)
    return
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(-half, -330, 30, 270)
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  for (let x = -half + 60; x < half; x += 60) ctx.fillRect(x, -326, 3, 262)
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.fillRect(-3, -326, 6, 262)
  // reflective tape
  for (let x = -half + 6; x < half - 20; x += 40) {
    ctx.fillStyle = (x / 40) % 2 === 0 ? '#ff3b30' : '#f4f4f0'
    ctx.fillRect(x, -92, 34, 12)
  }
  ctx.fillStyle = '#ff2e3a'
  ctx.fillRect(-half + 8, -150, 34, 52)
  ctx.fillRect(half - 42, -150, 34, 52)
  glow(ctx, -half + 25, -124, 24, '#ff2e3a')
  glow(ctx, half - 25, -124, 24, '#ff2e3a')
  const blink = Math.floor(time * 3) % 2 === 0
  ctx.fillStyle = blink ? '#ffb020' : '#7a5410'
  ctx.fillRect(-half + 8, -190, 20, 14)
  ctx.fillRect(half - 28, -190, 20, 14)
  ctx.fillStyle = '#10182a'
  ctx.fillRect(-half, -60, half * 2, 22)
  ctx.fillStyle = '#e9f0fb'
  ctx.fillRect(-28, -120, 56, 20)
}
