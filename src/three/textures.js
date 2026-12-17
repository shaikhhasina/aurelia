import * as THREE from 'three'

// Procedural canvas textures — no downloads needed.
// Replace with photographic PBR textures by loading them in materials.js if desired.

const rand = (() => {
  let seed = 1337
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
})()

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function finish(c, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat[0], repeat[1])
  t.anisotropy = aniso
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

const cache = {}
const memo = (key, fn) => cache[key] || (cache[key] = fn())

// Calacatta-style marble
export const marbleTexture = () =>
  memo('marble', () => {
    const [c, g] = canvas(1024, 1024)
    const grd = g.createLinearGradient(0, 0, 1024, 1024)
    grd.addColorStop(0, '#f4f1ec')
    grd.addColorStop(1, '#e9e4dc')
    g.fillStyle = grd
    g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${200 + rand() * 40},${195 + rand() * 40},${190 + rand() * 40},0.08)`
      g.beginPath()
      g.arc(rand() * 1024, rand() * 1024, rand() * 30, 0, Math.PI * 2)
      g.fill()
    }
    const vein = (alpha, width, color) => {
      g.strokeStyle = color.replace('A', alpha)
      g.lineWidth = width
      g.beginPath()
      let x = rand() * 1024
      let y = -20
      g.moveTo(x, y)
      while (y < 1044) {
        x += (rand() - 0.45) * 60
        y += 20 + rand() * 40
        g.lineTo(x, y)
      }
      g.stroke()
    }
    for (let i = 0; i < 7; i++) vein(0.35, 1 + rand() * 2.5, 'rgba(140,132,120,A)')
    for (let i = 0; i < 4; i++) vein(0.5, 0.8, 'rgba(176,150,108,A)')
    g.filter = 'blur(1px)'
    g.drawImage(c, 0, 0)
    return finish(c, { repeat: [2, 2] })
  })

// Light oak planks
export const oakTexture = () =>
  memo('oak', () => {
    const [c, g] = canvas(1024, 1024)
    const plankH = 64
    for (let row = 0; row < 1024 / plankH; row++) {
      const offset = (row % 3) * 340 + rand() * 80
      for (let x = -offset; x < 1024; x += 512) {
        const l = 196 + rand() * 18
        g.fillStyle = `rgb(${l + 18},${l - 4},${l - 40})`
        g.fillRect(x, row * plankH, 512, plankH)
        for (let k = 0; k < 18; k++) {
          g.strokeStyle = `rgba(140,100,60,${0.05 + rand() * 0.08})`
          g.lineWidth = 0.5 + rand() * 1.5
          g.beginPath()
          const yy = row * plankH + rand() * plankH
          g.moveTo(x, yy)
          g.bezierCurveTo(x + 150, yy + (rand() - 0.5) * 8, x + 350, yy + (rand() - 0.5) * 8, x + 512, yy)
          g.stroke()
        }
        g.fillStyle = 'rgba(90,60,30,0.35)'
        g.fillRect(x, row * plankH, 2, plankH)
      }
      g.fillStyle = 'rgba(90,60,30,0.3)'
      g.fillRect(0, row * plankH, 1024, 1.5)
    }
    return finish(c, { repeat: [3, 3] })
  })

// Walnut veneer for joinery
export const walnutTexture = () =>
  memo('walnut', () => {
    const [c, g] = canvas(512, 512)
    g.fillStyle = '#6b4a33'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 140; i++) {
      g.strokeStyle = `rgba(${40 + rand() * 30},${25 + rand() * 20},${15},${0.15 + rand() * 0.2})`
      g.lineWidth = 0.5 + rand() * 2
      g.beginPath()
      const x = rand() * 512
      g.moveTo(x, 0)
      g.bezierCurveTo(x + (rand() - 0.5) * 40, 170, x + (rand() - 0.5) * 40, 340, x + (rand() - 0.5) * 20, 512)
      g.stroke()
    }
    return finish(c)
  })

// Woven rug
export const rugTexture = () =>
  memo('rug', () => {
    const [c, g] = canvas(512, 512)
    g.fillStyle = '#b9a58a'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9000; i++) {
      const l = 150 + rand() * 60
      g.fillStyle = `rgba(${l + 20},${l + 4},${l - 20},0.25)`
      g.fillRect(rand() * 512, rand() * 512, 2, 1)
    }
    g.strokeStyle = 'rgba(120,96,70,0.35)'
    g.lineWidth = 6
    g.strokeRect(22, 22, 468, 468)
    g.lineWidth = 1.5
    g.strokeRect(38, 38, 436, 436)
    return finish(c)
  })

// Linen / boucle fabric (used as subtle roughness-ish colour variation)
export const fabricTexture = () =>
  memo('fabric', () => {
    const [c, g] = canvas(256, 256)
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 6000; i++) {
      const l = 215 + rand() * 40
      g.fillStyle = `rgba(${l},${l},${l},0.6)`
      g.beginPath()
      g.arc(rand() * 256, rand() * 256, rand() * 1.6, 0, Math.PI * 2)
      g.fill()
    }
    return finish(c, { repeat: [3, 3] })
  })

// Tower curtain wall: dark reflective glazing with warm, varied interiors behind it.
// Strip texture = 32 m of facade × one storey (u in metres / 32, v over the storey).
export const facadeTextures = () =>
  memo('facade', () => {
    const W = 1024
    const H = 128
    const bays = 20
    const bw = W / bays
    const [c, g] = canvas(W, H)
    const [e, ge] = canvas(W, H)
    // tinted glass
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, '#26344f')
    grd.addColorStop(1, '#1a2438')
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    ge.fillStyle = '#000'
    ge.fillRect(0, 0, W, H)
    const warmTones = ['255,206,140', '255,190,120', '255,222,170', '250,200,150', '255,214,160']
    for (let b = 0; b < bays; b++) {
      const x = b * bw
      const r = rand()
      if (r < 0.62) {
        // lit room: bright ceiling wash fading down, furniture silhouettes, curtains
        const tone = warmTones[Math.floor(rand() * warmTones.length)]
        const k = 0.55 + rand() * 0.45
        const lg = ge.createLinearGradient(0, 8, 0, H)
        lg.addColorStop(0, `rgba(${tone},${0.95 * k})`)
        lg.addColorStop(0.35, `rgba(${tone},${0.6 * k})`)
        lg.addColorStop(1, `rgba(${tone},${0.28 * k})`)
        ge.fillStyle = lg
        ge.fillRect(x + 2, 8, bw - 4, H - 10)
        // pendant / downlight hot spots
        ge.fillStyle = `rgba(255,236,200,${0.9 * k})`
        ge.fillRect(x + bw * (0.3 + rand() * 0.4), 10, 4, 2)
        // furniture silhouettes
        ge.fillStyle = 'rgba(30,18,10,0.55)'
        if (rand() > 0.4) ge.fillRect(x + 6 + rand() * 12, H - 34, 18 + rand() * 14, 24)
        if (rand() > 0.6) ge.fillRect(x + bw - 20, H - 52, 6, 50)
        // sheer curtains
        if (rand() > 0.55) {
          ge.fillStyle = `rgba(255,235,205,${0.35 * k})`
          ge.fillRect(x + 2, 8, 7, H - 10)
          ge.fillRect(x + bw - 9, 8, 7, H - 10)
        }
        g.fillStyle = `rgba(${tone},0.35)`
        g.fillRect(x + 2, 8, bw - 4, H - 10)
      } else if (r < 0.78) {
        ge.fillStyle = `rgba(120,135,165,${0.12 + rand() * 0.12})`
        ge.fillRect(x + 2, 8, bw - 4, H - 10)
      }
      // sky reflection streaks
      const rg = g.createLinearGradient(x, 0, x + bw, H)
      rg.addColorStop(0, `rgba(160,185,230,${0.05 + rand() * 0.12})`)
      rg.addColorStop(1, 'rgba(160,185,230,0)')
      g.fillStyle = rg
      g.fillRect(x, 0, bw, H)
    }
    // slim bronze mullions + transom at ceiling line
    g.fillStyle = '#6d5a43'
    ge.fillStyle = '#000'
    for (let b = 0; b <= bays; b++) {
      g.fillRect(b * bw - 1.5, 0, 3, H)
      ge.fillRect(b * bw - 1.5, 0, 3, H)
    }
    g.fillRect(0, 0, W, 7)
    ge.fillRect(0, 0, W, 7)
    const map = finish(c, { repeat: [1, 1] })
    const emissive = finish(e, { repeat: [1, 1] })
    return { map, emissive }
  })

// Travertine / premium stone for piers and podium (colour + bump)
export const stoneTexture = () =>
  memo('stone', () => {
    const [c, g] = canvas(512, 512)
    g.fillStyle = '#d9cbb3'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 260; i++) {
      const y = rand() * 512
      g.strokeStyle = `rgba(${150 + rand() * 40},${130 + rand() * 30},${100 + rand() * 30},${0.08 + rand() * 0.12})`
      g.lineWidth = 0.6 + rand() * 2.5
      g.beginPath()
      g.moveTo(0, y)
      g.bezierCurveTo(170, y + (rand() - 0.5) * 6, 340, y + (rand() - 0.5) * 6, 512, y + (rand() - 0.5) * 4)
      g.stroke()
    }
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(120,100,80,${rand() * 0.12})`
      g.fillRect(rand() * 512, rand() * 512, 1 + rand() * 3, 1)
    }
    g.fillStyle = 'rgba(90,75,60,0.35)'
    for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 1.5)
    return finish(c, { repeat: [1, 1] })
  })

// Palm frond with leaflets (alpha-tested)
export const frondTexture = () =>
  memo('frond', () => {
    const [c, g] = canvas(128, 512)
    g.clearRect(0, 0, 128, 512)
    g.strokeStyle = '#6b7a3c'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(64, 512)
    g.lineTo(64, 0)
    g.stroke()
    for (let y = 500; y > 10; y -= 7) {
      const t = 1 - y / 512
      const len = 58 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08))
      for (const sd of [-1, 1]) {
        const shade = 70 + rand() * 40
        g.strokeStyle = `rgb(${shade * 0.55},${shade + 30},${shade * 0.45})`
        g.lineWidth = 2.2
        g.beginPath()
        g.moveTo(64, y)
        g.quadraticCurveTo(64 + sd * len * 0.5, y - 10, 64 + sd * len, y - 22 + rand() * 6)
        g.stroke()
      }
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  })

// Water ripple normal map
export const rippleNormal = () =>
  memo('ripple', () => {
    const N = 256
    const [c, g] = canvas(N, N)
    const img = g.createImageData(N, N)
    const h = (x, y) =>
      Math.sin(x * 0.11 + Math.sin(y * 0.05) * 2) * 0.5 + Math.sin(y * 0.17 + x * 0.03) * 0.35 + Math.sin((x + y) * 0.07) * 0.25
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const dx = h(x + 1, y) - h(x - 1, y)
        const dy = h(x, y + 1) - h(x, y - 1)
        const i = (y * N + x) * 4
        img.data[i] = 128 + dx * 60
        img.data[i + 1] = 128 + dy * 60
        img.data[i + 2] = 255
        img.data[i + 3] = 255
      }
    g.putImageData(img, 0, 0)
    const t = finish(c, { repeat: [520, 520], srgb: false })
    return t
  })

// Distant skyline: dark glass with a dense grid of lit windows (night)
export const skylineTextures = () =>
  memo('skyline', () => {
    const W = 256
    const H = 512
    const [c, g] = canvas(W, H)
    const [e, ge] = canvas(W, H)
    g.fillStyle = '#1d2a44'
    g.fillRect(0, 0, W, H)
    ge.fillStyle = '#000'
    ge.fillRect(0, 0, W, H)
    const cols = 16
    const rows = 32
    const cw = W / cols
    const rh = H / rows
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const v = rand()
        if (v > 0.45) {
          const a = 0.35 + rand() * 0.65
          ge.fillStyle = v > 0.92 ? `rgba(210,225,255,${a})` : `rgba(255,${190 + rand() * 40},${120 + rand() * 50},${a})`
          ge.fillRect(k * cw + 2, r * rh + 3, cw - 4, rh - 6)
        }
        g.fillStyle = `rgba(120,140,180,${rand() * 0.25})`
        g.fillRect(k * cw + 2, r * rh + 3, cw - 4, rh - 6)
      }
    return { map: finish(c), emissive: finish(e) }
  })

// Soft radial glow sprite
export const glowTexture = () =>
  memo('glow', () => {
    const [c, g] = canvas(128, 128)
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(0.25, 'rgba(255,255,255,0.45)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 128, 128)
    return finish(c)
  })

// Pool water
export const poolTexture = () =>
  memo('pool', () => {
    const [c, g] = canvas(256, 256)
    g.fillStyle = '#3fb4d6'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(220,250,255,${0.15 + rand() * 0.25})`
      g.lineWidth = 1 + rand() * 1.5
      g.beginPath()
      const x = rand() * 256
      const y = rand() * 256
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 20, y + (rand() - 0.5) * 20, x + 40, y)
      g.stroke()
    }
    return finish(c, { repeat: [4, 1] })
  })

export { rand }
