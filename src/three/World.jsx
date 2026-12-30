import { useMemo, useRef, useLayoutEffect } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { skylineTextures, glowTexture, poolTexture, stoneTexture, frondTexture, rippleNormal, rand } from './textures'
import { story, useStore } from '../store'
import { modes, lerp } from './storyMath'
import { rrShape, extrudeUp } from './Tower'
import { Palms as LushPalms, Planting } from './Vegetation'
import { PODIUM_H } from '../data'
import { ASSETS } from '../config/assets'

// ─────────────────────────────────────────────────────────────
//  Dusk sky with soft clouds and an afterglow to the west
// ─────────────────────────────────────────────────────────────
const skyVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`
const skyFrag = /* glsl */ `
  varying vec3 vDir;
  uniform float uPlan;
  uniform float uTime;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    // golden dusk: slate-blue overhead, peach and amber toward the horizon
    vec3 zenith = lin(vec3(0.09, 0.12, 0.24));
    vec3 upper  = lin(vec3(0.27, 0.31, 0.47));
    vec3 lower  = lin(vec3(0.70, 0.56, 0.58));
    vec3 band   = lin(vec3(0.97, 0.70, 0.48));
    vec3 warm   = lin(vec3(1.00, 0.66, 0.38));
    vec3 col = mix(band, lower, smoothstep(0.0, 0.07, h));
    col = mix(col, upper, smoothstep(0.07, 0.3, h));
    col = mix(col, zenith, smoothstep(0.3, 0.85, h));
    // afterglow toward the west (left of the hero view)
    vec2 hz = normalize(d.xz + 1e-4);
    float west = pow(max(0.0, dot(hz, normalize(vec2(-0.8, -0.6)))), 2.2);
    col = mix(col, warm, west * (1.0 - smoothstep(0.0, 0.28, h)) * 0.9);
    // clouds
    if (h > 0.0) {
      vec2 uv = d.xz / (h + 0.12) * 1.6 + vec2(uTime * 0.004, 0.0);
      float c = smoothstep(0.52, 0.85, fbm(uv * 1.3));
      float lowness = 1.0 - smoothstep(0.03, 0.4, h);
      vec3 lit = mix(lin(vec3(0.95, 0.66, 0.55)), warm, west * 0.85);
      vec3 cloudCol = mix(lin(vec3(0.36, 0.33, 0.45)), lit, lowness);
      col = mix(col, cloudCol, c * 0.75 * smoothstep(0.0, 0.05, h));
    }
    col = mix(col, lin(vec3(0.10, 0.12, 0.20)), smoothstep(0.0, -0.04, h));
    // a few stars high up
    vec2 sp = floor(d.xz / max(h, 0.05) * 140.0);
    float star = step(0.9975, hash(sp)) * smoothstep(0.45, 0.85, h);
    col += star * 0.25;
    vec3 navy = vec3(0.0030, 0.0070, 0.0212);
    gl_FragColor = vec4(mix(col, navy, uPlan), 1.0);
    #include <colorspace_fragment>
  }`

function Sky() {
  const mat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uPlan: { value: 0 }, uTime: { value: 0 } } }),
    []
  )
  useFrame(({ clock }) => {
    mat.uniforms.uPlan.value = modes(story.s).plan
    mat.uniforms.uTime.value = clock.elapsedTime
  })
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[7000, 64, 32]} />
    </mesh>
  )
}

// Atmospheric haze outside; navy void in the dollhouse
function FogController() {
  const { scene, size } = useThree()
  const outside = useMemo(() => new THREE.Color('#9a8395'), [])
  const navy = useMemo(() => new THREE.Color('#0a1428'), [])
  useLayoutEffect(() => {
    scene.fog = new THREE.Fog(outside.clone(), 700, 5600)
    scene.background = navy.clone()
  }, [scene, outside, navy])
  useFrame(() => {
    const p = modes(story.s).plan
    const a = size.width / size.height
    const z = a < 1 ? 2.2 : a < 1.3 ? 1.25 : 1 // matches the dollhouse pull-back in storyMath
    scene.fog.color.copy(outside).lerp(navy, p)
    scene.fog.near = lerp(700, 44 * z, p)
    scene.fog.far = lerp(5600, 92 * z, p)
  })
  return null
}

// ─────────────────────────────────────────────────────────────
//  Water, shoreline, promenade and roads
// ─────────────────────────────────────────────────────────────
// Shore edge in front of the tower; land recedes to the west so the skyline across the bay stays visible
const SHORE_Z = 34
const shoreX = (z) => -150 + (z - SHORE_Z) * 0.3

function Water() {
  const lowPower = useStore((st) => st.lowPower || st.quality === 0)
  const ripple = useMemo(() => rippleNormal(), [])
  const ref = useRef()
  useFrame(() => {
    if (ref.current) ref.current.visible = modes(story.s).plan < 0.98
  })
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[12000, 12000]} />
      {lowPower ? (
        <meshStandardMaterial color="#24283f" metalness={0.9} roughness={0.12} normalMap={ripple} normalScale={[0.3, 0.3]} envMapIntensity={1.4} />
      ) : (
        <MeshReflectorMaterial
          blur={[220, 40]}
          resolution={768}
          mixBlur={0.7}
          mixStrength={5}
          mixContrast={1.05}
          depthScale={0}
          mirror={0.9}
          roughness={0.6}
          metalness={0.55}
          color="#2a2c48"
        />
      )}
    </mesh>
  )
}

function Land() {
  const geo = useMemo(() => {
    const s = new THREE.Shape()
    // shape space y = -world z
    s.moveTo(shoreX(SHORE_Z) + 20, -SHORE_Z)
    s.lineTo(4000, -SHORE_Z)
    s.lineTo(4000, 4000)
    s.lineTo(shoreX(-4000), 4000)
    s.lineTo(shoreX(SHORE_Z - 20), -(SHORE_Z - 20))
    s.quadraticCurveTo(shoreX(SHORE_Z), -SHORE_Z, shoreX(SHORE_Z) + 20, -SHORE_Z)
    const g = new THREE.ShapeGeometry(s, 16)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const grounds = useMemo(() => {
    const g = new THREE.ShapeGeometry(rrShape(-125, 44, -42, 26, 14), 8)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const drive = useMemo(() => {
    const g = new THREE.ShapeGeometry(rrShape(-20, 20, 24, 31, 3), 4)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const far = useMemo(() => {
    // western shore across the bay and the far shore seen from the residences
    const a = new THREE.PlaneGeometry(4000, 2600)
    a.rotateX(-Math.PI / 2)
    a.translate(-3200, 0, -2300)
    const b = new THREE.PlaneGeometry(9000, 2600)
    b.rotateX(-Math.PI / 2)
    b.translate(0, 0, 2900)
    return mergeGeometries([a, b])
  }, [])
  return (
    <group>
      <mesh geometry={geo} position={[0, 0.4, 0]} receiveShadow>
        <meshStandardMaterial color="#1c2230" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* landscaped grounds around the tower */}
      <mesh geometry={grounds} position={[0, 0.42, 0]} receiveShadow>
        <meshStandardMaterial color="#2c4a2c" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={drive} position={[0, 0.44, 0]}>
        <meshStandardMaterial color="#8f8576" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={far} position={[0, 0.4, 0]}>
        <meshStandardMaterial color="#141a28" roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function Promenade() {
  const mats = useMemo(() => {
    const stone = stoneTexture().clone()
    stone.repeat.set(40, 1)
    stone.needsUpdate = true
    return {
      paving: new THREE.MeshStandardMaterial({ map: stone, color: '#b9ac96', roughness: 0.7 }),
      wall: new THREE.MeshStandardMaterial({ color: '#cfc3ad', roughness: 0.8 }),
      lightStrip: new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffcc80', emissiveIntensity: 2.4, toneMapped: false }),
      asphalt: new THREE.MeshStandardMaterial({ color: '#23262d', roughness: 0.9 }),
      line: new THREE.MeshStandardMaterial({ color: '#c9c3b5', roughness: 0.8 }),
      post: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.5, metalness: 0.6 }),
      rail: new THREE.MeshStandardMaterial({ color: '#cfe0f0', transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false }),
    }
  }, [])
  const postsRef = useRef()
  const posts = useMemo(() => {
    const p = []
    for (let x = shoreX(SHORE_Z) + 24; x < 700; x += 14) p.push([x, SHORE_Z - 1.2])
    for (let z = SHORE_Z - 26; z > -700; z -= 14) p.push([shoreX(z) + 1.2, z])
    return p
  }, [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    posts.forEach(([x, z], i) => {
      o.position.set(x, 2.4, z)
      o.updateMatrix()
      postsRef.current.setMatrixAt(i, o.matrix)
    })
    postsRef.current.instanceMatrix.needsUpdate = true
  }, [posts])
  const westLen = Math.hypot(0.3 * 734, 734)
  const westAngle = Math.atan2(0.3, 1)
  const westMid = [shoreX((SHORE_Z - 700) / 2), (SHORE_Z - 700) / 2]
  return (
    <group>
      {/* waterfront promenade with sea wall, glass balustrade and a warm light line */}
      <mesh position={[275, 0.55, SHORE_Z - 4]} material={mats.paving} receiveShadow>
        <boxGeometry args={[850, 0.3, 8]} />
      </mesh>
      <mesh position={[275, 0.3, SHORE_Z + 0.1]} material={mats.wall}>
        <boxGeometry args={[850, 1.4, 0.6]} />
      </mesh>
      <mesh position={[275, 1.25, SHORE_Z - 0.1]} material={mats.rail}>
        <boxGeometry args={[850, 1.1, 0.05]} />
      </mesh>
      <mesh position={[275, 0.75, SHORE_Z + 0.42]} material={mats.lightStrip}>
        <boxGeometry args={[850, 0.06, 0.06]} />
      </mesh>
      <group position={[westMid[0], 0, westMid[1]]} rotation={[0, westAngle, 0]}>
        <mesh position={[4, 0.55, 0]} material={mats.paving}>
          <boxGeometry args={[8, 0.3, westLen]} />
        </mesh>
        <mesh position={[-0.1, 0.3, 0]} material={mats.wall}>
          <boxGeometry args={[0.6, 1.4, westLen]} />
        </mesh>
        <mesh position={[-0.45, 0.75, 0]} material={mats.lightStrip}>
          <boxGeometry args={[0.06, 0.06, westLen]} />
        </mesh>
      </group>
      <instancedMesh ref={postsRef} args={[null, mats.post, posts.length]}>
        <cylinderGeometry args={[0.07, 0.1, 4.8, 6]} />
      </instancedMesh>
      {/* boulevard behind the tower and a side street */}
      <mesh position={[300, 0.45, -52]} material={mats.asphalt}>
        <boxGeometry args={[1000, 0.1, 16]} />
      </mesh>
      <mesh position={[300, 0.52, -52]} material={mats.line}>
        <boxGeometry args={[1000, 0.02, 0.25]} />
      </mesh>
      <mesh position={[52, 0.45, -10]} material={mats.asphalt}>
        <boxGeometry args={[12, 0.1, 70]} />
      </mesh>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  Skyline: varied towers merged into one draw call, with window
//  textures scaled to each building's real size
// ─────────────────────────────────────────────────────────────
const TILE_W = 48 // metres per texture tile horizontally (16 bays)
const TILE_H = 112 // metres per tile vertically (32 floors)

function scaleBoxUV(g, w, h, d) {
  const uv = g.attributes.uv
  // faces: +x, -x, +y, -y, +z, -z (4 verts each)
  const faceW = [d, d, 0, 0, w, w]
  for (let f = 0; f < 6; f++)
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v
      if (faceW[f] === 0) uv.setXY(i, 0.001, 0.001)
      else uv.setXY(i, uv.getX(i) * (faceW[f] / TILE_W), uv.getY(i) * (h / TILE_H))
    }
}
function scaleCylUV(g, r, h) {
  const uv = g.attributes.uv
  const pos = g.attributes.position
  for (let i = 0; i < uv.count; i++) {
    const cap = Math.abs(Math.abs(pos.getY(i)) - h / 2) < 1e-3 && g.attributes.normal.getY(i) !== 0
    if (cap) uv.setXY(i, 0.001, 0.001)
    else uv.setXY(i, uv.getX(i) * ((2 * Math.PI * r) / TILE_W), uv.getY(i) * (h / TILE_H))
  }
}

function buildingParts(x, z, w, d, h, kind, out, lights) {
  const ry = (rand() - 0.5) * 0.5
  const place = (g, y) => {
    g.rotateY(ry)
    g.translate(x, y, z)
    out.push(g)
  }
  if (kind === 'round') {
    const r = w / 2
    const g = new THREE.CylinderGeometry(r, r * 1.04, h, 24, 1)
    scaleCylUV(g, r, h)
    place(g, h / 2)
  } else {
    // stepped tower with one or two setbacks
    let y = 0
    let cw = w
    let cd = d
    const tiers = kind === 'stepped' ? 3 : 1
    for (let t = 0; t < tiers; t++) {
      const th = tiers === 1 ? h : h * [0.55, 0.28, 0.17][t]
      const g = new THREE.BoxGeometry(cw, th, cd)
      scaleBoxUV(g, cw, th, cd)
      place(g, y + th / 2)
      y += th
      cw *= 0.78
      cd *= 0.78
    }
    if (kind === 'spire') {
      const g = new THREE.CylinderGeometry(0.4, 2.4, h * 0.22, 8)
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.001, 0.001)
      place(g, h + h * 0.11)
      lights.push([x, h * 1.22, z])
    }
  }
  if (h > 140) lights.push([x, h + 1, z])
}

function Skyline() {
  const { geo, aviation } = useMemo(() => {
    const parts = []
    const aviation = []
    const cluster = (cx, cz, sx, sz, n, hMin, hMax, tallBias = 1) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (rand() - 0.5) * sx
        const z = cz + (rand() - 0.5) * sz
        const centre = 1 - Math.min(1, Math.hypot((x - cx) / sx, (z - cz) / sz) * 1.6)
        const h = hMin + (hMax - hMin) * Math.pow(rand(), 1.6) * (0.35 + 0.65 * centre * tallBias)
        const w = 22 + rand() * 26
        const r = rand()
        const kind = h > 180 && r > 0.6 ? 'spire' : r > 0.78 ? 'round' : r > 0.5 ? 'stepped' : 'slab'
        buildingParts(x, z, w, w * (0.7 + rand() * 0.5), h, kind, parts, aviation)
      }
    }
    // downtown across the bay (left of the hero view), with a supertall
    cluster(-2300, -1500, 1500, 700, 70, 40, 300, 1.2)
    buildingParts(-2250, -1560, 34, 34, 420, 'spire', parts, aviation)
    // low, distant neighbourhood far behind the tower
    cluster(400, -2600, 2600, 600, 45, 20, 110)
    // far shore seen from the residences
    cluster(0, 2300, 3600, 500, 70, 25, 190)
    return { geo: mergeGeometries(parts), aviation }
  }, [])
  const mat = useMemo(() => {
    const { map, emissive } = skylineTextures()
    return new THREE.MeshStandardMaterial({ map, emissiveMap: emissive, emissive: '#ffffff', emissiveIntensity: 1.6, roughness: 0.25, metalness: 0.6, envMapIntensity: 1.2 })
  }, [])
  return (
    <group>
      <mesh geometry={geo} material={mat} />
      <Glows points={aviation} color="#ff4a3a" size={22} />
    </group>
  )
}

// Mid-ground: low-rise waterfront neighbours to the east, lit warm
function Neighbours() {
  const geo = useMemo(() => {
    const parts = []
    const lights = []
    for (let i = 0; i < 9; i++) {
      const x = 130 + i * 58 + rand() * 20
      const z = -10 - rand() * 60
      buildingParts(x, z, 40 + rand() * 20, 26 + rand() * 10, 14 + rand() * 18, 'slab', parts, lights)
    }
    return mergeGeometries(parts)
  }, [])
  const mat = useMemo(() => {
    const { map, emissive } = skylineTextures()
    const s = stoneTexture()
    return new THREE.MeshStandardMaterial({ map, emissiveMap: emissive, emissive: '#ffe2bb', emissiveIntensity: 0.75, roughness: 0.4, metalness: 0.3, color: '#e9dfcf', bumpMap: s, bumpScale: 0.1 })
  }, [])
  return <mesh geometry={geo} material={mat} />
}

// Distant headlands: soft, hazy ridgelines around the bay instead of a toy skyline
function Headlands() {
  const geo = useMemo(() => {
    const ridge = (len, seg, base, amp, seed) => {
      const g = new THREE.PlaneGeometry(len, 1, seg, 1)
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        const top = p.getY(i) > 0
        const u = x / len
        const h = base + amp * (0.55 * Math.sin(u * 7.1 + seed) + 0.3 * Math.sin(u * 17.3 + seed * 2.1) + 0.15 * Math.sin(u * 41 + seed * 3.7)) * Math.sin(Math.PI * (u + 0.5)) // taper to the ends
        p.setY(i, top ? Math.max(4, h) : -2)
      }
      g.translate(0, 0, 0)
      return g
    }
    const a = ridge(7000, 220, 70, 80, 1.3) // behind the tower
    a.translate(600, 0, -3300)
    const b = ridge(6000, 200, 70, 90, 4.2) // across the bay, left of the hero view
    b.rotateY(Math.PI / 2.6)
    b.translate(-3900, 0, -1400)
    const c = ridge(8000, 200, 70, 80, 2.4) // far shore seen from the residences
    c.rotateY(Math.PI)
    c.translate(0, 0, 3400)
    return mergeGeometries([a, b, c])
  }, [])
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color="#3d3852" side={THREE.DoubleSide} />
    </mesh>
  )
}

// Clipped shrubs and hedging: small, smooth forms (no blobby low-poly trees)
function Shrubs({ spots }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 20, 12)
    g.scale(1, 0.62, 1)
    g.translate(0, 0.45, 0)
    return g
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2f4a2c', roughness: 0.9, emissive: '#3b3317', emissiveIntensity: 0.25 }), [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    spots.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, rand() * Math.PI, 0)
      o.scale.set(s * (1 + rand() * 0.4), s, s * (1 + rand() * 0.4))
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} />
}

// Additive glow sprites (lamps, uplights, aviation lights, distant city)
function Glows({ points, color, size, opacity = 1 }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3))
    return g
  }, [points])
  return (
    <points geometry={geo}>
      <pointsMaterial size={size} color={color} map={glowTexture()} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation toneMapped={false} />
    </points>
  )
}

// ─────────────────────────────────────────────────────────────
//  Landscape: palms with real fronds, canopy trees, shrubs
// ─────────────────────────────────────────────────────────────
function usePalmGeometry() {
  return useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.17, 0.3, 1, 8, 8)
    trunk.translate(0, 0.5, 0)
    const pos = trunk.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      pos.setX(i, pos.getX(i) + y * y * 0.14)
    }
    trunk.computeVertexNormals()
    const fronds = []
    const n = 14
    for (let i = 0; i < n; i++) {
      const L = 4.4 + rand() * 1.2
      const leaf = new THREE.PlaneGeometry(2.3, L, 2, 10)
      leaf.translate(0, L / 2, 0)
      const lp = leaf.attributes.position
      for (let j = 0; j < lp.count; j++) {
        const t = lp.getY(j) / L
        lp.setZ(j, -t * t * (1.6 + rand() * 0.05) - Math.abs(lp.getX(j)) * 0.35)
      }
      const up = i < 4 ? 0.9 : 0.35 + rand() * 0.25
      leaf.rotateX(-Math.PI / 2 + up)
      leaf.rotateY((i / n) * Math.PI * 2 + rand() * 0.3)
      fronds.push(leaf)
    }
    const crown = mergeGeometries(fronds)
    crown.computeVertexNormals()
    return { trunk, crown }
  }, [])
}

function Palms({ spots }) {
  const { trunk, crown } = usePalmGeometry()
  const tRef = useRef()
  const cRef = useRef()
  const mats = useMemo(
    () => ({
      trunk: new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: 0.95, emissive: '#ffae66', emissiveIntensity: 0.1 }),
      crown: new THREE.MeshStandardMaterial({ map: frondTexture(), alphaTest: 0.4, side: THREE.DoubleSide, color: '#7fa673', roughness: 0.8, emissive: '#3c4a1c', emissiveIntensity: 0.3 }),
    }),
    []
  )
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    spots.forEach(([x, y, z, h], i) => {
      const ry = rand() * Math.PI * 2
      o.position.set(x, y, z)
      o.rotation.set(0, ry, 0)
      o.scale.set(1.25, h, 1.25)
      o.updateMatrix()
      tRef.current.setMatrixAt(i, o.matrix)
      const lean = new THREE.Vector3(h * 0.14, h, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry)
      o.position.set(x + lean.x, y + h, z + lean.z)
      o.rotation.set(0, rand() * Math.PI * 2, 0)
      o.scale.setScalar(1.35 + rand() * 0.3)
      o.updateMatrix()
      cRef.current.setMatrixAt(i, o.matrix)
    })
    tRef.current.instanceMatrix.needsUpdate = true
    cRef.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <group>
      <instancedMesh ref={tRef} args={[trunk, mats.trunk, spots.length]} />
      <instancedMesh ref={cRef} args={[crown, mats.crown, spots.length]} />
    </group>
  )
}

function CanopyTrees({ spots }) {
  const geo = useMemo(() => {
    const blobs = []
    for (let i = 0; i < 6; i++) {
      const g = new THREE.IcosahedronGeometry(1, 1)
      const p = g.attributes.position
      for (let j = 0; j < p.count; j++) {
        const k = 0.85 + rand() * 0.3
        p.setXYZ(j, p.getX(j) * k, p.getY(j) * k * 0.8, p.getZ(j) * k)
      }
      const a = (i / 6) * Math.PI * 2
      g.scale(1.6 + rand() * 0.6, 1.4, 1.6 + rand() * 0.6)
      g.translate(Math.cos(a) * 1.4, 4.6 + rand() * 1.2, Math.sin(a) * 1.4)
      blobs.push(g)
    }
    const top = new THREE.IcosahedronGeometry(1.8, 1)
    top.translate(0, 6.2, 0)
    blobs.push(top)
    const trunk = new THREE.CylinderGeometry(0.16, 0.26, 4.6, 6)
    trunk.translate(0, 2.3, 0)
    const crown = mergeGeometries(blobs.map((b) => (b.index ? b.toNonIndexed() : b)))
    crown.computeVertexNormals()
    return { crown, trunk }
  }, [])
  const tRef = useRef()
  const cRef = useRef()
  const mats = useMemo(
    () => ({
      crown: new THREE.MeshStandardMaterial({ color: '#36543a', roughness: 0.9, flatShading: true, emissive: '#5a6a2a', emissiveIntensity: 0.22 }),
      trunk: new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 1, emissive: '#ffae66', emissiveIntensity: 0.2 }),
    }),
    []
  )
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    spots.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, rand() * 6.28, 0)
      o.scale.setScalar(s)
      o.updateMatrix()
      tRef.current.setMatrixAt(i, o.matrix)
      cRef.current.setMatrixAt(i, o.matrix)
    })
    tRef.current.instanceMatrix.needsUpdate = true
    cRef.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <group>
      <instancedMesh ref={tRef} args={[geo.trunk, mats.trunk, spots.length]} />
      <instancedMesh ref={cRef} args={[geo.crown, mats.crown, spots.length]} />
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  Podium: stone colonnade, lit lobby, entrance canopy, pool deck
// ─────────────────────────────────────────────────────────────
function Podium() {
  const geo = useMemo(
    () => ({
      lobby: extrudeUp(rrShape(-30.5, 30.5, -16.5, 24.5, 4), 4.8, 10),
      stone: extrudeUp(rrShape(-32, 32, -18, 26, 4.6), 4.2, 10),
      deck: extrudeUp(rrShape(-31.6, 31.6, -17.6, 25.6, 4.4), 0.1, 10),
      slot: extrudeUp(rrShape(-32.08, 32.08, -18.08, 26.08, 4.65), 0.12, 10),
    }),
    []
  )
  const cols = useRef()
  const colSpots = useMemo(() => {
    const p = []
    for (let x = -28; x <= 28; x += 4) if (Math.abs(x) > 7) p.push([x, 25.4])
    for (let z = -14; z <= 22; z += 4) p.push([-31.4, z], [31.4, z])
    return p
  }, [])
  const mats = useMemo(() => {
    const st = stoneTexture()
    return {
      lobby: new THREE.MeshStandardMaterial({ color: '#2a2219', emissive: '#ffcf96', emissiveIntensity: 1.25, roughness: 0.1, metalness: 0.4 }),
      stone: new THREE.MeshStandardMaterial({ map: st, bumpMap: st, bumpScale: 0.5, color: '#efe3cc', roughness: 0.6 }),
      deck: new THREE.MeshStandardMaterial({ color: '#c9b79c', roughness: 0.85 }),
      pool: new THREE.MeshStandardMaterial({ map: poolTexture(), color: '#7fd3ea', emissive: '#2fa5d0', emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.2 }),
      coping: new THREE.MeshStandardMaterial({ color: '#f5f2ec', roughness: 0.6 }),
      lawn: new THREE.MeshStandardMaterial({ color: '#3d5f37', roughness: 0.95 }),
      strip: new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffd08a', emissiveIntensity: 2.2, toneMapped: false }),
      canopy: new THREE.MeshStandardMaterial({ color: '#e8e2d7', roughness: 0.5 }),
      cushion: new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.8 }),
    }
  }, [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    colSpots.forEach(([x, z], i) => {
      o.position.set(x, 2.4, z)
      o.updateMatrix()
      cols.current.setMatrixAt(i, o.matrix)
    })
    cols.current.instanceMatrix.needsUpdate = true
  }, [colSpots])
  const y = PODIUM_H
  return (
    <group>
      <mesh geometry={geo.lobby} material={mats.lobby} />
      <instancedMesh ref={cols} args={[null, mats.stone, colSpots.length]}>
        <boxGeometry args={[0.9, 4.8, 0.9]} />
      </instancedMesh>
      <mesh geometry={geo.stone} material={mats.stone} position={[0, 4.8, 0]} />
      <mesh geometry={geo.slot} material={mats.strip} position={[0, 4.75, 0]} />
      <mesh geometry={geo.deck} material={mats.deck} position={[0, 9.0, 0]} />
      {/* entrance canopy */}
      <mesh position={[0, 5.0, 29]} material={mats.canopy}>
        <boxGeometry args={[16, 0.4, 7]} />
      </mesh>
      <mesh position={[0, 4.79, 29]} material={mats.strip}>
        <boxGeometry args={[14.6, 0.02, 5.6]} />
      </mesh>
      {/* infinity pool */}
      <mesh position={[0, y + 0.08, 18.5]} material={mats.coping}>
        <boxGeometry args={[36, 0.12, 8.6]} />
      </mesh>
      <mesh position={[0, y + 0.15, 18.5]} material={mats.pool}>
        <boxGeometry args={[34.6, 0.04, 7.2]} />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} position={[-15 + i * 3.4, y + 0.25, 13]} material={mats.cushion}>
          <boxGeometry args={[0.8, 0.3, 2]} />
        </mesh>
      ))}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 25.5, y + 0.2, 4]} material={mats.lawn}>
          <boxGeometry args={[10, 0.3, 40]} />
        </mesh>
      ))}
    </group>
  )
}

function HideIndoors({ children }) {
  const ref = useRef()
  useFrame(() => {
    if (ref.current) ref.current.visible = !modes(story.s).plantsHidden
  })
  return <group ref={ref}>{children}</group>
}

function HideInPlan({ children }) {
  const ref = useRef()
  useFrame(() => {
    if (ref.current) ref.current.visible = modes(story.s).plan < 0.9
  })
  return <group ref={ref}>{children}</group>
}

// lawn tufts: the grounds and the planted verge along the promenade
const LAWN = {
  count: 5200,
  areas: [[-122, 42, -40, 20], [-140, 300, SHORE_Z - 13.5, SHORE_Z - 8.6], [-60, 120, SHORE_Z - 13.5, SHORE_Z - 8.6]],
  avoid: (x, z) => (Math.abs(x) < 18 && Math.abs(z) < 19) || (Math.abs(x) < 21 && z > 17),
}

export default function World() {
  const scape = useMemo(() => {
    const palms = []
    const trees = []
    const lamps = []
    const uplights = []
    const street = []
    const distant = []
    // promenade: palms in irregular groups of one to three, never on a fixed beat,
    // over a planted verge of shrubs, flowering bougainvillea and ornamentals
    for (let x = shoreX(SHORE_Z) + 26; x < 680; ) {
      const n = rand() < 0.3 ? 2 : rand() < 0.12 ? 3 : 1
      for (let k = 0; k < n; k++) {
        const px = x + k * (2.2 + rand() * 1.6)
        const pz = SHORE_Z - 6.2 - rand() * 3 + (k % 2) * 1.6
        if (Math.abs(px) < 16) continue // keep the view of the entrance clear
        palms.push([px, 0.6, pz, 9.5 + rand() * 5 - k * 1.2])
        if (k === 0) uplights.push([px, 1.2, pz])
      }
      x += 10 + rand() * 11 + n * 2
    }
    for (let x = shoreX(SHORE_Z) + 22; x < 680; x += 1.4 + rand() * 2.6) {
      if (x > 320 && rand() < 0.5) continue // thinner planting far from the hero view
      trees.push([x, 0.45, SHORE_Z - 9.5 - rand() * 3.5, 0.75 + rand() * 0.6])
      if (rand() < 0.35) trees.push([x + rand(), 0.45, SHORE_Z - 13 - rand() * 2, 0.9 + rand() * 0.7])
    }
    for (let z = SHORE_Z - 30; z > -500; z -= 13 + rand() * 10) {
      palms.push([shoreX(z) + 6 + rand() * 3, 0.6, z + rand() * 4, 9 + rand() * 5])
      if (rand() < 0.35) palms.push([shoreX(z) + 9 + rand() * 2, 0.6, z + 3 + rand() * 2, 8 + rand() * 3])
      uplights.push([shoreX(z) + 7, 1.2, z])
      for (let k = 0; k < 4; k++) trees.push([shoreX(z) + 5 + rand() * 7, 0.45, z + rand() * 10, 0.7 + rand() * 0.6])
    }
    // lamp heads along the water
    for (let x = shoreX(SHORE_Z) + 24; x < 700; x += 14) lamps.push([x, 4.9, SHORE_Z - 1.2])
    for (let z = SHORE_Z - 26; z > -700; z -= 14) lamps.push([shoreX(z) + 1.2, 4.9, z])
    // podium gardens and deck
    if (!ASSETS.tower && !ASSETS.towerImage && !ASSETS.towerStack) {
      // procedural podium deck planting (the GLB tower brings its own podium)
      ;[[-17, 22.5], [17, 22.5], [-17, 14], [17, 14], [-27, -12], [27, -12], [-27, 20], [27, 20]].forEach(([x, z]) => palms.push([x, PODIUM_H + 0.2, z, 6 + rand() * 2]))
      for (let i = 0; i < 12; i++) trees.push([(i % 2 ? 1 : -1) * (24 + rand() * 4), PODIUM_H + 0.3, -14 + i * 3.2, 0.55 + rand() * 0.2])
    } else {
      // entrance court: palm groups framing the building, set in planted beds
      ;[[-29, 24], [-25, 27], [29, 24], [33, 21], [-36, 2], [-34, -9], [36, -2], [-31, -27], [31, -27], [35, -18]].forEach(([x, z]) => palms.push([x + rand() * 2, 0.5, z + rand() * 2, 9.5 + rand() * 5]))
    }
    // planted beds ringing the building, flowering shrubs at the corners, hedging along the drive
    for (let a = 0; a < Math.PI * 2; a += 0.07 + rand() * 0.06) {
      const rx = 24 + rand() * 4, rz = 24 + rand() * 4
      const x = Math.cos(a) * rx, z = Math.sin(a) * rz
      if (z > 18 && Math.abs(x) < 21) continue // keep the entrance drive open
      trees.push([x, 0.45, z, 0.8 + rand() * 0.7])
      if (rand() < 0.4) trees.push([x * 1.12, 0.45, z * 1.12, 0.6 + rand() * 0.5])
    }
    for (let x = -19; x <= 19; x += 2.4 + rand()) { if (Math.abs(x) > 4) { trees.push([x, 0.45, 19.5 + rand(), 0.6 + rand() * 0.3]) } }
    // garden groves west of the building
    for (let g = 0; g < 9; g++) {
      const cx = -110 + rand() * 70, cz = -34 + rand() * 54
      const n = 1 + Math.floor(rand() * 3)
      for (let k = 0; k < n; k++) palms.push([cx + (rand() - 0.5) * 6, 0.5, cz + (rand() - 0.5) * 6, 8.5 + rand() * 5])
      for (let k = 0; k < 8; k++) trees.push([cx + (rand() - 0.5) * 12, 0.45, cz + (rand() - 0.5) * 12, 0.7 + rand() * 0.9])
      if (g % 2 === 0) uplights.push([cx, 1, cz])
    }
    for (let x = -118; x < 40; x += 2.2 + rand() * 1.5) trees.push([x, 0.45, -40 + rand(), 0.8 + rand() * 0.4])
    // a few warm lights along the far shoreline, below the headlands
    for (let i = 0; i < 160; i++) {
      const r = rand()
      if (r < 0.5) distant.push([600 + (rand() - 0.5) * 5200, 3 + rand() * 6, -3250 + rand() * 60])
      else distant.push([(rand() - 0.5) * 5000, 3 + rand() * 4, 3350 + rand() * 40])
    }
    return { palms, trees, lamps, uplights, street, distant }
  }, [])
  return (
    <group>
      <Sky />
      <FogController />
      <Water />
      <HideInPlan>
        <Land />
        <Promenade />
        <Headlands />
        {!ASSETS.tower && !ASSETS.towerImage && !ASSETS.towerStack && <Podium />}
        <HideIndoors>
          <LushPalms spots={scape.palms} />
          <Planting spots={scape.trees} lawn={LAWN} />
        </HideIndoors>
        <Glows points={scape.lamps} color="#ffd394" size={7} />
        <Glows points={scape.uplights} color="#ffb96b" size={5} opacity={0.8} />
        <Glows points={scape.distant} color="#ffd6a0" size={9} opacity={0.6} />
      </HideInPlan>
    </group>
  )
}
