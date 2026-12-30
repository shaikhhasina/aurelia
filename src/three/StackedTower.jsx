import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { story } from '../store'
import { modes } from './storyMath'
import { TOWER_STACK as T } from '../config/assets'

// ─────────────────────────────────────────────────────────────
//  Tower built from a GLB with identical typical floors.
//  The model is split into podium · one typical storey · roof. The storey is
//  repeated (instanced) to T.floors storeys, so a 10-storey model becomes a
//  30-storey tower with real geometry. Materials are restyled in the Aurelia
//  palette (stone, bronze, reflective glass with warm lit interiors).
//  The chosen residence's storey is drawn on its own so it can glow gold and
//  dissolve; storeys above lift away and those below drop for the dollhouse.
// ─────────────────────────────────────────────────────────────

const lum = (c) => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b

// Map the model's plain materials to Aurelia finishes by colour and transparency
function restyle(src) {
  const c = src.color
  const blend = src.transparent || src.opacity < 0.99
  const base = { side: THREE.DoubleSide }
  if (blend && c.b > c.r + 0.01) return { kind: 'window', mat: new THREE.MeshStandardMaterial({ ...base, color: '#1c2537', metalness: 0.85, roughness: 0.06, envMapIntensity: 2.2 }) }
  if (blend) return { kind: 'rail', mat: new THREE.MeshStandardMaterial({ ...base, color: '#b4c7d8', metalness: 0.3, roughness: 0.04, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 2 }) }
  const L = lum(c)
  if (L >= 0.45) return { kind: 'stone', mat: new THREE.MeshStandardMaterial({ ...base, color: '#f3dcb2', roughness: 0.6, emissive: '#d4904c', emissiveIntensity: 0.36 }) }
  if (L >= 0.12) return { kind: 'stone2', mat: new THREE.MeshStandardMaterial({ ...base, color: '#c9ae88', roughness: 0.65, emissive: '#b07a45', emissiveIntensity: 0.16 }) }
  return { kind: 'bronze', mat: new THREE.MeshStandardMaterial({ ...base, color: '#8a6a48', metalness: 0.85, roughness: 0.3, envMapIntensity: 1.8 }) }
}

// Warm, varied interiors behind the glazing + gold highlight for the chosen storey
function patch(mat, kind, uniforms) {
  mat.userData.u = uniforms
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vWPos = (modelMatrix * wp).xyz;`
      )
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nuniform float uGold;\nuniform float uLit;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        ${kind === 'window' ? `
        vec3 cell = floor(vec3(vWPos.x / 3.1, vWPos.y / 3.6, vWPos.z / 3.1));
        float rnd = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float on = step(0.36, rnd);
        vec3 warm = mix(vec3(1.0, 0.64, 0.34), vec3(1.0, 0.82, 0.58), fract(rnd * 11.0));
        totalEmissiveRadiance += uLit * warm * (on * (0.45 + 0.75 * fract(rnd * 7.0)) + (1.0 - on) * 0.04);` : ''}
        totalEmissiveRadiance += uGold * vec3(0.95, 0.68, 0.3) * ${kind === 'window' ? '1.8' : '0.9'};`
      )
  }
  mat.customProgramCacheKey = () => 'aurelia-stack-' + kind
}

// Keep only the triangles whose centroid lies in [y0, y1) — shares the source attributes.
// Triangles taller than one storey (full-height columns, stripes, the core) are never
// repeated: they belong to the 'tall' part (y0 = 'tall').
function slice(geo, y0, y1, maxH) {
  const pos = geo.attributes.position
  const idx = geo.index.array
  const out = []
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2]
    const ya = pos.getY(a), yb = pos.getY(b), yc = pos.getY(c)
    const tall = Math.max(ya, yb, yc) - Math.min(ya, yb, yc) > maxH
    if (y0 === 'tall') {
      if (tall) out.push(a, b, c)
      continue
    }
    const cy = (ya + yb + yc) / 3
    if (!tall && cy >= y0 && cy < y1) out.push(a, b, c)
  }
  if (!out.length) return null
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', geo.attributes.position)
  g.setAttribute('normal', geo.attributes.normal)
  g.setIndex(out)
  g.computeBoundingSphere()
  return g
}

// Bake a mesh into plain float, world-space geometry (works with quantized/meshopt data)
function bake(mesh) {
  const g = mesh.geometry
  const P = g.attributes.position
  const N = g.attributes.normal
  const pos = new Float32Array(P.count * 3)
  const nor = new Float32Array(P.count * 3)
  const v = new THREE.Vector3()
  const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld)
    pos.set([v.x, v.y, v.z], i * 3)
    v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize()
    nor.set([v.x, v.y, v.z], i * 3)
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  out.setIndex(g.index ? Array.from(g.index.array) : [...Array(P.count).keys()])
  return out
}

export default function StackedTower({ url, yRef, onPick }) {
  const { scene } = useGLTF(url, false, true)
  const all = useRef()
  const sel = useRef()
  const lines = useRef()

  const kit = useMemo(() => {
    scene.updateMatrixWorld(true)
    const bandTop = T.bandStart + T.floorPeriod
    const roofStart = T.bandStart + T.bandsInModel * T.floorPeriod
    const shift = (T.floors - T.bandsInModel) * T.floorPeriod
    const maxH = T.floorPeriod * 0.95
    const parts = []
    scene.traverse((o) => {
      if (!o.isMesh) return
      const { kind, mat } = restyle(o.material)
      const geo = bake(o)
      const mk = (m) => {
        const c = m.clone()
        patch(c, kind, { uGold: { value: 0 }, uLit: { value: T.windowGlow } })
        return c
      }
      parts.push({
        kind,
        podium: slice(geo, -1e9, T.bandStart, maxH),
        band: slice(geo, T.bandStart, bandTop, maxH),
        roof: slice(geo, roofStart, 1e9, maxH),
        tall: slice(geo, 'tall', 0, maxH),
        mats: { base: mk(mat), sel: mk(mat) },
      })
    })
    // stretch full-height elements when the stack is taller than the original model
    const top = roofStart + 4
    return { parts, shift, tallScale: (top + shift) / top }
  }, [scene])

  // instanced storeys, one InstancedMesh per material
  const instRefs = useRef([])
  const podiumRef = useRef()
  const roofRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const last = useRef({ k: -1, lift: -1, drop: -1 })

  useFrame(({ clock }) => {
    const md = modes(story.s)
    if (all.current) all.current.visible = !md.towerHidden
    const sY = T.scaleY
    // chosen storey index from the smoothed floor height
    const k = Math.round((yRef.current / sY - T.floorSurface) / T.floorPeriod)
    const lift = (md.lift * 62) / sY
    const drop = (-md.plan * 18) / sY
    const L = last.current
    if (k !== L.k || Math.abs(lift - L.lift) > 1e-4 || Math.abs(drop - L.drop) > 1e-4) {
      instRefs.current.forEach((im) => {
        if (!im) return
        for (let i = 0; i < T.floors; i++) {
          const y = i * T.floorPeriod + (i > k ? lift : i < k ? drop : 0)
          dummy.position.set(0, y, 0)
          dummy.scale.setScalar(i === k ? 0 : 1)
          dummy.updateMatrix()
          im.setMatrixAt(i, dummy.matrix)
        }
        im.instanceMatrix.needsUpdate = true
      })
      if (sel.current) sel.current.position.y = k * T.floorPeriod
      if (podiumRef.current) podiumRef.current.position.y = drop
      if (roofRef.current) roofRef.current.position.y = kit.shift + lift
      L.k = k
      L.lift = lift
      L.drop = drop
    }
    const others = 1 - md.plan
    const selO = 1 - md.facadeFade
    const g = md.highlight * (0.55 + Math.sin(clock.elapsedTime * 2.4) * 0.15)
    kit.parts.forEach((p) => {
      const fade = (m, o, keepT) => {
        m.opacity = keepT ? 0.3 * o : o
        m.transparent = keepT || o < 0.999
        m.depthWrite = !keepT && o > 0.5
      }
      fade(p.mats.base, others, p.kind === 'rail')
      fade(p.mats.sel, selO, p.kind === 'rail')
      p.mats.sel.userData.u.uGold.value = g
    })
    if (sel.current) sel.current.visible = md.facadeFade < 0.99
    instRefs.current.forEach((im) => im && (im.visible = md.plan < 0.985))
    if (podiumRef.current) podiumRef.current.visible = md.plan < 0.985
    if (roofRef.current) roofRef.current.visible = md.lift < 0.985
  })

  const pick = (e) => {
    e.stopPropagation()
    onPick?.(e.point.y)
  }
  return (
    <group ref={all} scale={[T.scaleXZ, T.scaleY, T.scaleXZ]} position={[-T.center[0] * T.scaleXZ, 0, -T.center[1] * T.scaleXZ]}>
      <group ref={podiumRef}>
        {kit.parts.map((p, i) => p.podium && <mesh key={i} geometry={p.podium} material={p.mats.base} onClick={pick} />)}
        {/* full-height elements; when stacking beyond the model's height they are stretched to fit */}
        <group scale={[1, kit.tallScale, 1]}>
          {kit.parts.map((p, i) => p.tall && <mesh key={'t' + i} geometry={p.tall} material={p.mats.base} />)}
        </group>
      </group>
      {kit.parts.map(
        (p, i) =>
          p.band && (
            <instancedMesh key={i} ref={(el) => (instRefs.current[i] = el)} args={[p.band, p.mats.base, T.floors]} frustumCulled={false} onClick={pick} />
          )
      )}
      <group ref={sel}>
        {kit.parts.map((p, i) => p.band && <mesh key={i} geometry={p.band} material={p.mats.sel} onClick={pick} />)}
      </group>
      <group ref={roofRef}>
        {kit.parts.map((p, i) => p.roof && <mesh key={i} geometry={p.roof} material={p.mats.base} onClick={pick} />)}
      </group>
    </group>
  )
}
