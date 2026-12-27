import { describe, expect, test } from 'vitest'
import { countMakeable, mix, topUp, type Bag } from '../src/rules/recipes'
import { DIFFICULTIES } from '../src/rules/difficulty'
import { LevelRun } from '../src/rules/levelRun'

const everything: Bag = {
  pondSlime: 5, firecrackerPepper: 5, apple: 5, honey: 5, feather: 5, cloudPuff: 5,
  soapwort: 5, frostMint: 5, ghostMushroom: 5, moonflower: 5, stardust: 1,
}

function startRun(options: Partial<ConstructorParameters<typeof LevelRun>[0]> = {}) {
  return new LevelRun({
    witches: [{ id: 'ledge', job: 'stir' }, { id: 'cook', job: 'cook-cat' }, { id: 'pond', job: 'plot' }],
    items: ['frog', 'apple', 'zeroGravity', 'bubble', 'icyGale', 'invisibility', 'fuel'],
    difficulty: DIFFICULTIES.normal,
    bag: everything,
    ...options,
  })
}

describe('mixing', () => {
  test.each([
    ['frog', { pondSlime: 1, firecrackerPepper: 1 }],
    ['apple', { apple: 1, honey: 1 }],
    ['zeroGravity', { feather: 1, cloudPuff: 1 }],
    ['bubble', { soapwort: 1, pondSlime: 1 }],
    ['icyGale', { frostMint: 1, feather: 1 }],
    ['invisibility', { ghostMushroom: 1, moonflower: 1 }],
    ['fuel', { firecrackerPepper: 1, honey: 1, stardust: 1 }],
  ] as const)('%s uses exactly its own ingredients', (item, ingredients) => {
    expect(mix(ingredients, item)).toEqual({})
  })

  test('a missing ingredient means nothing is mixed', () => {
    expect(mix({ pondSlime: 3 }, 'frog')).toBeNull()
  })

  test('the scarcest ingredient limits how many can be made', () => {
    expect(countMakeable({ pondSlime: 4, firecrackerPepper: 2 }, 'frog')).toBe(2)
  })

  test('using a shared ingredient leaves less for the other recipe', () => {
    const run = startRun({ bag: { pondSlime: 1, firecrackerPepper: 1, soapwort: 1 } })
    expect(run.makeable('bubble')).toBe(1)
    expect(run.use('frog')).toBe(true)
    expect(run.makeable('bubble')).toBe(0)
  })
})

test('the basic supply fills gaps but never takes leftovers away', () => {
  expect(topUp({ apple: 5, honey: 1 }, { apple: 2, honey: 2, feather: 1 })).toEqual({ apple: 5, honey: 2, feather: 1 })
})

describe('using items', () => {
  test('items that are not part of the level cannot be used', () => {
    const run = startRun({ items: ['frog', 'fuel'] })
    expect(run.makeable('bubble')).toBe(0)
    expect(run.use('bubble')).toBe(false)
  })

  test('fuel cannot be wasted by using it before leaving', () => {
    const run = startRun()
    expect(run.use('fuel')).toBe(false)
    expect(run.bag.stardust).toBe(1)
  })

  test('collected ingredients go in the bag', () => {
    const run = startRun({ bag: {} })
    run.collect('honey')
    run.collect('honey')
    expect(run.bag.honey).toBe(2)
  })
})

describe('the cat', () => {
  test('cannot be sent until it has been rescued', () => {
    const run = startRun()
    expect(run.sendCat('pond')).toBe(false)
    run.beatWitch('cook')
    expect(run.sendCat('pond')).toBe(true)
  })

  test('beating another witch does not free the cat', () => {
    const run = startRun()
    run.beatWitch('ledge')
    expect(run.cat).toBe('captured')
  })

  test('can only be sent once per level', () => {
    const run = startRun()
    run.beatWitch('cook')
    run.sendCat('pond')
    expect(run.sendCat('ledge')).toBe(false)
  })

  test('is not wasted on a witch who is already beaten', () => {
    const run = startRun()
    run.beatWitch('cook')
    expect(run.sendCat('cook')).toBe(false)
    expect(run.cat).toBe('ready')
  })

  test('a level without a cat-cooking witch has no cat', () => {
    expect(startRun({ witches: [{ id: 'a', job: 'stir' }] }).cat).toBe('none')
  })
})

describe('hearts', () => {
  test('normal mode has five hearts and little witch mode has more', () => {
    expect(startRun().hearts).toBe(5)
    expect(startRun({ difficulty: DIFFICULTIES.little }).hearts).toBeGreaterThan(5)
  })

  test('little witch mode has slower spiders and helps with aiming', () => {
    expect(DIFFICULTIES.little.spiderSpeed).toBeLessThan(DIFFICULTIES.normal.spiderSpeed)
    expect(DIFFICULTIES.little.aimHelp).toBeGreaterThan(DIFFICULTIES.normal.aimHelp)
  })

  test('losing the last heart refills them and keeps witches beaten and ingredients carried', () => {
    const run = startRun()
    run.beatWitch('ledge')
    const results = [1, 2, 3, 4, 5].map(() => run.hit())
    expect(results).toEqual(['hurt', 'hurt', 'hurt', 'hurt', 'fainted'])
    expect(run.hearts).toBe(5)
    expect(run.witchesLeft).toEqual(['cook', 'pond'])
    expect(run.bag).toEqual(everything)
  })
})

describe('leaving', () => {
  test('needs every witch beaten', () => {
    const run = startRun()
    run.beatWitch('cook')
    run.beatWitch('ledge')
    expect(run.leave()).toBeNull()
    expect(run.bag.stardust).toBe(1)
  })

  test('needs fuel', () => {
    const run = startRun({ witches: [{ id: 'a', job: 'stir' }], bag: {} })
    run.beatWitch('a')
    expect(run.canLeave).toBe(false)
  })

  test('uses up the fuel and hands back the leftovers', () => {
    const run = startRun({ witches: [{ id: 'a', job: 'stir' }], bag: { firecrackerPepper: 2, honey: 1, stardust: 1 } })
    run.beatWitch('a')
    expect(run.canLeave).toBe(true)
    expect(run.leave()).toEqual({ firecrackerPepper: 1 })
  })
})
