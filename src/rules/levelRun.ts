import type { Difficulty } from './difficulty'
import { countMakeable, mix, type Bag, type Ingredient, type Item } from './recipes'

export type WitchJob = 'stir' | 'plot' | 'cook-cat'
export type CatState = 'none' | 'captured' | 'ready' | 'used'

interface RunOptions {
  witches: readonly { id: string; job: WitchJob }[]
  items: readonly Item[]
  difficulty: Difficulty
  bag: Bag
}

/** Everything the rules need to remember during one visit to a level. */
export class LevelRun {
  bag: Bag
  hearts: number
  cat: CatState
  private readonly remaining: Map<string, WitchJob>
  private readonly items: readonly Item[]
  private readonly maxHearts: number

  constructor({ witches, items, difficulty, bag }: RunOptions) {
    this.remaining = new Map(witches.map(({ id, job }) => [id, job]))
    this.items = items
    this.maxHearts = difficulty.hearts
    this.hearts = difficulty.hearts
    this.bag = { ...bag }
    this.cat = witches.some(({ job }) => job === 'cook-cat') ? 'captured' : 'none'
  }

  get witchesLeft(): string[] {
    return [...this.remaining.keys()]
  }

  get canLeave(): boolean {
    return this.remaining.size === 0 && this.makeable('fuel') > 0
  }

  makeable(item: Item): number {
    return this.items.includes(item) ? countMakeable(this.bag, item) : 0
  }

  collect(ingredient: Ingredient): void {
    this.bag[ingredient] = (this.bag[ingredient] ?? 0) + 1
  }

  /** Mixes and uses an item. Fuel is only ever used by leaving. */
  use(item: Item): boolean {
    if (item === 'fuel' || this.makeable(item) === 0) return false
    this.bag = mix(this.bag, item) ?? this.bag
    return true
  }

  beatWitch(id: string): void {
    const job = this.remaining.get(id)
    this.remaining.delete(id)
    if (job === 'cook-cat' && this.cat === 'captured') this.cat = 'ready'
  }

  /** True if the cat sets off. The witch is only beaten once it reaches her. */
  sendCat(witchId: string): boolean {
    if (this.cat !== 'ready' || !this.remaining.has(witchId)) return false
    this.cat = 'used'
    return true
  }

  hit(): 'hurt' | 'fainted' {
    this.hearts -= 1
    if (this.hearts > 0) return 'hurt'
    this.hearts = this.maxHearts
    return 'fainted'
  }

  /** Flies away, returning the leftover ingredients, or null if she can't go yet. */
  leave(): Bag | null {
    return this.canLeave ? mix(this.bag, 'fuel') : null
  }
}
