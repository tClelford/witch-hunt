import { demo } from '../levels/demo'
import { GoodWitch } from '../models/goodWitch'
import { loadColours } from '../models/palette'
import { DIFFICULTIES } from '../rules/difficulty'
import type { Item } from '../rules/recipes'
import { Hud } from '../view/hud'
import { LevelView } from '../view/levelView'
import { FollowCamera } from './followCamera'
import { angleBetween } from './goon'
import { Input, relativeToCamera } from './input'
import { LevelGame } from './levelGame'
import { Stage } from './stage'

const MOUSE_SPEED = 0.0025

export function play(container: HTMLElement, options: { little: boolean }): void {
  const stage = new Stage(container, '#cfeaf5')
  const game = new LevelGame(demo, options.little ? DIFFICULTIES.little : DIFFICULTIES.normal, {})
  const witch = new GoodWitch(loadColours())
  witch.object.rotation.y = Math.PI
  const view = new LevelView(game, witch)
  stage.scene.add(view.object)
  const items: Item[] = demo.items.filter((item) => item !== 'fuel')
  let selected = 0
  const hud = new Hud(container, game, items)

  const follow = new FollowCamera(stage.camera, game.solids)
  const input = new Input(window, () => navigator.getGamepads())
  listenToMouse(container, stage.canvas, follow, input)

  // Lets a browser script jump around the level while developing. Left out of the finished game.
  if (import.meta.env.DEV) Object.assign(window, { witchHunt: { game, follow } })

  stage.start((dt) => {
    const pressed = input.read()
    const direction = relativeToCamera(pressed.move, follow.yaw)
    if (pressed.itemNumber !== null && pressed.itemNumber <= items.length) selected = pressed.itemNumber - 1
    selected = (selected + pressed.itemStep + items.length) % items.length
    if (pressed.use) game.use(items[selected]!, follow.yaw)
    if (pressed.cat) game.sendCat()
    game.update(dt, { ...direction, jump: pressed.jump, jumpHeld: pressed.jumpHeld })

    const { player } = game
    witch.object.position.copy(player.position)
    if (Math.hypot(direction.x, direction.z) > 0.1) {
      witch.object.rotation.y += angleBetween(witch.object.rotation.y, Math.atan2(direction.x, direction.z)) * (1 - Math.exp(-12 * dt))
    }
    witch.update(dt, { speed: Math.hypot(player.velocity.x, player.velocity.z), grounded: player.grounded })
    for (const event of game.takeEvents()) {
      view.show(event)
      hud.show(event)
    }
    view.update(dt)
    hud.update(dt, items[selected]!)
    follow.update(dt, player.position, pressed.look)
    stage.lightAround(player.position)
  })
}

function listenToMouse(container: HTMLElement, canvas: HTMLCanvasElement, follow: FollowCamera, input: Input): void {
  const hint = document.createElement('p')
  hint.className = 'hint'
  hint.textContent = 'Click to start. Move: WASD or arrows. Jump: Space. Use item: click or E. Change item: 1 to 6 or the mouse wheel.'
  container.append(hint)

  const hasMouse = () => document.pointerLockElement === canvas
  canvas.addEventListener('mousedown', (event) => {
    if (hasMouse() && event.button === 0) input.click()
    // Browsers can refuse the mouse, for example straight after Escape. Clicking again works.
    else if (!hasMouse()) void Promise.resolve(canvas.requestPointerLock()).catch(() => {})
  })
  canvas.addEventListener('wheel', (event) => input.scroll(event.deltaY), { passive: true })
  document.addEventListener('pointerlockchange', () => { hint.hidden = hasMouse() })
  document.addEventListener('mousemove', (event) => {
    if (hasMouse()) follow.turn(-event.movementX * MOUSE_SPEED, event.movementY * MOUSE_SPEED)
  })
}
