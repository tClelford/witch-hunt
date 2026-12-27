import { BoxGeometry, Group, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { Octree } from 'three/addons/math/Octree.js'
import { expect, test } from 'vitest'
import { FollowCamera } from '../src/game/followCamera'

function wallAt(z: number): Octree {
  const wall = new Mesh(new BoxGeometry(20, 20, 1))
  wall.position.set(0, 0, z)
  const group = new Group()
  group.add(wall)
  return new Octree().fromGraphNode(group)
}

test('sits behind her when there is room', () => {
  const camera = new PerspectiveCamera()
  new FollowCamera(camera, wallAt(50)).update(1, new Vector3(), { x: 0, y: 0 })
  expect(camera.position.z).toBeGreaterThan(3)
})

test('moves closer instead of going through a wall behind her', () => {
  const camera = new PerspectiveCamera()
  new FollowCamera(camera, wallAt(3)).update(1, new Vector3(), { x: 0, y: 0 })
  expect(camera.position.z).toBeLessThan(2.5)
  expect(camera.position.z).toBeGreaterThan(0)
})

test('cannot be tipped upside down', () => {
  const camera = new PerspectiveCamera()
  const follow = new FollowCamera(camera, wallAt(50))
  follow.turn(0, 100)
  follow.update(1, new Vector3(), { x: 0, y: 0 })
  expect(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion).y).toBeGreaterThan(0)
})
