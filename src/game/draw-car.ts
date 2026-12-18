// The hero supercar, seen from behind: sculpted metallic body, glass canopy, mesh vent,
// round LED tail lamps with bloom, quad exhausts and steering front tyres.

export interface CarPalette {
  top: string
  mid: string
  bottom: string
  wing: string
  wingDark: string
  stripe: string
  light: string
}

// Lime metallic with black trim.
export const GLACIER: CarPalette = {
  top: '#e6ff8a',
  mid: '#8fe01a',
  bottom: '#3c7d08',
  wing: '#14181f',
  wingDark: '#05070c',
  stripe: '#0b0e14',
  light: '#ff2638',
}

export interface CarPose {
  palette?: CarPalette
  steer: number // -1..1, where the car is heading on screen
  wheel: number // -1..1, steering wheel / tyre angle
  boost: number // 0..1.5
  hover: number // px lift
  time: number // seconds, drives flame flicker
  speed: number // 0..1
  reversing?: boolean
  squat?: number // -1 (nose dives under braking) .. 1 (rear squats under power)
  braking?: number // 0..1 lamp brightness and airbrake lift
  indicator?: -1 | 0 | 1 // turn signal side
}

// A little narrower than it is long.
export const CAR_SQUEEZE = 0.9
const LITE_BELOW = 0.28

export function drawCar(ctx: CanvasRenderingContext2D, cx: number, baseY: number, scale: number, pose: CarPose) {
  const { steer, wheel, boost, hover, time, speed } = pose
  const pal = pose.palette ?? GLACIER
  const squat = pose.squat ?? 0
  const braking = pose.braking ?? 0
  const indicator = pose.indicator ?? 0
  const sx = scale * CAR_SQUEEZE

  if (scale < LITE_BELOW) {
    drawLite(ctx, cx, baseY, sx, scale, pal, pose.reversing === true)
    return
  }

  const bob = Math.sin(time * 40) * speed * 1.2
  const baseA = ctx.globalAlpha
  const lamp = pose.reversing ? '#f4f8ff' : pal.light

  ctx.save()
  ctx.fillStyle = `rgba(0,0,0,${0.5 - hover * 0.004})`
  ctx.beginPath()
  ctx.ellipse(cx, baseY, 170 * sx * (1 - hover * 0.003), 16 * scale, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.translate(cx, baseY - hover + bob)
  ctx.rotate(steer * 0.035)
  ctx.scale(sx, scale * (1 - squat * 0.02))
  ctx.translate(0, squat * 5)

  // Underglow
  const glow = ctx.createRadialGradient(0, -4, 10, 0, -4, 200)
  glow.addColorStop(0, `rgba(80,230,255,${0.42 + boost * 0.3})`)
  glow.addColorStop(1, 'rgba(80,230,255,0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.ellipse(0, -4, 200, 30, 0, 0, Math.PI * 2)
  ctx.fill()

  // Front tyres steer: yawed by the wheel, with a spinning rim.
  const spin = time * speed * 34 * (pose.reversing ? -1 : 1)
  for (const side of [-1, 1]) frontTyre(ctx, side, wheel, spin)

  // Rear tyres: wide, straight, tread rolling the way the car moves.
  for (const side of [-1, 1]) {
    const x = side * 138
    ctx.fillStyle = '#07090f'
    roundRect(ctx, x - 30, -68, 60, 64, 13)
    ctx.fillStyle = 'rgba(255,255,255,0.07)'
    roundRect(ctx, x - 26, -64, 8, 56, 4)
    ctx.strokeStyle = 'rgba(160,200,255,0.3)'
    ctx.lineWidth = 2
    const dir = pose.reversing ? -1 : 1
    for (let i = 0; i < 4; i++) {
      const y = -62 + ((((time * 260 * speed * dir + i * 15) % 56) + 56) % 56)
      ctx.beginPath()
      ctx.moveTo(x - 22, y)
      ctx.lineTo(x + 22, y)
      ctx.stroke()
    }
  }

  // Lower body: wide haunches with a rounded rear fascia.
  const body = ctx.createLinearGradient(0, -108, 0, -12)
  body.addColorStop(0, pal.top)
  body.addColorStop(0.5, pal.mid)
  body.addColorStop(1, pal.bottom)
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.moveTo(-150, -14)
  ctx.lineTo(-162, -58)
  ctx.quadraticCurveTo(-166, -96, -126, -106)
  ctx.lineTo(126, -106)
  ctx.quadraticCurveTo(166, -96, 162, -58)
  ctx.lineTo(150, -14)
  ctx.quadraticCurveTo(0, 0, -150, -14)
  ctx.closePath()
  ctx.fill()
  // Roundness: darker toward the flanks.
  const flank = ctx.createLinearGradient(-166, 0, 166, 0)
  flank.addColorStop(0, 'rgba(0,12,0,0.45)')
  flank.addColorStop(0.2, 'rgba(0,0,0,0)')
  flank.addColorStop(0.8, 'rgba(0,0,0,0)')
  flank.addColorStop(1, 'rgba(0,12,0,0.45)')
  ctx.fillStyle = flank
  ctx.fill()

  // Rear deck sloping up to the glass, with twin spines and the mesh vent between them.
  const deck = ctx.createLinearGradient(0, -138, 0, -104)
  deck.addColorStop(0, pal.mid)
  deck.addColorStop(1, pal.top)
  ctx.fillStyle = deck
  ctx.beginPath()
  ctx.moveTo(-130, -104)
  ctx.lineTo(-100, -138)
  ctx.lineTo(100, -138)
  ctx.lineTo(130, -104)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#06080d'
  roundRect(ctx, -64, -134, 128, 26, 6)
  ctx.strokeStyle = 'rgba(150,170,200,0.28)'
  ctx.lineWidth = 1
  for (let x = -60; x <= 60; x += 7) {
    ctx.beginPath()
    ctx.moveTo(x, -133)
    ctx.lineTo(x + 7, -109)
    ctx.moveTo(x + 7, -133)
    ctx.lineTo(x, -109)
    ctx.stroke()
  }
  ctx.fillStyle = pal.stripe
  ctx.fillRect(-76, -136, 7, 30)
  ctx.fillRect(69, -136, 7, 30)

  // Glass canopy
  const glass = ctx.createLinearGradient(0, -184, 0, -136)
  glass.addColorStop(0, '#3a6ea0')
  glass.addColorStop(0.6, '#0e1b30')
  glass.addColorStop(1, '#070d18')
  ctx.fillStyle = glass
  ctx.beginPath()
  ctx.moveTo(-96, -136)
  ctx.quadraticCurveTo(-82, -186, -44, -188)
  ctx.lineTo(44, -188)
  ctx.quadraticCurveTo(82, -186, 96, -136)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#10151f'
  roundRect(ctx, -44, -168, 24, 26, 6)
  roundRect(ctx, 20, -168, 24, 26, 6)
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  ctx.beginPath()
  ctx.moveTo(-70, -178)
  ctx.lineTo(-22, -184)
  ctx.lineTo(-52, -140)
  ctx.lineTo(-88, -140)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = pal.mid
  ctx.lineWidth = 9
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(-100, -134)
  ctx.quadraticCurveTo(-84, -192, -44, -194)
  ctx.lineTo(44, -194)
  ctx.quadraticCurveTo(84, -192, 100, -134)
  ctx.stroke()
  // Roof specular
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath()
  ctx.ellipse(-20, -194, 52, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  // Shoulder gloss and a body crease
  ctx.fillStyle = 'rgba(255,255,255,0.3)'
  ctx.beginPath()
  ctx.moveTo(-140, -98)
  ctx.quadraticCurveTo(-120, -112, -80, -108)
  ctx.lineTo(-84, -100)
  ctx.quadraticCurveTo(-120, -102, -136, -90)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(140, -98)
  ctx.quadraticCurveTo(120, -112, 80, -108)
  ctx.lineTo(84, -100)
  ctx.quadraticCurveTo(120, -102, 136, -90)
  ctx.closePath()
  ctx.fill()

  // Mirrors
  ctx.fillStyle = pal.mid
  roundRect(ctx, -132, -150, 28, 14, 6)
  roundRect(ctx, 104, -150, 28, 14, 6)
  ctx.fillStyle = '#0b1220'
  roundRect(ctx, -128, -147, 18, 8, 3)
  roundRect(ctx, 110, -147, 18, 8, 3)

  // Tail lamps: round LED clusters joined by a light blade. Brighter with the brakes on.
  ctx.fillStyle = '#05070d'
  roundRect(ctx, -120, -86, 240, 18, 8)
  for (const side of [-1, 1]) {
    const lx = side * 108
    const ly = -76
    ctx.fillStyle = '#0a0d14'
    ctx.beginPath()
    ctx.arc(lx, ly, 27, 0, Math.PI * 2)
    ctx.fill()
    const bloom = 1 + braking * 0.7 + boost * 0.15
    ctx.globalAlpha = baseA * 0.18 * bloom
    ctx.fillStyle = lamp
    ctx.beginPath()
    ctx.arc(lx, ly, 62 * bloom, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = baseA * 0.35 * bloom
    ctx.beginPath()
    ctx.arc(lx, ly, 38 * bloom, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = baseA
    ctx.fillStyle = lamp
    ctx.beginPath()
    ctx.arc(lx, ly, 21, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    ctx.arc(lx, ly, 8 + braking * 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(lx, ly, 14, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = baseA * (0.5 + braking * 0.5)
  ctx.fillStyle = lamp
  ctx.fillRect(-78, -80, 156, 4 + braking * 3)
  ctx.globalAlpha = baseA
  if (indicator !== 0 && Math.floor(time * 4) % 2 === 0) {
    ctx.fillStyle = '#ffb020'
    for (let i = 0; i < 4; i++) ctx.fillRect(indicator * (128 + i * 9) - 4, -100, 8, 7)
  }

  // Ducktail spoiler that lifts as an airbrake.
  ctx.fillStyle = pal.wing
  roundRect(ctx, -100, -112 - 20 * braking, 200, 9 + 20 * braking, 4)
  if (braking > 0.3) {
    ctx.fillStyle = '#ff5a5a'
    roundRect(ctx, -22, -122 - 20 * braking, 44, 5, 2)
  }

  // Diffuser with fins, plate and quad exhausts
  ctx.fillStyle = '#080b12'
  ctx.beginPath()
  ctx.moveTo(-118, -60)
  ctx.lineTo(118, -60)
  ctx.lineTo(102, -8)
  ctx.lineTo(-102, -8)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#2a3550'
  ctx.lineWidth = 3
  for (let x = -90; x <= 90; x += 30) {
    ctx.beginPath()
    ctx.moveTo(x * 1.1, -58)
    ctx.lineTo(x * 0.9, -10)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(120,150,200,0.16)'
  ctx.lineWidth = 1
  for (let x = -110; x < 112; x += 8) {
    ctx.beginPath()
    ctx.moveTo(x, -58)
    ctx.lineTo(x + 8, -12)
    ctx.stroke()
  }
  ctx.fillStyle = '#e9f0fb'
  roundRect(ctx, -26, -58, 52, 17, 3)
  ctx.fillStyle = '#20304c'
  ctx.font = '700 10px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('ZIM 01', 0, -46)
  ctx.fillStyle = '#ff2e3a'
  ctx.fillRect(-9, -26, 18, 6)

  for (const x of [-72, -42, 42, 72]) {
    ctx.fillStyle = '#9aa7bd'
    ctx.beginPath()
    ctx.arc(x, -28, 13, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#04060a'
    ctx.beginPath()
    ctx.arc(x, -28, 9.5, 0, Math.PI * 2)
    ctx.fill()
    // blue pilot glow, then the full flame under boost
    const flick = 1 + Math.sin(time * 70 + x) * 0.2
    const r = (8 + boost * 28) * flick
    const g = ctx.createRadialGradient(x, -28, 1, x, -28, r)
    g.addColorStop(0, `rgba(255,255,255,${0.55 + boost * 0.4})`)
    g.addColorStop(0.4, `rgba(70,170,255,${0.55 + boost * 0.4})`)
    g.addColorStop(1, 'rgba(40,110,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, -28, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function frontTyre(ctx: CanvasRenderingContext2D, side: number, wheel: number, spin: number) {
  const thick = 32
  const dia = 60
  const yaw = wheel * 0.62
  const rearW = thick * Math.cos(yaw)
  const sideW = dia * Math.abs(Math.sin(yaw))
  const total = rearW + sideW
  const cx = side * 170
  const cy = -62
  const sideOnRight = yaw < 0
  const left = cx - total / 2
  const rearX = sideOnRight ? left : left + sideW
  const sideX = sideOnRight ? left + rearW : left

  ctx.fillStyle = '#05070d'
  roundRect(ctx, rearX, cy - dia / 2, rearW, dia, 7)
  if (sideW < 3) return
  ctx.fillStyle = '#1b2233'
  roundRect(ctx, sideX, cy - dia / 2, sideW, dia, 7)

  ctx.save()
  ctx.translate(sideX + sideW / 2, cy)
  ctx.scale(sideW / dia, 1)
  ctx.fillStyle = '#9fb0cc'
  ctx.beginPath()
  ctx.arc(0, 0, dia * 0.34, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1b2233'
  ctx.beginPath()
  ctx.arc(0, 0, dia * 0.24, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d8e2f4'
  ctx.lineWidth = 3.5
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(a) * dia * 0.3, Math.sin(a) * dia * 0.3)
    ctx.stroke()
  }
  ctx.restore()
}

// Distant cars: flat shapes, no gradients, a handful of fills.
function drawLite(ctx: CanvasRenderingContext2D, cx: number, baseY: number, sx: number, sy: number, pal: CarPalette, reversing: boolean) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(cx - 160 * sx, baseY - 4 * sy, 320 * sx, 8 * sy)
  ctx.fillStyle = '#080b14'
  ctx.fillRect(cx - 168 * sx, baseY - 66 * sy, 60 * sx, 62 * sy)
  ctx.fillRect(cx + 108 * sx, baseY - 66 * sy, 60 * sx, 62 * sy)
  ctx.fillStyle = pal.mid
  ctx.fillRect(cx - 160 * sx, baseY - 104 * sy, 320 * sx, 90 * sy)
  ctx.fillStyle = '#16264a'
  ctx.fillRect(cx - 90 * sx, baseY - 186 * sy, 180 * sx, 82 * sy)
  ctx.fillStyle = reversing ? '#f4f8ff' : pal.light
  ctx.fillRect(cx - 130 * sx, baseY - 90 * sy, 52 * sx, 26 * sy)
  ctx.fillRect(cx + 78 * sx, baseY - 90 * sy, 52 * sx, 26 * sy)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
  ctx.fill()
}
