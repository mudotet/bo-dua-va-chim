/** Turntable physics for the dressing-room doll, shared by the DOM pointer handlers and the 3D frame loop. */
export interface SpinState {
  /** Current angle (radians). */
  angle: number
  /** Angular velocity (radians / second). */
  vel: number
  /** Finger / mouse is holding the doll. */
  grabbing: boolean
  /** "Spin" button: keep turning gently on its own. */
  auto: boolean
}

export const newSpinState = (): SpinState => ({ angle: 0, vel: 0, grabbing: false, auto: false })
