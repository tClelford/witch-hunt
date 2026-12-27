import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { THROW_GRAVITY, throwVelocity } from '../src/game/throwing'

/** Where a throw is when it comes back down to a height. */
function landing(from: Vector3, velocity: Vector3, height: number): Vector3 {
  const time = (velocity.y + Math.sqrt(velocity.y ** 2 + 2 * THROW_GRAVITY * (from.y - height))) / THROW_GRAVITY
  return new Vector3(from.x + velocity.x * time, height, from.z + velocity.z * time)
}
const from = new Vector3(0, 1.2, 0)

test('goes the way the camera faces', () => {
  const velocity = throwVelocity(from, -Math.PI / 2, [], 5)
  expect(velocity.x).toBeGreaterThan(5)
  expect(velocity.z).toBeCloseTo(0)
})

test.each([0, 3, -4])('lands on a witch within the aim help, %s metres up', (height) => {
  const witch = new Vector3(2, height, -9)
  expect(landing(from, throwVelocity(from, 0, [witch], 25), height).distanceTo(witch)).toBeLessThan(0.5)
})

test('does not bend towards a witch outside the aim help', () => {
  expect(throwVelocity(from, 0, [new Vector3(2, 0, -9)], 5).x).toBeCloseTo(0)
})

test('picks the witch closest to the middle of the screen', () => {
  expect(throwVelocity(from, 0, [new Vector3(3, 0, -9), new Vector3(-1, 0, -9)], 25).x).toBeLessThan(0)
})
