// Screen-space effects: tyre smoke, ground spray, sparks, nitro flames, and weather.

type Kind = 'smoke' | 'spray' | 'spark' | 'flame'

interface Particle {
  kind: Kind
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  grow: number
  color: string
}

export interface CarFx {
  dt: number
  carX: number
  carY: number
  scale: number // car draw scale
  slip: number // 0..1, how hard the car is sliding through a bend
  steer: number // -1..1
  offroad: boolean
  groundColor: string
  boost: number // 0..1.5
  impact: number // 0..1, one-shot when you hit something
  speed: number // 0..1.4
  hover: number
}

const MAX_PARTICLES = 160
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export class Particles {
  private list: Particle[] = []
  private carry = 0

  private add(p: Particle) {
    if (this.list.length >= MAX_PARTICLES) this.list.shift()
    this.list.push(p)
  }

  step(fx: CarFx) {
    const { dt, carX, carY, scale } = fx
    const wheelDx = 133 * scale * 0.85
    const ground = carY - 4 * scale

    this.carry += dt
    const tick = 1 / 45
    while (this.carry > tick) {
      this.carry -= tick
      for (const side of [-1, 1]) {
        const wx = carX + side * wheelDx
        if (fx.slip > 0.5 && fx.speed > 0.35) {
          this.add({
            kind: 'smoke', x: wx + rnd(-6, 6), y: ground, vx: -fx.steer * rnd(30, 70) + rnd(-12, 12), vy: rnd(-40, -10),
            life: 0, max: rnd(0.5, 0.9), size: rnd(5, 9) * scale, grow: rnd(14, 26) * scale, color: '226,232,242',
          })
        }
        if (fx.offroad && fx.speed > 0.2) {
          this.add({
            kind: 'spray', x: wx + rnd(-8, 8), y: ground, vx: side * rnd(20, 90), vy: rnd(-190, -80),
            life: 0, max: rnd(0.35, 0.65), size: rnd(2.5, 5) * scale, grow: 0, color: fx.groundColor,
          })
        }
      }
      if (fx.boost > 0.2) {
        for (const side of [-1, 1]) {
          this.add({
            kind: 'flame', x: carX + side * 62 * scale * 0.85 + rnd(-3, 3), y: carY - fx.hover - 22 * scale, vx: rnd(-14, 14), vy: rnd(40, 110),
            life: 0, max: rnd(0.18, 0.34), size: rnd(5, 9) * scale * Math.min(1.6, fx.boost + 0.3), grow: rnd(22, 40) * scale,
            color: fx.boost > 1.2 ? '200,245,255' : '110,220,255',
          })
        }
      }
    }

    if (fx.impact > 0) {
      for (let i = 0; i < 16; i++) {
        this.add({
          kind: 'spark', x: carX + rnd(-90, 90) * scale * 0.5, y: carY - rnd(20, 70) * scale, vx: rnd(-260, 260), vy: rnd(-300, -40),
          life: 0, max: rnd(0.25, 0.55), size: rnd(1.5, 3), grow: 0, color: i % 2 ? '255,214,90' : '255,140,60',
        })
      }
    }

    for (const p of this.list) {
      p.life += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.kind === 'spray' || p.kind === 'spark') p.vy += 620 * dt
      p.size += p.grow * dt
    }
    this.list = this.list.filter((p) => p.life < p.max)
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.list) {
      const a = 1 - p.life / p.max
      if (p.kind === 'spark') {
        ctx.strokeStyle = `rgba(${p.color},${a})`
        ctx.lineWidth = p.size
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04)
        ctx.stroke()
      } else if (p.kind === 'spray') {
        ctx.globalAlpha = a
        ctx.fillStyle = p.color
        ctx.fillRect(p.x, p.y, p.size, p.size)
        ctx.globalAlpha = 1
      } else {
        ctx.fillStyle = `rgba(${p.color},${a * (p.kind === 'smoke' ? 0.4 : 0.8)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
}

export type Weather = 'none' | 'snow' | 'rain' | 'leaves'

// Weather is drawn as plain streaks and flakes, cheap enough to run on every frame.
export function drawWeather(ctx: CanvasRenderingContext2D, kind: Weather, w: number, h: number, t: number, speed: number) {
  if (kind === 'none') return
  const count = kind === 'rain' ? 70 : 60
  ctx.save()
  if (kind === 'rain') {
    ctx.strokeStyle = 'rgba(190,210,255,0.35)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const fall = 900 + (i % 5) * 120
      const x = (((i * 137.5 + t * (60 + speed * 140)) % w) + w) % w
      const y = (((i * 91.3 + t * fall) % h) + h) % h
      ctx.moveTo(x, y)
      ctx.lineTo(x - 6 - speed * 6, y + 18 + speed * 10)
    }
    ctx.stroke()
  } else if (kind === 'leaves') {
    const palette = ['rgba(224,103,42,0.9)', 'rgba(240,177,58,0.9)', 'rgba(194,74,31,0.9)']
    for (let i = 0; i < 40; i++) {
      const fall = 50 + (i % 5) * 26
      const x = (((i * 163.7 + Math.sin(t * 1.3 + i) * 40 - t * (30 + speed * 160)) % w) + w) % w
      const y = (((i * 77.3 + t * fall) % h) + h) % h
      ctx.fillStyle = palette[i % 3]
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(t * 2 + i)
      ctx.fillRect(-3, -2, 6, 4)
      ctx.restore()
    }
  } else {
    ctx.fillStyle = 'rgba(240,248,255,0.8)'
    for (let i = 0; i < count; i++) {
      const fall = 40 + (i % 6) * 22
      const x = (((i * 149.3 + Math.sin(t * 0.7 + i) * 24 - t * speed * 120) % w) + w) % w
      const y = (((i * 83.7 + t * fall) % h) + h) % h
      const r = 1 + (i % 3) * 0.7
      ctx.fillRect(x, y, r, r)
    }
  }
  ctx.restore()
}
