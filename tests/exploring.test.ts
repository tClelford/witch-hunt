import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import type { LevelGame } from '../src/game/levelGame'
import { corridorsOf, positionInCorridor } from '../src/world/layout'
import { place, runTo, start, still, wait } from './playing'

/** 0 when she's in an area or on the way between two. */
function distanceOutside(game: LevelGame): number {
  const { x, z } = game.player.position
  if (game.level.areas.some(({ centre, radius }) => Math.hypot(x - centre[0], z - centre[1]) <= radius)) return 0
  return Math.min(...corridorsOf(game.level).map((corridor) => {
    const { along, side } = positionInCorridor(corridor, x, z)
    return along > 0 && along < corridor.length ? Math.max(0, Math.abs(side) - corridor.halfWidth) : Infinity
  }))
}

describe('getting around', () => {
  test.each(Array.from({ length: 24 }, (_, i) => i * 15))('she cannot leave the clearings by running and jumping at %i degrees', (degrees) => {
    const game = start()
    const angle = (degrees * Math.PI) / 180
    let lowest = Infinity
    for (let i = 0; i < 600; i++) {
      game.update(1 / 60, { x: Math.sin(angle), z: Math.cos(angle), jump: i % 50 === 0, jumpHeld: true })
      lowest = Math.min(lowest, game.player.position.y)
    }
    expect(lowest).toBeGreaterThan(-0.6)
    expect(distanceOutside(game)).toBe(0)
  })

  test('paths can be walked, including uphill', () => {
    for (const [from, to] of [['glade', 'toadstool-ring'], ['glade', 'meadow'], ['glade', 'old-oak'], ['old-oak', 'glade']] as const) {
      const game = start()
      const a = game.level.areas.find((area) => area.id === from)!
      const b = game.level.areas.find((area) => area.id === to)!
      const gap = Math.hypot(b.centre[0] - a.centre[0], b.centre[1] - a.centre[1])
      const along = (distance: number): [number, number] => [
        a.centre[0] + ((b.centre[0] - a.centre[0]) / gap) * distance,
        a.centre[1] + ((b.centre[1] - a.centre[1]) / gap) * distance,
      ]
      const [x, z] = along(a.radius - 2)
      game.player.moveTo(new Vector3(x, a.height + 0.1, z))
      expect(runTo(game, ...along(gap - b.radius + 2)), `${from} to ${to}`).toBe(true)
      expect(game.player.position.y).toBeCloseTo(b.height, 0)
    }
  })

  test('the ledge needs the zero-gravity potion', () => {
    const [x, z] = [-34, -8]
    const without = start()
    place(without, 'glade', -10, -2.4)
    runTo(without, x + 6, z + 1.4, 4, { jump: true, jumpHeld: true })
    expect(without.player.position.y).toBeLessThan(3)

    const game = start()
    place(game, 'glade', -10, -2.4)
    expect(game.use('zeroGravity', 0)).toBe(true)
    expect(runTo(game, x + 6, z + 1.4, 8, { jumpHeld: true })).toBe(true)
    wait(game, 6)
    expect(game.player.position.y).toBeCloseTo(6, 0)
  })

  test('when zero gravity runs out she drifts down instead of dropping', () => {
    const game = start()
    game.use('zeroGravity', 0)
    let fastestFall = 0
    for (let i = 0; i < 60 * 16; i++) {
      game.update(1 / 60, { ...still, jumpHeld: true })
      fastestFall = Math.min(fastestFall, game.player.velocity.y)
    }
    expect(game.player.grounded).toBe(true)
    expect(fastestFall).toBeGreaterThan(-3.5)
  })

  test('without a bubble the water sends her back to the shore unhurt', () => {
    const game = start()
    game.beat('meadow-plotter')
    place(game, 'meadow', 9, 1)
    runTo(game, 60, 2.7, 2.5)
    wait(game, 1.5)
    expect(game.player.position.x).toBeLessThan(50)
    expect(game.player.grounded).toBe(true)
    expect(game.run.hearts).toBe(5)
  })

  test('a bubble carries her across', () => {
    const game = start()
    place(game, 'meadow', 9, 1)
    game.use('bubble', 0)
    expect(runTo(game, 66, 3.4, 6)).toBe(true)
  })

  test('fire blocks the way until the icy gale, then stays out', () => {
    const game = start()
    place(game, 'toadstool-ring', 9, -0.6)
    expect(runTo(game, 24, -39.6, 5)).toBe(false)
    expect(game.use('icyGale', 0)).toBe(true)
    expect(runTo(game, 24, -39.6, 5)).toBe(true)
    wait(game, 60)
    expect(game.fires.every((fire) => fire.out)).toBe(true)
  })

  test('the icy gale is not wasted where there is no fire', () => {
    const game = start()
    expect(game.use('icyGale', 0)).toBe(false)
    expect(game.run.bag.frostMint).toBe(9)
  })
})
