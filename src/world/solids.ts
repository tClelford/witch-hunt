import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, Ray, Vector3 } from 'three'
import type { Capsule } from 'three/addons/math/Capsule.js'
import { Octree } from 'three/addons/math/Octree.js'
import type { Level } from '../levels/types'
import {
  alongCorridor, corridorsOf, floorHalfWidth, floorHeight, hedgesOf, positionInCorridor, SCENERY_SHAPES, type Corridor,
} from './layout'

/** Hedges are much taller to walk into than they look, so she can't float over them. */
const INVISIBLE_HEIGHT = 25
const HEDGE_THICKNESS = 0.4
const FIRE_THICKNESS = 1.4
/** How far in front of a witch her cauldron stands. */
export const CAULDRON_DISTANCE = 0.95

export interface Fire {
  position: Vector3
  angle: number
  halfWidth: number
  out: boolean
}

/** Everything in a level that can be bumped into, stood on or hidden behind. */
export class Solids {
  readonly fires: Fire[]
  private octree: Octree
  private readonly fixed: Group
  private readonly water: Corridor[]

  constructor(level: Level) {
    const corridors = corridorsOf(level)
    this.water = corridors.filter(({ link }) => link.kind === 'water')
    this.fires = corridors.filter(({ link }) => link.kind === 'fire').map((corridor) => {
      const middle = (corridor.from.radius + corridor.length - corridor.to.radius) / 2
      const [x, z] = alongCorridor(corridor, middle)
      return { position: new Vector3(x, floorHeight(corridor, middle), z), angle: corridor.angle, halfWidth: corridor.halfWidth, out: false }
    })
    this.fixed = buildFixed(level, corridors)
    this.octree = this.build()
  }

  putOut(fire: Fire): void {
    fire.out = true
    this.octree = this.build()
  }

  capsuleIntersect(capsule: Capsule) {
    return this.octree.capsuleIntersect(capsule)
  }

  rayIntersect(ray: Ray) {
    return this.octree.rayIntersect(ray)
  }

  /** Whether something solid is between two points. */
  blocked(from: Vector3, to: Vector3): boolean {
    const direction = to.clone().sub(from)
    const distance = direction.length()
    const hit = this.octree.rayIntersect(new Ray(from, direction.normalize()))
    return hit !== false && hit.distance < distance
  }

  /** The height of the bank beside any water here, or null on dry land. */
  bankHeight(x: number, z: number): number | null {
    for (const corridor of this.water) {
      const { along, side } = positionInCorridor(corridor, x, z)
      const { from, to } = corridor
      const onLand = [from, to].some(({ centre, radius }) => Math.hypot(x - centre[0], z - centre[1]) < radius)
      if (!onLand && Math.abs(side) < floorHalfWidth(corridor) && along > 0 && along < corridor.length) return from.height
    }
    return null
  }

  private build(): Octree {
    const group = new Group()
    group.add(this.fixed)
    for (const fire of this.fires) {
      if (fire.out) continue
      const barrier = box(fire.halfWidth * 2 + 1, INVISIBLE_HEIGHT, FIRE_THICKNESS)
      barrier.position.copy(fire.position).y += INVISIBLE_HEIGHT / 2 - 1
      barrier.rotation.y = fire.angle
      group.add(barrier)
    }
    // The tall hedges would otherwise be split into thousands of pieces, which is slow to build.
    const octree = new Octree()
    octree.maxLevel = 4
    octree.trianglesPerLeaf = 16
    return octree.fromGraphNode(group)
  }
}

function buildFixed(level: Level, corridors: Corridor[]): Group {
  const group = new Group()

  for (const { centre, radius, height } of level.areas) {
    const ground = cylinder(radius, 1.5 + height, 40)
    ground.position.set(centre[0], (height - 1.5) / 2, centre[1])
    group.add(ground)
  }
  for (const corridor of corridors) {
    if (corridor.link.kind !== 'water') group.add(new Mesh(corridorFloor(corridor)))
  }

  for (const { a, b, height } of hedgesOf(level)) {
    const wall = box(HEDGE_THICKNESS, INVISIBLE_HEIGHT, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.2)
    wall.position.set((a[0] + b[0]) / 2, height + INVISIBLE_HEIGHT / 2 - 1.5, (a[1] + b[1]) / 2)
    wall.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1])
    group.add(wall)
  }

  const areas = new Map(level.areas.map((area) => [area.id, area]))
  const stand = (areaId: string, x: number, z: number, radius: number, height: number) => {
    const area = areas.get(areaId)!
    const solid = cylinder(radius, height, 14)
    solid.position.set(area.centre[0] + x, area.height + height / 2, area.centre[1] + z)
    group.add(solid)
  }
  for (const { kind, area, at, size = 1 } of level.scenery) {
    const { radius, height } = SCENERY_SHAPES[kind]
    if (radius > 0) stand(area, at[0], at[1], radius * size, height * size)
  }
  for (const { area, at, facing, job } of level.witches) {
    if (job === 'plot') continue
    const angle = (facing * Math.PI) / 180
    stand(area, at[0] + Math.sin(angle) * CAULDRON_DISTANCE, at[1] + Math.cos(angle) * CAULDRON_DISTANCE, 0.45, 0.75)
  }
  return group
}

/** The ground of a path, following any slope, with sides so that it doesn't look paper-thin. */
export function corridorFloor(corridor: Corridor): BufferGeometry {
  const { from, to, length, start, end, link } = corridor
  const width = floorHalfWidth(corridor)
  const stops = link.kind === 'ledge' ? [start, length - to.radius + 0.5] : [start, from.radius, length - to.radius, end]
  const vertices: number[] = []
  const corner = (along: number, side: number, drop: number) => {
    const [x, z] = alongCorridor(corridor, along, side)
    return [x, floorHeight(corridor, along) - drop, z]
  }
  const face = (a: number[], b: number[], c: number[], d: number[]) => vertices.push(...a, ...b, ...c, ...a, ...c, ...d)

  // Very slightly low, so it doesn't flicker where it overlaps the areas.
  const top = 0.015
  for (let i = 0; i < stops.length - 1; i++) {
    const [near, far] = [stops[i]!, stops[i + 1]!]
    face(corner(near, -width, top), corner(far, -width, top), corner(far, width, top), corner(near, width, top))
    face(corner(near, -width, 3), corner(far, -width, 3), corner(far, -width, top), corner(near, -width, top))
    face(corner(near, width, top), corner(far, width, top), corner(far, width, 3), corner(near, width, 3))
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return geometry
}

function box(width: number, height: number, depth: number): Mesh {
  return new Mesh(new BoxGeometry(width, height, depth))
}

function cylinder(radius: number, height: number, sides: number): Mesh {
  return new Mesh(new CylinderGeometry(radius, radius, height, sides))
}
