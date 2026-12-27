import { Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, SphereGeometry, type Vector3 } from 'three'

const MOST = 400
const HIDDEN = new Matrix4().makeScale(0, 0, 0)

interface Sparkle {
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  size: number
  age: number
  life: number
}

/** Puffs, splashes and glitter. The oldest is reused once there are too many. */
export class Sparkles {
  readonly object = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshBasicMaterial(), MOST)
  private readonly sparkles: (Sparkle | null)[] = Array.from({ length: MOST }, () => null)
  private next = 0
  private untilTrail = 0

  constructor() {
    this.object.instanceMatrix.setUsage(DynamicDrawUsage)
    this.object.frustumCulled = false
    for (let i = 0; i < MOST; i++) {
      this.object.setMatrixAt(i, HIDDEN)
      this.object.setColorAt(i, new Color('#ffffff'))
    }
  }

  burst(at: Vector3, colours: readonly string[], count: number, speed: number, size = 0.14): void {
    for (let i = 0; i < count; i++) {
      const turn = Math.random() * Math.PI * 2
      const lift = Math.random() * 1.2 - 0.2
      const push = speed * (0.4 + Math.random() * 0.6)
      this.add({
        x: at.x, y: at.y + 0.2, z: at.z,
        vx: Math.sin(turn) * push, vy: lift * push, vz: Math.cos(turn) * push,
        size: size * (0.5 + Math.random()), age: 0, life: 0.5 + Math.random() * 0.5,
      }, colours[i % colours.length]!)
    }
  }

  /** A ring of frosty wind that spreads outwards. */
  swirl(at: Vector3, colours: readonly string[]): void {
    for (let i = 0; i < 120; i++) {
      const turn = (i / 120) * Math.PI * 8
      const push = 4 + (i % 10) * 0.5
      this.add({
        x: at.x + Math.sin(turn), y: at.y + 0.2 + (i % 12) * 0.17, z: at.z + Math.cos(turn),
        vx: Math.sin(turn + 0.9) * push, vy: 0.8, vz: Math.cos(turn + 0.9) * push,
        size: 0.13, age: 0, life: 0.9 + (i % 7) * 0.1,
      }, colours[i % colours.length]!)
    }
  }

  trail(at: Vector3, colour: string): void {
    if (this.untilTrail > 0) return
    this.untilTrail = 0.05
    this.add({
      x: at.x + (Math.random() - 0.5) * 0.8, y: at.y + Math.random() * 0.4, z: at.z + (Math.random() - 0.5) * 0.8,
      vx: 0, vy: -0.4, vz: 0, size: 0.07, age: 0, life: 0.8,
    }, colour)
  }

  update(dt: number): void {
    this.untilTrail -= dt
    const matrix = new Matrix4()
    this.sparkles.forEach((sparkle, i) => {
      if (!sparkle) return
      sparkle.age += dt
      if (sparkle.age >= sparkle.life) {
        this.sparkles[i] = null
        this.object.setMatrixAt(i, HIDDEN)
        return
      }
      const drag = Math.exp(-2.4 * dt)
      sparkle.vx *= drag
      sparkle.vy = sparkle.vy * drag - 2 * dt
      sparkle.vz *= drag
      sparkle.x += sparkle.vx * dt
      sparkle.y += sparkle.vy * dt
      sparkle.z += sparkle.vz * dt
      const size = sparkle.size * (1 - sparkle.age / sparkle.life)
      this.object.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(sparkle.x, sparkle.y, sparkle.z))
    })
    this.object.instanceMatrix.needsUpdate = true
  }

  private add(sparkle: Sparkle, colour: string): void {
    this.sparkles[this.next] = sparkle
    this.object.setColorAt(this.next, new Color(colour))
    if (this.object.instanceColor) this.object.instanceColor.needsUpdate = true
    this.next = (this.next + 1) % MOST
  }
}
