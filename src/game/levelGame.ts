import { MathUtils, Vector3 } from 'three'
import type { Area, IngredientSpot, Level } from '../levels/types'
import type { Difficulty } from '../rules/difficulty'
import { LevelRun } from '../rules/levelRun'
import { topUp, type Bag, type Ingredient, type Item } from '../rules/recipes'
import { Solids, type Fire } from '../world/solids'
import { Goon } from './goon'
import { Player } from './player'
import { THROW_GRAVITY, throwVelocity } from './throwing'

/** Seconds each potion lasts. */
export const POTION_TIME = { zeroGravity: 10, bubble: 12, invisibility: 10 }
export type LastingPotion = keyof typeof POTION_TIME

const REGROW_TIME = 20
const PICK_UP_DISTANCE = 1.2
const BLAST_RADIUS = 3.2
const BLAST_NOISE = 16
const GALE_REACH = 7
const APPLE_SMELL = 9
const SPIDER_HIT = 0.65
const SPIDER_LIFE = 4
/** After being hit, she can't be hit again for a moment. */
const RECOVERY_TIME = 1.5
const SPLASH_TIME = 0.7
const CAT_SPEED = 13
const BROOMSTICK_REACH = 1.8
const EYES = 1.35
const CHEST = 1

export interface Control {
  x: number
  z: number
  jump: boolean
  jumpHeld: boolean
}

export type GameEvent =
  | { type: 'collected'; kind: Ingredient; at: Vector3 }
  | { type: 'used'; item: Item }
  | { type: 'bang' | 'gale' | 'splash' | 'hurt' | 'fainted' | 'spiderThrown'; at: Vector3 }
  | { type: 'witchBeaten'; id: string; at: Vector3; byCat: boolean }
  | { type: 'catFreed' | 'catSent' | 'finished' }
  | { type: 'refused'; reason: string }

export interface IngredientPlant {
  kind: Ingredient
  position: Vector3
  /** Seconds until it can be picked again. 0 means ready. */
  regrowing: number
}

export interface Thrown {
  position: Vector3
  velocity: Vector3
  age: number
}

/** One visit to a level. Knows nothing about graphics, so whole levels can be played in tests. */
export class LevelGame {
  readonly run: LevelRun
  readonly solids: Solids
  readonly player: Player
  readonly plants: IngredientPlant[]
  readonly broomstick: Vector3
  readonly effects: Record<LastingPotion, number> = { zeroGravity: 0, bubble: 0, invisibility: 0 }
  readonly catPosition = new Vector3()
  catTarget: string | null = null
  goons: Goon[]
  frogs: Thrown[] = []
  spiders: Thrown[] = []
  apples: Vector3[] = []
  /** The leftover ingredients once she has flown away. */
  finished: Bag | null = null
  private events: GameEvent[] = []
  private readonly areas: Map<string, Area>
  private readonly start: Vector3
  private recovering = 0
  private splashing = 0
  private atBroomstick = false

  constructor(readonly level: Level, private readonly difficulty: Difficulty, leftovers: Bag) {
    this.areas = new Map(level.areas.map((area) => [area.id, area]))
    this.run = new LevelRun({ witches: level.witches, items: level.items, difficulty, bag: topUp(leftovers, level.basicSupply) })
    this.solids = new Solids(level)
    this.start = this.placeIn(level.start, [0, 0])
    this.player = new Player(this.solids, this.start)
    this.broomstick = this.placeIn(level.broomstick.area, level.broomstick.at)
    this.plants = level.ingredients.map(({ kind, area, at }) => ({ kind, position: this.placeIn(area, at), regrowing: 0 }))
    this.goons = level.witches.map(({ id, job, area, at, facing }) =>
      new Goon({ id, job, position: this.placeIn(area, at), facing: MathUtils.degToRad(facing) }))
  }

  get fires(): readonly Fire[] {
    return this.solids.fires
  }

  get isRecovering(): boolean {
    return this.recovering > 0
  }

  takeEvents(): GameEvent[] {
    const events = this.events
    this.events = []
    return events
  }

  update(dt: number, control: Control): void {
    if (this.finished) return
    const frame = Math.min(dt, 0.1)
    this.recovering = Math.max(0, this.recovering - frame)
    this.splashing = Math.max(0, this.splashing - frame)
    this.movePlayer(frame, control)
    for (const potion of Object.keys(this.effects) as LastingPotion[]) {
      this.effects[potion] = Math.max(0, this.effects[potion] - frame)
    }
    this.updatePlants(frame)
    this.updateFrogs(frame)
    this.updateGoons(frame)
    this.updateSpiders(frame)
    this.updateCat(frame)
    this.checkBroomstick()
  }

  /** Mixes an item and uses it straight away. Yaw is the direction the camera looks. */
  use(item: Item, yaw: number): boolean {
    if (this.finished) return false
    if (item === 'fuel') return this.refuse('The fuel goes in your broomstick, once every witch is beaten')
    const fires = this.fires.filter((fire) => !fire.out && fire.position.distanceTo(this.player.position) < GALE_REACH)
    if (item === 'icyGale' && this.run.makeable(item) > 0 && fires.length === 0) return this.refuse("There's no fire near enough to put out")
    if (!this.run.use(item)) return this.refuse('You need more ingredients for that')

    const position = this.player.position
    const ahead = new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    this.events.push({ type: 'used', item })
    if (item === 'frog') {
      const from = position.clone().setY(position.y + 1.3)
      const velocity = throwVelocity(from, yaw, this.goons.map((goon) => goon.position), this.difficulty.aimHelp)
      this.frogs.push({ position: from, velocity, age: 0 })
    } else if (item === 'apple') {
      this.apples.push(this.groundBelow(this.blockedAhead(ahead) ? position : position.clone().addScaledVector(ahead, 1.2)))
    } else if (item === 'icyGale') {
      fires.forEach((fire) => this.solids.putOut(fire))
      this.events.push({ type: 'gale', at: position.clone() })
    } else {
      this.effects[item] = POTION_TIME[item]
    }
    return true
  }

  sendCat(): boolean {
    if (this.run.cat === 'none' || this.run.cat === 'captured') return this.refuse("You haven't rescued the cat yet")
    if (this.run.cat === 'used') return this.refuse('The cat is having a well-earned nap')
    const target = this.nearestGoon(this.player.position)
    if (!target || !this.run.sendCat(target.id)) return this.refuse('There are no witches left for the cat')
    this.catTarget = target.id
    this.events.push({ type: 'catSent' })
    return true
  }

  beat(id: string, byCat = false): void {
    const goon = this.goons.find((candidate) => candidate.id === id)
    if (!goon) return
    const catBefore = this.run.cat
    this.goons = this.goons.filter((candidate) => candidate !== goon)
    this.run.beatWitch(id)
    this.events.push({ type: 'witchBeaten', id, at: goon.position.clone(), byCat })
    if (catBefore === 'captured' && this.run.cat === 'ready') {
      this.catPosition.copy(goon.position)
      this.events.push({ type: 'catFreed' })
    }
  }

  private movePlayer(dt: number, control: Control): void {
    const { x, z } = this.player.position
    const bank = this.solids.bankHeight(x, z)
    const splashing = this.splashing > 0
    this.player.update(dt, {
      x: splashing ? 0 : control.x,
      z: splashing ? 0 : control.z,
      jump: control.jump && !splashing,
      jumpHeld: control.jumpHeld,
      floating: this.effects.zeroGravity > 0,
      heldUpAt: this.effects.bubble > 0 && bank !== null ? bank : null,
    })
    const now = this.player.position
    const bankNow = this.solids.bankHeight(now.x, now.z)
    if (bankNow !== null && now.y < bankNow - 0.35) {
      this.events.push({ type: 'splash', at: now.clone() })
      this.player.returnToSafety()
      this.splashing = SPLASH_TIME
    }
  }

  private updatePlants(dt: number): void {
    for (const plant of this.plants) {
      plant.regrowing = Math.max(0, plant.regrowing - dt)
      if (plant.regrowing > 0 || plant.position.distanceTo(this.player.position) > PICK_UP_DISTANCE) continue
      this.run.collect(plant.kind)
      plant.regrowing = plant.kind === 'stardust' ? Infinity : REGROW_TIME
      this.events.push({ type: 'collected', kind: plant.kind, at: plant.position.clone() })
    }
  }

  private updateFrogs(dt: number): void {
    this.frogs = this.frogs.filter((frog) => {
      const before = frog.position.clone()
      frog.age += dt
      frog.velocity.y -= THROW_GRAVITY * dt
      frog.position.addScaledVector(frog.velocity, dt)
      const hitWitch = this.goons.some((goon) => goon.position.clone().setY(goon.position.y + 0.8).distanceTo(frog.position) < 0.9)
      if (!hitWitch && !this.solids.blocked(before, frog.position) && frog.age < 5) return true
      this.explode(before)
      return false
    })
  }

  private explode(at: Vector3): void {
    this.events.push({ type: 'bang', at: at.clone() })
    for (const goon of [...this.goons]) {
      const distance = goon.position.clone().setY(goon.position.y + 0.8).distanceTo(at)
      if (distance < BLAST_RADIUS) this.beat(goon.id)
      else if (distance < BLAST_NOISE) goon.hear(at)
    }
  }

  private updateGoons(dt: number): void {
    const target = this.player.position
    const chest = target.clone().setY(target.y + CHEST)
    for (const goon of [...this.goons]) {
      const eyes = goon.position.clone().setY(goon.position.y + EYES)
      const clear = this.effects.invisibility === 0 && goon.isLookingTowards(target) && !this.solids.blocked(eyes, chest)
      const action = goon.update(dt, { target, clear, apple: this.appleFor(goon) })
      if (action === 'throw') this.throwSpider(eyes, chest)
      if (action === 'ate') {
        this.apples = this.apples.filter((apple) => apple.distanceTo(goon.position) > 1)
        this.beat(goon.id)
      }
    }
  }

  private appleFor(goon: Goon): Vector3 | null {
    const nose = goon.position.clone().setY(goon.position.y + CHEST)
    return this.apples.find((apple) =>
      apple.distanceTo(goon.position) < APPLE_SMELL &&
      Math.abs(apple.y - goon.position.y) < 1 &&
      !this.solids.blocked(nose, apple.clone().setY(apple.y + CHEST))) ?? null
  }

  private throwSpider(from: Vector3, to: Vector3): void {
    // Aimed at where she is now, so moving is enough to dodge it.
    const velocity = to.clone().sub(from).setLength(this.difficulty.spiderSpeed)
    this.spiders.push({ position: from.clone(), velocity, age: 0 })
    this.events.push({ type: 'spiderThrown', at: from.clone() })
  }

  private updateSpiders(dt: number): void {
    const chest = this.player.position.clone().setY(this.player.position.y + CHEST)
    let fainted = false
    this.spiders = this.spiders.filter((spider) => {
      const before = spider.position.clone()
      spider.age += dt
      spider.position.addScaledVector(spider.velocity, dt)
      if (spider.position.distanceTo(chest) < SPIDER_HIT) {
        fainted = this.hurt() || fainted
        return false
      }
      return spider.age < SPIDER_LIFE && !this.solids.blocked(before, spider.position)
    })
    if (fainted) this.spiders = []
  }

  /** True if that was her last heart. */
  private hurt(): boolean {
    if (this.recovering > 0) return false
    this.recovering = RECOVERY_TIME
    const at = this.player.position.clone()
    if (this.run.hit() === 'hurt') {
      this.events.push({ type: 'hurt', at })
      return false
    }
    this.events.push({ type: 'fainted', at })
    this.player.moveTo(this.start)
    return true
  }

  private updateCat(dt: number): void {
    if (this.run.cat === 'none' || this.run.cat === 'captured') return
    if (this.catTarget) {
      const target = this.goons.find((goon) => goon.id === this.catTarget) ?? this.nearestGoon(this.catPosition)
      this.catTarget = target?.id ?? null
      if (target && this.moveCat(target.position, CAT_SPEED * dt)) {
        this.catTarget = null
        this.beat(target.id, true)
      }
      return
    }
    // Otherwise it trots along just behind her.
    const away = this.player.position.distanceTo(this.catPosition)
    if (away > 1.6) this.moveCat(this.player.position, Math.min(CAT_SPEED, (away - 1.4) * 4) * dt)
  }

  private moveCat(to: Vector3, step: number): boolean {
    const away = to.clone().sub(this.catPosition)
    if (away.length() <= Math.max(step, 0.5)) return true
    this.catPosition.add(away.setLength(step))
    return false
  }

  private nearestGoon(to: Vector3): Goon | undefined {
    return [...this.goons].sort((a, b) => a.position.distanceTo(to) - b.position.distanceTo(to))[0]
  }

  private checkBroomstick(): void {
    const isThere = this.broomstick.distanceTo(this.player.position) < BROOMSTICK_REACH
    if (isThere && !this.atBroomstick) {
      this.finished = this.run.leave()
      if (this.finished) this.events.push({ type: 'finished' })
      else if (this.goons.length > 0) this.refuse(`You can't leave yet: ${this.goons.length} ${this.goons.length === 1 ? 'witch' : 'witches'} to go`)
      else this.refuse('Your broomstick needs fuel: pepper, honey and stardust')
    }
    this.atBroomstick = isThere
  }

  private refuse(reason: string): false {
    this.events.push({ type: 'refused', reason })
    return false
  }

  private blockedAhead(ahead: Vector3): boolean {
    const chest = this.player.position.clone().setY(this.player.position.y + CHEST)
    return this.solids.blocked(chest, chest.clone().addScaledVector(ahead, 1.5))
  }

  private groundBelow(point: Vector3): Vector3 {
    const ground = point.clone()
    for (let y = point.y + 0.5; y > point.y - 30; y -= 0.25) {
      if (this.solids.blocked(ground.clone().setY(y), ground.clone().setY(y - 0.25))) return ground.setY(y - 0.12)
    }
    return ground
  }

  private placeIn(areaId: string, at: IngredientSpot['at']): Vector3 {
    const area = this.areas.get(areaId)!
    return new Vector3(area.centre[0] + at[0], area.height, area.centre[1] + at[1])
  }
}
