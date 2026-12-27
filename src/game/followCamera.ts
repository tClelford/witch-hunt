import { MathUtils, Ray, Vector3, type PerspectiveCamera } from 'three'
import type { Octree } from 'three/addons/math/Octree.js'
import type { Stick } from './input'

const DISTANCE = 5.2
const LOOK_HEIGHT = 1.35
const WALL_GAP = 0.3
/** Radians. Positive looks down on her. */
const PITCH = { min: -0.25, max: 1.25, start: 0.28 }
/** Radians per second at full stick. */
const STICK_SPEED = 2.8

export class FollowCamera {
  /** 0 looks north, along -z. */
  yaw = 0
  private pitch = PITCH.start
  private distance = DISTANCE
  private readonly target = new Vector3()
  private started = false

  constructor(private readonly camera: PerspectiveCamera, private readonly walls: Octree) {}

  turn(yaw: number, pitch: number): void {
    this.yaw += yaw
    this.pitch = MathUtils.clamp(this.pitch + pitch, PITCH.min, PITCH.max)
  }

  update(dt: number, feet: Vector3, stick: Stick): void {
    this.turn(-stick.x * STICK_SPEED * dt, stick.y * STICK_SPEED * 0.7 * dt)

    const head = feet.clone().setY(feet.y + LOOK_HEIGHT)
    this.target.lerp(head, this.started ? 1 - Math.exp(-18 * dt) : 1)
    this.started = true

    const back = new Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch),
    )
    const hit = this.walls.rayIntersect(new Ray(this.target, back))
    const room = hit ? Math.min(DISTANCE, Math.max(0.6, hit.distance - WALL_GAP)) : DISTANCE
    // Jump in at once so a wall never blocks the view, but ease back out.
    this.distance = room < this.distance ? room : MathUtils.damp(this.distance, room, 4, dt)

    this.camera.position.copy(this.target).addScaledVector(back, this.distance)
    this.camera.lookAt(this.target)
  }
}
