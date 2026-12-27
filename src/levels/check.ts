import { RECIPES, type Item } from '../rules/recipes'
import { corridorsOf, openingIn, positionInCorridor, SCENERY_SHAPES, type Corridor } from '../world/layout'
import type { Area, Level, Link, LinkKind, Placed, Point } from './types'

/** Higher than she can jump, and no higher than the zero-gravity potion lifts her. */
const LEDGE_RISE = { min: 2.5, max: 8 }
const MAX_SLOPE = 0.5
const MIN_WITCH_SPACING = 12
/** Keeps things off the very edge of an area. */
const EDGE_MARGIN = 1
/** Room to walk past scenery. */
const CLEARANCE = 0.5
const DOORWAY = 1.5

const POTION_FOR: Record<Exclude<LinkKind, 'path'>, Item> = {
  ledge: 'zeroGravity',
  water: 'bubble',
  fire: 'icyGale',
}

/** Everything wrong with a level, in plain English. An empty list means it can be finished. */
export function checkLevel(level: Level): string[] {
  const nameProblems = checkNames(level)
  // Later checks look areas up by name, so there's no point running them yet.
  if (nameProblems.length > 0) return nameProblems
  return [...checkLayout(level), ...checkLinks(level), ...checkScenery(level), ...checkCanFinish(level)]
}

function checkNames(level: Level): string[] {
  const known = new Set(level.areas.map((area) => area.id))
  const used = [
    level.start,
    ...level.links.flatMap((link) => [link.from, link.to]),
    ...everythingPlaced(level).map(({ placed }) => placed.area),
  ]
  const problems = [...new Set(used)].filter((id) => !known.has(id)).map((id) => `There is no area called "${id}"`)
  if (known.size < level.areas.length) problems.push('Two areas have the same id')
  if (new Set(level.witches.map((w) => w.id)).size < level.witches.length) problems.push('Two witches have the same id')
  return problems
}

function everythingPlaced(level: Level): { name: string; placed: Placed }[] {
  return [
    { name: 'The broomstick', placed: level.broomstick },
    ...level.witches.map((placed) => ({ name: `Witch "${placed.id}"`, placed })),
    ...level.ingredients.map((placed) => ({ name: `The ${placed.kind} in "${placed.area}"`, placed })),
    ...level.scenery.map((placed) => ({ name: `The ${placed.kind} in "${placed.area}"`, placed })),
  ]
}

function checkLayout(level: Level): string[] {
  const problems: string[] = []
  const area = areaFinder(level)

  for (const { name, placed } of everythingPlaced(level)) {
    if (Math.hypot(...placed.at) > area(placed.area).radius - EDGE_MARGIN) {
      problems.push(`${name} is outside its area`)
    }
  }

  for (const [a, b] of pairs(level.areas)) {
    if (gapBetween(a, b) <= 0) problems.push(`Areas "${a.id}" and "${b.id}" overlap`)
  }

  for (const [a, b] of pairs(level.witches)) {
    if (distance(worldPoint(area(a.area), a.at), worldPoint(area(b.area), b.at)) < MIN_WITCH_SPACING) {
      problems.push(`Witches "${a.id}" and "${b.id}" are too close together`)
    }
  }

  for (const link of level.links) {
    const from = area(link.from)
    const to = area(link.to)
    const rise = Math.abs(from.height - to.height)
    const name = `The ${link.kind} from "${link.from}" to "${link.to}"`
    if (link.kind === 'ledge') {
      if (rise < LEDGE_RISE.min || rise > LEDGE_RISE.max) {
        problems.push(`${name} should be ${LEDGE_RISE.min} to ${LEDGE_RISE.max} metres high`)
      }
    } else if (link.kind === 'water' && rise > 0.05) {
      problems.push(`${name} should join areas of the same height`)
    } else if (rise / gapBetween(from, to) > MAX_SLOPE) {
      problems.push(`${name} is too steep`)
    }
  }
  return problems
}

function checkLinks(level: Level): string[] {
  // Overlapping areas are already reported, and leave no room for a link between them.
  const corridors = corridorsOf(level).filter(({ from, to }) => gapBetween(from, to) > 0)
  const problems: string[] = []
  const describe = ({ link }: Corridor) => `the ${link.kind} from "${link.from}" to "${link.to}"`

  for (const [a, b] of pairs(corridors)) {
    const shared = [a.from, a.to].find((area) => area === b.from || area === b.to)
    if (shared) {
      const [first, second] = [openingIn(shared, a), openingIn(shared, b)]
      const apart = Math.abs(Math.atan2(Math.sin(first.angle - second.angle), Math.cos(first.angle - second.angle)))
      if (apart < first.half + second.half + 0.1) problems.push(`In "${shared.id}", ${describe(a)} and ${describe(b)} are too close together`)
    } else if (cross(a, b)) {
      problems.push(`${describe(a)} and ${describe(b)} cross`)
    }
  }
  for (const corridor of corridors) {
    for (const area of level.areas) {
      if (area === corridor.from || area === corridor.to) continue
      const { along, side } = positionInCorridor(corridor, ...area.centre)
      const beyond = Math.max(0, -along, along - corridor.length)
      if (Math.hypot(beyond, side) < area.radius + corridor.halfWidth) problems.push(`${describe(corridor)} runs through "${area.id}"`)
    }
  }
  return problems
}

function cross(a: Corridor, b: Corridor): boolean {
  const separates = (one: Corridor, other: Corridor) =>
    positionInCorridor(one, ...other.from.centre).side * positionInCorridor(one, ...other.to.centre).side < 0
  return separates(a, b) && separates(b, a)
}

function checkScenery(level: Level): string[] {
  const problems: string[] = []
  const area = areaFinder(level)
  const mustStayClear = [
    ...everythingPlaced(level).filter(({ placed }) => !level.scenery.some((spot) => spot === placed)),
    { name: 'The start', placed: { area: level.start, at: [0, 0] as Point } },
  ]
  for (const spot of level.scenery) {
    const radius = SCENERY_SHAPES[spot.kind].radius * (spot.size ?? 1)
    if (radius === 0) continue
    for (const { name, placed } of mustStayClear) {
      if (placed.area === spot.area && distance(placed.at, spot.at) < radius + CLEARANCE) {
        problems.push(`${name} is inside the ${spot.kind}`)
      }
    }
    for (const corridor of corridorsOf(level)) {
      const home = area(spot.area)
      if (corridor.from !== home && corridor.to !== home) continue
      const { angle } = openingIn(home, corridor)
      const doorway: Point = [Math.sin(angle) * home.radius, Math.cos(angle) * home.radius]
      if (distance(doorway, spot.at) < radius + DOORWAY) {
        problems.push(`The ${spot.kind} in "${spot.area}" blocks the ${corridor.link.kind} to or from "${corridor.from === home ? corridor.to.id : corridor.from.id}"`)
      }
    }
  }
  return problems
}

/**
 * Assumes she arrives everywhere with an empty bag, which is the worst that can happen.
 * Ingredients grow back, so one of each within reach is enough to make any number.
 */
function checkCanFinish(level: Level): string[] {
  const problems: string[] = []
  const reachable = areasWithinReach(level, level.start)

  for (const { id } of level.areas) {
    if (!reachable.has(id)) problems.push(`Area "${id}" can't be reached`)
  }

  for (const id of reachable) {
    // A fire she had to pass to get here has already been put out.
    const passed = (link: Link) =>
      link.kind === 'fire' && !areasWithinReach({ ...level, links: level.links.filter((l) => l !== link) }, level.start).has(id)
    const links = level.links.map((link) => (passed(link) ? { ...link, kind: 'path' as const } : link))
    if (!areasWithinReach({ ...level, links }, id).has(level.start)) {
      problems.push(`She could get stuck in "${id}" with no way back`)
    }
  }

  if (!level.items.includes('fuel')) problems.push('The level needs fuel in its items, or she can never leave')
  if (!level.items.includes('frog') && !level.items.includes('apple')) {
    problems.push('There is nothing to beat witches with: add frogs or apples')
  }
  for (const item of level.items) {
    if (!canMake(level, item, reachable)) problems.push(`The ingredients for ${item} can't all be reached`)
  }

  const withoutPotions = areasWithinReach({ ...level, items: [] }, level.start)
  for (const witch of level.witches) {
    if (witch.job === 'cook-cat' && !withoutPotions.has(witch.area)) {
      problems.push('The cat should be reachable without a potion')
    }
  }
  return problems
}

function areasWithinReach(level: Level, start: string): Set<string> {
  const area = areaFinder(level)
  const reached = new Set([start])
  const canCross = (link: Link, from: string, to: string) => {
    if (link.kind === 'path') return true
    if (link.kind === 'ledge' && area(from).height > area(to).height) return true
    return canMake(level, POTION_FOR[link.kind], reached)
  }

  // Each new area may hold ingredients that open up more links, so repeat until nothing changes.
  let sizeBefore = 0
  while (reached.size > sizeBefore) {
    sizeBefore = reached.size
    for (const link of level.links) {
      if (reached.has(link.from) && canCross(link, link.from, link.to)) reached.add(link.to)
      if (reached.has(link.to) && canCross(link, link.to, link.from)) reached.add(link.from)
    }
  }
  return reached
}

function canMake(level: Level, item: Item, areas: Set<string>): boolean {
  return (
    level.items.includes(item) &&
    RECIPES[item].every((kind) => level.ingredients.some((spot) => spot.kind === kind && areas.has(spot.area)))
  )
}

function areaFinder(level: Level): (id: string) => Area {
  const areas = new Map(level.areas.map((area) => [area.id, area]))
  return (id) => {
    const area = areas.get(id)
    if (!area) throw new Error(`There is no area called "${id}"`)
    return area
  }
}

function worldPoint(area: Area, at: Point): Point {
  return [area.centre[0] + at[0], area.centre[1] + at[1]]
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

function gapBetween(a: Area, b: Area): number {
  return distance(a.centre, b.centre) - a.radius - b.radius
}

function pairs<T>(list: readonly T[]): [T, T][] {
  return list.flatMap((a, i) => list.slice(i + 1).map((b): [T, T] => [a, b]))
}
