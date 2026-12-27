import { describe, expect, test } from 'vitest'
import { centre, place, runTo, start, unsupplied, wait } from './playing'

describe('ingredients', () => {
  test('are picked up by walking into them and grow back', () => {
    const game = start(unsupplied, {})
    const [gx, gz] = centre(game, 'glade')
    expect(runTo(game, gx + 4, gz + 10)).toBe(true)
    expect(game.run.bag.apple).toBe(1)
    runTo(game, gx, gz)
    wait(game, 40)
    runTo(game, gx + 4, gz + 10)
    expect(game.run.bag.apple).toBe(2)
  })

  test('stardust does not grow back', () => {
    const game = start(unsupplied, {})
    place(game, 'mossy-ledge', -5, 3)
    wait(game, 60)
    expect(game.run.bag.stardust).toBe(1)
  })
})

describe('witches', () => {
  test('a frog beats a witch in the blast and frees the cat', () => {
    const game = start()
    place(game, 'toadstool-ring', 0, 3)
    expect(game.use('frog', 0)).toBe(true)
    wait(game, 2)
    expect(game.run.witchesLeft).not.toContain('cat-cook')
    expect(game.run.cat).toBe('ready')
  })

  test('the cat finds and beats exactly one witch, wherever she is', () => {
    const game = start()
    expect(game.sendCat()).toBe(false)
    game.beat('cat-cook')
    expect(game.sendCat()).toBe(true)
    wait(game, 15)
    expect(game.run.witchesLeft).toHaveLength(4)
    expect(game.sendCat()).toBe(false)
  })

  test('the cat picks someone else if its witch is beaten on the way', () => {
    const game = start()
    game.beat('cat-cook')
    game.sendCat()
    game.beat(game.catTarget!)
    wait(game, 20)
    expect(game.run.witchesLeft).toHaveLength(3)
  })

  test('spiders hurt, and running out of hearts returns her to the start', () => {
    const game = start()
    place(game, 'meadow', 4, -1)
    wait(game, 6)
    expect(game.run.hearts).toBeLessThan(5)
    for (let i = 0; i < 40 && game.player.position.x > 20; i++) wait(game, 1)
    expect(game.player.position.x).toBeLessThan(5)
    expect(game.run.hearts).toBe(5)
    expect(game.run.witchesLeft).toHaveLength(6)
  })

  test('an invisible Good Witch is left alone', () => {
    const game = start()
    game.use('invisibility', 0)
    place(game, 'meadow', 4, -1)
    wait(game, 5)
    expect(game.run.hearts).toBe(5)
  })

  test('an apple left behind a busy witch beats her', () => {
    const game = start()
    place(game, 'toadstool-ring', 0, 0)
    expect(game.use('apple', 0)).toBe(true)
    place(game, 'glade')
    wait(game, 8)
    expect(game.run.witchesLeft).not.toContain('cat-cook')
  })
})

describe('leaving', () => {
  test('the broomstick only flies with every witch beaten and fuel in the bag', () => {
    const game = start(unsupplied, { firecrackerPepper: 1, honey: 1, stardust: 1 })
    runTo(game, -8, 6)
    expect(game.finished).toBeNull()
    for (const id of game.run.witchesLeft) game.beat(id)
    runTo(game, 0, 0)
    runTo(game, -8, 6)
    wait(game, 0.5)
    expect(game.finished).toEqual({})
  })

  test('she can leave at once if she is already at the broomstick when the last witch is beaten', () => {
    const game = start(unsupplied, { firecrackerPepper: 1, honey: 1, stardust: 1 })
    runTo(game, -8, 6)
    for (const id of game.run.witchesLeft) game.beat(id)
    wait(game, 0.5)
    expect(game.finished).toEqual({})
  })
})
