import { MathUtils } from 'three'
import { Octree } from 'three/addons/math/Octree.js'
import { GoodWitch } from '../models/goodWitch'
import { loadColours } from '../models/palette'
import { FollowCamera } from './followCamera'
import { Input, relativeToCamera } from './input'
import { Player } from './player'
import { Stage } from './stage'
import { buildTestArea, TEST_AREA_START } from './testArea'

const MOUSE_SPEED = 0.0025

export function play(container: HTMLElement): void {
  const stage = new Stage(container, '#cfeaf5')
  const area = buildTestArea()
  const ground = new Octree().fromGraphNode(area)
  const witch = new GoodWitch(loadColours())
  stage.scene.add(area, witch.object)

  const player = new Player(ground, TEST_AREA_START)
  const follow = new FollowCamera(stage.camera, ground)
  const input = new Input(window, () => navigator.getGamepads())

  const hint = document.createElement('p')
  hint.className = 'hint'
  hint.textContent = 'Click to look around with the mouse. Move with WASD or the arrow keys, and jump with Space.'
  container.append(hint)

  // Browsers can refuse the mouse, for example straight after Escape. Clicking again works.
  stage.canvas.addEventListener('click', () => void Promise.resolve(stage.canvas.requestPointerLock()).catch(() => {}))
  document.addEventListener('pointerlockchange', () => {
    hint.hidden = document.pointerLockElement === stage.canvas
  })
  document.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== stage.canvas) return
    follow.turn(-event.movementX * MOUSE_SPEED, event.movementY * MOUSE_SPEED)
  })

  stage.start((dt) => {
    const { move, look, jump } = input.read()
    const direction = relativeToCamera(move, follow.yaw)
    player.update(dt, { ...direction, jump })

    witch.object.position.copy(player.position)
    if (Math.hypot(direction.x, direction.z) > 0.1) {
      const turn = MathUtils.euclideanModulo(Math.atan2(direction.x, direction.z) - witch.object.rotation.y + Math.PI, Math.PI * 2) - Math.PI
      witch.object.rotation.y += turn * (1 - Math.exp(-12 * dt))
    }
    witch.update(dt, { speed: Math.hypot(player.velocity.x, player.velocity.z), grounded: player.grounded })
    follow.update(dt, player.position, look)
    stage.lightAround(player.position)
  })
}
