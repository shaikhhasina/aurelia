// Scroll-story maths shared by the camera rig and the models.
// `s` is the story position: section index + progress through that section.
//   0 Hero · 1 Floors · 2 Floor plan · 3 Walkthrough · 4 Amenities · 5 Configurations · 6 Contact

export const clamp01 = (v) => Math.min(1, Math.max(0, v))
export const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const lerp = (a, b, t) => a + (b - a) * t

// Mode factors (all 0..1) derived from story position
export function modes(s) {
  // The Floors section (s 1 → 1.69) is covered by the building sequence (BuildingSequence.jsx).
  // The change from tower to dollhouse happens behind it, so the 3D exterior is never seen there.
  const planIn = smooth(1.2, 1.5, s)
  const planOut = smooth(2.96, 3.14, s)
  const plan = planIn * (1 - planOut) // dollhouse: tower & city fade to navy
  return {
    plan,
    lift: plan, // floors above the residence lift away
    facadeFade: smooth(1.2, 1.45, s) * (1 - smooth(4.55, 4.75, s)), // selected floor's facade dissolves to reveal the residence
    apartment: s > 1.2 && s < 4.8,
    // not drawn while they cannot be seen, to keep the walkthrough smooth
    towerHidden: s > 2.5 && s < 4.02,
    plantsHidden: s > 3.12 && s < 3.86,
    hotspots: s > 2.05 && s < 2.95,
    interior: smooth(3.04, 3.12, s) * (1 - smooth(3.96, 4.12, s)),
    highlight: smooth(0.55, 0.95, s) * (1 - smooth(1.0, 1.15, s)),
    hero: 1 - smooth(0.0, 0.85, s),
  }
}

// Camera keyframes. `yf` = floor level (y) of the selected residence.
// Each entry: [s, position, target, fov]
import { ASSETS, TOWER_STACK } from '../config/assets'
// exterior shots are framed for a ~127 m tower; scale them to the building in use
const K = ASSETS.towerStack ? TOWER_STACK.heightM / 100 : 1

export function keyframes(yf, aspect = 1.6) {
  // On portrait screens pull exterior shots back so the tower still fits.
  const far = aspect < 1 ? 1.3 : aspect < 1.3 ? 1.15 : 1
  const U = aspect < 1 ? -16 : 0 // portrait: push the tower up, above the info panel
  const Z = aspect < 1 ? 2.2 : aspect < 1.3 ? 1.25 : 1 // portrait: pull back from the dollhouse
  const sideShift = aspect < 1 ? 0 : 1 // tower shifts left on wide screens so the info panel fits right
  const E = (x, y, z) => [x * far * K, y * K, z * far * K]
  const t = (x, y, z) => [x * K, y * K, z * K]
  const P = aspect < 1 ? 0 : 5.5 // shift the dollhouse right so the room list fits on the left
  return [
    // hero: pulled back over the water so the whole building, the promenade and the bay read; building on the right
    [0.0, E(40, 13, 296), t(-66 * sideShift, aspect < 1 ? -9 : 50, 0), 38],
    [0.5, E(44, 30, 222), t(-6 * sideShift, 62 + U * 0.5, 0), 39],
    [1.0, E(52, 52, 210), t(34 * sideShift, 60 + U, 0), 38],
    [1.2, E(52, 52, 210), t(34 * sideShift, 60 + U, 0), 38],
    // hidden behind the building sequence: move to the dollhouse and wait there
    [1.5, [17 * Z - P, yf + 27 * Z, 33 * Z], [-P, yf, 1], 42],
    [2.06, [17 * Z - P, yf + 27 * Z, 33 * Z], [-P, yf, 1], 42],
    [2.38, [-21 * Z - P, yf + 25 * Z, 27 * Z], [-P, yf, 0.5], 42],
    [2.7, [-7 * Z - P, yf + 33 * Z, 14 * Z], [-P, yf, 1], 42],
    [2.94, [0, yf + 27, 8], [-2, yf, 2], 44],
    // walkthrough
    [3.0, [-2, yf + 15, 6], [-5, yf + 1, 4], 50],
    [3.09, [-3, yf + 1.65, 1.0], [-6, yf + 1.3, 8], 62],
    [3.22, [-10, yf + 1.65, 0.9], [-3, yf + 1.15, 8], 64],
    [3.36, [0.4, yf + 1.65, 6.7], [5.5, yf + 0.95, 2.4], 62],
    [3.5, [4.4, yf + 1.65, 6.9], [10.5, yf + 0.95, 3.2], 62],
    [3.6, [4.0, yf + 1.65, -0.75], [-4, yf + 1.55, -0.75], 62],
    [3.68, [-6.5, yf + 1.65, -0.75], [-6.5, yf + 1.4, -6], 62],
    [3.77, [-6.5, yf + 1.65, -3.3], [-9.6, yf + 0.8, -6.2], 64],
    [3.85, [-6.5, yf + 1.65, -0.75], [-6.5, yf + 1.4, 6], 62],
    [3.92, [-3.6, yf + 1.65, 7.0], [-2, yf + 1.3, 30], 62],
    [4.0, [-3.2, yf + 1.65, 9.7], [2, yf - 5, 80], 60],
    // amenities & beyond
    [4.32, [34, yf + 12, 64], [0, yf - 6, 0], 46],
    [4.66, E(52, 40, 150), t(0, 14, 12), 40],
    [5.0, E(-26, 30, 150), t(0, 20, 8), 40],
    [5.5, E(-30, 64, 195), t(0, 60, 0), 38],
    [6.0, E(-10, 30, 262), t(0, 60, 0), 38],
    [7.0, E(-34, 24, 250), t(0, 62, 0), 38],
  ]
}

// Piecewise smooth interpolation across keyframes (eases in/out at every stop,
// which reads as a natural "pause" at each room during the walkthrough).
export function sampleCamera(frames, s, outPos, outTarget) {
  let i = 0
  while (i < frames.length - 2 && s > frames[i + 1][0]) i++
  const a = frames[i]
  const b = frames[i + 1]
  const raw = clamp01((s - a[0]) / (b[0] - a[0]))
  const t = raw * raw * (3 - 2 * raw)
  outPos.set(lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t), lerp(a[1][2], b[1][2], t))
  outTarget.set(lerp(a[2][0], b[2][0], t), lerp(a[2][1], b[2][1], t), lerp(a[2][2], b[2][2], t))
  return lerp(a[3], b[3], t)
}
