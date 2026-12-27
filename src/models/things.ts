import { CapsuleGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, TorusGeometry } from 'three'
import type { Ingredient } from '../rules/recipes'
import { BALL, lathe, paint, part, withShadows } from './shapes'

const LEAF = paint('#6fb04e')
const GLOW = new MeshStandardMaterial({ color: '#ffe98a', emissive: '#ffcf3f', emissiveIntensity: 0.9 })
const BROWN = paint('#8a5a3a')

/** Ingredients sit on the ground, about half a metre tall. */
const INGREDIENT_PARTS: Record<Ingredient, () => ReturnType<typeof part>[]> = {
  pondSlime: () => [
    part(BALL, paint('#7ccf4f', 0.15), [0, 0.12, 0], [0.25, 0.14, 0.22]),
    part(BALL, paint('#7ccf4f', 0.15), [0.14, 0.2, 0.05], [0.1, 0.1, 0.1]),
    part(BALL, paint('#c8f59a', 0.1), [-0.08, 0.25, 0.08], [0.06, 0.06, 0.06]),
  ],
  firecrackerPepper: () => [
    part(new ConeGeometry(0.1, 0.4, 14), paint('#ef4136', 0.3), [0, 0.24, 0], undefined, [Math.PI, 0, 0.3]),
    part(BALL, paint('#ef4136', 0.3), [0.058, 0.42, 0], [0.1, 0.07, 0.1]),
    part(new CapsuleGeometry(0.02, 0.1, 3, 8), LEAF, [0.09, 0.52, 0], undefined, [0, 0, -0.5]),
    part(BALL, GLOW, [0.13, 0.6, 0], [0.035, 0.035, 0.035]),
  ],
  apple: () => appleParts('#e5484d'),
  honey: () => [
    part(lathe([[0, 0], [0.16, 0.01], [0.21, 0.12], [0.2, 0.26], [0.14, 0.34], [0.15, 0.38], [0, 0.38]], 22), paint('#f5a623', 0.25)),
    part(new CylinderGeometry(0.17, 0.17, 0.05, 20), paint('#fff1c9'), [0, 0.4, 0]),
    part(BALL, paint('#f5a623', 0.25), [0.13, 0.32, 0.08], [0.035, 0.08, 0.035]),
  ],
  feather: () => [
    part(BALL, paint('#7cc4ee'), [0, 0.34, 0], [0.09, 0.28, 0.025], [0, 0, -0.35]),
    part(new CapsuleGeometry(0.012, 0.55, 3, 8), paint('#ffffff'), [-0.02, 0.29, 0.02], undefined, [0, 0, -0.35]),
  ],
  cloudPuff: () => [[-0.16, 0.26, 0.12], [0, 0.32, 0.17], [0.17, 0.27, 0.13], [0.02, 0.22, 0.14]].map(([x, y, r]) =>
    part(BALL, paint('#ffffff'), [x!, y!, 0], [r!, r!, r! * 0.8])),
  soapwort: () => [
    part(new CapsuleGeometry(0.018, 0.3, 3, 8), LEAF, [0, 0.18, 0]),
    ...[0, 1, 2, 3, 4].map((i) => part(BALL, paint('#ffb3d6'), [Math.sin(i * 1.257) * 0.1, 0.4, Math.cos(i * 1.257) * 0.1], [0.075, 0.035, 0.075])),
    part(BALL, paint('#fff6c2'), [0, 0.42, 0], [0.05, 0.04, 0.05]),
    part(BALL, paint('#d9f4ff', 0.05), [0.2, 0.52, 0], [0.06, 0.06, 0.06]),
  ],
  frostMint: () => [0, 1, 2, 3, 4].map((i) =>
    part(BALL, paint(i % 2 ? '#a5f0e4' : '#d9fffa', 0.3), [Math.sin(i * 1.257) * 0.1, 0.2 + (i % 2) * 0.1, Math.cos(i * 1.257) * 0.1], [0.07, 0.17, 0.03], [0.5, i * 1.257, 0])),
  ghostMushroom: () => [
    part(new CylinderGeometry(0.06, 0.08, 0.24, 14), paint('#f3efff'), [0, 0.12, 0]),
    part(lathe([[0.19, 0.2], [0.21, 0.26], [0.14, 0.38], [0, 0.43]], 20), paint('#cbbcf5')),
    part(BALL, paint('#3a2a4a'), [-0.03, 0.15, 0.065], [0.013, 0.02, 0.01]),
    part(BALL, paint('#3a2a4a'), [0.03, 0.15, 0.065], [0.013, 0.02, 0.01]),
  ],
  moonflower: () => [
    part(new CapsuleGeometry(0.018, 0.3, 3, 8), LEAF, [0, 0.18, 0]),
    ...[0, 1, 2, 3, 4, 5].map((i) => part(BALL, paint('#6d7fe0'), [Math.sin(i * 1.047) * 0.11, 0.42, Math.cos(i * 1.047) * 0.11], [0.05, 0.03, 0.1], [0, i * 1.047, 0])),
    part(BALL, GLOW, [0, 0.45, 0], [0.065, 0.05, 0.065]),
  ],
  stardust: () => [
    part(new OctahedronGeometry(0.2), GLOW, [0, 0.4, 0], [1, 1.25, 1]),
    part(new OctahedronGeometry(0.08), GLOW, [0.24, 0.6, 0]),
    part(new OctahedronGeometry(0.06), GLOW, [-0.22, 0.26, 0.05]),
  ],
}

export function ingredientModel(kind: Ingredient): Group {
  const model = new Group()
  model.add(...INGREDIENT_PARTS[kind]())
  return withShadows(model)
}

function appleParts(colour: string, shine = 0.35, metalness = 0) {
  const skin = new MeshStandardMaterial({ color: colour, roughness: shine, metalness })
  return [
    part(lathe([[0, 0.05], [0.1, 0.01], [0.19, 0.12], [0.2, 0.24], [0.13, 0.34], [0.04, 0.32], [0, 0.29]], 24), skin),
    part(new CapsuleGeometry(0.014, 0.09, 3, 8), BROWN, [0.01, 0.37, 0], undefined, [0, 0, -0.2]),
    part(BALL, LEAF, [0.09, 0.41, 0], [0.08, 0.02, 0.04], [0, 0, 0.35]),
  ]
}

export function goldenApple(): Group {
  const apple = new Group()
  apple.add(...appleParts('#ffc72e', 0.2, 0.35))
  apple.scale.setScalar(1.3)
  return withShadows(apple)
}

/** The square, squashy, sleepy frog from the drawing. */
export function toyFrog(): Group {
  const green = paint('#7ec850')
  const frog = new Group()
  frog.add(
    part(BALL, green, [0, 0, 0], [0.2, 0.18, 0.17]),
    part(new CylinderGeometry(0.17, 0.2, 0.22, 4), green, [0, -0.02, 0], [1, 1, 0.85], [0, Math.PI / 4, 0]),
    part(BALL, paint('#d8f0b0'), [0, -0.06, 0.12], [0.12, 0.09, 0.06]),
    part(new TorusGeometry(0.045, 0.009, 6, 14, Math.PI), paint('#3d5a2a'), [0, 0.05, 0.165], undefined, [0, 0, Math.PI]),
  )
  for (const side of [-1, 1]) {
    frog.add(
      part(BALL, green, [side * 0.13, 0.17, 0.02], [0.075, 0.075, 0.07]),
      part(BALL, paint('#f7a8bd'), [side * 0.13, 0.17, 0.07], [0.042, 0.042, 0.03]),
      part(BALL, green, [side * 0.13, -0.16, 0.1], [0.07, 0.045, 0.09]),
    )
  }
  return withShadows(frog)
}

export function spider(): Group {
  const black = paint('#33263f', 0.5)
  const model = new Group()
  model.add(part(BALL, black, [0, 0, 0], [0.16, 0.14, 0.16]), part(BALL, black, [0, 0.02, 0.16], [0.09, 0.09, 0.09]))
  for (const side of [-1, 1]) {
    model.add(part(BALL, paint('#ffffff'), [side * 0.04, 0.06, 0.23], [0.03, 0.035, 0.02]), part(BALL, black, [side * 0.04, 0.06, 0.25], [0.012, 0.016, 0.01]))
    for (let i = 0; i < 4; i++) {
      model.add(part(new CapsuleGeometry(0.014, 0.2, 3, 6), black, [side * 0.2, -0.02, 0.1 - i * 0.07], undefined, [0, (i - 1.5) * 0.3 * side, side * 1.1]))
    }
  }
  return withShadows(model)
}

export function broomstick(): Group {
  const straw = paint('#e0b352')
  const broom = new Group()
  broom.add(
    part(new CylinderGeometry(0.035, 0.04, 1.7, 10), BROWN, [0, 0, 0.35], undefined, [Math.PI / 2, 0, 0]),
    part(new ConeGeometry(0.2, 0.7, 16), straw, [0, 0, -0.75], undefined, [Math.PI / 2, 0, 0]),
    part(new TorusGeometry(0.085, 0.025, 8, 18), paint('#ef7fa6'), [0, 0, -0.48]),
  )
  return withShadows(broom)
}

export function cauldron(): { object: Group; bubbles: Group } {
  const iron = paint('#3b3745', 0.45)
  const object = new Group()
  const bubbles = new Group()
  object.add(
    part(lathe([[0, 0.08], [0.28, 0.12], [0.42, 0.34], [0.4, 0.58], [0.35, 0.66], [0.4, 0.72], [0.34, 0.72], [0.32, 0.62]], 26), iron),
    part(new CylinderGeometry(0.34, 0.34, 0.02, 24), paint('#9be35a', 0.2), [0, 0.64, 0]),
  )
  for (let i = 0; i < 3; i++) object.add(part(new CapsuleGeometry(0.04, 0.12, 4, 8), iron, [Math.sin(i * 2.09) * 0.27, 0.07, Math.cos(i * 2.09) * 0.27]))
  for (const [x, z, r] of [[-0.12, 0.1, 0.07], [0.14, 0.05, 0.05], [0, -0.15, 0.06], [0.05, 0.18, 0.04]] as const) {
    bubbles.add(part(BALL, paint('#c6f78f', 0.1), [x, 0.66, z], [r, r, r]))
  }
  object.add(bubbles)
  return { object: withShadows(object), bubbles }
}

export function flames(halfWidth: number): { object: Group; fire: Group } {
  const object = new Group()
  const fire = new Group()
  const bramble = paint('#6b4636')
  const outer = new MeshBasicMaterial({ color: '#ff8a2a' })
  const inner = new MeshBasicMaterial({ color: '#ffe066' })
  const count = Math.ceil(halfWidth * 2.6)
  for (let i = 0; i < count; i++) {
    const x = -halfWidth + ((i + 0.5) / count) * halfWidth * 2
    const size = 0.8 + ((i * 7) % 5) * 0.1
    object.add(part(new TorusGeometry(0.42, 0.07, 6, 14), bramble, [x, 0.3, (i % 2) * 0.3 - 0.15], [size, size, size], [0.4 * (i % 3), i * 1.3, 0]))
    fire.add(
      part(new ConeGeometry(0.36, 1.7 * size, 10), outer, [x, 0.95 * size, 0]),
      part(new ConeGeometry(0.2, 1 * size, 10), inner, [x, 0.7 * size, 0.2]),
    )
  }
  object.add(fire)
  object.children.forEach((child) => { child.castShadow = child !== fire })
  return { object, fire }
}

export function rockShape(): IcosahedronGeometry {
  return new IcosahedronGeometry(1, 1)
}
