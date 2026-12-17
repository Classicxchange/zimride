// Tilt steering for phones.
//
// Gravity is read from the accelerometer (smooth, no angle flips) and projected onto the
// screen's "right" axis. That single number grows when you twist the phone like a steering
// wheel and also when you dip one edge, at any holding angle. The neutral position is
// captured when the race starts, so it works however you happen to hold the phone.

export type TiltStatus = 'off' | 'waiting' | 'active' | 'denied' | 'unavailable'

type PermissionRequest = { requestPermission?: () => Promise<'granted' | 'denied'> }
type Vec3 = [number, number, number]

const rad = (d: number) => (d * Math.PI) / 180
const DEAD_ZONE = Math.sin(rad(2.5))
const FULL_LOCK = Math.sin(rad(20))

function screenAngle(): number {
  const raw = typeof screen !== 'undefined' && screen.orientation ? screen.orientation.angle : window.orientation
  return (((raw ?? 0) % 360) + 360) % 360
}

/** World-up in device coordinates from a deviceorientation reading. */
export function upFromOrientation(beta: number, gamma: number): Vec3 {
  const b = rad(beta)
  const g = rad(gamma)
  return [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]
}

/** How far "up" leans toward the right-hand side of the screen, for a given screen angle. */
export function rightLean(up: Vec3, angle: number): number {
  switch (angle) {
    case 90:
      return -up[1]
    case 180:
      return -up[0]
    case 270:
      return up[1]
    default:
      return up[0]
  }
}

/** Steering in -1..1 (positive = right) from a lean value relative to the neutral one. */
export function steerFromLean(lean: number, neutral: number): number {
  // Up leans left when the phone turns or dips right, so flip the sign.
  const d = -(lean - neutral)
  if (Math.abs(d) < DEAD_ZONE) return 0
  return Math.sign(d) * Math.min(1, (Math.abs(d) - DEAD_ZONE) / (FULL_LOCK - DEAD_ZONE))
}

const normalize = (v: Vec3): Vec3 | null => {
  const m = Math.hypot(v[0], v[1], v[2])
  return m < 1e-6 ? null : [v[0] / m, v[1] / m, v[2] / m]
}

export class Tilt {
  status: TiltStatus = 'off'
  /** Set while the game is drawn turned a quarter turn on an upright phone. */
  contentRotated = false
  onStatus: (s: TiltStatus) => void = () => {}
  onSteer: (v: number) => void = () => {}

  private listening = false
  private timer = 0
  private neutral = 0
  private lean = 0
  private grav: Vec3 | null = null
  private orientationUp: Vec3 | null = null
  private motionSeen = false
  // Browsers disagree on the accelerometer's sign, so it is checked against the orientation sensor.
  private sign = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) ? -1 : 1
  private votes = 0

  private angle() {
    return (screenAngle() + (this.contentRotated ? 90 : 0)) % 360
  }

  private set(s: TiltStatus) {
    this.status = s
    this.onStatus(s)
  }

  private alive() {
    if (this.status !== 'active') this.set('active')
    window.clearTimeout(this.timer)
  }

  private publish(up: Vec3) {
    const target = rightLean(up, this.angle())
    this.lean += (target - this.lean) * 0.3
    this.onSteer(steerFromLean(this.lean, this.neutral))
  }

  private onOrientation = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return
    this.alive()
    this.orientationUp = upFromOrientation(e.beta, e.gamma)
    if (!this.motionSeen) this.publish(this.orientationUp)
  }

  private onMotion = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity
    if (!a || a.x === null || a.y === null || a.z === null) return
    this.alive()
    this.motionSeen = true
    const raw: Vec3 = [a.x, a.y, a.z]
    const prev = this.grav
    const smooth: Vec3 = prev ? [prev[0] * 0.6 + raw[0] * 0.4, prev[1] * 0.6 + raw[1] * 0.4, prev[2] * 0.6 + raw[2] * 0.4] : raw
    this.grav = smooth
    const unit = normalize(smooth)
    if (!unit) return
    if (this.orientationUp) {
      const dot = unit[0] * this.orientationUp[0] + unit[1] * this.orientationUp[1] + unit[2] * this.orientationUp[2]
      if (Math.abs(dot) > 0.6) {
        this.votes = Math.max(-80, Math.min(80, this.votes + Math.sign(dot)))
        if (Math.abs(this.votes) >= 5) this.sign = this.votes > 0 ? 1 : -1
      }
    }
    this.publish([unit[0] * this.sign, unit[1] * this.sign, unit[2] * this.sign])
  }

  /** Call from a tap: iOS only shows its motion prompt in response to a user gesture. */
  async enable() {
    if (this.listening) return
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      this.set('unavailable')
      return
    }
    const requests = [
      (window.DeviceOrientationEvent as unknown as PermissionRequest).requestPermission,
      typeof DeviceMotionEvent !== 'undefined' ? (DeviceMotionEvent as unknown as PermissionRequest).requestPermission : undefined,
    ]
    const request = requests.find((r) => typeof r === 'function')
    if (request) {
      try {
        if ((await request.call(window.DeviceOrientationEvent)) !== 'granted') {
          this.set('denied')
          return
        }
      } catch {
        this.set('denied')
        return
      }
    }
    this.listening = true
    this.set('waiting')
    window.addEventListener('deviceorientation', this.onOrientation)
    window.addEventListener('devicemotion', this.onMotion)
    // No readings at all (desktop, or sensors blocked in an embedded view).
    this.timer = window.setTimeout(() => {
      if (this.status !== 'active') this.set('unavailable')
    }, 2500)
  }

  /** Treat the way the phone is held right now as "straight ahead". */
  calibrate() {
    this.neutral = this.lean
  }

  disable() {
    window.clearTimeout(this.timer)
    window.removeEventListener('deviceorientation', this.onOrientation)
    window.removeEventListener('devicemotion', this.onMotion)
    this.listening = false
    this.neutral = 0
    this.onSteer(0)
  }
}
