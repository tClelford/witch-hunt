import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { Swing } from '../src/models/swing'
import { PALETTE, readColours } from '../src/models/palette'

describe('braid', () => {
  const hanging = (x: number) => [new Vector3(x, 1.3, 0), new Vector3(x, 0.9, 0), new Vector3(x, 0.5, 0)]
  const settle = (swing: Swing, x: number, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) swing.update(1 / 60, hanging(x))
  }

  test('trails behind when she sets off, with the tip trailing most', () => {
    const swing = new Swing(hanging(0))
    for (let i = 1; i <= 15; i++) swing.update(1 / 60, hanging(i * 0.1))
    const [top, , tip] = swing.points
    expect(tip!.x).toBeLessThan(1.45)
    expect(tip!.x).toBeLessThan(top!.x)
  })

  test('comes back to rest', () => {
    const swing = new Swing(hanging(0))
    settle(swing, 0.3, 4)
    expect(swing.points[2]!.distanceTo(hanging(0.3)[2]!)).toBeLessThan(0.01)
  })

  test('stays attached when she is moved across the map or the game stutters', () => {
    const swing = new Swing(hanging(0))
    swing.update(2, hanging(80))
    swing.points.forEach((point, i) => expect(point.distanceTo(hanging(80)[i]!)).toBeLessThan(0.5))
  })
})

describe('saved colours', () => {
  test('replace only the colours that were changed', () => {
    expect(readColours('{"hat":"#112233"}')).toEqual({ ...PALETTE, hat: '#112233' })
  })

  test.each([null, 'nonsense', '[]', 'null', '{"hat":"red; drop"}', '{"hat":5}', '{"unknown":"#112233"}'])(
    'ignores anything unusable: %s',
    (saved) => expect(readColours(saved)).toEqual(PALETTE),
  )
})
