export interface Stick {
  x: number
  y: number
}

export interface InputState {
  /** Up on the stick, or W, is -1 in y. */
  move: Stick
  /** Controller stick only, from -1 to 1. The mouse is handled by the camera. */
  look: Stick
  /** True only on the frame it was pressed. */
  jump: boolean
}

interface Pad {
  axes: readonly number[]
  buttons: readonly { pressed: boolean }[]
}

const STICK_REST = 0.18
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space'])

export class Input {
  private readonly held = new Set<string>()
  private jumpPressed = false
  private padJumpHeld = false

  constructor(source: EventTarget, private readonly pads: () => readonly (Pad | null)[]) {
    source.addEventListener('keydown', (event) => {
      const { code } = event as KeyboardEvent
      if (GAME_KEYS.has(code)) event.preventDefault()
      if (code === 'Space' && !this.held.has(code)) this.jumpPressed = true
      this.held.add(code)
    })
    source.addEventListener('keyup', (event) => this.held.delete((event as KeyboardEvent).code))
    source.addEventListener('blur', () => this.held.clear())
  }

  read(): InputState {
    const pad = this.pads().find((candidate) => candidate !== null)
    const left = deadzone(pad?.axes[0] ?? 0, pad?.axes[1] ?? 0)
    const look = deadzone(pad?.axes[2] ?? 0, pad?.axes[3] ?? 0)

    const padJump = pad?.buttons[0]?.pressed ?? false
    const jump = this.jumpPressed || (padJump && !this.padJumpHeld)
    this.jumpPressed = false
    this.padJumpHeld = padJump

    return {
      move: {
        x: left.x + this.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']),
        y: left.y + this.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']),
      },
      look,
      jump,
    }
  }

  private axis(positive: string[], negative: string[]): number {
    const isHeld = (codes: string[]) => Number(codes.some((code) => this.held.has(code)))
    return isHeld(positive) - isHeld(negative)
  }
}

/** Ignores small stick movements, then scales the rest so it still starts from zero. */
export function deadzone(x: number, y: number): Stick {
  const size = Math.hypot(x, y)
  if (size < STICK_REST) return { x: 0, y: 0 }
  const scale = Math.min(1, (size - STICK_REST) / (1 - STICK_REST)) / size
  return { x: x * scale, y: y * scale }
}

/** Turns "up on the stick" into a direction in the world. Yaw 0 looks north, along -z. */
export function relativeToCamera(move: Stick, yaw: number): { x: number; z: number } {
  return {
    x: move.x * Math.cos(yaw) + move.y * Math.sin(yaw),
    z: -move.x * Math.sin(yaw) + move.y * Math.cos(yaw),
  }
}
