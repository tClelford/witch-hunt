import { MathUtils, Vector3 } from 'three'
import { angleBetween } from './goon'

export const THROW_GRAVITY = 14
const FORWARD_SPEED = 9
const UPWARD_SPEED = 5.5
const AIM_HELP_RANGE = 16

/**
 * A lob in the direction the camera faces. If a witch is within the aim help, it lands on her instead.
 * Yaw 0 looks north, along -z.
 */
export function throwVelocity(from: Vector3, yaw: number, witches: readonly Vector3[], aimHelpDegrees: number): Vector3 {
  const forward = yaw + Math.PI
  const offCentre = (witch: Vector3) => Math.abs(angleBetween(forward, Math.atan2(witch.x - from.x, witch.z - from.z)))
  const target = witches
    .filter((witch) => witch.distanceTo(from) < AIM_HELP_RANGE && offCentre(witch) <= MathUtils.degToRad(aimHelpDegrees))
    .sort((a, b) => offCentre(a) - offCentre(b))[0]
  if (!target) return new Vector3(Math.sin(forward) * FORWARD_SPEED, UPWARD_SPEED, Math.cos(forward) * FORWARD_SPEED)

  // Throw high enough to clear the target, then choose the speed that arrives as it comes down.
  const rise = target.y - from.y
  const up = Math.max(UPWARD_SPEED, Math.sqrt(2 * THROW_GRAVITY * Math.max(0, rise + 1)))
  const time = (up + Math.sqrt(up * up - 2 * THROW_GRAVITY * rise)) / THROW_GRAVITY
  return new Vector3((target.x - from.x) / time, up, (target.z - from.z) / time)
}
