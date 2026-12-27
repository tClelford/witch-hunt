import { MathUtils, Vector3 } from 'three'
import type { WitchJob } from '../rules/levelRun'

const SIGHT_DISTANCE = 13
const SIGHT_HALF_ANGLE = MathUtils.degToRad(60)
/** Radians per second. */
const TURN_SPEED = 3.6
const WALK_SPEED = 1.9
const ARRIVED = 0.7
/** Seconds. */
const TIME = {
  /** The "huh?" before the first spider, so she can be dodged. */
  firstThrow: 0.8,
  betweenThrows: 1.9,
  memory: 0.3,
  shrug: 1.6,
  listen: 2.6,
  eat: 1.4,
}

export type GoonState = 'busy' | 'attacking' | 'distracted' | 'listening' | 'tempted' | 'eating'

export interface Senses {
  /** Where the Good Witch is. */
  target: Vector3
  /** Nothing is hiding her from this witch. */
  clear: boolean
  /** The nearest apple this witch could walk to. */
  apple: Vector3 | null
}

interface GoonOptions {
  id: string
  job: WitchJob
  position: Vector3
  /** Radians. 0 faces south, a quarter turn faces east. */
  facing: number
}

export class Goon {
  readonly id: string
  readonly job: WitchJob
  readonly position: Vector3
  facing: number
  state: GoonState = 'busy'
  walking = false
  private readonly home: Vector3
  private readonly homeFacing: number
  /** Seconds left in the current state, where that matters. */
  private timer = 0
  private untilThrow = 0
  private sinceSeen = Infinity
  private noise = new Vector3()

  constructor({ id, job, position, facing }: GoonOptions) {
    this.id = id
    this.job = job
    this.position = position.clone()
    this.facing = facing
    this.home = position.clone()
    this.homeFacing = facing
  }

  /** Close enough and in front of her, whether or not something is in the way. */
  isLookingTowards(target: Vector3): boolean {
    if (this.position.distanceTo(target) > SIGHT_DISTANCE) return false
    return Math.abs(angleBetween(this.facing, this.directionTo(target))) < SIGHT_HALF_ANGLE
  }

  hear(noise: Vector3): void {
    if (this.state === 'attacking' || this.state === 'eating') return
    this.noise.copy(noise)
    this.enter('listening', TIME.listen)
  }

  update(dt: number, { target, clear, apple }: Senses): 'throw' | 'ate' | null {
    this.walking = false
    this.timer -= dt
    const sees = clear && this.isLookingTowards(target)
    this.sinceSeen = sees ? 0 : this.sinceSeen + dt

    if (this.state === 'eating') {
      if (this.timer > 0) return null
      this.timer = Infinity
      return 'ate'
    }

    if (this.state === 'attacking') {
      if (this.sinceSeen > TIME.memory) {
        this.enter('distracted', TIME.shrug)
        return null
      }
      this.turnTo(this.directionTo(target), dt)
      this.untilThrow -= dt
      if (this.untilThrow > 0 || !sees) return null
      this.untilThrow = TIME.betweenThrows
      return 'throw'
    }

    if (sees) {
      this.enter('attacking', 0)
      this.untilThrow = TIME.firstThrow
      return null
    }
    if (this.state === 'listening' || this.state === 'distracted') {
      if (this.state === 'listening') this.turnTo(this.directionTo(this.noise), dt)
      if (this.timer <= 0) this.state = 'busy'
      return null
    }
    if (apple) {
      this.state = 'tempted'
      if (this.walkTo(apple, dt)) this.enter('eating', TIME.eat)
      return null
    }
    this.state = 'busy'
    if (this.walkTo(this.home, dt, 0.1)) this.turnTo(this.homeFacing, dt)
    return null
  }

  private enter(state: GoonState, seconds: number): void {
    this.state = state
    this.timer = seconds
  }

  private directionTo(point: Vector3): number {
    return Math.atan2(point.x - this.position.x, point.z - this.position.z)
  }

  private turnTo(angle: number, dt: number): void {
    this.facing += MathUtils.clamp(angleBetween(this.facing, angle), -TURN_SPEED * dt, TURN_SPEED * dt)
  }

  /** True once she's there. */
  private walkTo(point: Vector3, dt: number, closeEnough = ARRIVED): boolean {
    const away = point.clone().sub(this.position).setY(0)
    if (away.length() <= closeEnough) return true
    this.walking = true
    this.turnTo(this.directionTo(point), dt)
    this.position.add(away.setLength(Math.min(WALK_SPEED * dt, away.length())))
    return false
  }
}

/** The shortest turn from one direction to another. */
export function angleBetween(from: number, to: number): number {
  return MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI
}
