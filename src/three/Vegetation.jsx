import { useMemo, useRef, useLayoutEffect } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useStore } from '../store'

// ─────────────────────────────────────────────────────────────
//  Procedural tropical landscaping: royal-style palms with curved, ringed trunks and dense
//  layered crowns that move in the breeze, leafy shrubs, flowering bougainvillea,
//  ornamental cordylines and lawn tufts. Everything is instanced: a handful of draw calls.
// ─────────────────────────────────────────────────────────────

// deterministic random, so the landscape is the same on every visit
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const canvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}
const tex = (c, repeat) => {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping }
  return t
}

// ringed, fibrous palm bark (tiles vertically)
function barkTexture() {
  const r = rng(11)
  const [c, g] = canvas(128, 256)
  g.fillStyle = '#7b6a58'
  g.fillRect(0, 0, 128, 256)
  for (let i = 0; i < 2400; i++) {
    const v = 90 + r() * 70
    g.fillStyle = `rgba(${v},${v * 0.86},${v * 0.7},${0.18 + r() * 0.25})`
    g.fillRect(r() * 128, r() * 256, 1 + r() * 2, 2 + r() * 10)
  }
  for (let y = 0; y < 256; y += 16 + r() * 6) {
    g.fillStyle = 'rgba(48,38,30,.55)'
    g.fillRect(0, y, 128, 2 + r() * 2)
    g.fillStyle = 'rgba(190,170,140,.25)'
    g.fillRect(0, y + 3, 128, 1)
  }
  return tex(c, true)
}

// a pinnate palm frond: central rachis with dozens of tapering leaflets, transparent background
function frondTex() {
  const r = rng(23)
  const [c, g] = canvas(256, 1024)
  const n = 58
  for (let i = 0; i < n; i++) {
    const t = i / n
    const y = 1000 - t * 980
    const len = 118 * Math.sin(Math.PI * (0.12 + t * 0.82)) * (0.85 + r() * 0.2)
    for (const side of [-1, 1]) {
      const ang = (0.55 + r() * 0.15) * side
      const ex = 128 + side * len
      const ey = y - Math.abs(Math.tan(ang)) * len * 0.55
      const hue = 88 + r() * 18
      const light = 26 + r() * 14 + t * 6
      const grad = g.createLinearGradient(128, y, ex, ey)
      grad.addColorStop(0, `hsl(${hue},45%,${light - 6}%)`)
      grad.addColorStop(1, `hsl(${hue + 6},50%,${light + 8}%)`)
      g.fillStyle = grad
      g.beginPath()
      g.moveTo(128, y - 3)
      g.quadraticCurveTo((128 + ex) / 2, (y + ey) / 2 - 10, ex, ey)
      g.quadraticCurveTo((128 + ex) / 2, (y + ey) / 2 + 3, 128, y + 4)
      g.fill()
      if (r() < 0.12) { // the odd sun-dried tip
        g.fillStyle = 'rgba(160,140,80,.8)'
        g.beginPath(); g.arc(ex, ey, 4, 0, 6.3); g.fill()
      }
    }
  }
  g.strokeStyle = '#8c8a52'
  g.lineWidth = 6
  g.beginPath(); g.moveTo(128, 1024); g.lineTo(128, 20); g.stroke()
  return tex(c)
}

// a clump of glossy leaves (for shrubs); `flowers` adds bougainvillea bracts
function leafClusterTex(seed, flowers) {
  const r = rng(seed)
  const [c, g] = canvas(256, 256)
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * 104
    const x = 128 + Math.cos(a) * d
    const y = 136 + Math.sin(a) * d * 0.9
    const l = 12 + r() * 14
    const hue = 95 + r() * 30
    g.save()
    g.translate(x, y)
    g.rotate(r() * Math.PI * 2)
    g.fillStyle = `hsl(${hue},${40 + r() * 20}%,${20 + r() * 18}%)`
    g.beginPath()
    g.ellipse(0, 0, l, l * 0.42, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = 'rgba(255,255,230,.12)'
    g.beginPath(); g.ellipse(-l * 0.2, -l * 0.1, l * 0.5, l * 0.12, 0, 0, Math.PI * 2); g.fill()
    g.restore()
    if (flowers && r() < 0.55) {
      g.fillStyle = `hsl(${318 + r() * 20},${65 + r() * 20}%,${48 + r() * 14}%)`
      g.beginPath(); g.arc(x + r() * 10, y + r() * 10, 4 + r() * 5, 0, 6.3); g.fill()
    }
  }
  return tex(c)
}

// grass blades
function grassTex() {
  const r = rng(5)
  const [c, g] = canvas(128, 128)
  for (let i = 0; i < 70; i++) {
    const x = 6 + r() * 116
    const h = 50 + r() * 72
    const lean = (r() - 0.5) * 30
    g.strokeStyle = `hsl(${85 + r() * 25},${40 + r() * 20}%,${22 + r() * 22}%)`
    g.lineWidth = 2 + r() * 2
    g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h); g.stroke()
  }
  return tex(c)
}

// ── geometry ────────────────────────────────────────────────

// a tapering, gently S-curved trunk with a flared base; returns the geometry and its crown point
function trunkGeometry(H, seed) {
  const r = rng(seed)
  const lean = 0.6 + r() * 1.6
  const bend = (r() - 0.5) * 0.9
  const pts = []
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    pts.push(new THREE.Vector3(lean * t * t + bend * Math.sin(t * Math.PI), H * t, bend * 0.5 * Math.sin(t * Math.PI * 1.3)))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  const SEG = 34, RAD = 10
  const pos = [], uv = [], idx = []
  const frames = curve.computeFrenetFrames(SEG, false)
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG
    const p = curve.getPointAt(t)
    const N = frames.normals[i], B = frames.binormals[i]
    const radius = 0.3 + 0.07 * (1 - t) + 0.28 * Math.pow(1 - t, 9) + 0.015 * Math.sin(t * H * 6.5)
    for (let j = 0; j <= RAD; j++) {
      const a = (j / RAD) * Math.PI * 2
      const cx = Math.cos(a), sx = Math.sin(a)
      pos.push(p.x + radius * (cx * N.x + sx * B.x), p.y + radius * (cx * N.y + sx * B.y), p.z + radius * (cx * N.z + sx * B.z))
      uv.push(j / RAD * 2, t * H / 1.6)
    }
  }
  for (let i = 0; i < SEG; i++)
    for (let j = 0; j < RAD; j++) {
      const a = i * (RAD + 1) + j, b = a + RAD + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return { geo: g, top: curve.getPointAt(1), tip: curve.getTangentAt(1) }
}

// one arching frond: a V-folded ribbon along a drooping rachis, with sway weights for the wind
function frondGeometry(L, W, pitch, droop, seed) {
  const SEG = 11
  const pos = [], uv = [], sway = [], seedA = [], idx = []
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG
    // rachis: rises at `pitch`, then curves down under its own weight
    const ang = pitch - droop * t * t
    const x = 0
    let y = 0, z = 0
    // integrate the curve
    for (let k = 0; k < i; k++) {
      const tk = k / SEG
      const a = pitch - droop * tk * tk
      y += Math.sin(a) * (L / SEG)
      z += Math.cos(a) * (L / SEG)
    }
    const half = W * 0.5 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.95))
    const fold = half * 0.38 // leaflets angle upward from the rachis
    const nY = Math.cos(ang), nZ = -Math.sin(ang)
    for (const s of [-1, 0, 1]) {
      pos.push(x + s * half, y + Math.abs(s) * fold * nY, z + Math.abs(s) * fold * nZ)
      uv.push(0.5 + s * 0.5, t)
      sway.push(t)
      seedA.push(seed)
    }
  }
  for (let i = 0; i < SEG; i++) {
    const a = i * 3
    idx.push(a, a + 3, a + 1, a + 3, a + 4, a + 1, a + 1, a + 4, a + 2, a + 4, a + 5, a + 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seedA, 1))
  g.setIndex(idx)
  return g
}

// a full crown: ~26 fronds in a phyllotactic spiral, young ones upright, old ones hanging low
function crownGeometry(top, tip, seed) {
  const r = rng(seed)
  const fronds = []
  const n = 24 + Math.floor(r() * 6)
  for (let i = 0; i < n; i++) {
    const age = i / n // 0 = youngest (top), 1 = oldest (hanging)
    const L = 3.6 + r() * 1.4 + age * 0.6
    const W = 1.5 + r() * 0.5
    const pitch = THREE.MathUtils.lerp(1.15, -0.25, age) + (r() - 0.5) * 0.2
    const droop = THREE.MathUtils.lerp(0.9, 1.9, age) + r() * 0.3
    const f = frondGeometry(L, W, pitch, droop, r())
    f.rotateY(i * 2.39996 + r() * 0.2)
    f.translate(0, -age * 0.5, 0)
    fronds.push(f)
  }
  // fibrous boot where the fronds meet the trunk
  const boot = new THREE.ConeGeometry(0.42, 1.1, 10, 1, true)
  boot.translate(0, -0.35, 0)
  boot.deleteAttribute('normal')
  const bp = boot.attributes.position.count
  boot.setAttribute('aSway', new THREE.Float32BufferAttribute(new Array(bp).fill(0), 1))
  boot.setAttribute('aSeed', new THREE.Float32BufferAttribute(new Array(bp).fill(0), 1))
  const crown = mergeGeometries([...fronds, boot])
  // tilt with the trunk's top
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().normalize())
  crown.applyQuaternion(q)
  crown.translate(top.x, top.y + 0.15, top.z)
  crown.computeVertexNormals()
  return crown
}

// crossed leaf cards forming a rounded bush
function bushGeometry(seed) {
  const r = rng(seed)
  const cards = []
  for (let i = 0; i < 7; i++) {
    const p = new THREE.PlaneGeometry(1.7, 1.4)
    p.translate(0, 0.62, 0)
    p.rotateX((r() - 0.5) * 0.6)
    p.rotateY((i / 7) * Math.PI + r() * 0.3)
    p.translate((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5)
    cards.push(p)
  }
  const top = new THREE.PlaneGeometry(1.5, 1.5)
  top.rotateX(-Math.PI / 2)
  top.translate(0, 1.1, 0)
  cards.push(top)
  const g = mergeGeometries(cards)
  const n = g.attributes.position.count
  const s = [], h = []
  for (let i = 0; i < n; i++) { s.push(Math.max(0, g.attributes.position.getY(i)) * 0.25); h.push(r()) }
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(s, 1))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(h, 1))
  // soft, rounded normals so the cards light like a volume rather than flat planes
  const p = g.attributes.position, nrm = g.attributes.normal
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i) - 0.4, p.getZ(i)).normalize()
    nrm.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

// cordyline / bird-of-paradise style rosette of strap leaves
function rosetteGeometry(seed) {
  const r = rng(seed)
  const blades = []
  for (let i = 0; i < 14; i++) {
    const L = 0.9 + r() * 0.6
    const b = new THREE.PlaneGeometry(0.16, L, 1, 5)
    b.translate(0, L / 2, 0)
    const p = b.attributes.position
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) / L
      p.setZ(j, t * t * 0.45)
      p.setX(j, p.getX(j) * (1 - t * 0.7))
    }
    b.rotateX(-(0.25 + r() * 0.7))
    b.rotateY(r() * Math.PI * 2)
    blades.push(b)
  }
  const g = mergeGeometries(blades)
  const n = g.attributes.position.count
  const s = [], h = []
  for (let i = 0; i < n; i++) { s.push(g.attributes.position.getY(i) * 0.3); h.push(r()) }
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(s, 1))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(h, 1))
  g.computeVertexNormals()
  return g
}

function grassGeometry() {
  const cards = []
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PlaneGeometry(0.7, 0.45)
    p.translate(0, 0.22, 0)
    p.rotateY((i / 3) * Math.PI)
    cards.push(p)
  }
  const g = mergeGeometries(cards)
  const n = g.attributes.position.count
  const s = [], h = []
  for (let i = 0; i < n; i++) { s.push(g.attributes.position.getY(i) * 0.4); h.push(0) }
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(s, 1))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(h, 1))
  const nrm = g.attributes.normal
  for (let i = 0; i < n; i++) nrm.setXYZ(i, 0, 1, 0) // lawn-like lighting
  return g
}

// ── wind ────────────────────────────────────────────────────
const wind = { value: 0 }
function windMaterial(params, amount) {
  const m = new THREE.MeshStandardMaterial(params)
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; attribute float aSway; attribute float aSeed;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec3 ip = vec3(0.0);
          #ifdef USE_INSTANCING
            ip = instanceMatrix[3].xyz;
          #endif
          float ph = ip.x * 0.11 + ip.z * 0.07 + aSeed * 6.2831;
          float w = aSway * aSway * ${amount.toFixed(3)};
          float gust = 0.65 + 0.35 * sin(uTime * 0.35 + ip.x * 0.02);
          transformed.x += (sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.25) * w * gust;
          transformed.z += cos(uTime * 1.1 + ph * 1.3) * 0.45 * w * gust;
          transformed.y += sin(uTime * 1.9 + ph) * 0.3 * w * gust;
        }`)
  }
  m.customProgramCacheKey = () => `wind-${amount}`
  return m
}

// ── placement helper ─────────────────────────────────────────
function useInstances(ref, items, build) {
  useLayoutEffect(() => {
    if (!ref.current) return
    const o = new THREE.Object3D()
    items.forEach((it, i) => {
      build(o, it)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])
}

const VARIANTS = 4

// spots: [x, y, z, height] — height picks the closest trunk variant and scales it gently
export function Palms({ spots }) {
  const quality = useStore((s) => s.quality)
  const lowPower = useStore((s) => s.lowPower)
  const shadows = !lowPower && quality >= 2

  const { trunks, crowns, mats, depth } = useMemo(() => {
    const trunks = [], crowns = []
    for (let v = 0; v < VARIANTS; v++) {
      const H = 8 + v * 2.2
      const t = trunkGeometry(H, 100 + v)
      trunks.push(t.geo)
      crowns.push(crownGeometry(t.top, t.tip, 200 + v))
    }
    const bark = barkTexture()
    const frond = frondTex()
    const mats = {
      trunk: new THREE.MeshStandardMaterial({ map: bark, color: '#d8cbb8', roughness: 0.95, emissive: '#3a2412', emissiveIntensity: 0.18 }),
      crown: windMaterial({ map: frond, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, color: '#d9ebc2', emissive: '#2a3a12', emissiveIntensity: 0.45 }, 0.55),
    }
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: frond, alphaTest: 0.45, side: THREE.DoubleSide })
    return { trunks, crowns, mats, depth }
  }, [])

  // group the spots by variant, with a random turn and a gentle size variation
  const light = lowPower || quality === 0
  const groups = useMemo(() => {
    const r = rng(77)
    const g = Array.from({ length: VARIANTS }, () => [])
    spots.forEach(([x, y, z, h]) => {
      if (light && Math.hypot(x, z) > 260) return // distant palms only at full quality
      const v = Math.max(0, Math.min(VARIANTS - 1, Math.round((h - 8) / 2.2 + (r() - 0.5))))
      g[v].push({ x, y, z, s: (h / (8 + v * 2.2)) * (0.92 + r() * 0.16), ry: r() * Math.PI * 2 })
    })
    return g
  }, [spots, light])

  useFrame((st) => { wind.value = st.clock.elapsedTime })

  return (
    <group>
      {groups.map((items, v) => (
        <PalmVariant key={v} items={items} trunk={trunks[v]} crown={crowns[v]} mats={mats} depth={depth} shadows={shadows} />
      ))}
    </group>
  )
}

function PalmVariant({ items, trunk, crown, mats, depth, shadows }) {
  const t = useRef(), c = useRef()
  const place = (o, it) => { o.position.set(it.x, it.y, it.z); o.rotation.set(0, it.ry, 0); o.scale.setScalar(it.s) }
  useInstances(t, items, place)
  useInstances(c, items, place)
  if (!items.length) return null
  return (
    <>
      <instancedMesh ref={t} args={[trunk, mats.trunk, items.length]} castShadow={shadows} receiveShadow={shadows} frustumCulled={false} />
      <instancedMesh ref={c} args={[crown, mats.crown, items.length]} castShadow={shadows} customDepthMaterial={depth} frustumCulled={false} />
    </>
  )
}

// shrubs: [x, y, z, size]; a share become flowering bougainvillea, some become ornamental rosettes
export function Planting({ spots, lawn }) {
  const lowPower = useStore((s) => s.lowPower)
  const quality = useStore((s) => s.quality)
  const dense = !lowPower && quality >= 1

  const res = useMemo(() => {
    const bush = bushGeometry(9)
    const rosette = rosetteGeometry(13)
    const grass = grassGeometry()
    const green = leafClusterTex(31, false)
    const bloom = leafClusterTex(37, true)
    const mats = {
      green: windMaterial({ map: green, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, color: '#bcd4a4', emissive: '#1d2a10', emissiveIntensity: 0.35 }, 0.25),
      bloom: windMaterial({ map: bloom, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, color: '#d6dcc4', emissive: '#2a1420', emissiveIntensity: 0.3 }, 0.25),
      rosette: windMaterial({ side: THREE.DoubleSide, roughness: 0.6, vertexColors: false, color: '#ffffff', emissive: '#221010', emissiveIntensity: 0.25 }, 0.4),
      grass: windMaterial({ map: grassTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, color: '#a8c290', emissive: '#18240c', emissiveIntensity: 0.4 }, 0.3),
    }
    return { bush, rosette, grass, mats }
  }, [])

  const sets = useMemo(() => {
    const r = rng(91)
    const green = [], bloom = [], ros = []
    spots.forEach(([x, y, z, s]) => {
      const k = r()
      const item = { x, y, z, s: s * (0.85 + r() * 0.5), ry: r() * Math.PI * 2, sy: 0.8 + r() * 0.5 }
      if (k < 0.16) bloom.push(item)
      else if (k < 0.3) ros.push({ ...item, s: item.s * 1.1, tint: r() })
      else green.push(item)
    })
    const grass = []
    if (lawn) {
      const n = dense ? lawn.count : Math.floor(lawn.count / 3)
      for (let i = 0; i < n; i++) {
        const a = lawn.areas[Math.floor(r() * lawn.areas.length)]
        const x = a[0] + r() * (a[1] - a[0])
        const z = a[2] + r() * (a[3] - a[2])
        if (lawn.avoid && lawn.avoid(x, z)) continue
        grass.push({ x, y: 0.42, z, s: 0.7 + r() * 0.7, ry: r() * Math.PI * 2, sy: 0.7 + r() * 0.6 })
      }
    }
    return { green, bloom, ros, grass }
  }, [spots, lawn, dense])

  const gRef = useRef(), bRef = useRef(), rRef = useRef(), lRef = useRef()
  const place = (o, it) => { o.position.set(it.x, it.y, it.z); o.rotation.set(0, it.ry, 0); o.scale.set(it.s, it.s * it.sy, it.s) }
  useInstances(gRef, sets.green, place)
  useInstances(bRef, sets.bloom, place)
  useInstances(lRef, sets.grass, place)
  useInstances(rRef, sets.ros, place)
  useLayoutEffect(() => {
    // ornamental rosettes in burgundy, lime and deep green
    if (!rRef.current) return
    const cols = ['#7a2236', '#9bb84a', '#3f6b39', '#a8324a'].map((c) => new THREE.Color(c))
    sets.ros.forEach((it, i) => rRef.current.setColorAt(i, cols[Math.floor(it.tint * cols.length)]))
    if (rRef.current.instanceColor) rRef.current.instanceColor.needsUpdate = true
    res.mats.rosette.needsUpdate = true
  }, [sets.ros, res])

  return (
    <group>
      {sets.green.length > 0 && <instancedMesh ref={gRef} args={[res.bush, res.mats.green, sets.green.length]} frustumCulled={false} receiveShadow />}
      {sets.bloom.length > 0 && <instancedMesh ref={bRef} args={[res.bush, res.mats.bloom, sets.bloom.length]} frustumCulled={false} receiveShadow />}
      {sets.ros.length > 0 && <instancedMesh ref={rRef} args={[res.rosette, res.mats.rosette, sets.ros.length]} frustumCulled={false} />}
      {sets.grass.length > 0 && <instancedMesh ref={lRef} args={[res.grass, res.mats.grass, sets.grass.length]} frustumCulled={false} receiveShadow />}
    </group>
  )
}
