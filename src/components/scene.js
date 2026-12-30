import { FRAME_COUNT, FRAME_H, FRAME_W } from '../config/buildingTrack'

// The video is 16:9 with the roof almost touching its top edge. To fill wide screens with air around
// the building, the scene is continued with scenery from the first frame: palms and open water on
// both sides, sky above. The moving frame dissolves into it at its left and right edges.
// Everything is measured in frame units, with the frame's corner at 0, 0. How far the scene reaches
// to the left and right is given by the caller, so it always covers the screen from edge to edge.
export const TOP = 140
export const BOTTOM = 40
export const SCENE_H = TOP + FRAME_H + BOTTOM

const SHORE_X = 870 // palms, lawn and water from here to the right edge of the first frame
const SHORE_W = FRAME_W - SHORE_X
const EDGE_L = 256 // width of the dissolve on each side; the building never enters it
const EDGE_R = 190
const SOFT = 60 // clouds cut off by the top edge soften over this height
const DRIFT = 46 // how far the surroundings glide during the orbit, slower than the foreground

const buffer = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
let plate
let plateKey
let edgeL
let edgeR
let sky

// Surroundings, drawn once: the shore of the first frame laid out in mirrored pairs
function surroundings(first, left, right) {
  const key = `${left}|${right}`
  if (plateKey === key) return plate
  plateKey = key
  const k = scaleOf(first)
  const shore = buffer(SHORE_W, FRAME_H)
  const s = shore.getContext('2d')
  s.drawImage(first, SHORE_X * k, 0, SHORE_W * k, FRAME_H * k, 0, 0, SHORE_W, FRAME_H)
  // calm water where the frame carries its small light mark, so it is not repeated along the shore
  const water = buffer(72, 72)
  const w = water.getContext('2d')
  w.drawImage(first, 1070 * k, 569 * k, 72 * k, 72 * k, 0, 0, 72, 72)
  w.globalCompositeOperation = 'destination-in'
  const round = w.createRadialGradient(36, 36, 22, 36, 36, 36)
  round.addColorStop(0, '#000')
  round.addColorStop(1, 'transparent')
  w.fillStyle = round
  w.fillRect(0, 0, 72, 72)
  s.drawImage(water, 1160 - SHORE_X - 36, 569)

  plate = buffer(left + FRAME_W + right + DRIFT, FRAME_H)
  const p = plate.getContext('2d')
  const tile = (at, reflected) => {
    if (reflected) p.setTransform(-1, 0, 0, 1, left + at + SHORE_W, 0)
    else p.setTransform(1, 0, 0, 1, left + at, 0)
    p.drawImage(shore, 0, 0, SHORE_W + 1, FRAME_H)
  }
  // both start inside the dissolve, at every drift position, and repeat until the edge is reached
  for (let n = 0, at = EDGE_L + DRIFT - SHORE_W; at > -left - SHORE_W; n++, at -= SHORE_W) tile(at, n % 2 === 0)
  for (let n = 0, at = FRAME_W - EDGE_R; at < FRAME_W + right + DRIFT; n++, at += SHORE_W) tile(at, n % 2 === 0)
  return plate
}

// The files are 1280 or 960 pixels wide; the coordinates here are always 1280
const scaleOf = (img) => (img.naturalWidth || img.width) / FRAME_W

// A strip of the frame that fades out towards the outside
function strip(target, img, x, width, inner) {
  const g = target.getContext('2d')
  const k = scaleOf(img)
  g.globalCompositeOperation = 'copy'
  g.drawImage(img, x * k, 0, width * k, FRAME_H * k, 0, 0, width, FRAME_H)
  g.globalCompositeOperation = 'destination-in'
  const fade = inner === 'right' ? g.createLinearGradient(0, 0, width, 0) : g.createLinearGradient(width, 0, 0, 0)
  ;[[0.2, 0], [0.38, 0.04], [0.55, 0.26], [0.72, 0.66], [0.87, 0.93], [1, 1]].forEach(([at, a]) => fade.addColorStop(at, `rgba(0,0,0,${a})`))
  g.fillStyle = fade
  g.fillRect(0, 0, width, FRAME_H)
  return target
}

// The colours along the top edge without cloud detail, fading out downwards
function softSky(canvas, y) {
  sky ??= buffer(40, 64)
  const g = sky.getContext('2d')
  g.globalCompositeOperation = 'copy'
  g.imageSmoothingQuality = 'high'
  g.drawImage(canvas, 0, y, canvas.width, 3, 0, 0, 40, 64)
  g.globalCompositeOperation = 'destination-in'
  const fade = g.createLinearGradient(0, 0, 0, 64)
  fade.addColorStop(1 - SOFT / (TOP + 6), '#000')
  fade.addColorStop(1, 'transparent')
  g.fillStyle = fade
  g.fillRect(0, 0, 40, 64)
  return sky
}

// `first` is the first frame, `img` the one to show, `res` the canvas pixels per frame unit
export function drawScene(ctx, first, img, index, { res, left, right }) {
  const k = scaleOf(img)
  ctx.setTransform(res, 0, 0, res, left * res, TOP * res)
  ctx.drawImage(surroundings(first, left, right), -left - (DRIFT * index) / (FRAME_COUNT - 1), 0)
  edgeL ??= buffer(EDGE_L, FRAME_H)
  edgeR ??= buffer(EDGE_R, FRAME_H)
  const inner = FRAME_W - EDGE_L - EDGE_R
  ctx.drawImage(strip(edgeL, img, 0, EDGE_L, 'right'), 0, 0)
  ctx.drawImage(strip(edgeR, img, FRAME_W - EDGE_R, EDGE_R, 'left'), FRAME_W - EDGE_R, 0)
  ctx.drawImage(img, (EDGE_L - 1) * k, 0, (inner + 2) * k, FRAME_H * k, EDGE_L - 1, 0, inner + 2, FRAME_H)
  // sky above: the top rows carried upwards; ground below: a short reflection
  const c = ctx.canvas
  const top = Math.round(TOP * res)
  const base = Math.round((TOP + FRAME_H) * res)
  const low = c.height - base
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(c, 0, top + 1, c.width, 2, 0, 0, c.width, top + 1)
  ctx.drawImage(softSky(c, top + 1), 0, 0, c.width, top + Math.round(6 * res))
  if (low > 0) {
    ctx.setTransform(1, 0, 0, -1, 0, 2 * base)
    ctx.drawImage(c, 0, base - low, c.width, low, 0, base - low, c.width, low)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }
}
