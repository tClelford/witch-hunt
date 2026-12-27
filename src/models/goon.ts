import { ConeGeometry, CylinderGeometry, Group, TorusGeometry } from 'three'
import type { GoonState } from '../game/goon'
import type { WitchJob } from '../rules/levelRun'
import { BALL, lathe, paint, part, withShadows } from './shapes'

const SKIN = paint('#8fbf6a')
const CLOTH = paint('#3a3342')
const PATCH = paint('#6b4a78')
const HAIR = paint('#a9a3b5')
const DARK = paint('#1f1a26', 0.4)
const EYE = paint('#ffe777', 0.4)
const WOOD = paint('#9b6b43')

/** A stand-in until there's a drawing: crooked black hat, green skin and a long nose. Faces +z. */
export class GoonModel {
  readonly object = new Group()
  private readonly body = new Group()
  private readonly head = new Group()
  private readonly hat = new Group()
  private readonly arms: [Group, Group] = [new Group(), new Group()]
  private time = Math.random() * 10
  private throwing = 0

  constructor(private readonly job: WitchJob) {
    this.body.add(
      part(lathe([[0.42, 0.06], [0.36, 0.3], [0.24, 0.7], [0.2, 0.95], [0.22, 1.05], [0.08, 1.14], [0, 1.15]], 20), CLOTH),
      part(BALL, DARK, [-0.14, 0.06, 0.24], [0.09, 0.07, 0.16]),
      part(BALL, DARK, [0.14, 0.06, 0.24], [0.09, 0.07, 0.16]),
      part(BALL, PATCH, [0.14, 0.42, 0.27], [0.09, 0.09, 0.03], [-0.3, 0.4, 0.3]),
      part(new TorusGeometry(0.2, 0.03, 8, 20), PATCH, [0, 0.92, 0], undefined, [Math.PI / 2, 0, 0]),
    )

    this.head.position.y = 1.33
    this.head.add(
      part(BALL, SKIN, [0, 0, 0], [0.23, 0.24, 0.22]),
      part(new ConeGeometry(0.05, 0.3, 12), SKIN, [0, -0.04, 0.32], undefined, [Math.PI / 2 + 0.25, 0, 0]),
      part(BALL, SKIN, [0.025, 0.0, 0.3], [0.022, 0.022, 0.022]),
      part(BALL, SKIN, [0, -0.2, 0.08], [0.1, 0.08, 0.1]),
      part(new TorusGeometry(0.07, 0.012, 6, 14, Math.PI), DARK, [0, -0.17, 0.17], undefined, [-0.3, 0, 0]),
      part(BALL, HAIR, [0, 0.03, -0.07], [0.25, 0.24, 0.21]),
    )
    for (const side of [-1, 1]) {
      this.head.add(
        part(BALL, EYE, [side * 0.09, 0.05, 0.185], [0.05, 0.045, 0.03]),
        part(BALL, DARK, [side * 0.08, 0.045, 0.21], [0.018, 0.024, 0.012]),
        part(BALL, DARK, [side * 0.095, 0.11, 0.19], [0.07, 0.014, 0.025], [0, 0, side * 0.35]),
      )
      for (const [x, length] of [[0.2, 0.2], [0.235, 0.15]] as const) {
        this.head.add(part(BALL, HAIR, [side * x, -0.14, 0.02 - x * 0.2], [0.03, length, 0.03], [0, 0, side * 0.15]))
      }
    }
    const { hat } = this
    hat.position.set(0, 0.17, -0.02)
    hat.rotation.set(-0.12, 0, -0.12)
    const tip = part(new ConeGeometry(0.11, 0.3, 14), DARK, [0.1, 0.44, 0], undefined, [0, 0, -0.75])
    hat.add(
      part(lathe([[0, 0], [0.42, 0.0], [0.45, 0.03], [0.2, 0.05], [0, 0.06]], 28), DARK),
      part(new CylinderGeometry(0.1, 0.2, 0.4, 18), DARK, [0.01, 0.2, 0], undefined, [0, 0, -0.08]),
      part(new CylinderGeometry(0.19, 0.205, 0.06, 18), PATCH, [0, 0.07, 0]),
      tip,
    )
    this.head.add(hat)
    this.body.add(this.head)

    this.arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1
      arm.position.set(side * 0.21, 1.0, 0)
      arm.add(
        part(new CylinderGeometry(0.055, 0.1, 0.36, 12), CLOTH, [0, -0.17, 0]),
        part(BALL, SKIN, [0, -0.4, 0], [0.05, 0.07, 0.05]),
      )
      this.body.add(arm)
    })
    if (job !== 'plot') this.arms[1].add(part(new CylinderGeometry(0.02, 0.02, 0.75, 8), WOOD, [0, -0.6, 0.05], undefined, [0.1, 0, 0]))
    this.object.add(this.body)
    withShadows(this.object)
  }

  /** All that's left of her once she's beaten. */
  takeHat(): Group {
    this.hat.removeFromParent()
    this.hat.rotation.set(0, 0, 0.08)
    return this.hat
  }

  /** Swings her arm for the moment a spider leaves her hand. */
  throwSpider(): void {
    this.throwing = 0.35
  }

  update(dt: number, state: GoonState, walking: boolean): void {
    this.time += dt
    this.throwing = Math.max(0, this.throwing - dt)
    const t = this.time
    const [left, right] = this.arms
    this.body.rotation.set(0, 0, walking ? Math.sin(t * 9) * 0.07 : 0)
    this.body.position.y = walking ? Math.abs(Math.sin(t * 9)) * 0.05 : 0
    this.head.rotation.set(0, 0, 0)

    if (state === 'attacking') {
      const lift = this.throwing > 0 ? -1.2 : -2.7
      right.rotation.set(lift, 0, -0.1)
      left.rotation.set(-0.7, 0, -0.5)
      this.body.rotation.x = 0.1
      this.body.position.y = Math.abs(Math.sin(t * 7)) * 0.04
    } else if (state === 'distracted') {
      // A big shrug.
      left.rotation.set(-0.9, 0, -0.9)
      right.rotation.set(-0.9, 0, 0.9)
      this.head.rotation.z = Math.sin(t * 3) * 0.2
    } else if (state === 'listening') {
      left.rotation.set(-0.2, 0, -0.2)
      right.rotation.set(-2.2, 0, 0.7)
      this.head.rotation.y = Math.sin(t * 2.5) * 0.5
    } else if (state === 'eating') {
      left.rotation.set(-2, 0, 0.35)
      right.rotation.set(-2, 0, -0.35)
      this.head.rotation.x = Math.sin(t * 16) * 0.12
    } else if (walking) {
      left.rotation.set(-1.3, 0, 0)
      right.rotation.set(-1.3, 0, 0)
    } else if (this.job === 'plot') {
      // Rubbing her hands together and cackling to herself.
      left.rotation.set(-1.15 + Math.sin(t * 7) * 0.08, 0, 0.55)
      right.rotation.set(-1.15 - Math.sin(t * 7) * 0.08, 0, -0.55)
      this.head.rotation.set(Math.sin(t * 1.3) > 0.6 ? Math.sin(t * 22) * 0.06 - 0.25 : 0.12, Math.sin(t * 0.7) * 0.3, 0)
    } else {
      left.rotation.set(-0.5, 0, -0.25)
      right.rotation.set(-1.1 + Math.sin(t * 2.6) * 0.18, 0, -0.35 + Math.cos(t * 2.6) * 0.22)
      this.head.rotation.x = 0.2
    }
  }
}
