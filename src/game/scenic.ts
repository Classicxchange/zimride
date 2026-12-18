// Painters for the scenic backdrops: jagged peaks, rolling wooded hills and desert mesas.
// Every layer tiles across PERIOD pixels so it can scroll forever.

export const PERIOD = 1920
export const LAYER_H = 380

export interface ScenicOpts {
  seed: number
  color: string
  amp?: number
  base?: number
  freq?: [number, number, number]
  count?: number
  snow?: boolean
  treeColors?: string[]
  treeSize?: number
  treeDensity?: number
  strata?: string
}

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function paintPeaks(ctx: CanvasRenderingContext2D, o: ScenicOpts) {
  const r = rng(o.seed)
  const n = o.count ?? 7
  const B = LAYER_H
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * (PERIOD / n) + (r() - 0.5) * 120
    const w = 280 + r() * 240
    const h = (o.amp ?? 200) * (0.62 + 0.38 * r())
    // Jagged left and right slopes, built once so both wraps match.
    const left: Array<[number, number]> = []
    const right: Array<[number, number]> = []
    for (let k = 1; k <= 6; k++) {
      const t = k / 6
      left.push([-w / 2 + (w / 2) * t + (r() - 0.5) * 14, -h * t ** 0.85 + (r() - 0.5) * 12 * (1 - t)])
      right.push([w / 2 - (w / 2) * t + (r() - 0.5) * 14, -h * t ** 0.85 + (r() - 0.5) * 12 * (1 - t)])
    }
    const draw = (dx: number) => {
      ctx.save()
      ctx.translate(cx + dx, B)
      const grad = ctx.createLinearGradient(0, -h, 0, 0)
      grad.addColorStop(0, o.color)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = o.color
      ctx.beginPath()
      ctx.moveTo(-w / 2, 0)
      for (const [x, y] of left) ctx.lineTo(x, y)
      for (const [x, y] of [...right].reverse().slice(1)) ctx.lineTo(x, y)
      ctx.lineTo(w / 2, 0)
      ctx.closePath()
      ctx.fill()
      // Sunlit left face, shadowed right face.
      ctx.fillStyle = 'rgba(255,255,255,0.12)'
      ctx.beginPath()
      ctx.moveTo(-w / 2, 0)
      for (const [x, y] of left) ctx.lineTo(x, y)
      ctx.lineTo(0, 0)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(10,20,50,0.25)'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(left[left.length - 1][0], left[left.length - 1][1])
      for (const [x, y] of [...right].reverse().slice(1)) ctx.lineTo(x, y)
      ctx.lineTo(w / 2, 0)
      ctx.closePath()
      ctx.fill()
      if (o.snow) {
        const cap = h * 0.36
        ctx.fillStyle = '#f4f8ff'
        ctx.beginPath()
        ctx.moveTo(left[left.length - 1][0] + 4, -cap)
        ctx.lineTo(left[left.length - 1][0], left[left.length - 1][1])
        for (const [x, y] of [...right].reverse().slice(1)) if (y < -cap) ctx.lineTo(x, y)
        ctx.lineTo(right[right.length - 2][0] - 2, -cap)
        for (let k = 0; k < 6; k++) ctx.lineTo(right[right.length - 2][0] - 2 - ((k + 1) * (w * 0.2)) / 6, -cap + (k % 2 ? 18 : 4))
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = grad
      ctx.globalAlpha = 0.18
      ctx.fillRect(-w / 2, -h, w, h)
      ctx.globalAlpha = 1
      ctx.restore()
    }
    draw(0)
    if (cx + w / 2 > PERIOD) draw(-PERIOD)
    if (cx - w / 2 < 0) draw(PERIOD)
  }
  ctx.fillStyle = o.color
  ctx.fillRect(0, B - 4, PERIOD, 4)
}

export function paintHills(ctx: CanvasRenderingContext2D, o: ScenicOpts) {
  const [a, b, c] = o.freq ?? [2, 5, 9]
  const k = (Math.PI * 2) / PERIOD
  const B = LAYER_H
  const edge = (x: number) =>
    B - (o.base ?? 20) - (o.amp ?? 100) * (0.62 * (0.5 + 0.5 * Math.sin(a * k * x + 0.7)) + 0.28 * (0.5 + 0.5 * Math.sin(b * k * x + 2.1)) + 0.1 * Math.sin(c * k * x))
  const body = ctx.createLinearGradient(0, B - (o.base ?? 20) - (o.amp ?? 100), 0, B)
  body.addColorStop(0, o.color)
  body.addColorStop(1, 'rgba(0,0,0,0.25)')
  ctx.fillStyle = o.color
  ctx.beginPath()
  ctx.moveTo(0, B)
  for (let x = 0; x <= PERIOD; x += 6) ctx.lineTo(x, edge(x))
  ctx.lineTo(PERIOD, B)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = body
  ctx.globalAlpha = 0.35
  ctx.fill()
  ctx.globalAlpha = 1
  // Sunlit crest line
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, edge(0) + 1)
  for (let x = 6; x <= PERIOD; x += 6) ctx.lineTo(x, edge(x) + 1)
  ctx.stroke()

  const trees = o.treeColors
  if (trees && trees.length) {
    const r = rng(o.seed + 5)
    const size = o.treeSize ?? 9
    const total = Math.floor(((o.treeDensity ?? 1) * PERIOD) / 14)
    const list = Array.from({ length: total }, () => ({ x: r() * PERIOD, d: r(), c: trees[Math.floor(r() * trees.length)], s: size * (0.7 + 0.7 * r()) }))
    list.sort((p, q) => p.d - q.d)
    for (const t of list) {
      const y = edge(t.x) + 2 + t.d * 40
      for (const dx of [0, -PERIOD, PERIOD]) {
        if (t.x + dx < -20 || t.x + dx > PERIOD + 20) continue
        ctx.fillStyle = '#2a2018'
        ctx.fillRect(t.x + dx - 1, y - t.s * 0.4, 2, t.s * 0.5)
        ctx.fillStyle = t.c
        ctx.beginPath()
        ctx.arc(t.x + dx, y - t.s * 0.9, t.s * 0.75, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.14)'
        ctx.beginPath()
        ctx.arc(t.x + dx - t.s * 0.22, y - t.s * 1.1, t.s * 0.38, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.fillStyle = o.color
  ctx.fillRect(0, B - 4, PERIOD, 4)
}

export function paintMesas(ctx: CanvasRenderingContext2D, o: ScenicOpts) {
  const r = rng(o.seed)
  const n = o.count ?? 6
  const B = LAYER_H
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * (PERIOD / n) + (r() - 0.5) * 140
    const w = 170 + r() * 170
    const h = (o.amp ?? 150) * (0.55 + 0.45 * r())
    const draw = (dx: number) => {
      ctx.save()
      ctx.translate(cx + dx, B)
      const tiers = 3
      for (let t = 0; t < tiers; t++) {
        const th = (h * (t === 0 ? 0.5 : t === 1 ? 0.3 : 0.2))
        const y0 = -h * (t === 0 ? 0 : t === 1 ? 0.5 : 0.8)
        const tw = w * (1 - t * 0.2)
        ctx.fillStyle = o.color
        ctx.beginPath()
        ctx.moveTo(-tw / 2 - 12, y0)
        ctx.lineTo(-tw / 2 + 6, y0 - th)
        ctx.lineTo(tw / 2 - 6, y0 - th)
        ctx.lineTo(tw / 2 + 12, y0)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = 'rgba(0,0,0,0.22)'
        ctx.beginPath()
        ctx.moveTo(tw * 0.1, y0)
        ctx.lineTo(tw * 0.1, y0 - th)
        ctx.lineTo(tw / 2 - 6, y0 - th)
        ctx.lineTo(tw / 2 + 12, y0)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.1)'
        ctx.fillRect(-tw / 2 + 4, y0 - th, tw * 0.5, 4)
        ctx.strokeStyle = o.strata ?? 'rgba(255,230,200,0.14)'
        ctx.lineWidth = 2
        for (let yy = y0 - 8; yy > y0 - th + 4; yy -= 11) {
          ctx.beginPath()
          ctx.moveTo(-tw / 2 + 2, yy)
          ctx.lineTo(tw / 2 - 2, yy)
          ctx.stroke()
        }
      }
      ctx.restore()
    }
    draw(0)
    if (cx + w / 2 + 20 > PERIOD) draw(-PERIOD)
    if (cx - w / 2 - 20 < 0) draw(PERIOD)
  }
  ctx.fillStyle = o.color
  ctx.fillRect(0, B - 6, PERIOD, 6)
}
