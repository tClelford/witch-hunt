import { CanvasTexture, Group, Mesh, MeshStandardMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, type Object3D } from 'three'
import type { GameEvent, LevelGame } from '../game/levelGame'
import type { GoonState } from '../game/goon'
import { Cat } from '../models/cat'
import type { GoodWitch } from '../models/goodWitch'
import { GoonModel } from '../models/goon'
import { BALL } from '../models/shapes'
import { broomstick, cauldron, flames, goldenApple, ingredientModel, spider, toyFrog } from '../models/things'
import { CAULDRON_DISTANCE } from '../world/solids'
import { buildForest } from './forest'
import { Sparkles } from './sparkles'

const THOUGHTS: Partial<Record<GoonState, string>> = { attacking: '!', listening: '?', distracted: '…', tempted: '♥', eating: '♥' }
/** Potions flicker for this many seconds before they run out. */
export const WARNING_TIME = 3

/** Draws a level game. All the rules live in the game; this only follows it. */
export class LevelView {
  readonly object = new Group()
  private readonly sparkles = new Sparkles()
  private readonly goons = new Map<string, { model: GoonModel; thought: Sprite; bubbles: Group | null }>()
  private readonly plants: Group[]
  private readonly fires: { object: Group; fire: Group }[]
  private readonly cat = new Cat()
  private readonly caughtCat: Object3D | null = null
  private readonly bubble = new Mesh(BALL, new MeshStandardMaterial({ color: '#bfeaff', transparent: true, opacity: 0.32, roughness: 0.05 }))
  private readonly broom = broomstick()
  private readonly frogs = new Copies(this.object, toyFrog)
  private readonly spiders = new Copies(this.object, spider)
  private readonly apples = new Copies(this.object, goldenApple)
  private time = 0

  constructor(private readonly game: LevelGame, private readonly witch: GoodWitch) {
    this.object.add(buildForest(game.level), this.sparkles.object, witch.object, this.bubble, this.broom, this.cat.object)
    this.broom.position.copy(game.broomstick).y += 0.75
    this.bubble.scale.setScalar(1.35)

    for (const goon of game.goons) {
      const model = new GoonModel(goon.job)
      const thought = new Sprite()
      thought.position.y = 2.35
      thought.scale.setScalar(0.75)
      model.object.add(thought)
      this.object.add(model.object)
      let bubbles: Group | null = null
      if (goon.job !== 'plot') {
        const pot = cauldron()
        bubbles = pot.bubbles
        pot.object.position.set(goon.position.x + Math.sin(goon.facing) * CAULDRON_DISTANCE, goon.position.y, goon.position.z + Math.cos(goon.facing) * CAULDRON_DISTANCE)
        this.object.add(pot.object)
        if (goon.job === 'cook-cat') {
          // Only its head and shoulders show. It's cross, but perfectly fine.
          const caught = new Cat().object
          caught.position.copy(pot.object.position).y += 0.32
          caught.rotation.y = goon.facing + Math.PI
          this.caughtCat = caught
          this.object.add(caught)
        }
      }
      this.goons.set(goon.id, { model, thought, bubbles })
    }

    this.plants = game.plants.map((plant) => {
      const model = ingredientModel(plant.kind)
      model.position.copy(plant.position)
      model.scale.setScalar(1.35)
      this.object.add(model)
      return model
    })
    this.fires = game.fires.map(({ position, angle, halfWidth }) => {
      const burning = flames(halfWidth)
      burning.object.position.copy(position)
      burning.object.rotation.y = angle
      this.object.add(burning.object)
      return burning
    })
  }

  show(event: GameEvent): void {
    const { sparkles } = this
    if (event.type === 'collected') sparkles.burst(event.at, ['#fff3b0', '#ffffff'], 10, 2.2)
    if (event.type === 'bang') sparkles.burst(event.at, ['#ff9a3c', '#ffd966', '#7ec850', '#ffffff'], 46, 7, 0.34)
    if (event.type === 'splash') sparkles.burst(event.at, ['#7fd0ee', '#d8f4ff'], 26, 4.5)
    if (event.type === 'gale') sparkles.swirl(event.at, ['#d9fffa', '#a5e4f5', '#ffffff'])
    if (event.type === 'hurt' || event.type === 'fainted') sparkles.burst(event.at.clone().setY(event.at.y + 1), ['#ef7fa6', '#fff3f7'], 14, 3, 0.07)
    if (event.type === 'catFreed') sparkles.burst(this.game.catPosition, ['#ffb3d6', '#fff3b0'], 20, 3)
    if (event.type === 'witchBeaten') {
      sparkles.burst(event.at.clone().setY(event.at.y + 0.8), ['#8a6aa8', '#5b4a6e', '#c9b6dc'], 34, 3.4, 0.36)
      this.leaveHat(event.id, event.at)
    }
  }

  update(dt: number): void {
    const { game } = this
    this.time += dt
    const t = this.time

    for (const goon of game.goons) {
      const { model, thought } = this.goons.get(goon.id)!
      model.object.position.copy(goon.position)
      model.object.rotation.y = goon.facing
      model.update(dt, goon.state, goon.walking)
      const words = THOUGHTS[goon.state]
      thought.visible = words !== undefined
      if (words) thought.material = thoughtBubble(words)
    }
    for (const { bubbles } of this.goons.values()) {
      bubbles?.children.forEach((bubble, i) => { bubble.position.y = 0.64 + Math.abs(Math.sin(t * 2.2 + i * 1.7)) * 0.07 })
    }

    this.plants.forEach((model, i) => {
      const plant = game.plants[i]!
      const size = plant.regrowing > 0 ? Math.max(0, 1 - plant.regrowing) : 1
      model.visible = size > 0
      model.scale.setScalar(1.35 * Math.max(size, 0.01))
      model.position.y = plant.position.y + 0.08 + Math.sin(t * 2 + i) * 0.05
      model.rotation.y = t * 0.9 + i
    })
    this.fires.forEach(({ fire }, i) => {
      const out = game.fires[i]!.out
      fire.visible = !out
      fire.children.forEach((flame, n) => { flame.scale.y = 0.85 + Math.sin(t * 9 + n * 2.1) * 0.2 })
    })

    this.frogs.follow(game.frogs.map(({ position }) => position), (model) => { model.rotation.x = t * 7 })
    this.spiders.follow(game.spiders.map(({ position }) => position), (model, i) => {
      const { velocity } = game.spiders[i]!
      model.rotation.y = Math.atan2(velocity.x, velocity.z)
      model.rotation.z = Math.sin(t * 20) * 0.3
    })
    this.apples.follow(game.apples, (model) => { model.rotation.y = t })

    const { zeroGravity, bubble, invisibility } = game.effects
    const steady = (left: number) => left > WARNING_TIME || Math.sin(t * 18) > -0.2
    this.bubble.visible = bubble > 0 && steady(bubble)
    this.bubble.position.copy(game.player.position).y += 1
    this.witch.setGhostly(invisibility > 0 && steady(invisibility))
    this.witch.object.visible = !game.isRecovering || Math.sin(t * 30) > -0.4
    if (zeroGravity > 0 && steady(zeroGravity)) this.sparkles.trail(game.player.position, '#d9c2ff')

    this.updateCat(dt)
    this.broom.position.y = game.broomstick.y + 0.75 + Math.sin(t * 1.8) * 0.1
    if (game.run.canLeave) this.sparkles.trail(this.broom.position, '#ffe98a')
    this.sparkles.update(dt)
  }

  private updateCat(dt: number): void {
    const { game } = this
    const free = game.run.cat === 'ready' || game.run.cat === 'used'
    this.cat.object.visible = free
    if (this.caughtCat) {
      this.caughtCat.visible = !free
      this.caughtCat.rotation.z = Math.sin(this.time * 2) * 0.05
    }
    if (!free) return
    const before = this.cat.object.position.clone()
    this.cat.object.position.copy(game.catPosition)
    const moved = game.catPosition.clone().sub(before).setY(0)
    const moving = moved.length() > dt * 0.5
    if (moving) this.cat.object.rotation.y = Math.atan2(moved.x, moved.z)
    if (moving) this.cat.object.position.y += Math.abs(Math.sin(this.time * 11)) * (game.catTarget ? 0.5 : 0.12)
    if (game.catTarget) this.sparkles.trail(this.cat.object.position, '#ffb3d6')
    this.cat.update(dt, moving)
  }

  private leaveHat(id: string, at: Vector3): void {
    const goon = this.goons.get(id)
    if (!goon) return
    const hat = goon.model.takeHat()
    hat.position.copy(at).y += 0.02
    this.object.add(hat)
    this.object.remove(goon.model.object)
  }
}

/** Keeps the right number of copies of a model on screen. */
class Copies {
  private readonly models: Group[] = []

  constructor(private readonly parent: Group, private readonly make: () => Group) {}

  follow(positions: readonly Vector3[], animate: (model: Group, i: number) => void): void {
    while (this.models.length < positions.length) {
      const model = this.make()
      this.models.push(model)
      this.parent.add(model)
    }
    this.models.forEach((model, i) => {
      const position = positions[i]
      model.visible = position !== undefined
      if (!position) return
      model.position.copy(position)
      animate(model, i)
    })
  }
}

const thoughts = new Map<string, SpriteMaterial>()

function thoughtBubble(words: string): SpriteMaterial {
  let material = thoughts.get(words)
  if (!material) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const draw = canvas.getContext('2d')!
    draw.fillStyle = words === '!' ? '#e5484d' : '#fffaf0'
    draw.beginPath()
    draw.arc(64, 58, 52, 0, Math.PI * 2)
    draw.fill()
    draw.beginPath()
    draw.moveTo(46, 100)
    draw.lineTo(64, 126)
    draw.lineTo(82, 100)
    draw.fill()
    draw.fillStyle = words === '!' ? '#ffffff' : words === '♥' ? '#e5487d' : '#3b2550'
    draw.font = 'bold 84px sans-serif'
    draw.textAlign = 'center'
    draw.textBaseline = 'middle'
    draw.fillText(words, 64, 62)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    material = new SpriteMaterial({ map: texture })
    thoughts.set(words, material)
  }
  return material
}
