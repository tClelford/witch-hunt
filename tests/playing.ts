import { Vector3 } from 'three'
import { LevelGame, type Control } from '../src/game/levelGame'
import { demo } from '../src/levels/demo'
import { DIFFICULTIES } from '../src/rules/difficulty'
import type { Level } from '../src/levels/types'
import type { Bag } from '../src/rules/recipes'

export const plenty: Bag = {
  pondSlime: 9, firecrackerPepper: 9, apple: 9, honey: 9, feather: 9, cloudPuff: 9,
  soapwort: 9, frostMint: 9, ghostMushroom: 9, moonflower: 9,
}
export const still: Control = { x: 0, z: 0, jump: false, jumpHeld: false }

export function start(level: Level = demo, bag: Bag = plenty) {
  const game = new LevelGame(level, DIFFICULTIES.normal, bag)
  wait(game, 0.5)
  return game
}

export function wait(game: LevelGame, seconds: number, control: Control = still) {
  for (let i = 0; i < seconds * 60; i++) game.update(1 / 60, control)
}

export function place(game: LevelGame, area: string, x = 0, z = 0) {
  const { centre, height } = game.level.areas.find((a) => a.id === area)!
  game.player.moveTo(new Vector3(centre[0] + x, height + 0.1, centre[1] + z))
  wait(game, 0.2)
}

/** Runs in a straight line. Returns whether she got there. */
export function runTo(game: LevelGame, x: number, z: number, seconds = 12, extra: Partial<Control> = {}): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    const dx = x - game.player.position.x
    const dz = z - game.player.position.z
    const distance = Math.hypot(dx, dz)
    if (distance < 0.6) return true
    game.update(1 / 60, { ...still, x: dx / distance, z: dz / distance, ...extra })
  }
  return false
}

export const centre = (game: LevelGame, area: string) => game.level.areas.find((a) => a.id === area)!.centre
/** The demo level, starting with only what each test gives her. */
export const unsupplied: Level = { ...demo, basicSupply: {} }
