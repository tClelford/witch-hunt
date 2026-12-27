import type { Area, Level, Link, LinkKind, Point, SceneryKind } from '../levels/types'

/** Where the hedge stands, measured in from the edge of the ground. */
const HEDGE_INSET = 0.7
const HALF_WIDTH: Record<LinkKind, number> = { path: 2.5, ledge: 2.5, fire: 2.5, water: 5 }

/** The space something takes up, in metres at size 1. No radius means she can walk through it. */
export const SCENERY_SHAPES: Record<SceneryKind, { radius: number; height: number }> = {
  tree: { radius: 0.45, height: 6 },
  toadstool: { radius: 0.4, height: 1.6 },
  flowers: { radius: 0, height: 0 },
  bush: { radius: 1.3, height: 1.9 },
  rock: { radius: 1.1, height: 1.6 },
  log: { radius: 1.5, height: 1.9 },
  cottage: { radius: 2.6, height: 4 },
}

/** The straight strip joining two areas. Distances are measured from the centre of `from`. */
export interface Corridor {
  link: Link
  /** For a ledge, this is always the lower side. */
  from: Area
  to: Area
  /** 0 points south and a quarter turn points east, the same as facing. */
  angle: number
  length: number
  halfWidth: number
  /** Where the hedges on each side begin and end. */
  start: number
  end: number
}

export function corridorFor(link: Link, areas: ReadonlyMap<string, Area>): Corridor {
  let from = areas.get(link.from)!
  let to = areas.get(link.to)!
  if (link.kind === 'ledge' && from.height > to.height) [from, to] = [to, from]
  const dx = to.centre[0] - from.centre[0]
  const dz = to.centre[1] - from.centre[1]
  const length = Math.hypot(dx, dz)
  const halfWidth = Math.min(HALF_WIDTH[link.kind], 0.6 * hedgeRadius(from), 0.6 * hedgeRadius(to))
  const chord = (area: Area) => Math.sqrt(hedgeRadius(area) ** 2 - halfWidth ** 2)
  return { link, from, to, angle: Math.atan2(dx, dz), length, halfWidth, start: chord(from), end: length - chord(to) }
}

export function corridorsOf(level: Level): Corridor[] {
  const areas = new Map(level.areas.map((area) => [area.id, area]))
  return level.links.map((link) => corridorFor(link, areas))
}

export function hedgeRadius(area: Area): number {
  return area.radius - HEDGE_INSET
}

/** A point in a corridor, given how far along it is and how far to the side. */
export function alongCorridor({ from, angle }: Corridor, along: number, side = 0): Point {
  return [
    from.centre[0] + Math.sin(angle) * along + Math.cos(angle) * side,
    from.centre[1] + Math.cos(angle) * along - Math.sin(angle) * side,
  ]
}

/** The reverse: how far along a corridor a point is, and how far to the side. */
export function positionInCorridor({ from, angle }: Corridor, x: number, z: number): { along: number; side: number } {
  const dx = x - from.centre[0]
  const dz = z - from.centre[1]
  return { along: dx * Math.sin(angle) + dz * Math.cos(angle), side: dx * Math.cos(angle) - dz * Math.sin(angle) }
}

/** The opening a corridor makes in the hedge around an area. */
export function openingIn(area: Area, corridor: Corridor): { angle: number; half: number } {
  const angle = corridor.from === area ? corridor.angle : corridor.angle + Math.PI
  return { angle, half: Math.asin(corridor.halfWidth / hedgeRadius(area)) }
}

export interface Hedge {
  a: Point
  b: Point
  height: number
}

/** Short straight pieces of hedge that close off everywhere except the ways through. */
export function hedgesOf(level: Level): Hedge[] {
  const corridors = corridorsOf(level)
  const hedges: Hedge[] = []

  for (const area of level.areas) {
    const openings = corridors
      .filter(({ from, to }) => from.id === area.id || to.id === area.id)
      .map((corridor) => openingIn(area, corridor))
      .map(({ angle, half }) => ({ angle: ((angle % TURN) + TURN) % TURN, half }))
      .sort((a, b) => a.angle - b.angle)
    if (openings.length === 0) openings.push({ angle: 0, half: 0 })
    openings.forEach((opening, i) => {
      const next = openings[(i + 1) % openings.length]!
      const begin = opening.angle + opening.half
      const finish = next.angle - next.half + (i === openings.length - 1 ? TURN : 0)
      const pieces = Math.max(1, Math.ceil(((finish - begin) * hedgeRadius(area)) / 1.6))
      const at = (n: number): Point => {
        const angle = begin + ((finish - begin) * n) / pieces
        return [area.centre[0] + Math.sin(angle) * hedgeRadius(area), area.centre[1] + Math.cos(angle) * hedgeRadius(area)]
      }
      for (let n = 0; n < pieces; n++) hedges.push({ a: at(n), b: at(n + 1), height: area.height })
    })
  }

  for (const corridor of corridors) {
    const pieces = Math.max(1, Math.ceil((corridor.end - corridor.start) / 1.6))
    const step = (corridor.end - corridor.start) / pieces
    for (const side of [-1, 1]) {
      for (let n = 0; n < pieces; n++) {
        const from = corridor.start + step * n
        hedges.push({
          a: alongCorridor(corridor, from, side * corridor.halfWidth),
          b: alongCorridor(corridor, from + step, side * corridor.halfWidth),
          height: floorHeight(corridor, from + step / 2),
        })
      }
    }
  }
  return hedges
}

const TURN = Math.PI * 2

/** Height of the ground in a corridor. It slopes only between the edges of the two areas. */
export function floorHeight({ link, from, to, length }: Corridor, along: number): number {
  if (link.kind === 'ledge') return from.height
  const slope = (along - from.radius) / (length - from.radius - to.radius)
  return from.height + (to.height - from.height) * Math.min(1, Math.max(0, slope))
}

export function floorHalfWidth(corridor: Corridor): number {
  return corridor.halfWidth + HEDGE_INSET
}
