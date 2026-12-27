import {
  Color, DirectionalLight, Fog, HemisphereLight, PCFShadowMap, PerspectiveCamera, Scene, Timer, WebGLRenderer, type Vector3,
} from 'three'

const SUN_OFFSET = { x: 9, y: 18, z: 11 }

/** The renderer, soft forest sunlight and camera shared by every screen. */
export class Stage {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(50, 1, 0.1, 300)
  readonly canvas: HTMLCanvasElement
  private readonly renderer = new WebGLRenderer({ antialias: true })
  private readonly sun = new DirectionalLight('#fff0d0', 2.1)

  constructor(container: HTMLElement, sky: string) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.canvas = this.renderer.domElement
    container.append(this.canvas)

    this.scene.background = new Color(sky)
    this.scene.fog = new Fog(sky, 35, 110)
    this.scene.add(new HemisphereLight('#f4f8ff', '#f0dcc4', 2.3), this.sun, this.sun.target)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.normalBias = 0.03
    Object.assign(this.sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 })

    window.addEventListener('resize', () => this.resize())
    this.resize()
  }

  /** Keeps shadows sharp by only covering the space around her. */
  lightAround(point: Vector3): void {
    this.sun.position.set(point.x + SUN_OFFSET.x, point.y + SUN_OFFSET.y, point.z + SUN_OFFSET.z)
    this.sun.target.position.copy(point)
  }

  start(frame: (dt: number) => void): void {
    const timer = new Timer()
    // Stops a long gap being counted as one huge frame after switching tabs.
    timer.connect(document)
    this.renderer.setAnimationLoop((time) => {
      timer.update(time)
      frame(timer.getDelta())
      this.renderer.render(this.scene, this.camera)
    })
  }

  private resize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }
}
