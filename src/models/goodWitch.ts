import {
  CanvasTexture, CapsuleGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, LatheGeometry,
  Mesh, MeshStandardMaterial, RepeatWrapping, SphereGeometry, SRGBColorSpace, Vector2, Vector3,
  type BufferGeometry, type Material,
} from 'three'
import type { ColourName, Colours } from './palette'
import { Swing } from './swing'

/** Built facing +z, with her feet at the origin. Her own right-hand side is -x. */
const HEAD_CENTRE = new Vector3(0, 1.42, 0)
const HEAD_RADIUS = 0.25
const HIP_HEIGHT = 0.74
const BALL = new SphereGeometry(1, 24, 18)

/** The braid starts at her right shoulder, passes behind her skirt and shows again on her left. */
const BRAID_PATH = new CatmullRomCurve3([
  new Vector3(-0.2, 1.32, -0.06),
  new Vector3(-0.33, 1.12, 0.02),
  new Vector3(-0.37, 0.92, -0.04),
  new Vector3(-0.26, 0.76, -0.27),
  new Vector3(0.02, 0.68, -0.4),
  new Vector3(0.33, 0.58, -0.25),
  new Vector3(0.45, 0.4, -0.04),
  new Vector3(0.46, 0.22, 0.04),
])
const BRAID_LINKS = 25

export interface Pose {
  /** Metres per second along the ground. */
  speed: number
  grounded: boolean
}

type Materials = Record<ColourName, MeshStandardMaterial>

export class GoodWitch {
  readonly object = new Group()
  private readonly materials: Materials
  private readonly body = new Group()
  private readonly head: Group
  private readonly face = new Group()
  private readonly legs: [Group, Group]
  private readonly arms: [Group, Group]
  private readonly braid: Group[] = []
  private readonly braidRest = BRAID_PATH.getSpacedPoints(BRAID_LINKS - 1)
  private swing: Swing | null = null
  private stride = 0
  private time = 0
  private airborne = 0

  constructor(colours: Colours) {
    const names = Object.keys(colours) as ColourName[]
    this.materials = Object.fromEntries(
      names.map((name) => [name, new MeshStandardMaterial({ color: colours[name], roughness: 0.75 })]),
    ) as Materials
    this.materials.eyes.roughness = 0.25
    this.materials.shoes.roughness = 0.45
    this.materials.skirt.map = plaid()

    this.legs = [this.buildLeg(-1), this.buildLeg(1)]
    this.arms = [this.buildArm(-1), this.buildArm(1)]
    this.head = this.buildHead()
    this.body.add(this.buildTorso(), this.buildSkirt(), this.head, ...this.arms)
    this.object.add(this.body, ...this.legs)
    this.buildBraid()

    this.object.traverse((part) => {
      part.castShadow = true
      part.receiveShadow = true
    })
    // The brim would leave her face in the dark.
    this.face.traverse((part) => { part.receiveShadow = false })
  }

  setColour(name: ColourName, colour: string): void {
    this.materials[name].color.set(colour)
  }

  /** Call after moving the object, so the braid can react to where she's gone. */
  update(dt: number, { speed, grounded }: Pose): void {
    this.time += dt
    this.stride += speed * dt * 2.1
    const running = Math.min(1, speed / 6)
    this.airborne += ((grounded ? 0 : 1) - this.airborne) * (1 - Math.exp(-14 * dt))
    const onGround = 1 - this.airborne

    const step = Math.sin(this.stride) * 0.95 * running * onGround
    this.legs[0].rotation.x = step - 0.7 * this.airborne
    this.legs[1].rotation.x = -step + 0.45 * this.airborne

    const breath = Math.sin(this.time * 2)
    this.arms[0].rotation.set(-step * 0.9, 0, -0.16 - 0.9 * this.airborne - 0.02 * breath)
    this.arms[1].rotation.set(step * 0.9, 0, 0.16 + 0.9 * this.airborne + 0.02 * breath)

    this.body.position.y = Math.abs(Math.cos(this.stride)) * 0.05 * running * onGround + breath * 0.004
    this.body.rotation.x = 0.12 * running
    this.head.rotation.x = -0.08 * running
    this.head.rotation.z = Math.sin(this.time * 0.9) * 0.025
    this.updateBraid(dt)
  }

  private buildTorso(): Group {
    const { blouse, skin, bows } = this.materials
    const torso = new Group()
    const profile = [[0, 0.76], [0.15, 0.76], [0.145, 0.88], [0.175, 1.04], [0.165, 1.12], [0.09, 1.17], [0, 1.18]]
    torso.add(
      part(lathe(profile), blouse),
      part(new CylinderGeometry(0.055, 0.065, 0.12, 16), skin, [0, 1.2, 0]),
    )
    const bow = this.bow(bows, 0.13)
    bow.position.set(0, 1.12, 0.15)
    bow.rotation.x = -0.2
    for (const [x, length, tilt] of [[-0.045, 0.3, -0.12], [0.045, 0.26, 0.16]] as const) {
      const ribbon = part(new CapsuleGeometry(0.024, length, 4, 10), bows, [x, 1.1 - length / 2, 0.185], [1, 1, 0.35])
      ribbon.rotation.z = tilt
      torso.add(ribbon)
    }
    torso.add(bow)
    return torso
  }

  private buildSkirt(): Group {
    const { skirt, socks } = this.materials
    const group = new Group()
    const top: [number, number] = [0.155, 0.86]
    const hem: [number, number] = [0.31, 0.55]
    group.add(part(lathe([[0.2, 0.57], hem, [0.265, 0.67], [0.205, 0.79], top, [0, 0.87]]), skirt))
    const scallops = 20
    for (let i = 0; i < scallops; i++) {
      const angle = (i / scallops) * Math.PI * 2
      const at: Triple = [Math.sin(angle) * hem[0], hem[1], Math.cos(angle) * hem[0]]
      const scallop = part(BALL, socks, at, [0.052, 0.045, 0.02])
      scallop.rotation.y = angle
      group.add(scallop)
    }
    return group
  }

  private buildLeg(side: -1 | 1): Group {
    const { skin, socks, shoes, bows, hatBand } = this.materials
    const leg = new Group()
    leg.position.set(side * 0.09, HIP_HEIGHT, 0)
    // Heights below are measured down from the hip.
    leg.add(
      part(new CylinderGeometry(0.07, 0.06, 0.4, 16), skin, [0, -0.18, 0]),
      part(lathe([[0.056, -0.68], [0.064, -0.6], [0.073, -0.48], [0.066, -0.37], [0.069, -0.355], [0, -0.355]]), socks),
      part(BALL, shoes, [0, -0.66, 0.045], [0.092, 0.075, 0.145]),
      part(BALL, socks, [0, -0.612, 0.085], [0.055, 0.03, 0.045]),
      part(new CapsuleGeometry(0.018, 0.13, 4, 8), shoes, [0, -0.588, 0.05], undefined, [0, 0, Math.PI / 2]),
      part(new CylinderGeometry(1, 1.04, 0.05, 28), hatBand, [0, -0.715, 0.045], [0.096, 1, 0.15]),
    )
    const bow = this.bow(bows, 0.062)
    bow.position.set(0, -0.375, 0.075)
    for (const tail of [-1, 1]) {
      const ribbon = part(new CapsuleGeometry(0.012, 0.055, 4, 8), bows, [tail * 0.02, -0.045, 0], [1, 1, 0.5])
      ribbon.rotation.z = tail * 0.3
      bow.add(ribbon)
    }
    leg.add(bow)
    return leg
  }

  private buildArm(side: -1 | 1): Group {
    const { blouse, skin, socks } = this.materials
    const arm = new Group()
    arm.position.set(side * 0.165, 1.09, 0)
    arm.add(
      part(new CapsuleGeometry(0.068, 0.12, 6, 16), blouse, [0, -0.06, 0]),
      part(new CapsuleGeometry(0.04, 0.27, 6, 14), skin, [0, -0.27, 0]),
      part(BALL, skin, [0, -0.44, 0.01], [0.048, 0.055, 0.045]),
    )
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2
      arm.add(part(BALL, socks, [Math.sin(angle) * 0.062, -0.17, Math.cos(angle) * 0.062], [0.026, 0.022, 0.026]))
    }
    return arm
  }

  private buildHead(): Group {
    const { skin, hair, eyes, freckles, bows, flowers } = this.materials
    const head = new Group()
    head.position.copy(HEAD_CENTRE)
    this.face.add(
      part(BALL, skin, [0, 0, 0], [HEAD_RADIUS, HEAD_RADIUS * 1.04, HEAD_RADIUS]),
      part(BALL, hair, [0, 0.045, -0.05], [0.272, 0.265, 0.255]),
    )

    for (const side of [-1, 1]) {
      const eye = onFace(side * 22, -4)
      eye.add(
        part(BALL, eyes, [0, 0, 0], [0.036, 0.058, 0.014]),
        part(BALL, flowers, [-0.011, 0.022, 0.012], [0.012, 0.015, 0.005]),
        part(BALL, flowers, [0.012, -0.02, 0.012], [0.006, 0.007, 0.004]),
        part(new CapsuleGeometry(0.007, 0.062, 3, 8), eyes, [side * 0.008, 0.06, 0.006], undefined, [0, 0, Math.PI / 2 + side * 0.12]),
      )
      this.face.add(eye, part(BALL, skin, [side * 0.258, -0.02, -0.01], [0.03, 0.05, 0.035]))

      const lock = part(BALL, hair, [side * 0.205, -0.08, 0.105], [0.042, 0.21, 0.055])
      lock.rotation.z = side * 0.1
      this.face.add(lock)

      const spots = [[9, -13], [14, -18], [19, -15], [24, -20], [29, -16], [33, -20], [16, -23]] as const
      for (const [yaw, pitch] of spots) {
        const freckle = onFace(side * yaw, pitch)
        freckle.add(part(BALL, freckles, [0, 0, 0], [0.0075, 0.0075, 0.003]))
        this.face.add(freckle)
      }
    }

    const nose = onFace(0, -12)
    nose.add(part(BALL, skin, [0, 0, 0.002], [0.014, 0.012, 0.014]))
    const mouth = onFace(0, -29)
    mouth.add(part(new CapsuleGeometry(0.0065, 0.026, 3, 8), bows, [0, 0, 0], undefined, [0, 0, Math.PI / 2]))
    this.face.add(nose, mouth)

    // The fringe is swept from a parting on her left.
    const fringe = [[-46, 20, 0.35], [-31, 23, 0.25], [-16, 25, 0.18], [-1, 27, 0.1], [14, 28, -0.1], [30, 25, -0.45], [45, 19, -0.5]] as const
    for (const [yaw, pitch, lean] of fringe) {
      const strand = onFace(yaw, pitch)
      strand.add(part(BALL, hair, [0, 0.02, 0.004], [0.044, 0.085, 0.022], [0, 0, lean]))
      this.face.add(strand)
    }

    head.add(this.face, this.buildHat())
    return head
  }

  private buildHat(): Group {
    const { hat, hatBand, flowers, bows } = this.materials
    const group = new Group()
    group.position.set(0, 0.185, -0.03)
    group.rotation.set(0.13, 0, 0.2)
    group.add(
      part(lathe([[0, 0.02], [0.2, 0.015], [0.36, -0.01], [0.5, 0.005], [0.575, 0.05], [0.58, 0.065], [0.5, 0.035], [0.36, 0.03], [0.2, 0.06], [0, 0.07]], 48), hat),
      part(new ConeGeometry(0.225, 0.74, 32), hat, [0, 0.41, 0]),
      part(new CylinderGeometry(0.205, 0.226, 0.075, 32), hatBand, [0, 0.09, 0]),
    )
    for (const [angle, size] of [[-34, 1.5], [36, 1.6], [66, 1.15]] as const) {
      const flower = new Group()
      const radians = (angle * Math.PI) / 180
      flower.position.set(Math.sin(radians) * 0.232, 0.125, Math.cos(radians) * 0.232)
      flower.rotation.y = radians
      flower.scale.setScalar(size)
      for (let petal = 0; petal < 5; petal++) {
        const turn = (petal / 5) * Math.PI * 2
        flower.add(part(BALL, flowers, [Math.sin(turn) * 0.036, Math.cos(turn) * 0.036, 0], [0.027, 0.027, 0.012]))
      }
      flower.add(part(BALL, bows, [0, 0, 0.01], [0.02, 0.02, 0.014]))
      group.add(flower)
    }
    return group
  }

  private bow(material: Material, size: number): Group {
    const bow = new Group()
    for (const side of [-1, 1]) {
      bow.add(part(BALL, material, [side * size * 0.62, size * 0.08, 0], [size * 0.6, size * 0.42, size * 0.25], [0, 0, side * 0.25]))
    }
    bow.add(part(BALL, material, [0, 0, size * 0.1], [size * 0.24, size * 0.26, size * 0.26]))
    return bow
  }

  private buildBraid(): void {
    const { hair, bows } = this.materials
    for (let i = 0; i < BRAID_LINKS; i++) {
      const link = new Group()
      const thickness = 0.074 - 0.024 * (i / BRAID_LINKS)
      if (i === BRAID_LINKS - 2) {
        link.add(part(BALL, bows, [0, 0, 0], [0.034, 0.03, 0.034]))
      } else if (i === BRAID_LINKS - 1) {
        link.add(part(BALL, hair, [0, -0.005, 0], [0.042, 0.085, 0.042]), part(BALL, hair, [0.012, -0.06, 0], [0.022, 0.06, 0.022]))
      } else {
        // Overlapping lobes that lean inwards, like the plaits in the drawing.
        for (const side of [-1, 1]) {
          link.add(part(BALL, hair, [side * thickness * 0.5, 0, 0], [thickness * 0.72, thickness * 0.95, thickness * 0.85], [0, 0, side * 0.5]))
        }
      }
      this.braid.push(link)
      this.object.add(link)
    }
  }

  private updateBraid(dt: number): void {
    this.object.updateWorldMatrix(true, false)
    const rest = this.braidRest.map((point) => this.object.localToWorld(point.clone()))
    this.swing ??= new Swing(rest)
    this.swing.update(dt, rest)
    const points = this.swing.points.map((point) => this.object.worldToLocal(point.clone()))
    this.braid.forEach((link, i) => {
      const above = points[Math.max(0, i - 1)]!
      const below = points[Math.min(points.length - 1, i + 1)]!
      link.position.copy(points[i]!)
      link.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), above.clone().sub(below).normalize())
    })
  }
}

type Triple = [number, number, number]

function part(geometry: BufferGeometry, material: Material, at: Triple = [0, 0, 0], scale: Triple = [1, 1, 1], turn: Triple = [0, 0, 0]): Mesh {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.scale.set(...scale)
  mesh.rotation.set(...turn)
  return mesh
}

/** Spins an outline of [radius, height] points into a solid. List the points from the bottom up. */
function lathe(outline: readonly (readonly number[])[], segments = 32): LatheGeometry {
  return new LatheGeometry(outline.map(([radius, height]) => new Vector2(radius, height)), segments)
}

/** A spot on the surface of her face, turned to look outwards. Degrees: yaw to her left, pitch upwards. */
function onFace(yaw: number, pitch: number): Group {
  const spot = new Group()
  spot.rotation.set((-pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0, 'YXZ')
  spot.position.set(0, 0, HEAD_RADIUS).applyEuler(spot.rotation)
  return spot
}

/** Dark lines on white, so that the skirt's own colour shows through. */
function plaid(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const draw = canvas.getContext('2d')!
  draw.fillStyle = '#ffffff'
  draw.fillRect(0, 0, 128, 128)
  for (const [at, width, colour] of [[20, 26, 'rgba(60,25,90,0.45)'], [64, 5, 'rgba(60,25,90,0.75)'], [80, 5, 'rgba(60,25,90,0.75)'], [106, 8, 'rgba(255,235,120,0.55)']] as const) {
    draw.fillStyle = colour
    draw.fillRect(at, 0, width, 128)
    draw.fillRect(0, at, 128, width)
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(10, 3)
  texture.colorSpace = SRGBColorSpace
  return texture
}
