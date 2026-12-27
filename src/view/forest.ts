import {
  BoxGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  PlaneGeometry, Quaternion, SphereGeometry, Vector3, type BufferGeometry,
} from 'three'
import type { Level, SceneryKind } from '../levels/types'
import { BALL, lathe, paint, part, withShadows, type Triple } from '../models/shapes'
import { rockShape } from '../models/things'
import { corridorsOf, floorHalfWidth, hedgesOf, positionInCorridor, type Corridor } from '../world/layout'
import { corridorFloor } from '../world/solids'

const GRASS = paint('#a5d77f', 0.95)
const BANK = paint('#c39a6b', 0.95)
const PATH = paint('#ecd9a8', 0.95)
const WOODLAND = paint('#6fa65a', 1)
const SPOT = paint('#fff7ea')
const BARK = paint('#a87650')
const FLOWER_COLOURS = ['#ff9ec4', '#ffffff', '#ffd966', '#b79cf0', '#ff8f7a']
const LEAF_COLOURS = ['#7cc36a', '#8fd077', '#68b26b', '#a4d97c', '#f4b3cc']
const BUSH_COLOURS = ['#6db35d', '#7bc168', '#5fa75e']
const LOW_BALL = new SphereGeometry(1, 12, 9)

/** Everything in a forest level that doesn't move. */
export function buildForest(level: Level): Group {
  const forest = new Group()
  const random = seeded(level.id)
  const corridors = corridorsOf(level)
  forest.add(...ground(level, corridors), ...water(corridors), ...hedges(level, random), ...woodland(level, corridors, random), ...meadowFlowers(level, random), moss(level, random))
  for (const { kind, area: areaId, at, size = 1 } of level.scenery) {
    const area = level.areas.find(({ id }) => id === areaId)!
    const object = withShadows(SCENERY[kind](random))
    object.position.set(area.centre[0] + at[0], area.height, area.centre[1] + at[1])
    object.scale.setScalar(size)
    forest.add(object)
  }
  return forest
}

function ground(level: Level, corridors: Corridor[]): Mesh[] {
  const floor = new Mesh(new CircleGeometry(260, 48), WOODLAND)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = Math.min(...level.areas.map(({ height }) => height)) - 0.5
  floor.receiveShadow = true
  const clearings = level.areas.map(({ centre, radius, height }) => {
    const depth = 1.5 + height
    const clearing = new Mesh(new CylinderGeometry(radius, radius + (height > 1 ? 0.5 : 0), depth, 56), [height > 1 ? BANK : GRASS, GRASS, BANK])
    clearing.position.set(centre[0], height - depth / 2, centre[1])
    clearing.castShadow = clearing.receiveShadow = true
    return clearing
  })
  const paths = corridors.filter(({ link }) => link.kind !== 'water').map((corridor) => {
    const path = new Mesh(corridorFloor(corridor), PATH)
    path.receiveShadow = true
    return path
  })
  return [floor, ...clearings, ...paths]
}

function water(corridors: Corridor[]): Mesh[] {
  const surface = new MeshStandardMaterial({ color: '#7fd0ee', roughness: 0.12, transparent: true, opacity: 0.85 })
  const lily = paint('#5fb36a')
  return corridors.filter(({ link }) => link.kind === 'water').flatMap((corridor) => {
    const { from, angle, start, end } = corridor
    const width = floorHalfWidth(corridor) * 2
    const middle = (start + end) / 2
    const place = (mesh: Mesh, along: number, side: number, y: number) => {
      mesh.position.set(from.centre[0] + Math.sin(angle) * along + Math.cos(angle) * side, y, from.centre[1] + Math.cos(angle) * along - Math.sin(angle) * side)
      return mesh
    }
    const pond = new Mesh(new PlaneGeometry(width, end - start).rotateX(-Math.PI / 2).rotateY(angle), surface)
    pond.receiveShadow = true
    const pads = [[-0.3, -2.8], [0.1, 3], [0.3, -1.2], [-0.12, 1]].flatMap(([along, side]) => {
      const spot = middle + along! * (end - start) * 0.6
      return [
        place(part(BALL, lily, undefined, [0.55, 0.04, 0.5]), spot, side!, from.height - 0.26),
        place(part(BALL, paint('#ffc4dc'), undefined, [0.16, 0.1, 0.16]), spot + 0.1, side!, from.height - 0.18),
      ]
    })
    return [place(pond, middle, 0, from.height - 0.3), ...pads]
  })
}

function hedges(level: Level, random: () => number): InstancedMesh[] {
  const bushes: Instance[] = []
  for (const { a, b, height } of hedgesOf(level)) {
    const colour = pick(BUSH_COLOURS, random)
    for (const t of [0.25, 0.75]) {
      const size = 0.75 + random() * 0.3
      bushes.push({
        at: [a[0] + (b[0] - a[0]) * t + (random() - 0.5) * 0.2, height + size * 0.62, a[1] + (b[1] - a[1]) * t + (random() - 0.5) * 0.2],
        scale: [size * 0.8, size * 1.05, size * 0.8],
        colour,
      })
    }
  }
  const berries = bushes.filter(() => random() < 0.3).map(({ at, scale }): Instance => {
    const angle = random() * Math.PI * 2
    return { at: [at[0] + Math.sin(angle) * scale[0] * 0.95, at[1] + 0.15, at[2] + Math.cos(angle) * scale[2] * 0.95], scale: [0.11, 0.11, 0.11], colour: pick(FLOWER_COLOURS, random) }
  })
  return [instances(LOW_BALL, bushes), instances(LOW_BALL, berries)]
}

/** Trees everywhere outside the clearings. */
function woodland(level: Level, corridors: Corridor[], random: () => number): InstancedMesh[] {
  const xs = level.areas.flatMap(({ centre, radius }) => [centre[0] - radius, centre[0] + radius])
  const zs = level.areas.flatMap(({ centre, radius }) => [centre[1] - radius, centre[1] + radius])
  const floor = Math.min(...level.areas.map(({ height }) => height)) - 0.5
  const margin = 20
  const spacing = 4.6
  const trunks: Instance[] = []
  const leaves: Instance[] = []
  const pines: Instance[] = []

  for (let x = Math.min(...xs) - margin; x < Math.max(...xs) + margin; x += spacing) {
    for (let z = Math.min(...zs) - margin; z < Math.max(...zs) + margin; z += spacing) {
      const tx = x + (random() - 0.5) * 2.6
      const tz = z + (random() - 0.5) * 2.6
      const inClearing = level.areas.some(({ centre, radius }) => Math.hypot(tx - centre[0], tz - centre[1]) < radius + 2.4)
      const onPath = corridors.some((corridor) => {
        const { along, side } = positionInCorridor(corridor, tx, tz)
        return along > 0 && along < corridor.length && Math.abs(side) < corridor.halfWidth + 2.8
      })
      if (inClearing || onPath) continue
      const size = 0.85 + random() * 0.6
      if (random() < 0.3) {
        trunks.push({ at: [tx, floor + 0.8 * size, tz], scale: [size, 0.5 * size, size], colour: '#94664a' })
        const green = pick(['#5da06c', '#6cae72'], random)
        for (let tier = 0; tier < 3; tier++) {
          pines.push({ at: [tx, floor + (2.4 + tier * 1.35) * size, tz], scale: [(1.9 - tier * 0.45) * size, 2.2 * size, (1.9 - tier * 0.45) * size], colour: green })
        }
      } else {
        trunks.push({ at: [tx, floor + 1.6 * size, tz], scale: [size, size, size], colour: '#a87650' })
        const colour = pick(LEAF_COLOURS, random)
        for (const [dx, y, dz, r] of [[0, 4.3, 0, 1.7], [1, 3.6, 0.4, 1.15], [-0.9, 3.7, -0.5, 1.2]] as const) {
          leaves.push({ at: [tx + dx * size, floor + y * size, tz + dz * size], scale: [r * size, r * size * 0.92, r * size], colour })
        }
      }
    }
  }
  return [
    instances(new CylinderGeometry(0.24, 0.36, 3.2, 9), trunks),
    instances(LOW_BALL, leaves),
    instances(new ConeGeometry(1, 1, 12), pines),
  ]
}

function meadowFlowers(level: Level, random: () => number): InstancedMesh[] {
  const petals: Instance[] = []
  const tufts: Instance[] = []
  for (const { centre, radius, height } of level.areas) {
    for (let i = 0; i < radius * 5; i++) {
      const angle = random() * Math.PI * 2
      const away = Math.sqrt(random()) * (radius - 1)
      const [x, z] = [centre[0] + Math.sin(angle) * away, centre[1] + Math.cos(angle) * away]
      if (i % 3 === 0) petals.push({ at: [x, height + 0.05, z], scale: [0.09, 0.05, 0.09], colour: pick(FLOWER_COLOURS, random) })
      else tufts.push({ at: [x, height + 0.08, z], scale: [0.05, 0.22, 0.05], colour: '#86c266' })
    }
  }
  return [instances(LOW_BALL, petals), instances(new ConeGeometry(1, 1, 5), tufts)]
}

/** Hangs over the edges of anything high enough to be a cliff. */
function moss(level: Level, random: () => number): InstancedMesh {
  const drips = level.areas.filter(({ height }) => height > 1).flatMap(({ centre, radius, height }) =>
    Array.from({ length: Math.ceil(radius * 9) }, (_, i): Instance => {
      const angle = (i / Math.ceil(radius * 9)) * Math.PI * 2
      const length = 0.4 + random() * Math.min(1.6, height * 0.4)
      const colour = pick(['#a5d77f', '#8cc66e', '#97cf76'], random)
      return { at: [centre[0] + Math.sin(angle) * radius, height - length * 0.55, centre[1] + Math.cos(angle) * radius], scale: [0.45, length, 0.45], colour }
    }))
  return instances(LOW_BALL, drips)
}

const SCENERY: Record<SceneryKind, (random: () => number) => Group> = {
  tree: () => group(
    part(new CylinderGeometry(0.3, 0.45, 3.2, 14), BARK, [0, 1.6, 0]),
    ...([[0, 4.4, 0, 1.6], [1, 3.8, 0.4, 1.1], [-0.9, 3.9, -0.4, 1.15], [0.1, 3.7, 1, 1]] as const).map(([x, y, z, r]) => part(BALL, paint('#7cc36a'), [x, y, z], [r, r * 0.9, r])),
  ),
  toadstool: () => {
    const toadstool = group(
      part(lathe([[0.3, 0], [0.24, 0.5], [0.26, 1.1], [0, 1.15]], 18), paint('#fff3dc')),
      part(lathe([[0.1, 1.02], [0.85, 0.98], [0.9, 1.08], [0.68, 1.4], [0.35, 1.58], [0, 1.64]], 28), paint('#ef5b5b')),
    )
    for (const [turn, out, y, r] of [[0, 0, 1.63, 0.17], [0.3, 0.55, 1.46, 0.14], [1.9, 0.62, 1.4, 0.12], [3.3, 0.5, 1.5, 0.15], [4.8, 0.6, 1.42, 0.13]] as const) {
      toadstool.add(part(BALL, SPOT, [Math.sin(turn) * out, y, Math.cos(turn) * out], [r, 0.06, r], [Math.cos(turn) * out * 0.9, 0, -Math.sin(turn) * out * 0.9]))
    }
    return toadstool
  },
  flowers: (random) => {
    const patch = new Group()
    for (let i = 0; i < 14; i++) {
      const [x, z] = [(random() - 0.5) * 2.2, (random() - 0.5) * 2.2]
      const height = 0.25 + random() * 0.2
      patch.add(
        part(new CylinderGeometry(0.015, 0.02, height, 5), paint('#6fb04e'), [x, height / 2, z]),
        part(LOW_BALL, paint(pick(FLOWER_COLOURS, random)), [x, height, z], [0.11, 0.06, 0.11]),
        part(LOW_BALL, paint('#ffe48a'), [x, height + 0.04, z], [0.045, 0.04, 0.045]),
      )
    }
    return patch
  },
  bush: () => group(
    ...([[0, 0.9, 0, 1.05], [0.65, 0.65, 0.3, 0.75], [-0.65, 0.7, 0.2, 0.75], [0, 0.65, -0.6, 0.8], [0.1, 0.6, 0.7, 0.68]] as const).map(([x, y, z, r]) => part(BALL, paint('#6db35d'), [x, y, z], [r, r, r])),
    ...([[0.5, 1.2, 0.8], [-0.6, 1.1, 0.75], [0, 1.5, 0.75], [0.9, 0.9, 0.7]] as const).map(([x, y, z]) => part(LOW_BALL, paint('#ff9ec4'), [x, y, z], [0.1, 0.1, 0.1])),
  ),
  rock: () => group(
    part(rockShape(), paint('#b9b4c4'), [0, 0.65, 0], [1.1, 0.95, 1.05]),
    part(BALL, paint('#8cc66e'), [0, 1.35, 0], [0.75, 0.25, 0.7]),
  ),
  // A hollow log on its side, big enough to hide behind.
  log: () => group(
    part(new CylinderGeometry(0.93, 0.93, 2.9, 22, 1, true), BARK, [0, 0.93, 0], undefined, [0, 0, Math.PI / 2]),
    part(new CylinderGeometry(0.94, 0.94, 0.06, 22), paint('#e6c394'), [1.45, 0.93, 0], undefined, [0, 0, Math.PI / 2]),
    part(new CylinderGeometry(0.94, 0.94, 0.06, 22), paint('#e6c394'), [-1.45, 0.93, 0], undefined, [0, 0, Math.PI / 2]),
    part(new CylinderGeometry(0.5, 0.5, 0.08, 18), paint('#c79a68'), [1.46, 0.93, 0], undefined, [0, 0, Math.PI / 2]),
    part(BALL, paint('#8cc66e'), [0.2, 1.8, 0], [1, 0.16, 0.6]),
  ),
  cottage: () => {
    const cottage = group(
      part(new CylinderGeometry(1.95, 2.1, 2.2, 24), paint('#fff1d6'), [0, 1.1, 0]),
      part(lathe([[2.6, 2.05], [2.55, 2.2], [1.5, 3.1], [0.6, 4.1], [0, 4.5]], 28), paint('#e58aa8')),
      part(new BoxGeometry(0.4, 1, 0.4), paint('#c98f7a'), [1.05, 3.6, -0.3]),
      part(new CylinderGeometry(0.45, 0.45, 0.12, 20), paint('#8a5a3a'), [0, 1.05, 2.02], [1, 1, 1], [Math.PI / 2, 0, 0]),
      part(new BoxGeometry(0.9, 1.05, 0.12), paint('#8a5a3a'), [0, 0.52, 2.02]),
      part(BALL, paint('#ffd966'), [0.28, 0.75, 2.1], [0.05, 0.05, 0.05]),
    )
    for (const turn of [-0.75, 0.75]) {
      cottage.add(part(new CylinderGeometry(0.3, 0.3, 0.1, 18), paint('#a9dcf2', 0.2), [Math.sin(turn) * 1.98, 1.35, Math.cos(turn) * 1.98], undefined, [Math.PI / 2, 0, -turn]))
    }
    return cottage
  },
}

interface Instance {
  at: Triple
  scale: Triple
  colour: string
}

/** Draws many copies of one shape in a single go, which keeps a whole forest quick to draw. */
function instances(geometry: BufferGeometry, items: Instance[]): InstancedMesh {
  const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ roughness: 0.9 }), items.length)
  const upright = new Quaternion()
  items.forEach(({ at, scale, colour }, i) => {
    mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(...at), upright, new Vector3(...scale)))
    mesh.setColorAt(i, new Color(colour))
  })
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function group(...parts: Mesh[]): Group {
  const result = new Group()
  result.add(...parts)
  return result
}

function pick<T>(choices: readonly T[], random: () => number): T {
  return choices[Math.floor(random() * choices.length)]!
}

/** The same level always grows the same forest. */
function seeded(text: string): () => number {
  let state = [...text].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619), 2166136261) >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
