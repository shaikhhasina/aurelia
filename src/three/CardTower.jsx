import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useLoader } from '@react-three/fiber'
import { story } from '../store'
import { modes } from './storyMath'
import { TOWER_IMAGE as TI } from '../config/assets'
import { imageFloorH } from '../data'

// ─────────────────────────────────────────────────────────────
//  The tower as a photoreal render: a cut-out, dusk-graded image on a plane
//  that faces the hero camera. It is drawn three times with clipping planes
//  (below the chosen residence, its storey, above it) so the gold highlight,
//  the floors lifting away and the dollhouse reveal all still work.
// ─────────────────────────────────────────────────────────────
function patchGold(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGold;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.25, 1.02, 0.7) + vec3(0.22, 0.15, 0.04), uGold);\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => 'aurelia-card-gold'
}

export default function CardTower({ url, yRef, onPick }) {
  const tex = useLoader(THREE.TextureLoader, url)
  const lower = useRef()
  const upper = useRef()
  const band = useRef()
  const all = useRef()
  const lines = useRef()

  const parts = useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const s = TI.heightM / (TI.groundPx - TI.roofPx)
    const w = TI.width * s
    const h = TI.height * s
    // place the plane so the building's ground-line centre sits at the origin
    const cx = (TI.width / 2 - TI.centerPx) * s
    const cy = (TI.groundPx - TI.height / 2) * s
    const geo = new THREE.PlaneGeometry(w, h)
    geo.translate(cx, cy, 0)
    const mk = (planes) => {
      const uniforms = { uGold: { value: 0 } }
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, toneMapped: false, side: THREE.DoubleSide, clippingPlanes: planes })
      patchGold(m, uniforms)
      m.userData.u = uniforms
      return m
    }
    const pLow = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)
    const pUp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const pBandLo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const pBandHi = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)
    // the residential front face spans roughly this width in the render
    const faceW = 34
    return {
      geo,
      mats: { low: mk([pLow]), up: mk([pUp]), band: mk([pBandLo, pBandHi]) },
      planes: { pLow, pUp, pBandLo, pBandHi },
      lineGeo: new THREE.PlaneGeometry(faceW, 0.35),
      lineMat: new THREE.MeshBasicMaterial({ color: '#f0c873', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    }
  }, [tex])

  useFrame(({ clock }) => {
    const md = modes(story.s)
    const yf = yRef.current
    const cutLo = yf - 0.15
    const cutHi = yf + imageFloorH - 0.15
    const lift = md.lift * 62
    const drop = -md.plan * 18
    const { pLow, pUp, pBandLo, pBandHi } = parts.planes
    pLow.constant = cutLo + drop
    pUp.constant = -(cutHi + lift)
    pBandLo.constant = -cutLo
    pBandHi.constant = cutHi
    if (upper.current) upper.current.position.y = lift
    if (lower.current) lower.current.position.y = drop
    const fade = (m, o) => {
      m.opacity = o
      m.depthWrite = o > 0.5
    }
    fade(parts.mats.up, 1 - md.lift)
    fade(parts.mats.low, 1 - md.plan)
    fade(parts.mats.band, 1 - md.facadeFade)
    if (upper.current) upper.current.visible = md.lift < 0.985
    if (lower.current) lower.current.visible = md.plan < 0.985
    if (band.current) band.current.visible = md.facadeFade < 0.99
    // the render is a facade: hide it while the camera is inside the residence
    if (all.current) all.current.visible = md.interior < 0.03
    const g = md.highlight * (0.55 + Math.sin(clock.elapsedTime * 2.4) * 0.15)
    parts.mats.band.userData.u.uGold.value = g
    parts.lineMat.opacity = md.highlight * 0.9
    if (lines.current) {
      lines.current.visible = md.highlight > 0.01
      lines.current.children[0].position.y = cutLo + 0.1
      lines.current.children[1].position.y = cutHi - 0.1
    }
  })

  const pick = (e) => {
    e.stopPropagation()
    onPick?.(e.point.y)
  }
  return (
    <group ref={all} position={[0, 0, TI.planeZ]} rotation={[0, TI.yaw, 0]}>
      <group ref={lower}><mesh geometry={parts.geo} material={parts.mats.low} onClick={pick} /></group>
      <group ref={band}><mesh geometry={parts.geo} material={parts.mats.band} onClick={pick} /></group>
      <group ref={upper}><mesh geometry={parts.geo} material={parts.mats.up} onClick={pick} /></group>
      <group ref={lines} position={[-6, 0, 0.3]}>
        <mesh geometry={parts.lineGeo} material={parts.lineMat} />
        <mesh geometry={parts.lineGeo} material={parts.lineMat} />
      </group>
    </group>
  )
}
