import { BoxGeometry, Group, Mesh, Vector3 } from 'three'
import { Octree } from 'three/addons/math/Octree.js'
import { describe, expect, test } from 'vitest'
import { Player } from '../src/game/player'
import { deadzone, Input, relativeToCamera } from '../src/game/input'

/** Boxes given as [width, height, depth, x, y of the top, z]. */
function world(...boxes: [number, number, number, number, number, number][]): Octree {
  const group = new Group()
  for (const [w, h, d, x, top, z] of boxes) {
    const mesh = new Mesh(new BoxGeometry(w, h, d))
    mesh.position.set(x, top - h / 2, z)
    group.add(mesh)
  }
  return new Octree().fromGraphNode(group)
}

const FLOOR: [number, number, number, number, number, number] = [60, 2, 60, 0, 0, 0]

function run(player: Player, seconds: number, control: { x?: number; z?: number; jump?: boolean } = {}, fps = 60) {
  let highest = -Infinity
  for (let i = 0; i < seconds * fps; i++) {
    player.update(1 / fps, { x: control.x ?? 0, z: control.z ?? 0, jump: (control.jump ?? false) && i === 0 })
    highest = Math.max(highest, player.position.y)
  }
  return highest
}

describe('player', () => {
  test('falls to the ground and stays there', () => {
    const player = new Player(world(FLOOR), new Vector3(0, 3, 0))
    run(player, 2)
    expect(player.position.y).toBeCloseTo(0, 1)
    expect(player.grounded).toBe(true)
  })

  test('can jump onto a 1 metre step but not a 2.5 metre ledge', () => {
    for (const [height, expected] of [[1, 1], [2.5, 0]] as const) {
      const player = new Player(world(FLOOR, [6, height, 6, 5, height, 0]), new Vector3(0, 0.1, 0))
      run(player, 0.5)
      run(player, 0.9, { x: 1, jump: true })
      expect(player.position.y).toBeCloseTo(expected, 1)
    }
  })

  test('cannot jump again in mid-air', () => {
    const once = new Player(world(FLOOR), new Vector3(0, 0, 0))
    run(once, 0.5)
    const singleHeight = run(once, 1, { jump: true })
    const twice = new Player(world(FLOOR), new Vector3(0, 0, 0))
    run(twice, 0.5)
    run(twice, 0.35, { jump: true })
    expect(run(twice, 1, { jump: true })).toBeLessThanOrEqual(singleHeight + 0.01)
  })

  test('a jump pressed just after running off an edge still counts', () => {
    const player = new Player(world([4, 2, 4, 0, 0, 0]), new Vector3(0, 0.1, 0))
    run(player, 0.3)
    while (player.grounded) player.update(1 / 60, { x: 1, z: 0, jump: false })
    player.update(1 / 60, { x: 1, z: 0, jump: true })
    expect(player.velocity.y).toBeGreaterThan(5)
  })

  test('a slow computer does not let her run through walls', () => {
    const player = new Player(world(FLOOR, [0.4, 4, 20, 5, 4, 0]), new Vector3(0, 0.1, 0))
    run(player, 3, { x: 1 }, 8)
    expect(player.position.x).toBeLessThan(5)
  })

  test('running diagonally is no faster than running straight', () => {
    const player = new Player(world(FLOOR), new Vector3(0, 0.1, 0))
    run(player, 1, { x: 1, z: 1 })
    const diagonal = Math.hypot(player.velocity.x, player.velocity.z)
    run(player, 1, { x: 1 })
    expect(diagonal).toBeCloseTo(player.velocity.x, 1)
  })

  describe('on a slope', () => {
    function slope(): Octree {
      const mesh = new Mesh(new BoxGeometry(40, 2, 10))
      mesh.rotation.z = Math.atan(0.5)
      const group = new Group()
      group.add(mesh)
      return new Octree().fromGraphNode(group)
    }

    test('she does not slide down when standing still', () => {
      const player = new Player(slope(), new Vector3(0, 1.5, 0))
      run(player, 0.5)
      const before = player.position.x
      run(player, 3)
      expect(player.position.x).toBeCloseTo(before, 1)
    })

    test('she keeps her feet on the ground running down it', () => {
      const player = new Player(slope(), new Vector3(8, 5.5, 0))
      run(player, 0.5)
      let airborne = 0
      for (let i = 0; i < 60; i++) {
        player.update(1 / 60, { x: -1, z: 0, jump: false })
        if (!player.grounded) airborne++
      }
      expect(airborne).toBe(0)
    })
  })

  test('falling out of the world puts her back where she last stood', () => {
    const player = new Player(world([4, 2, 4, 0, 0, 0]), new Vector3(0, 0.1, 0))
    run(player, 0.5)
    run(player, 1, { x: 1 })
    run(player, 5)
    expect(player.grounded).toBe(true)
    expect(Math.abs(player.position.x)).toBeLessThan(2.5)
  })
})

describe('controls', () => {
  const key = (type: string, code: string) => Object.assign(new Event(type, { cancelable: true }), { code })

  test('forward means away from the camera whichever way it faces', () => {
    const facingEast = relativeToCamera({ x: 0, y: -1 }, -Math.PI / 2)
    expect(facingEast.x).toBeCloseTo(1)
    expect(facingEast.z).toBeCloseTo(0)
  })

  test('a controller stick that rests slightly off-centre does not make her drift', () => {
    expect(deadzone(0.1, -0.08)).toEqual({ x: 0, y: 0 })
    expect(deadzone(0, 1).y).toBeCloseTo(1)
  })

  test('holding jump only jumps once', () => {
    const source = new EventTarget()
    const input = new Input(source, () => [])
    source.dispatchEvent(key('keydown', 'Space'))
    expect(input.read().jump).toBe(true)
    source.dispatchEvent(key('keydown', 'Space'))
    expect(input.read().jump).toBe(false)
  })

  test('switching to another window lets go of every key', () => {
    const source = new EventTarget()
    const input = new Input(source, () => [])
    source.dispatchEvent(key('keydown', 'KeyW'))
    expect(input.read().move.y).toBe(-1)
    source.dispatchEvent(new Event('blur'))
    expect(input.read().move.y).toBe(0)
  })

  test('a controller moves, looks and jumps', () => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }))
    buttons[0]!.pressed = true
    const input = new Input(new EventTarget(), () => [null, { axes: [1, 0, 0, 1], buttons }])
    const state = input.read()
    expect(state.move.x).toBeCloseTo(1)
    expect(state.look.y).toBeCloseTo(1)
    expect(state.jump).toBe(true)
  })

  test('item, cat and number keys work once per press', () => {
    const source = new EventTarget()
    const input = new Input(source, () => [])
    for (const code of ['KeyE', 'KeyC', 'Digit3']) source.dispatchEvent(key('keydown', code))
    expect(input.read()).toMatchObject({ use: true, cat: true, itemNumber: 3 })
    expect(input.read()).toMatchObject({ use: false, cat: false, itemNumber: null })
  })

  test('the mouse wheel moves one item at a time however fast it spins', () => {
    const input = new Input(new EventTarget(), () => [])
    input.scroll(240)
    input.scroll(300)
    expect(input.read().itemStep).toBe(1)
    expect(input.read().itemStep).toBe(0)
  })

  test('a controller uses items, changes them and sends the cat once per press', () => {
    const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: [3, 4, 7].includes(i) }))
    const input = new Input(new EventTarget(), () => [{ axes: [0, 0, 0, 0], buttons }])
    expect(input.read()).toMatchObject({ use: true, cat: true, itemStep: -1 })
    expect(input.read()).toMatchObject({ use: false, cat: false, itemStep: 0 })
  })

  test('jump can be held to float', () => {
    const source = new EventTarget()
    const input = new Input(source, () => [])
    source.dispatchEvent(key('keydown', 'Space'))
    input.read()
    expect(input.read().jumpHeld).toBe(true)
    source.dispatchEvent(key('keyup', 'Space'))
    expect(input.read().jumpHeld).toBe(false)
  })
})
