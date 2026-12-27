import { MathUtils, Ray, Vector3 } from 'three'
import { Capsule } from 'three/addons/math/Capsule.js'
import type { Octree } from 'three/addons/math/Octree.js'

const RADIUS = 0.35
const HEIGHT = 1.7
const RUN_SPEED = 6.5
const GRAVITY = 24
const JUMP_SPEED = 8.8
/** How quickly she reaches full speed; lower in the air so jumps feel committed. */
const GROUND_GRIP = 14
const AIR_GRIP = 5
/** Presses her onto the ground so she doesn't skip when she sets off downhill. */
const GROUND_HOLD = 0.5
/** Forgiveness for pressing jump slightly late or slightly early, in seconds. */
const LATE_JUMP = 0.12
const EARLY_JUMP = 0.12
/** Small steps stop her passing through walls when the frame rate drops. */
const MAX_STEP = 1 / 120
const MAX_FRAME = 0.25
const FALL_LIMIT = 25
/** Zero gravity: hold jump to rise, let go to sink slowly. */
const FLOAT = { rise: 3.4, sink: -0.9, ceiling: 9.5, softness: 5 }
/** The gentle way down once zero gravity runs out. */
const DRIFT_SPEED = -2.6
/** Anything flatter than this counts as ground rather than a wall. */
const GROUND_NORMAL = 0.6
const DOWN = new Vector3(0, -1, 0)

export interface PlayerControl {
  x: number
  z: number
  jump: boolean
  jumpHeld?: boolean
  /** Zero gravity is working. */
  floating?: boolean
  /** Height of something holding her up, such as her bubble on the water. */
  heldUpAt?: number | null
}

export type Ground = Pick<Octree, 'capsuleIntersect' | 'rayIntersect'>

export class Player {
  /** Where her feet are. */
  readonly position = new Vector3()
  readonly velocity = new Vector3()
  grounded = false
  private readonly body: Capsule
  private readonly lastSafe = new Vector3()
  private sinceGrounded = Infinity
  private drifting = false
  private sinceJumpPressed = Infinity

  constructor(private readonly ground: Ground, start: Vector3) {
    this.body = new Capsule(new Vector3(), new Vector3(), RADIUS)
    this.moveTo(start)
  }

  returnToSafety(): void {
    this.moveTo(this.lastSafe.clone())
  }

  moveTo(feet: Vector3): void {
    this.drifting = false
    this.body.start.copy(feet).y += RADIUS
    this.body.end.copy(feet).y += HEIGHT - RADIUS
    this.velocity.set(0, 0, 0)
    this.position.copy(feet)
    this.lastSafe.copy(feet)
  }

  update(dt: number, control: PlayerControl): void {
    if (control.jump) this.sinceJumpPressed = 0
    const frame = Math.min(dt, MAX_FRAME)
    const steps = Math.ceil(frame / MAX_STEP)
    for (let i = 0; i < steps; i++) this.step(frame / steps, control)
    if (this.grounded && this.isFootingSolid()) this.lastSafe.copy(this.position)
    if (this.position.y < this.lastSafe.y - FALL_LIMIT) this.returnToSafety()
  }

  private step(dt: number, control: PlayerControl): void {
    const push = Math.max(1, Math.hypot(control.x, control.z))
    const grip = 1 - Math.exp(-(this.grounded ? GROUND_GRIP : AIR_GRIP) * dt)
    this.velocity.x += ((control.x / push) * RUN_SPEED - this.velocity.x) * grip
    this.velocity.z += ((control.z / push) * RUN_SPEED - this.velocity.z) * grip
    if (control.floating && !(this.grounded && !control.jumpHeld)) {
      const rising = control.jumpHeld && this.position.y < this.lastSafe.y + FLOAT.ceiling
      this.velocity.y = MathUtils.damp(this.velocity.y, rising ? FLOAT.rise : FLOAT.sink, FLOAT.softness, dt)
      this.drifting = true
    } else {
      this.velocity.y -= GRAVITY * dt + (this.grounded ? GROUND_HOLD : 0)
      if (this.drifting) this.velocity.y = Math.max(this.velocity.y, DRIFT_SPEED)
    }

    if (this.sinceJumpPressed <= EARLY_JUMP && this.sinceGrounded <= LATE_JUMP) {
      this.velocity.y = JUMP_SPEED
      this.sinceJumpPressed = Infinity
      this.sinceGrounded = Infinity
    }
    this.sinceJumpPressed += dt
    this.sinceGrounded += dt

    this.body.translate(this.velocity.clone().multiplyScalar(dt))
    this.collide()
    const support = control.heldUpAt ?? null
    if (support !== null && this.body.start.y - RADIUS <= support && this.velocity.y <= 0) {
      this.body.translate(new Vector3(0, support - (this.body.start.y - RADIUS), 0))
      this.velocity.y = 0
      this.grounded = true
      this.sinceGrounded = 0
    }
    if (this.grounded) this.drifting = false
    this.position.copy(this.body.start).y -= RADIUS
  }

  private collide(): void {
    this.grounded = false
    const hit = this.ground.capsuleIntersect(this.body)
    if (!hit) return

    if (hit.normal.y > GROUND_NORMAL && this.velocity.y < 1) {
      this.grounded = true
      this.sinceGrounded = 0
      // Moving straight up out of the ground, not along its normal, stops her creeping downhill.
      this.body.translate(new Vector3(0, hit.depth / hit.normal.y, 0))
      const alongSlope = -(hit.normal.x * this.velocity.x + hit.normal.z * this.velocity.z) / hit.normal.y
      this.velocity.y = Math.min(0, alongSlope)
      return
    }

    const into = hit.normal.dot(this.velocity)
    if (into < 0) this.velocity.addScaledVector(hit.normal, -into)
    this.body.translate(hit.normal.clone().multiplyScalar(hit.depth))
  }

  /** False when she's only balancing on an edge, where she'd slip straight off again. */
  private isFootingSolid(): boolean {
    const hit = this.ground.rayIntersect(new Ray(this.position.clone().setY(this.position.y + 0.5), DOWN))
    return hit !== false && hit.distance < 0.8
  }
}
