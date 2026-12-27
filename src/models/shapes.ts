import { LatheGeometry, Mesh, MeshStandardMaterial, SphereGeometry, Vector2, type BufferGeometry, type Material, type Object3D } from 'three'

export const BALL = new SphereGeometry(1, 24, 18)

export type Triple = [number, number, number]

export function part(geometry: BufferGeometry, material: Material, at: Triple = [0, 0, 0], scale: Triple = [1, 1, 1], turn: Triple = [0, 0, 0]): Mesh {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.scale.set(...scale)
  mesh.rotation.set(...turn)
  return mesh
}

/** Spins an outline of [radius, height] points into a solid. List the points from the bottom up. */
export function lathe(outline: readonly (readonly number[])[], segments = 32): LatheGeometry {
  return new LatheGeometry(outline.map(([radius, height]) => new Vector2(radius, height)), segments)
}

const paints = new Map<string, MeshStandardMaterial>()

/** A plain matt colour, shared by everything that uses it. */
export function paint(colour: string, roughness = 0.8): MeshStandardMaterial {
  const key = `${colour} ${roughness}`
  let material = paints.get(key)
  if (!material) {
    material = new MeshStandardMaterial({ color: colour, roughness })
    paints.set(key, material)
  }
  return material
}

export function withShadows<T extends Object3D>(object: T): T {
  object.traverse((child) => { child.castShadow = child.receiveShadow = true })
  return object
}
