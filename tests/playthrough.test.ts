import { expect, test } from 'vitest'
import { LevelGame } from '../src/game/levelGame'
import { DIFFICULTIES } from '../src/rules/difficulty'
import type { Ingredient } from '../src/rules/recipes'
import { centre, runTo, unsupplied, wait } from './playing'

/** Plays with only what a player can do: run, hold jump, use items and send the cat. */
class Bot {
  constructor(readonly game: LevelGame) {}

  go(area: string, x: number, z: number, holdJump = false): void {
    const [cx, cz] = centre(this.game, area)
    const arrived = runTo(this.game, cx + x, cz + z, 14, { jumpHeld: holdJump, jump: holdJump })
    if (!arrived && !this.game.finished) {
      const { x: atX, z: atZ } = this.game.player.position
      throw new Error(`Couldn't get to ${area} (${x}, ${z}), stopped at ${(atX - cx).toFixed(1)}, ${(atZ - cz).toFixed(1)}`)
    }
  }

  gather(kind: Ingredient, area: string, amount: number): void {
    const plant = this.game.level.ingredients.find((spot) => spot.kind === kind && spot.area === area)!
    const target = (this.game.run.bag[kind] ?? 0) + amount
    this.go(area, ...plant.at)
    for (let i = 0; i < 25 * amount && (this.game.run.bag[kind] ?? 0) < target; i++) wait(this.game, 1)
    expect(this.game.run.bag[kind], kind).toBeGreaterThanOrEqual(target)
  }

  frog(id: string): void {
    const goon = this.game.goons.find((candidate) => candidate.id === id)!
    const { x, z } = this.game.player.position
    expect(this.game.use('frog', Math.atan2(goon.position.x - x, goon.position.z - z) + Math.PI)).toBe(true)
    wait(this.game, 1.5)
    expect(this.game.run.witchesLeft).not.toContain(id)
  }
}

test.each(['normal', 'little'] as const)('the demo level can be finished from an empty bag in %s mode', (mode) => {
  const game = new LevelGame(unsupplied, DIFFICULTIES[mode], {})
  const bot = new Bot(game)
  wait(game, 0.5)

  bot.gather('feather', 'glade', 2)
  bot.gather('firecrackerPepper', 'glade', 5)
  bot.gather('pondSlime', 'glade', 5)

  // Sneak up on the cat's captor, who has her back turned.
  bot.go('glade', 0, 0)
  bot.go('toadstool-ring', 0, 1)
  bot.frog('cat-cook')
  expect(game.run.cat).toBe('ready')
  bot.gather('honey', 'toadstool-ring', 1)
  bot.gather('frostMint', 'toadstool-ring', 1)

  // Through the fire.
  bot.go('toadstool-ring', 9, -0.6)
  expect(game.use('icyGale', 0)).toBe(true)
  bot.go('bramble-hollow', -7, 0.5)
  bot.frog('hollow-stirrer')
  bot.go('toadstool-ring', 9, -0.6)
  bot.go('toadstool-ring', 0, 8)
  bot.go('glade', 0, 0)

  // Up to the oak for a cloud puff, then float up to the ledge.
  bot.go('old-oak', 7, -6)
  bot.gather('cloudPuff', 'old-oak', 1)
  bot.go('glade', -9, 7.5)
  bot.go('glade', -10, -2.4)
  expect(game.use('zeroGravity', 0)).toBe(true)
  bot.go('mossy-ledge', 6, 1.4, true)
  wait(game, 11)
  bot.frog('ledge-lurker')
  bot.gather('stardust', 'mossy-ledge', 1)
  bot.go('mossy-ledge', 6, 1.4)
  bot.go('glade', -10, -2.4)

  // Across the water and back.
  bot.go('glade', 0, 0)
  bot.go('meadow', -8, 0)
  bot.gather('soapwort', 'meadow', 1)
  bot.go('meadow', 5, 3)
  bot.frog('meadow-plotter')
  bot.go('meadow', 9, 1)
  expect(game.use('bubble', 0)).toBe(true)
  bot.go('pond-island', -6, 0)
  bot.gather('soapwort', 'pond-island', 1)
  bot.gather('pondSlime', 'pond-island', 1)
  expect(game.sendCat()).toBe(true)
  wait(game, 15)
  expect(game.run.witchesLeft).toHaveLength(1)
  const last = game.run.witchesLeft[0]!
  if (last === 'islander') {
    bot.go('pond-island', -4, 4)
    bot.frog(last)
  }
  bot.go('pond-island', -6.5, -0.5)
  expect(game.use('bubble', 0)).toBe(true)
  bot.go('meadow', 9, 1)
  bot.go('meadow', -8, 1)
  bot.go('glade', 0, 1)
  if (last === 'oak-schemer') {
    bot.gather('pondSlime', 'glade', 1)
    bot.gather('firecrackerPepper', 'glade', 1)
    bot.go('glade', -9, 7.5)
    bot.go('old-oak', 7, 3)
    bot.frog(last)
    bot.go('glade', -11, 9)
    wait(game, 0.1)
  }
  expect(game.run.witchesLeft).toEqual([])
  // Passing close to the broomstick with everything done is enough to fly away.
  if (!game.finished) {
    if (!game.run.canLeave) bot.gather('firecrackerPepper', 'glade', 1)
    bot.go('glade', ...game.level.broomstick.at)
  }
  expect(game.finished).not.toBeNull()
})
