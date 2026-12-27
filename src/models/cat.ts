import { CapsuleGeometry, ConeGeometry, Group, TorusGeometry } from 'three'
import { BALL, paint, part, withShadows } from './shapes'

const FUR = paint('#f2a154')
const STRIPE = paint('#b9652a')
const EYE = paint('#3a2430', 0.3)
const PINK = paint('#f08fa5')
const WHITE = paint('#fff8ec')

/** The striped cat from the drawing: big head, long neck and a curling tail. Faces +z. */
export class Cat {
  readonly object = new Group()
  private readonly head = new Group()
  private readonly tail = new Group()
  private readonly legs: Group[] = []
  private time = 0

  constructor() {
    this.object.add(
      part(new CapsuleGeometry(0.1, 0.3, 6, 14), FUR, [0, 0.3, -0.05], undefined, [Math.PI / 2, 0, 0]),
      part(new CapsuleGeometry(0.06, 0.16, 6, 12), FUR, [0, 0.42, 0.17], undefined, [0.35, 0, 0]),
    )
    for (const z of [-0.18, -0.07, 0.04]) this.object.add(part(new TorusGeometry(0.1, 0.014, 6, 18), STRIPE, [0, 0.3, z]))
    for (const [x, z] of [[-0.06, 0.13], [0.06, 0.13], [-0.06, -0.2], [0.06, -0.2]] as const) {
      const leg = new Group()
      leg.position.set(x, 0.27, z)
      leg.add(part(new CapsuleGeometry(0.034, 0.17, 4, 10), FUR, [0, -0.12, 0]), part(BALL, WHITE, [0, -0.23, 0.015], [0.042, 0.032, 0.055]))
      this.legs.push(leg)
      this.object.add(leg)
    }

    this.head.position.set(0, 0.64, 0.24)
    this.head.add(part(BALL, FUR, [0, 0, 0], [0.19, 0.17, 0.16]), part(BALL, WHITE, [0, -0.06, 0.12], [0.075, 0.05, 0.05]), part(BALL, PINK, [0, -0.03, 0.168], [0.018, 0.013, 0.012]))
    for (const side of [-1, 1]) {
      this.head.add(
        part(new ConeGeometry(0.07, 0.14, 4), FUR, [side * 0.11, 0.17, 0], [1, 1, 0.5], [0, 0, -side * 0.2]),
        part(new ConeGeometry(0.035, 0.08, 4), PINK, [side * 0.108, 0.16, 0.022], [1, 1, 0.5], [0, 0, -side * 0.2]),
        part(BALL, EYE, [side * 0.075, 0.02, 0.143], [0.026, 0.04, 0.014]),
        part(BALL, WHITE, [side * 0.075 - 0.008, 0.035, 0.156], [0.008, 0.01, 0.005]),
      )
      for (const tilt of [-0.18, 0.12]) {
        this.head.add(part(new CapsuleGeometry(0.004, 0.13, 2, 6), WHITE, [side * 0.18, -0.055 + tilt * 0.12, 0.1], undefined, [0, 0, Math.PI / 2 + side * tilt]))
      }
    }
    for (const x of [-0.05, 0, 0.05]) this.head.add(part(new CapsuleGeometry(0.01, 0.05, 3, 8), STRIPE, [x, 0.145, 0.075], undefined, [-0.75, 0, 0]))

    this.tail.position.set(0, 0.34, -0.28)
    for (let i = 0; i < 8; i++) {
      const bend = i * 0.34
      this.tail.add(part(BALL, i % 2 ? STRIPE : FUR, [0, Math.sin(bend) * 0.2, -i * 0.036 - Math.sin(bend) * 0.03], [0.036, 0.036, 0.036]))
    }
    this.object.add(this.tail, this.head)
    withShadows(this.object)
  }

  update(dt: number, moving: boolean): void {
    this.time += dt
    const step = moving ? Math.sin(this.time * 16) * 0.7 : 0
    this.legs.forEach((leg, i) => { leg.rotation.x = i % 3 === 0 ? step : -step })
    this.tail.rotation.z = Math.sin(this.time * 3) * 0.35
    this.head.rotation.z = Math.sin(this.time * 1.4) * 0.08
  }
}
