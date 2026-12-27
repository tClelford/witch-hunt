import { describe, expect, test } from 'vitest'
import { checkLevel } from '../src/levels/check'
import { LEVELS } from '../src/levels'
import type { Level } from '../src/levels/types'

/** A small level that works, for each test to break in one way. */
function smallLevel(): Level {
  return {
    id: 'small',
    name: 'Small wood',
    theme: 'forest',
    items: ['frog', 'bubble', 'fuel'],
    basicSupply: {},
    start: 'glade',
    broomstick: { area: 'glade', at: [-6, 0] },
    areas: [
      { id: 'glade', centre: [0, 0], radius: 12, height: 0 },
      { id: 'island', centre: [40, 0], radius: 10, height: 0 },
    ],
    links: [{ from: 'glade', to: 'island', kind: 'water' }],
    witches: [{ id: 'islander', area: 'island', at: [0, 0], facing: 0, job: 'stir' }],
    ingredients: [
      { kind: 'pondSlime', area: 'glade', at: [0, 5] },
      { kind: 'firecrackerPepper', area: 'glade', at: [2, 5] },
      { kind: 'soapwort', area: 'glade', at: [4, 5] },
      { kind: 'honey', area: 'glade', at: [6, 5] },
      { kind: 'stardust', area: 'island', at: [5, 0] },
      { kind: 'pondSlime', area: 'island', at: [0, 5] },
      { kind: 'soapwort', area: 'island', at: [0, -5] },
    ],
    scenery: [],
  }
}

function problemsAfter(change: (level: Level) => void): string {
  const level = smallLevel()
  change(level)
  return checkLevel(level).join('\n')
}

const drop = (kind: string, area: string) => (level: Level) => {
  level.ingredients = level.ingredients.filter((i) => !(i.kind === kind && i.area === area))
}

test('a level that can be finished has no problems', () => {
  expect(checkLevel(smallLevel())).toEqual([])
})

describe('getting stuck', () => {
  test('potion ingredients on the far side of the obstacle they are for', () => {
    expect(problemsAfter(drop('soapwort', 'glade'))).toMatch(/island.*can't be reached/)
  })

  test('a potion the level does not include', () => {
    expect(problemsAfter((l) => { l.items = ['frog', 'fuel'] })).toMatch(/island.*can't be reached/)
  })

  test('crossing water with no way to make a bubble to get back', () => {
    expect(problemsAfter(drop('soapwort', 'island'))).toMatch(/stuck in "island"/)
  })

  test('she can always drop back down from a ledge', () => {
    const problems = problemsAfter((l) => {
      l.items = ['frog', 'zeroGravity', 'fuel']
      l.links[0]!.kind = 'ledge'
      l.areas[1]!.height = 5
      l.ingredients.push(
        { kind: 'feather', area: 'glade', at: [-4, 5] },
        { kind: 'cloudPuff', area: 'glade', at: [-2, 5] },
      )
    })
    expect(problems).toBe('')
  })

  test('a fire that has been put out stays out for the way back', () => {
    const problems = problemsAfter((l) => {
      l.items = ['frog', 'icyGale', 'fuel']
      l.links[0]!.kind = 'fire'
      l.ingredients.push(
        { kind: 'feather', area: 'glade', at: [-4, 5] },
        { kind: 'frostMint', area: 'glade', at: [-2, 5] },
      )
    })
    expect(problems).toBe('')
  })

  test('no fuel item, or no stardust to make it with', () => {
    expect(problemsAfter((l) => { l.items = ['frog', 'bubble'] })).toMatch(/fuel/)
    expect(problemsAfter(drop('stardust', 'island'))).toMatch(/fuel/)
  })

  test('nothing to beat witches with', () => {
    expect(problemsAfter((l) => { l.items = ['bubble', 'fuel'] })).toMatch(/beat witches/)
  })
})

describe('layout mistakes', () => {
  test('a name that does not match any area', () => {
    expect(problemsAfter((l) => { l.witches[0]!.area = 'iland' })).toMatch(/"iland"/)
    expect(problemsAfter((l) => { l.links[0]!.to = 'iland' })).toMatch(/"iland"/)
  })

  test('something placed outside its area', () => {
    expect(problemsAfter((l) => { l.witches[0]!.at = [11, 0] })).toMatch(/islander.*outside/)
  })

  test('areas that overlap', () => {
    expect(problemsAfter((l) => { l.areas[1]!.centre = [15, 0] })).toMatch(/overlap/)
  })

  test('two witches with the same id', () => {
    expect(problemsAfter((l) => { l.witches.push({ ...l.witches[0]!, area: 'glade', at: [0, -8] }) })).toMatch(/same id/)
  })

  test('witches clustered together', () => {
    expect(problemsAfter((l) => { l.witches.push({ ...l.witches[0]!, id: 'friend', at: [3, 0] }) })).toMatch(/too close/)
  })

  test('a ledge low enough to jump onto', () => {
    expect(problemsAfter((l) => { l.links[0]!.kind = 'ledge'; l.areas[1]!.height = 1 })).toMatch(/ledge.*high/)
  })

  test('a path between different heights that is too steep to walk', () => {
    expect(problemsAfter((l) => { l.links[0]!.kind = 'path'; l.areas[1]!.height = 15 })).toMatch(/steep/)
  })

  test('a cat hidden behind an obstacle', () => {
    expect(problemsAfter((l) => { l.witches[0]!.job = 'cook-cat' })).toMatch(/cat.*without a potion/)
  })
})

describe('every level in the game', () => {
  test.each(LEVELS.map((level) => [level.id, level] as const))('%s can be finished', (_id, level) => {
    expect(checkLevel(level)).toEqual([])
  })

  test('the demo level has six witches and uses every item', () => {
    const demo = LEVELS.find((level) => level.id === 'demo')!
    expect(demo.witches).toHaveLength(6)
    expect(new Set(demo.items).size).toBe(7)
    expect(new Set(demo.links.map((link) => link.kind))).toEqual(new Set(['path', 'ledge', 'water', 'fire']))
  })
})
