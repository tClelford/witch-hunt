import { CylinderGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Stage } from './game/stage'
import { GoodWitch } from './models/goodWitch'
import { forgetColours, loadColours, PALETTE, saveColours, type ColourName } from './models/palette'

const LABELS: Record<ColourName, string> = {
  hat: 'Hat', hatBand: 'Hat band and soles', flowers: 'Hat flowers', hair: 'Hair', skin: 'Skin', freckles: 'Freckles',
  eyes: 'Eyes', blouse: 'Blouse', bows: 'Bows', skirt: 'Skirt', socks: 'Socks and frills', shoes: 'Shoes',
}

/** A turntable for looking at the Good Witch and choosing her colours. */
export function openStudio(container: HTMLElement): void {
  const stage = new Stage(container, '#f7e6ef')
  const colours = loadColours()
  const witch = new GoodWitch(colours)
  const stand = new Mesh(new CylinderGeometry(0.9, 1, 0.12, 48), new MeshStandardMaterial({ color: '#b9dba0' }))
  stand.position.y = -0.06
  stand.receiveShadow = true
  stage.scene.add(witch.object, stand)
  stage.lightAround(new Vector3())

  stage.camera.position.set(0, 1.35, 4.6)
  const orbit = new OrbitControls(stage.camera, stage.canvas)
  orbit.target.set(0, 1.05, 0)
  orbit.minDistance = 1.2
  orbit.maxDistance = 8

  let running = false
  const panel = document.createElement('aside')
  panel.className = 'studio'
  const title = document.createElement('h1')
  title.textContent = 'Good Witch colours'
  const list = document.createElement('div')
  list.className = 'colours'
  const pickers = new Map<ColourName, HTMLInputElement>()
  for (const name of Object.keys(LABELS) as ColourName[]) {
    const label = document.createElement('label')
    const picker = document.createElement('input')
    picker.type = 'color'
    picker.value = colours[name]
    picker.addEventListener('input', () => {
      colours[name] = picker.value
      witch.setColour(name, picker.value)
      saveColours(colours)
    })
    pickers.set(name, picker)
    label.append(picker, LABELS[name])
    list.append(label)
  }

  const run = button('Make her run', () => {
    running = !running
    run.textContent = running ? 'Stand still' : 'Make her run'
  })
  const copy = button('Copy colours for Claude', async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(colours, null, 2))
      copy.textContent = 'Copied'
    } catch {
      copy.textContent = 'Copying was blocked'
    }
    setTimeout(() => { copy.textContent = 'Copy colours for Claude' }, 1800)
  })
  const reset = button('Start again', () => {
    forgetColours()
    Object.assign(colours, PALETTE)
    for (const [name, picker] of pickers) {
      picker.value = PALETTE[name]
      witch.setColour(name, PALETTE[name])
    }
  })
  const tryIt = document.createElement('a')
  tryIt.href = '/'
  tryIt.textContent = 'Run around as her'
  panel.append(title, list, run, copy, reset, tryIt)
  container.append(panel)

  stage.start((dt) => {
    witch.update(dt, { speed: running ? 6 : 0, grounded: true })
    orbit.update()
  })
}

function button(text: string, onClick: () => void): HTMLButtonElement {
  const element = document.createElement('button')
  element.type = 'button'
  element.textContent = text
  element.addEventListener('click', onClick)
  return element
}
