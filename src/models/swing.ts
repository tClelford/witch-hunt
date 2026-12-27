import { Vector3 } from 'three'

const STIFFNESS = { top: 260, tip: 60 }
const DAMPING = 9
const MAX_STRAY = 0.35
const MAX_STEP = 1 / 120
const MAX_FRAME = 0.1

/** A chain of points that lag behind where they should hang, more so towards the tip. */
export class Swing {
  readonly points: Vector3[]
  private readonly velocities: Vector3[]

  constructor(rest: readonly Vector3[]) {
    this.points = rest.map((point) => point.clone())
    this.velocities = rest.map(() => new Vector3())
  }

  update(dt: number, rest: readonly Vector3[]): void {
    const frame = Math.min(dt, MAX_FRAME)
    const steps = Math.max(1, Math.ceil(frame / MAX_STEP))
    const step = frame / steps
    this.points.forEach((point, i) => {
      const home = rest[i]!
      const velocity = this.velocities[i]!
      const along = i / Math.max(1, this.points.length - 1)
      const stiffness = STIFFNESS.top + (STIFFNESS.tip - STIFFNESS.top) * along
      for (let n = 0; n < steps; n++) {
        velocity.addScaledVector(home.clone().sub(point), stiffness * step)
        velocity.multiplyScalar(Math.exp(-DAMPING * step))
        point.addScaledVector(velocity, step)
      }
      const stray = point.clone().sub(home)
      const limit = MAX_STRAY * (0.15 + 0.85 * along)
      if (stray.length() > limit) point.copy(home).add(stray.setLength(limit))
    })
  }
}
