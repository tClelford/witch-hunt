import type { WitchJob } from '../rules/levelRun'
import type { Bag, Ingredient, Item } from '../rules/recipes'

/** Metres. In areas, [x, z]. Inside an area, measured from its centre. +x is east, +z is south. */
export type Point = [x: number, z: number]

/** A round clearing. */
export interface Area {
  id: string
  centre: Point
  radius: number
  height: number
}

/** How two areas join. Each kind except a path needs a potion to cross. */
export type LinkKind = 'path' | 'ledge' | 'water' | 'fire'

export interface Link {
  from: string
  to: string
  kind: LinkKind
}

export interface Placed {
  area: string
  at: Point
}

export interface WitchSpot extends Placed {
  id: string
  /** Degrees. 0 faces south, 90 faces east. */
  facing: number
  job: WitchJob
}

export interface IngredientSpot extends Placed {
  kind: Ingredient
}

export type SceneryKind = 'tree' | 'toadstool' | 'flowers' | 'bush' | 'rock' | 'log' | 'cottage'

export interface ScenerySpot extends Placed {
  kind: SceneryKind
  /** 1 is normal size. */
  size?: number
}

export interface Level {
  id: string
  name: string
  theme: 'forest'
  /** What she can make here. The spell book shows only these. */
  items: Item[]
  /** She always starts with at least this much. */
  basicSupply: Bag
  /** The area she lands in. */
  start: string
  broomstick: Placed
  areas: Area[]
  links: Link[]
  witches: WitchSpot[]
  ingredients: IngredientSpot[]
  scenery: ScenerySpot[]
}
