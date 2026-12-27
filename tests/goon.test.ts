import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { Goon, type Senses } from '../src/game/goon'

const nothing: Senses = { target: new Vector3(0, 0, 50), clear: true, apple: null }
/** Faces south, along +z. */
const goon = () => new Goon({ id: 'g', job: 'stir', position: new Vector3(), facing: 0 })

function run(witch: Goon, seconds: number, senses: Senses): string[] {
  const actions: string[] = []
  for (let i = 0; i < seconds * 60; i++) {
    const action = witch.update(1 / 60, senses)
    if (action) actions.push(action)
  }
  return actions
}

describe('sight', () => {
  test.each([
    ['in front of her', new Vector3(0, 0, 6), true, 'attacking'],
    ['behind her', new Vector3(0, 0, -6), true, 'busy'],
    ['too far away', new Vector3(0, 0, 30), true, 'busy'],
    ['hidden or invisible', new Vector3(0, 0, 6), false, 'busy'],
  ])('%s', (_where, target, clear, state) => {
    const witch = goon()
    run(witch, 1, { target, clear, apple: null })
    expect(witch.state).toBe(state)
  })
})

describe('attention span', () => {
  test('keeps throwing spiders while she can see her', () => {
    expect(run(goon(), 8, { ...nothing, target: new Vector3(0, 0, 6) }).filter((a) => a === 'throw').length).toBeGreaterThanOrEqual(3)
  })

  test('shrugs, then goes back to what she was doing, facing the same way', () => {
    const witch = goon()
    const target = new Vector3(6, 0, 1.5)
    run(witch, 0.1, { ...nothing, target: new Vector3(0, 0, 6) })
    run(witch, 1.5, { ...nothing, target: new Vector3(4, 0, 4) })
    run(witch, 1, { ...nothing, target })
    run(witch, 0.8, { ...nothing, target, clear: false })
    expect(witch.state).toBe('distracted')
    run(witch, 4, { ...nothing, target, clear: false })
    expect(witch.state).toBe('busy')
    expect(witch.facing).toBeCloseTo(0, 1)
  })
})

describe('apple', () => {
  const apple = new Vector3(0, 0, -4)

  test('a witch who has not noticed anything walks over, eats it and is beaten', () => {
    const witch = goon()
    expect(run(witch, 6, { ...nothing, apple })).toEqual(['ate'])
    expect(witch.position.distanceTo(apple)).toBeLessThan(1)
  })

  test('a witch who can see her ignores it', () => {
    const witch = goon()
    expect(run(witch, 6, { target: new Vector3(0, 0, 6), clear: true, apple })).not.toContain('ate')
  })

  test('goes home if the apple disappears', () => {
    const witch = goon()
    run(witch, 1.5, { ...nothing, apple })
    run(witch, 6, nothing)
    expect(witch.position.length()).toBeLessThan(0.3)
    expect(witch.state).toBe('busy')
  })
})

test('a noise makes her look round, but not attack unless she then sees someone', () => {
  const witch = goon()
  witch.hear(new Vector3(0, 0, -8))
  run(witch, 1.2, nothing)
  expect(Math.abs(witch.facing)).toBeCloseTo(Math.PI, 0)
  expect(witch.state).toBe('listening')
  run(witch, 5, nothing)
  expect(witch.state).toBe('busy')
})
