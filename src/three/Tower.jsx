import { Suspense, useMemo, useRef, useEffect } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import { facadeTextures, stoneTexture } from './textures'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { story, useStore, sceneLayer } from '../store'
import { FLOORS, TOWER_FLOORS, FLOOR_H, PODIUM_H, levelToIndex, floorBaseY } from '../data'
import CardTower from './CardTower'
import StackedTower from './StackedTower'
import { modes } from './storyMath'
import { ASSETS, TOWER_GLB } from '../config/assets'
import { scrollToSection } from '../scroll'

const SLAB = 0.32
const O = [-13.6, 13.6, -9.8, 10.7, 0.8] // balcony slab outline (x0, x1, z0, z1, r)

// Rounded rectangle in shape space. Shapes are extruded along +Z then rotated so
// that extrusion becomes +Y; shape-space y maps to world -z.
export function rrShape(x0, x1, z0, z1, r) {
  const y0 = -z1
  const y1 = -z0
  const s = new THREE.Shape()
  s.moveTo(x0 + r, y0)
  s.lineTo(x1 - r, y0)
  s.quadraticCurveTo(x1, y0, x1, y0 + r)
  s.lineTo(x1, y1 - r)
  s.quadraticCurveTo(x1, y1, x1 - r, y1)
  s.lineTo(x0 + r, y1)
  s.quadraticCurveTo(x0, y1, x0, y1 - r)
  s.lineTo(x0, y0 + r)
  s.quadraticCurveTo(x0, y0, x0 + r, y0)
  return s
}
function rrPath(x0, x1, z0, z1, r) {
  const p = new THREE.Path()
  const y0 = -z1
  const y1 = -z0
  p.moveTo(x0 + r, y0)
  p.quadraticCurveTo(x0, y0, x0, y0 + r)
  p.lineTo(x0, y1 - r)
  p.quadraticCurveTo(x0, y1, x0 + r, y1)
  p.lineTo(x1 - r, y1)
  p.quadraticCurveTo(x1, y1, x1, y1 - r)
  p.lineTo(x1, y0 + r)
  p.quadraticCurveTo(x1, y0, x1 - r, y0)
  p.lineTo(x0 + r, y0)
  return p
}
export function extrudeUp(shape, depth, curveSegments = 10) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments })
  g.rotateX(-Math.PI / 2)
  return g
}
// Perimeter UVs: u in metres around the facade, v = 0..1 over the storey
function facadeUV(g, height) {
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + pos.getZ(i) * 1.0) / 32, pos.getY(i) / height)
  uv.needsUpdate = true
  return g
}

function makeMaterialSet(variants) {
  const { map, emissive } = facadeTextures()
  const stoneMap = stoneTexture()
  const glass = variants.map((v) => {
    const m2 = map.clone()
    const e2 = emissive.clone()
    m2.offset.x = e2.offset.x = v * 0.37
    m2.needsUpdate = e2.needsUpdate = true
    return new THREE.MeshStandardMaterial({
      map: m2, emissiveMap: e2, emissive: '#ffffff', emissiveIntensity: 2.1,
      metalness: 0.65, roughness: 0.06, envMapIntensity: 2.2,
    })
  })
  return {
    glass,
    slab: new THREE.MeshStandardMaterial({ color: '#ece9e3', roughness: 0.5, metalness: 0.02 }),
    // warm-lit travertine piers (emissive stands in for architectural uplighting)
    stone: new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: 0.6, color: '#f3e6cf', roughness: 0.55, envMapIntensity: 0.9, emissive: '#c98a4e', emissiveMap: stoneMap, emissiveIntensity: 0.55 }),
    bronze: new THREE.MeshStandardMaterial({ color: '#8f6d47', metalness: 1, roughness: 0.32, envMapIntensity: 1.5 }),
    soffit: new THREE.MeshStandardMaterial({ color: '#ffe2b5', emissive: '#ffc983', emissiveIntensity: 3.2, toneMapped: false }),
    rail: new THREE.MeshStandardMaterial({ color: '#c6d8ea', transparent: true, opacity: 0.28, roughness: 0.03, metalness: 0.4, envMapIntensity: 2, depthWrite: false }),
  }
}

function setOpacity(set, o) {
  const all = [...set.glass, set.slab, set.stone, set.bronze, set.soffit]
  all.forEach((m) => {
    m.opacity = o
    m.transparent = o < 0.999
    m.depthWrite = o > 0.5
  })
  set.rail.opacity = 0.28 * o
}

// Vertical stone piers (one storey tall, stacked per floor so the lift effect still works)
const FINS = [
  // front blades
  [-13.7, 11.05, 1.7, 0.8], [-7.2, 11.05, 1.3, 0.8], [7.2, 11.05, 1.3, 0.8], [13.7, 11.05, 1.7, 0.8],
  // back
  [-13.7, -10.2, 1.7, 0.8], [0, -10.2, 3.2, 0.8], [13.7, -10.2, 1.7, 0.8],
  // sides
  [-14.0, 0.4, 0.8, 2.2], [14.0, 0.4, 0.8, 2.2],
]
function finsGeometry(h) {
  const parts = FINS.map(([x, z, w, d]) => {
    const g = new THREE.BoxGeometry(w, h, d)
    g.translate(x, h / 2, z)
    return g
  })
  return mergeGeometries(parts)
}
function ring(outer, inner, depth) {
  const s = rrShape(...outer)
  s.holes.push(rrPath(...inner))
  return extrudeUp(s, depth, 10)
}

// ─────────────────────────────────────────────────────────────
//  Your GLB tower, fitted to the scene.
//  The model is drawn three times with clipping planes — below the chosen residence,
//  the residence's own storey, and above it — so floors above can lift away and the
//  dollhouse can be revealed exactly as with the procedural tower.
// ─────────────────────────────────────────────────────────────
function patchWindows(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nuniform float uWin;\nuniform float uGold;\nuniform float uFloorH;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // dark, cool texels are glazing: light some of them as warm interiors
        float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float glass = smoothstep(0.05, 0.012, lum) * smoothstep(0.0, 0.012, diffuseColor.b - diffuseColor.r);
        vec2 cell = floor(vec2((vWPos.x + vWPos.z) / 2.2, vWPos.y / uFloorH));
        float rnd = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        float on = step(0.52, rnd) * step(17.0, vWPos.y);
        vec3 warm = mix(vec3(1.0, 0.62, 0.32), vec3(1.0, 0.8, 0.56), fract(rnd * 13.0));
        totalEmissiveRadiance += glass * on * warm * (0.22 + 0.4 * fract(rnd * 7.0)) * uWin;
        // soft warm architectural uplighting on stone and frames
        float h01 = clamp(vWPos.y / 130.0, 0.0, 1.0);
        totalEmissiveRadiance += diffuseColor.rgb * (1.0 - glass) * vec3(1.0, 0.82, 0.62) * (0.16 + 0.08 * h01) * uWin;
        totalEmissiveRadiance += uGold * vec3(0.95, 0.7, 0.32) * (0.35 + glass * 1.4);`
      )
  }
  mat.customProgramCacheKey = () => 'aurelia-windows'
}

function GLBTower({ url, yRef, onPick }) {
  const { scene } = useGLTF(url, false, true)
  const lower = useRef()
  const upper = useRef()
  const band = useRef()
  const caps = useRef()
  const parts = useMemo(() => {
    let src = null
    scene.updateMatrixWorld(true)
    scene.traverse((o) => { if (!src && o.isMesh) src = o })
    // compressed (quantized) meshes keep their real scale on the node: carry it over
    const local = src.matrixWorld.clone()
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const S = TOWER_GLB.height / size.y
    const centre = box.getCenter(new THREE.Vector3())
    const mk = (planes) => {
      const uniforms = { uWin: { value: TOWER_GLB.windowGlow }, uGold: { value: 0 }, uFloorH: { value: FLOOR_H } }
      const m = src.material.clone()
      m.clippingPlanes = planes
      m.envMapIntensity = 1.3
      m.side = THREE.DoubleSide
      patchWindows(m, uniforms)
      m.userData.u = uniforms
      return m
    }
    const pLow = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0) // keeps y <= c
    const pUp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0) // keeps y >= c
    const pBandLo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const pBandHi = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)
    // footprint at mid-height for the cut caps
    const fw = size.x * S * 0.74
    const fd = size.z * S * 0.7
    return {
      geo: src.geometry,
      local,
      S,
      offset: [-centre.x * S, -box.min.y * S, -centre.z * S],
      mats: { low: mk([pLow]), up: mk([pUp]), band: mk([pBandLo, pBandHi]) },
      planes: { pLow, pUp, pBandLo, pBandHi },
      capMat: new THREE.MeshStandardMaterial({ color: '#e7e1d6', roughness: 0.7, transparent: true }),
      capSize: [fw, 0.3, fd],
    }
  }, [scene])

  useFrame(({ clock }) => {
    const md = modes(story.s)
    const yf = yRef.current
    const cutLo = yf - 0.32
    const cutHi = yf + FLOOR_H - 0.32
    const lift = md.lift * 62
    const drop = -md.plan * 18
    const { pLow, pUp, pBandLo, pBandHi } = parts.planes
    pLow.constant = cutLo + drop
    pUp.constant = -(cutHi + lift)
    pBandLo.constant = -cutLo
    pBandHi.constant = cutHi
    if (upper.current) {
      upper.current.position.y = lift
      upper.current.visible = md.lift < 0.985
    }
    if (lower.current) {
      lower.current.position.y = drop
      lower.current.visible = md.plan < 0.985
    }
    const fade = (m, o) => {
      m.opacity = o
      m.transparent = o < 0.999
      m.depthWrite = o > 0.5
    }
    fade(parts.mats.up, 1 - md.lift)
    fade(parts.mats.low, 1 - md.plan)
    fade(parts.mats.band, 1 - md.facadeFade)
    if (band.current) band.current.visible = md.facadeFade < 0.99
    parts.mats.band.userData.u.uGold.value = md.highlight * (0.55 + Math.sin(clock.elapsedTime * 2.4) * 0.15)
    if (caps.current) {
      caps.current.visible = md.facadeFade > 0.95 && md.plan < 0.95
      caps.current.children[0].position.y = cutLo + drop - 0.15
      caps.current.children[1].position.y = cutHi + lift + 0.15
      parts.capMat.opacity = 1 - Math.max(md.plan, md.lift)
    }
  })

  const pick = (e) => {
    e.stopPropagation()
    onPick?.(e.point.y)
  }
  const Part = ({ mat }) => (
    <group position={parts.offset} scale={parts.S}>
      <mesh geometry={parts.geo} material={mat} matrixAutoUpdate={false} matrix={parts.local} onClick={pick} />
    </group>
  )
  return (
    <group>
      <group ref={lower}><Part mat={parts.mats.low} /></group>
      <group ref={band}><Part mat={parts.mats.band} /></group>
      <group ref={upper}><Part mat={parts.mats.up} /></group>
      <group ref={caps}>
        <mesh material={parts.capMat}><boxGeometry args={parts.capSize} /></mesh>
        <mesh material={parts.capMat}><boxGeometry args={parts.capSize} /></mesh>
      </group>
    </group>
  )
}
if (ASSETS.tower) useGLTF.preload(ASSETS.tower, false, true)
if (ASSETS.towerStack) useGLTF.preload(ASSETS.towerStack, false, true)

export default function Tower({ yRef }) {
  const level = useStore((st) => st.level)
  const setLevel = useStore((st) => st.setLevel)
  const sel = levelToIndex(level)
  const upper = useRef()
  const lower = useRef()
  const selGroup = useRef()
  const selSlab = useRef()
  const callout = useRef()
  const calloutDiv = useRef()
  const goldRef = useRef()
  const selRail = useRef()

  const geo = useMemo(() => {
    const glassH = FLOOR_H - SLAB
    const inset = (d) => [O[0] + d, O[1] - d, O[2] + d, O[3] - d, Math.max(0.1, O[4] - d)]
    return {
      slab: extrudeUp(rrShape(...O), SLAB, 8),
      glass: facadeUV(extrudeUp(rrShape(-12, 12, -8, 8, 0.4), glassH, 6), glassH),
      rail: ring(inset(0.04), inset(0.1), 1.05),
      topRail: ring(inset(0.02), inset(0.12), 0.05),
      soffit: ring(inset(0), inset(0.38), 0.04),
      fins: finsGeometry(FLOOR_H),
      crownFins: finsGeometry(9.5),
      crownFrame: ring([O[0] - 0.4, O[1] + 0.4, O[2] - 0.4, O[3] + 0.6, 1.1], inset(0.4), 0.9),
      lounge: extrudeUp(rrShape(-11, 11, -7.5, 8, 0.4), 4.2, 6),
      goldRing: ring(inset(-0.08), inset(0.06), 0.1),
    }
  }, [])

  const mats = useMemo(() => {
    const variants = [0, 1, 2, 3, 4, 5]
    const up = makeMaterialSet(variants)
    const low = makeMaterialSet(variants)
    const selected = makeMaterialSet([2])
    selected.glass[0].transparent = true
    return {
      up, low, selected,
      gold: new THREE.MeshStandardMaterial({ color: '#d8b878', emissive: '#e8c582', emissiveIntensity: 3, toneMapped: false }),
      lounge: new THREE.MeshStandardMaterial({ color: '#ffd9a6', emissive: '#ffcf8f', emissiveIntensity: 1.6 }),
      glow: new THREE.MeshBasicMaterial({ color: '#f0c873', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    }
  }, [])

  useEffect(() => () => {
    // dispose on unmount
    Object.values(geo).forEach((g) => g.dispose())
  }, [geo])

  useFrame(({ clock }) => {
    const md = modes(story.s)
    if (upper.current) {
      upper.current.position.y = md.lift * 62
      upper.current.visible = md.lift < 0.985
    }
    if (lower.current) {
      lower.current.position.y = -md.plan * 18
      lower.current.visible = md.plan < 0.985
    }
    setOpacity(mats.up, 1 - md.lift)
    setOpacity(mats.low, 1 - md.plan)
    // selected floor
    const g = mats.selected.glass[0]
    g.opacity = 1 - md.facadeFade
    g.depthWrite = g.opacity > 0.6
    g.emissive.set('#ffffff').lerp(new THREE.Color('#ffd58a'), md.highlight)
    g.emissiveIntensity = 1.5 + md.highlight * (1.6 + Math.sin(clock.elapsedTime * 2.4) * 0.4)
    if (selGroup.current) selGroup.current.visible = md.facadeFade < 0.99
    // the selected floor's piers, rail and slab step aside for the dollhouse view
    if (selSlab.current) selSlab.current.visible = md.plan < 0.02
    if (selRail.current) selRail.current.visible = !md.apartment
    mats.gold.emissiveIntensity = 3 * md.highlight
    mats.glow.opacity = md.highlight * (0.38 + Math.sin(clock.elapsedTime * 2.4) * 0.1)
    if (goldRef.current) goldRef.current.visible = md.highlight > 0.01 && md.facadeFade < 0.5
    if (callout.current) callout.current.position.y = yRef.current
    if (calloutDiv.current) {
      calloutDiv.current.style.opacity = window.innerWidth < 900 ? 0 : md.callout
      calloutDiv.current.style.pointerEvents = md.callout > 0.5 ? 'auto' : 'none'
      calloutDiv.current.style.transform = `translateY(${(1 - md.callout) * 12}px)`
    }
  })


  const floorGroup = (k, set, isSel) => {
    const y = PODIUM_H + k * FLOOR_H
    const lvl = k + 3
    const selectable = FLOORS.some((f) => f.level === lvl)
    return (
      <group
        key={k}
        position={[0, y, 0]}
        onClick={selectable ? (e) => { e.stopPropagation(); if (story.s > 0.6 && story.s < 1.9) setLevel(lvl) } : undefined}
        onPointerOver={selectable ? () => (document.body.style.cursor = story.s > 0.6 && story.s < 1.9 ? 'pointer' : '') : undefined}
        onPointerOut={selectable ? () => (document.body.style.cursor = '') : undefined}
      >
        <group ref={isSel ? selSlab : undefined}>
          <mesh geometry={geo.slab} material={set.slab} position={[0, -SLAB - (isSel ? 0.03 : 0), 0]} />
          <mesh geometry={geo.soffit} material={set.soffit} position={[0, -SLAB - 0.035, 0]} />
          <mesh geometry={geo.fins} material={set.stone} position={[0, -SLAB, 0]} />
          <mesh geometry={geo.topRail} material={set.bronze} position={[0, 1.05, 0]} />
        </group>
        <mesh ref={isSel ? selRail : undefined} geometry={geo.rail} material={set.rail} />
        <group ref={isSel ? selGroup : undefined}>
          <mesh geometry={geo.glass} material={set.glass[k % set.glass.length]} />
        </group>
        {isSel && (
          <group ref={goldRef}>
            <mesh geometry={geo.goldRing} position={[0, -SLAB - 0.02, 0]} material={mats.gold} />
            <mesh geometry={geo.goldRing} position={[0, FLOOR_H - SLAB - 0.12, 0]} material={mats.gold} />
            <mesh geometry={geo.glass} scale={[1.012, 1, 1.018]} material={mats.glow} />
          </group>
        )}
      </group>
    )
  }

  const lowerFloors = []
  const upperFloors = []
  for (let k = 0; k < TOWER_FLOORS; k++) {
    if (k < sel) lowerFloors.push(floorGroup(k, mats.low, false))
    else if (k > sel) upperFloors.push(floorGroup(k, mats.up, false))
  }
  const topY = PODIUM_H + TOWER_FLOORS * FLOOR_H
  const info = FLOORS.find((f) => f.level === level)

  // click on the model: nearest selectable residence to the clicked height
  const pickHeight = (y) => {
    if (story.s < 0.6 || story.s > 1.9) return
    const dist = (f) => Math.abs(floorBaseY(levelToIndex(f.level)) - y)
    const best = FLOORS.reduce((a, f) => (dist(f) < dist(a) ? f : a))
    if (dist(best) < 9) setLevel(best.level)
  }
  const stack = !!ASSETS.towerStack
  const glb = !stack && !!ASSETS.tower
  const card = !stack && !glb && !!ASSETS.towerImage
  const procedural = (
    <group>
      <group ref={lower}>{lowerFloors}</group>
      {floorGroup(sel, mats.selected, true)}
      <group ref={upper}>
        {upperFloors}
        {/* roof, stone crown and glowing rooftop lounge */}
        <mesh geometry={geo.slab} material={mats.up.slab} position={[0, topY - SLAB, 0]} />
        <mesh geometry={geo.soffit} material={mats.up.soffit} position={[0, topY - SLAB - 0.035, 0]} />
        <mesh geometry={geo.lounge} material={mats.lounge} position={[0, topY, 0]} />
        <mesh geometry={geo.crownFins} material={mats.up.stone} position={[0, topY - SLAB, 0]} />
        <mesh geometry={geo.crownFrame} material={mats.up.stone} position={[0, topY + 8.6, 0]} />
        <mesh geometry={geo.soffit} material={mats.up.soffit} position={[0, topY + 8.55, 0]} />
        <mesh geometry={geo.rail} material={mats.up.rail} position={[0, topY, 0]} />
      </group>
    </group>
  )

  return (
    <group>
      {stack ? (
        <Suspense fallback={null}>
          <StackedTower url={ASSETS.towerStack} yRef={yRef} onPick={pickHeight} />
        </Suspense>
      ) : glb ? (
        <Suspense fallback={procedural}>
          <GLBTower url={ASSETS.tower} yRef={yRef} onPick={pickHeight} />
        </Suspense>
      ) : card ? (
        <Suspense fallback={null}>
          <CardTower url={ASSETS.towerImage} yRef={yRef} onPick={pickHeight} />
        </Suspense>
      ) : (
        procedural
      )}

      {/* floor callout card pinned to the selected floor */}
      <group ref={callout}>
        <Html position={stack ? [15, 3.4, 15] : glb ? [21, 3.4, 18] : card ? [21, 3.6, 16] : [13.2, 3.4, 10]} portal={sceneLayer} zIndexRange={[30, 0]} style={{ pointerEvents: 'none', width: 320 }}>
          <div ref={calloutDiv} style={{ opacity: 0, transition: 'none' }} className="pointer-events-none whitespace-nowrap">
            <div className="flex items-center">
              <span className="h-px w-10 bg-gold/80" />
              <div className="glass flex min-w-[210px] items-center gap-4 rounded-xl px-4 py-3">
                <div className="font-display text-4xl leading-none text-gold-light">{level}</div>
                <div>
                  <div className="text-[13px] font-medium text-ivory">{info?.name}</div>
                  <div className="mt-0.5 text-[10px] tracking-[0.16em] text-ivory/60 uppercase">
                    {info?.type} · {info?.area}
                  </div>
                  <button
                    onClick={() => scrollToSection('plan')}
                    className="mt-2 border border-gold/60 px-2 py-1 text-[9px] tracking-[0.22em] text-gold uppercase hover:bg-gold hover:text-navy-900"
                  >
                    Explore floor plan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Html>
      </group>
    </group>
  )
}
