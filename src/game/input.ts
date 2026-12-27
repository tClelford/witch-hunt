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
  jumpHeld: boolean
  /** These are also true only on the frame they were pressed. */
  use: boolean
  cat: boolean
  /** 1 for the next item, -1 for the one before. */
  itemStep: number
  /** Counting from 1. */
  itemNumber: number | null
}

interface Pad {
  axes: readonly number[]
  buttons: readonly { pressed: boolean }[]
}

/** Buttons on a standard controller. */
const PAD = { jump: 0, cat: 3, previous: 4, next: 5, use: 7 }

const STICK_REST = 0.18
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space'])

export class Input {
  private readonly held = new Set<string>()
  private readonly pressed = new Set<string>()
  private padBefore: boolean[] = []
  private scrolled = 0
  private clicked = false

  constructor(source: EventTarget, private readonly pads: () => readonly (Pad | null)[]) {
    source.addEventListener('keydown', (event) => {
      const { code, repeat } = event as KeyboardEvent
      if (GAME_KEYS.has(code)) event.preventDefault()
      if (!repeat && !this.held.has(code)) this.pressed.add(code)
      this.held.add(code)
    })
    source.addEventListener('keyup', (event) => this.held.delete((event as KeyboardEvent).code))
    source.addEventListener('blur', () => this.held.clear())
  }

  click(): void {
    this.clicked = true
  }

  scroll(amount: number): void {
    this.scrolled = Math.sign(amount)
  }

  read(): InputState {
    const pad = this.pads().find((candidate) => candidate !== null)
    const left = deadzone(pad?.axes[0] ?? 0, pad?.axes[1] ?? 0)
    const padHeld = (button: number) => pad?.buttons[button]?.pressed ?? false
    const padPressed = (button: number) => padHeld(button) && !this.padBefore[button]
    const digit = [...this.pressed].map((code) => /^Digit([1-9])$/.exec(code)?.[1]).find((match) => match !== undefined)

    const state: InputState = {
      move: {
        x: left.x + this.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']),
        y: left.y + this.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']),
      },
      look: deadzone(pad?.axes[2] ?? 0, pad?.axes[3] ?? 0),
      jump: this.pressed.has('Space') || padPressed(PAD.jump),
      jumpHeld: this.held.has('Space') || padHeld(PAD.jump),
      use: this.clicked || this.pressed.has('KeyE') || padPressed(PAD.use),
      cat: this.pressed.has('KeyC') || padPressed(PAD.cat),
      itemStep: this.scrolled || Number(padPressed(PAD.next)) - Number(padPressed(PAD.previous)),
      itemNumber: digit === undefined ? null : Number(digit),
    }
    this.pressed.clear()
    this.clicked = false
    this.scrolled = 0
    this.padBefore = pad?.buttons.map((button) => button.pressed) ?? []
    return state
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
