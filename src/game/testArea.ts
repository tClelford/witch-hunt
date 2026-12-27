import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry } from 'three'

export const TEST_AREA_START = new Vector3(0, 0.5, 6)

/** Plain shapes for trying out running and jumping. The forest replaces this. */
export function buildTestArea(): Group {
  const area = new Group()
  const add = (geometry: BufferGeometry, colour: string, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: colour, roughness: 0.95 }))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    area.add(mesh)
    return mesh
  }

  add(new CylinderGeometry(32, 32, 2, 64), '#9ed27c', 0, -1, 0)
  // Steps she can jump up.
  for (let i = 0; i < 4; i++) add(new CylinderGeometry(1.6, 1.7, 1 + i, 24), '#f4b6c8', -8 + i * 1.2, (1 + i) / 2, -2 - i * 3.6)
  // A ledge that needs the zero-gravity potion, with a ramp round the side for now.
  add(new BoxGeometry(9, 4, 7), '#b7a2d8', 10, 2, -11)
  const ramp = add(new BoxGeometry(10, 0.6, 3), '#d9c7ef', 1.35, 1.75, -9)
  ramp.rotation.z = Math.atan(0.45)
  // A wall and some posts to dodge around.
  add(new BoxGeometry(8, 3, 0.6), '#f6d58c', 10, 1.5, 6)
  for (let i = 0; i < 5; i++) add(new CylinderGeometry(0.5, 0.6, 3.5, 16), '#c99a6b', -14 + i * 2.6, 1.75, 11)
  return area
}
