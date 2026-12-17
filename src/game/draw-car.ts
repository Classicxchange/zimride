// The Glacier GT: an ice-white wedge coupe with a lime wing, seen from behind.

export interface CarPalette {
  top: string
  mid: string
  bottom: string
  wing: string
  wingDark: string
  stripe: string
  light: string
}

export const GLACIER: CarPalette = {
  top: '#f7fbff',
  mid: '#c9d7ea',
  bottom: '#7f93b3',
  wing: '#c6ff3d',
  wingDark: '#9ad024',
  stripe: '#c6ff3d',
  light: '#ff2e63',
}

export interface CarPose {
  palette?: CarPalette
  steer: number // -1..1, where the car is heading on screen
  wheel: number // -1..1, steering wheel / tyre angle
  boost: number // 0..1
  hover: number // px lift
  time: number // seconds, drives flame flicker
  speed: number // 0..1
  reversing?: boolean
  squat?: number // -1 (nose dives under braking) .. 1 (rear squats under power)
  braking?: number // 0..1 brake lamp and airbrake amount
  indicator?: -1 | 0 | 1 // turn signal side
  gloss?: number // 0..1 body shine from the light of the city
}

// Narrower than it is long: horizontal squeeze applied to the whole car.
export const CAR_SQUEEZE = 0.85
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

  ctx.save()
  // Ground shadow stays on the road.
  ctx.fillStyle = `rgba(0,0,0,${0.45 - hover * 0.004})`
  ctx.beginPath()
  ctx.ellipse(cx, baseY, 150 * sx * (1 - hover * 0.003), 15 * scale, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.translate(cx, baseY - hover + bob)
  ctx.rotate(steer * 0.035)
  ctx.scale(sx, scale * (1 - squat * 0.02))
  ctx.translate(0, squat * 5)

  // Underglow
  const glow = ctx.createRadialGradient(0, -4, 10, 0, -4, 190)
  glow.addColorStop(0, `rgba(80,230,255,${0.5 + boost * 0.3})`)
  glow.addColorStop(1, 'rgba(80,230,255,0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.ellipse(0, -4, 190, 30, 0, 0, Math.PI * 2)
  ctx.fill()

  // Front tyres steer: they yaw with the wheel, showing their sidewall and a spinning rim.
  const spin = time * speed * 34 * (pose.reversing ? -1 : 1)
  for (const side of [-1, 1]) frontTyre(ctx, side, wheel, spin)

  // Rear tyres stay straight, with tread lines that roll the way the car moves.
  for (const side of [-1, 1]) {
    const x = side * 133
    ctx.fillStyle = '#080b14'
    roundRect(ctx, x - 25, -64, 50, 58, 12)
    ctx.strokeStyle = 'rgba(160,200,255,0.28)'
    ctx.lineWidth = 2
    const dir = pose.reversing ? -1 : 1
    for (let i = 0; i < 3; i++) {
      const y = -58 + ((((time * 260 * speed * dir + i * 17) % 50) + 50) % 50)
      ctx.beginPath()
      ctx.moveTo(x - 18, y)
      ctx.lineTo(x + 18, y)
      ctx.stroke()
    }
  }

  // Lower body
  const body = ctx.createLinearGradient(0, -100, 0, -10)
  body.addColorStop(0, pal.top)
  body.addColorStop(0.55, pal.mid)
  body.addColorStop(1, pal.bottom)
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.moveTo(-142, -18)
  ctx.lineTo(-152, -62)
  ctx.quadraticCurveTo(-152, -86, -120, -90)
  ctx.lineTo(120, -90)
  ctx.quadraticCurveTo(152, -86, 152, -62)
  ctx.lineTo(142, -18)
  ctx.quadraticCurveTo(0, -2, -142, -18)
  ctx.closePath()
  ctx.fill()

  // Body shine and shoulder crease
  ctx.fillStyle = 'rgba(255,255,255,0.22)'
  ctx.beginPath()
  ctx.moveTo(-128, -86)
  ctx.quadraticCurveTo(-30, -92, 90, -88)
  ctx.lineTo(70, -78)
  ctx.quadraticCurveTo(-30, -82, -120, -76)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(10,20,40,0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-148, -52)
  ctx.lineTo(148, -52)
  ctx.stroke()
  // Wheel arches
  ctx.strokeStyle = 'rgba(8,12,22,0.8)'
  ctx.lineWidth = 6
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(side * 133, -30, 36, Math.PI * 1.08, Math.PI * 1.92)
    ctx.stroke()
  }

  // Diffuser
  ctx.fillStyle = '#121828'
  ctx.beginPath()
  ctx.moveTo(-104, -30)
  ctx.lineTo(104, -30)
  ctx.lineTo(92, -12)
  ctx.lineTo(-92, -12)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#2b3a58'
  ctx.lineWidth = 3
  for (let x = -70; x <= 70; x += 28) {
    ctx.beginPath()
    ctx.moveTo(x, -30)
    ctx.lineTo(x * 0.9, -12)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(120,150,200,0.18)'
  ctx.lineWidth = 1
  for (let x = -96; x < 100; x += 8) {
    ctx.beginPath()
    ctx.moveTo(x, -29)
    ctx.lineTo(x + 8, -13)
    ctx.stroke()
  }

  // Cabin
  const glass = ctx.createLinearGradient(0, -146, 0, -90)
  glass.addColorStop(0, '#2d5a8a')
  glass.addColorStop(1, '#0b1424')
  ctx.fillStyle = glass
  ctx.beginPath()
  ctx.moveTo(-98, -90)
  ctx.lineTo(-72, -130)
  ctx.quadraticCurveTo(-62, -146, -42, -146)
  ctx.lineTo(42, -146)
  ctx.quadraticCurveTo(62, -146, 72, -130)
  ctx.lineTo(98, -90)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  ctx.beginPath()
  ctx.moveTo(-60, -138)
  ctx.lineTo(-20, -138)
  ctx.lineTo(-44, -96)
  ctx.lineTo(-76, -96)
  ctx.closePath()
  ctx.fill()

  // Mirrors
  ctx.fillStyle = pal.mid
  roundRect(ctx, -118, -112, 22, 11, 4)
  roundRect(ctx, 96, -112, 22, 11, 4)

  // Stripes
  ctx.fillStyle = pal.stripe
  ctx.fillRect(-16, -90, 8, 22)
  ctx.fillRect(8, -90, 8, 22)

  // Wing: struts, endplates, blade
  ctx.fillStyle = '#10182a'
  ctx.fillRect(-82, -112, 8, 26)
  ctx.fillRect(74, -112, 8, 26)
  ctx.fillStyle = pal.wing
  roundRect(ctx, -146, -126 - 20 * braking, 292, 14 + 20 * braking, 5)
  if (braking > 0.2) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.fillRect(-140, -116, 280, 4)
  }
  ctx.fillStyle = pal.wingDark
  roundRect(ctx, -150, -134, 10, 38, 3)
  roundRect(ctx, 140, -134, 10, 38, 3)

  // Light bar: segmented LEDs. Red normally, brighter under braking, white while reversing.
  const lamp = pose.reversing ? '#f4f8ff' : pal.light
  ctx.globalAlpha = baseA * (0.28 + boost * 0.12 + braking * 0.4)
  ctx.fillStyle = lamp
  roundRect(ctx, -146, -82, 292, 36, 14)
  ctx.globalAlpha = baseA
  ctx.fillStyle = '#10182a'
  roundRect(ctx, -134, -74, 268, 16 + braking * 6, 6)
  ctx.fillStyle = lamp
  for (let i = 0; i < 22; i++) {
    const lit = braking > 0.3 || i % 2 === 0 || pose.reversing
    ctx.globalAlpha = baseA * (lit ? 1 : 0.55)
    ctx.fillRect(-130 + i * 12, -71, 9, 10 + braking * 6)
  }
  ctx.globalAlpha = baseA
  // Third brake light above the wing
  if (braking > 0.3) {
    ctx.fillStyle = '#ff5a5a'
    roundRect(ctx, -26, -134 - 20 * braking, 52, 6, 3)
  }
  // Turn signal sweep
  if (indicator !== 0 && Math.floor(time * 4) % 2 === 0) {
    ctx.fillStyle = '#ffb020'
    for (let i = 0; i < 4; i++) ctx.fillRect(indicator * (88 + i * 11) - 5, -84, 9, 7)
  }
  ctx.fillStyle = '#e9f0fb'
  roundRect(ctx, -22, -54, 44, 18, 3)
  ctx.fillStyle = '#20304c'
  ctx.font = '700 11px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('ZIM 01', 0, -41)

  // Thruster nozzles + exhaust
  for (const x of [-62, 62]) {
    ctx.fillStyle = '#7d8aa3'
    ctx.beginPath()
    ctx.arc(x, -22, 15, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#05070d'
    ctx.beginPath()
    ctx.arc(x, -22, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#05070d'
    ctx.beginPath()
    ctx.arc(x * 1.55, -20, 8, 0, Math.PI * 2)
    ctx.fill()
    if (boost < 0.02) continue
    const flick = 1 + Math.sin(time * 70 + x) * 0.18
    const r = (14 + boost * 30) * flick
    const g = ctx.createRadialGradient(x, -22, 1, x, -22, r)
    g.addColorStop(0, `rgba(255,255,255,${0.7 + boost * 0.3})`)
    g.addColorStop(0.35, `rgba(90,220,255,${0.55 + boost * 0.4})`)
    g.addColorStop(1, 'rgba(60,140,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, -22, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function frontTyre(ctx: CanvasRenderingContext2D, side: number, wheel: number, spin: number) {
  const thick = 30
  const dia = 56
  const yaw = wheel * 0.62
  const rearW = thick * Math.cos(yaw)
  const sideW = dia * Math.abs(Math.sin(yaw))
  const total = rearW + sideW
  const cx = side * 160
  const cy = -58
  // Turning left shows the right sidewall, and the other way round.
  const sideOnRight = yaw < 0
  const left = cx - total / 2
  const rearX = sideOnRight ? left : left + sideW
  const sideX = sideOnRight ? left + rearW : left

  ctx.fillStyle = '#05070d'
  roundRect(ctx, rearX, cy - dia / 2, rearW, dia, 7)
  if (sideW < 3) return
  ctx.fillStyle = '#1b2233'
  roundRect(ctx, sideX, cy - dia / 2, sideW, dia, 7)

  // Rim, squashed to match the yaw so it reads as a turned wheel.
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
  ctx.fillRect(cx - 150 * sx, baseY - 4 * sy, 300 * sx, 8 * sy)
  ctx.fillStyle = '#080b14'
  ctx.fillRect(cx - 158 * sx, baseY - 64 * sy, 50 * sx, 58 * sy)
  ctx.fillRect(cx + 108 * sx, baseY - 64 * sy, 50 * sx, 58 * sy)
  ctx.fillStyle = pal.mid
  ctx.fillRect(cx - 150 * sx, baseY - 90 * sy, 300 * sx, 72 * sy)
  ctx.fillStyle = '#16264a'
  ctx.fillRect(cx - 90 * sx, baseY - 146 * sy, 180 * sx, 56 * sy)
  ctx.fillStyle = pal.wing
  ctx.fillRect(cx - 146 * sx, baseY - 126 * sy, 292 * sx, 14 * sy)
  ctx.fillStyle = reversing ? '#f4f8ff' : pal.light
  ctx.fillRect(cx - 130 * sx, baseY - 70 * sy, 260 * sx, 11 * sy)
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
