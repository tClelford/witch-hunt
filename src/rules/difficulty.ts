export interface Difficulty {
  hearts: number
  /** Metres per second. */
  spiderSpeed: number
  /** How far a throw may bend towards a witch, in degrees. */
  aimHelp: number
}

export const DIFFICULTIES = {
  normal: { hearts: 5, spiderSpeed: 8, aimHelp: 5 },
  little: { hearts: 10, spiderSpeed: 4.5, aimHelp: 25 },
} satisfies Record<string, Difficulty>
