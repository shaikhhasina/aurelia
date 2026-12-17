import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { interiorMaterials } from './materials'

// ─────────────────────────────────────────────────────────────
//  Procedural furniture (replaceable: see src/config/assets.js)
//  All units in metres; every piece sits on y = 0.
// ─────────────────────────────────────────────────────────────

export const Box = ({ s, p = [0, 0, 0], m, r, cast = true }) => (
  <mesh position={p} rotation={r} material={m} castShadow={cast} receiveShadow>
    <boxGeometry args={s} />
  </mesh>
)

export const RB = ({ s, p = [0, 0, 0], m, rad = 0.04, r }) => (
  <RoundedBox args={s} radius={Math.min(rad, Math.min(...s) / 2 - 0.001)} smoothness={3} position={p} rotation={r} material={m} castShadow receiveShadow />
)

export const Cyl = ({ rt, rb = rt, h, p = [0, 0, 0], m, seg = 32, r }) => (
  <mesh position={p} rotation={r} material={m} castShadow receiveShadow>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
  </mesh>
)

// Curved boucle sofa: extruded annular sectors with soft bevels
function sector(r1, r2, a0, a1, h, bevel = 0.07) {
  const s = new THREE.Shape()
  s.moveTo(Math.cos(a0) * r2, Math.sin(a0) * r2)
  s.absarc(0, 0, r2, a0, a1, false)
  s.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1)
  s.absarc(0, 0, r1, a1, a0, true)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 56 })
  g.rotateX(-Math.PI / 2)
  return g
}

export function CurvedSofa({ position, rotation = [0, 0, 0] }) {
  const m = interiorMaterials()
  const geo = useMemo(() => {
    const span = 0.9
    return {
      plinth: sector(2.45, 3.25, -span + 0.03, span - 0.03, 0.08, 0.02),
      seat: sector(2.28, 3.28, -span, span, 0.26, 0.09),
      back: sector(2.98, 3.36, -span, span, 0.42, 0.12),
    }
  }, [])
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo.plinth} material={m.taupe} position={[0, 0.02, 0]} castShadow receiveShadow />
      <mesh geometry={geo.seat} material={m.boucle} position={[0, 0.17, 0]} castShadow receiveShadow />
      <mesh geometry={geo.back} material={m.boucle} position={[0, 0.5, 0]} castShadow receiveShadow />
      {[-0.45, 0.05, 0.5].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 2.88, 0.72, -Math.sin(a) * 2.88]} rotation={[0, a + Math.PI / 2, 0.2]} scale={[0.26, 0.22, 0.1]} material={i === 1 ? m.sand : m.boucle} castShadow>
          <sphereGeometry args={[1, 20, 14]} />
        </mesh>
      ))}
    </group>
  )
}

export function RoundCoffeeTable({ position }) {
  const m = interiorMaterials()
  return (
    <group position={position}>
      <Cyl rt={0.72} h={0.07} p={[0, 0.4, 0]} m={m.white} seg={48} />
      <Cyl rt={0.42} rb={0.5} h={0.37} p={[0, 0.185, 0]} m={m.white} seg={48} />
      <RB s={[0.34, 0.05, 0.24]} p={[0.15, 0.46, 0.1]} m={m.books[1]} rad={0.01} />
      <RB s={[0.3, 0.04, 0.22]} p={[0.15, 0.505, 0.1]} m={m.books[2]} rad={0.01} />
      <Cyl rt={0.06} rb={0.09} h={0.22} p={[-0.25, 0.54, -0.1]} m={m.porcelain} />
    </group>
  )
}

export function Armchair({ position, rotation = [0, 0, 0], fabric }) {
  const m = interiorMaterials()
  const f = fabric || m.boucle
  return (
    <group position={position} rotation={rotation}>
      {[[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]].map(([x, z], i) => (
        <Cyl key={i} rt={0.025} rb={0.02} h={0.2} p={[x, 0.1, z]} m={m.oak} seg={10} />
      ))}
      <RB s={[0.86, 0.22, 0.82]} p={[0, 0.3, 0]} m={f} rad={0.09} />
      <RB s={[0.86, 0.5, 0.18]} p={[0, 0.62, -0.34]} m={f} rad={0.08} r={[-0.12, 0, 0]} />
      <RB s={[0.14, 0.32, 0.74]} p={[-0.4, 0.5, 0]} m={m.oak} rad={0.05} />
      <RB s={[0.14, 0.32, 0.74]} p={[0.4, 0.5, 0]} m={m.oak} rad={0.05} />
    </group>
  )
}

export function DiningChair({ position, rotation = [0, 0, 0] }) {
  const m = interiorMaterials()
  return (
    <group position={position} rotation={rotation}>
      {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z], i) => (
        <Cyl key={i} rt={0.02} rb={0.016} h={0.44} p={[x, 0.22, z]} m={m.oak} seg={8} />
      ))}
      <RB s={[0.5, 0.08, 0.5]} p={[0, 0.48, 0]} m={m.linen} rad={0.035} />
      <RB s={[0.5, 0.42, 0.08]} p={[0, 0.76, -0.24]} m={m.linen} rad={0.035} r={[-0.1, 0, 0]} />
    </group>
  )
}

export function DiningSet({ position }) {
  const m = interiorMaterials()
  const chairs = []
  ;[-1.05, 0, 1.05].forEach((x) => {
    chairs.push(<DiningChair key={'a' + x} position={[x, 0, -0.85]} />)
    chairs.push(<DiningChair key={'b' + x} position={[x, 0, 0.85]} rotation={[0, Math.PI, 0]} />)
  })
  chairs.push(<DiningChair key="e1" position={[-1.95, 0, 0]} rotation={[0, Math.PI / 2, 0]} />)
  chairs.push(<DiningChair key="e2" position={[1.95, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />)
  return (
    <group position={position}>
      <RB s={[3.3, 0.06, 1.15]} p={[0, 0.75, 0]} m={m.marble} rad={0.025} />
      <RB s={[0.18, 0.72, 0.7]} p={[-1.0, 0.36, 0]} m={m.oak} rad={0.06} />
      <RB s={[0.18, 0.72, 0.7]} p={[1.0, 0.36, 0]} m={m.oak} rad={0.06} />
      {chairs}
      {/* centrepiece */}
      <Cyl rt={0.07} rb={0.1} h={0.3} p={[0, 0.93, 0]} m={m.porcelain} />
      <mesh position={[0, 1.16, 0]} scale={[0.22, 0.18, 0.22]} material={m.leaf}>
        <icosahedronGeometry args={[1, 1]} />
      </mesh>
      {/* linear brass pendant */}
      <RB s={[2.4, 0.05, 0.09]} p={[0, 2.3, 0]} m={m.brass} rad={0.02} />
      <Box s={[2.3, 0.012, 0.05]} p={[0, 2.27, 0]} m={m.lightStrip} cast={false} />
      <Cyl rt={0.004} h={1.0} p={[-1.0, 2.8, 0]} m={m.black} seg={4} />
      <Cyl rt={0.004} h={1.0} p={[1.0, 2.8, 0]} m={m.black} seg={4} />
    </group>
  )
}

export function Bed({ position, rotation = [0, 0, 0], width = 2.0, length = 2.15 }) {
  const m = interiorMaterials()
  const channels = 7
  return (
    <group position={position} rotation={rotation}>
      {/* headboard (sits at local z = -length/2) */}
      <RB s={[width + 1.9, 1.4, 0.1]} p={[0, 0.7, -length / 2 - 0.12]} m={m.oak} rad={0.03} />
      {Array.from({ length: channels }).map((_, i) => (
        <RB key={i} s={[(width + 0.4) / channels - 0.02, 1.0, 0.12]} p={[-(width + 0.4) / 2 + ((i + 0.5) * (width + 0.4)) / channels, 0.95, -length / 2 - 0.02]} m={m.linen} rad={0.05} />
      ))}
      <RB s={[width + 0.1, 0.3, length]} p={[0, 0.2, 0]} m={m.oak} rad={0.05} />
      <RB s={[width, 0.24, length - 0.08]} p={[0, 0.46, 0]} m={m.white} rad={0.08} />
      <RB s={[width + 0.08, 0.1, length * 0.62]} p={[0, 0.6, length * 0.2]} m={m.sand} rad={0.05} />
      <RB s={[width + 0.12, 0.12, 0.5]} p={[0, 0.6, length * 0.42]} m={m.taupe} rad={0.05} />
      {[-width / 4, width / 4].map((x, i) => (
        <RB key={i} s={[width / 2 - 0.12, 0.2, 0.42]} p={[x, 0.68, -length / 2 + 0.32]} m={m.boucle} rad={0.09} r={[-0.35, 0, 0]} />
      ))}
      <RB s={[0.6, 0.16, 0.36]} p={[0, 0.66, -length / 2 + 0.6]} m={m.sand} rad={0.07} r={[-0.25, 0, 0]} />
      {/* nightstands + lamps */}
      {[-1, 1].map((sg) => (
        <group key={sg} position={[sg * (width / 2 + 0.5), 0, -length / 2 + 0.25]}>
          <RB s={[0.6, 0.5, 0.45]} p={[0, 0.25, 0]} m={m.walnut} rad={0.03} />
          <Cyl rt={0.05} rb={0.08} h={0.28} p={[0, 0.64, 0]} m={m.porcelain} />
          <Cyl rt={0.13} rb={0.17} h={0.22} p={[0, 0.88, 0]} m={m.lampShade} />
        </group>
      ))}
    </group>
  )
}

export function Plant({ position, scale = 1, tall = false }) {
  const m = interiorMaterials()
  const leaves = useMemo(() => {
    const out = []
    const n = tall ? 14 : 9
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + i
      const h = (tall ? 0.8 : 0.45) + (i / n) * (tall ? 1.0 : 0.4)
      const r = 0.12 + Math.sin(i * 2.3) * 0.08 + (tall ? 0.12 : 0.08)
      out.push([Math.cos(a) * r, h, Math.sin(a) * r, a])
    }
    return out
  }, [tall])
  return (
    <group position={position} scale={scale}>
      <Cyl rt={0.24} rb={0.18} h={0.5} p={[0, 0.25, 0]} m={tall ? m.potDark : m.pot} />
      {tall && <Cyl rt={0.02} h={1.3} p={[0, 0.9, 0]} m={m.walnut} seg={6} />}
      {leaves.map(([x, y, z, a], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0.4, a, 0.5]} scale={[0.2, 0.06, 0.13]} material={i % 2 ? m.leaf : m.leafDark} castShadow>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  )
}

export function FloorLamp({ position }) {
  const m = interiorMaterials()
  return (
    <group position={position}>
      <Cyl rt={0.16} h={0.03} p={[0, 0.015, 0]} m={m.brass} />
      <Cyl rt={0.012} h={1.5} p={[0, 0.76, 0]} m={m.brass} seg={8} />
      <Cyl rt={0.18} rb={0.24} h={0.32} p={[0, 1.6, 0]} m={m.lampShade} />
    </group>
  )
}

export function Kitchen() {
  const m = interiorMaterials()
  // East wall run (x = 12) + waterfall island
  const doors = []
  for (let z = 3.05; z < 7.4; z += 0.6) doors.push(<Box key={z} s={[0.01, 0.78, 0.008]} p={[11.33, 0.47, z]} m={m.groove} cast={false} />)
  return (
    <group>
      {/* tall units */}
      <RB s={[0.66, 2.6, 2.4]} p={[11.65, 1.3, 1.8]} m={m.cabinet} rad={0.01} />
      <Box s={[0.02, 0.62, 0.6]} p={[11.31, 1.05, 2.4]} m={m.black} />
      <Box s={[0.02, 0.62, 0.6]} p={[11.31, 1.75, 2.4]} m={m.black} />
      <Box s={[0.01, 2.4, 0.008]} p={[11.31, 1.3, 1.5]} m={m.groove} cast={false} />
      <Box s={[0.01, 2.4, 0.008]} p={[11.31, 1.3, 2.1]} m={m.groove} cast={false} />
      {/* base run */}
      <RB s={[0.66, 0.86, 4.4]} p={[11.65, 0.43, 5.2]} m={m.cabinet} rad={0.01} />
      {doors}
      <Box s={[0.7, 0.04, 4.42]} p={[11.64, 0.88, 5.2]} m={m.marble} />
      <Box s={[0.03, 0.9, 4.42]} p={[11.96, 1.35, 5.2]} m={m.marble} />
      <Box s={[0.5, 0.012, 0.6]} p={[11.62, 0.906, 6.3]} m={m.black} />
      <Cyl rt={0.2} h={0.02} p={[11.62, 0.905, 4.2]} m={m.mirror} />
      {/* floating shelf + under-light */}
      <Box s={[0.3, 0.05, 4.2]} p={[11.83, 1.95, 5.2]} m={m.walnut} />
      <Box s={[0.02, 0.01, 4.0]} p={[11.75, 1.92, 5.2]} m={m.lightStrip} cast={false} />
      {[4.0, 4.6, 5.6, 6.4].map((z, i) => (
        <Cyl key={i} rt={0.06} rb={0.07} h={0.18 + (i % 2) * 0.1} p={[11.82, 2.07 + (i % 2) * 0.05, z]} m={i % 2 ? m.porcelain : m.potDark} />
      ))}
      <RB s={[0.66, 0.85, 4.4]} p={[11.65, 2.82, 5.2]} m={m.cabinet} rad={0.01} />
      {/* island */}
      <group position={[8.9, 0, 4.0]}>
        <RB s={[0.9, 0.86, 3.0]} p={[0.05, 0.43, 0]} m={m.walnut} rad={0.02} />
        <Box s={[1.2, 0.06, 3.4]} p={[0, 0.92, 0]} m={m.marble} />
        <Box s={[1.2, 0.92, 0.06]} p={[0, 0.46, 1.67]} m={m.marble} />
        <Box s={[1.2, 0.92, 0.06]} p={[0, 0.46, -1.67]} m={m.marble} />
        <mesh position={[0.2, 1.05, -0.8]} material={m.porcelain} castShadow>
          <sphereGeometry args={[0.18, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        {[-1.0, 0, 1.0].map((z) => (
          <group key={z} position={[-0.95, 0, z]}>
            <Cyl rt={0.2} h={0.07} p={[0, 0.74, 0]} m={m.linen} />
            <Cyl rt={0.015} h={0.72} p={[0, 0.36, 0]} m={m.brass} seg={8} />
            <Cyl rt={0.16} h={0.015} p={[0, 0.01, 0]} m={m.brass} />
            <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.brass}>
              <torusGeometry args={[0.15, 0.008, 6, 24]} />
            </mesh>
          </group>
        ))}
        {[-1.0, 0, 1.0].map((z) => (
          <group key={'p' + z} position={[0, 2.2, z]}>
            <mesh material={m.lampShade}>
              <sphereGeometry args={[0.16, 24, 16]} />
            </mesh>
            <Cyl rt={0.004} h={1.0} p={[0, 0.6, 0]} m={m.black} seg={4} />
          </group>
        ))}
      </group>
    </group>
  )
}

export function MediaWall() {
  const m = interiorMaterials()
  return (
    <group>
      <Box s={[0.1, 3.3, 7.4]} p={[-11.8, 1.65, 4.0]} m={m.walnut} />
      <Box s={[0.06, 1.3, 2.3]} p={[-11.72, 1.55, 4.2]} m={m.black} />
      <Box s={[0.01, 1.22, 2.22]} p={[-11.685, 1.55, 4.2]} m={m.screen} cast={false} />
      <RB s={[0.42, 0.42, 3.6]} p={[-11.5, 0.24, 4.2]} m={m.oak} rad={0.02} />
      <Box s={[0.02, 0.008, 3.4]} p={[-11.29, 0.25, 4.2]} m={m.groove} cast={false} />
      {/* display niches */}
      {[1.0, 7.0].map((z) => (
        <group key={z} position={[-11.6, 0, z]}>
          {[0.9, 1.6, 2.3].map((y) => (
            <Box key={y} s={[0.36, 0.035, 1.3]} p={[0, y, 0]} m={m.oak} />
          ))}
          <Cyl rt={0.07} rb={0.1} h={0.32} p={[0, 1.08, -0.3]} m={m.porcelain} />
          <RB s={[0.24, 0.3, 0.06]} p={[0, 1.78, 0.2]} m={m.books[2]} rad={0.01} />
          <RB s={[0.22, 0.24, 0.25]} p={[0, 1.04, 0.3]} m={m.books[0]} rad={0.01} />
          <Cyl rt={0.11} rb={0.07} h={0.2} p={[0, 2.43, 0]} m={m.potDark} />
        </group>
      ))}
    </group>
  )
}

export function Bath({ variant = 'master' }) {
  const m = interiorMaterials()
  if (variant === 'master')
    return (
      <group>
        {/* freestanding tub */}
        <group position={[-3.3, 0, -7.0]} scale={[1.0, 1, 0.55]}>
          <Cyl rt={0.95} rb={0.75} h={0.58} p={[0, 0.29, 0]} m={m.porcelain} seg={40} />
          <Cyl rt={0.86} h={0.02} p={[0, 0.56, 0]} m={m.mirror} seg={40} />
        </group>
        <Cyl rt={0.02} h={0.9} p={[-2.1, 0.45, -7.0]} m={m.brass} seg={8} />
        {/* vanity on z = -4.5 wall */}
        <RB s={[2.0, 0.45, 0.55]} p={[-3.25, 0.62, -4.82]} m={m.walnut} rad={0.02} />
        <Box s={[2.04, 0.04, 0.58]} p={[-3.25, 0.86, -4.82]} m={m.marble} />
        {[-3.75, -2.75].map((x) => (
          <group key={x}>
            <Cyl rt={0.2} rb={0.16} h={0.1} p={[x, 0.93, -4.85]} m={m.porcelain} />
            <mesh position={[x, 1.65, -4.56]} rotation={[Math.PI / 2, 0, 0]} material={m.mirror}>
              <cylinderGeometry args={[0.34, 0.34, 0.02, 40]} />
            </mesh>
            <mesh position={[x, 1.65, -4.57]} rotation={[Math.PI / 2, 0, 0]} material={m.lightStrip}>
              <torusGeometry args={[0.35, 0.012, 6, 40]} />
            </mesh>
          </group>
        ))}
        <Box s={[3.4, 3.2, 0.02]} p={[-3.25, 1.6, -7.98]} m={m.marbleDark} cast={false} />
        <Plant position={[-4.6, 0, -7.6]} scale={0.8} />
      </group>
    )
  return (
    <group>
      <RB s={[0.55, 0.45, 1.2]} p={[-4.68, 0.62, -3.6]} m={m.walnut} rad={0.02} />
      <Box s={[0.58, 0.04, 1.24]} p={[-4.68, 0.86, -3.6]} m={m.marble} />
      <Cyl rt={0.18} rb={0.14} h={0.1} p={[-4.68, 0.93, -3.6]} m={m.porcelain} />
      <Box s={[0.02, 0.9, 0.9]} p={[-4.91, 1.6, -3.6]} m={m.mirror} />
      <Box s={[1.4, 0.02, 1.2]} p={[-2.25, 0.03, -3.85]} m={m.marbleDark} />
      <Box s={[0.02, 2.2, 1.2]} p={[-2.95, 1.1, -3.85]} m={m.showerGlass} cast={false} />
      <Cyl rt={0.12} h={0.02} p={[-2.0, 2.3, -3.9]} m={m.brass} />
      <RB s={[0.4, 0.42, 0.62]} p={[-1.85, 0.21, -2.0]} m={m.porcelain} rad={0.12} />
      <RB s={[0.18, 0.6, 0.5]} p={[-1.62, 0.55, -2.0]} m={m.porcelain} rad={0.05} />
    </group>
  )
}

export function Study() {
  const m = interiorMaterials()
  const books = []
  for (let shelf = 0; shelf < 5; shelf++) {
    let z = -6.3
    let i = 0
    while (z < -2.9) {
      const w = 0.05 + ((shelf * 7 + i * 3) % 5) * 0.012
      const h = 0.24 + ((shelf + i) % 4) * 0.03
      if ((shelf + i) % 9 !== 4)
        books.push(<Box key={`${shelf}-${i}`} s={[0.22, h, w]} p={[8.25, 0.45 + shelf * 0.42 + h / 2, z]} m={m.books[(shelf + i) % m.books.length]} cast={false} />)
      z += w + 0.012
      i++
    }
  }
  return (
    <group>
      <RB s={[0.34, 2.3, 3.8]} p={[8.28, 1.15, -4.5]} m={m.oak} rad={0.01} />
      <Box s={[0.32, 2.2, 3.6]} p={[8.24, 1.15, -4.5]} m={m.walnut} />
      {books}
      <RB s={[2.2, 0.05, 0.7]} p={[6.0, 0.75, -7.4]} m={m.walnut} rad={0.02} />
      <Box s={[0.05, 0.72, 0.6]} p={[5.0, 0.36, -7.4]} m={m.brass} />
      <Box s={[0.05, 0.72, 0.6]} p={[7.0, 0.36, -7.4]} m={m.brass} />
      <Armchair position={[6.0, 0, -6.5]} rotation={[0, Math.PI, 0]} fabric={m.taupe} />
      <RB s={[0.9, 0.42, 2.0]} p={[4.05, 0.21, -3.6]} m={m.linen} rad={0.08} />
      <RB s={[0.6, 0.02, 0.4]} p={[5.9, 0.785, -7.5]} m={m.black} rad={0.005} />
      <Plant position={[7.8, 0, -2.2]} tall scale={0.9} />
    </group>
  )
}

export function Lounger({ position, rotation = [0, 0, 0] }) {
  const m = interiorMaterials()
  return (
    <group position={position} rotation={rotation}>
      <RB s={[0.75, 0.12, 1.9]} p={[0, 0.24, 0]} m={m.oak} rad={0.03} />
      <RB s={[0.68, 0.1, 1.3]} p={[0, 0.35, 0.28]} m={m.boucle} rad={0.04} />
      <RB s={[0.68, 0.1, 0.65]} p={[0, 0.5, -0.62]} m={m.boucle} rad={0.04} r={[0.6, 0, 0]} />
      {[[-0.3, -0.8], [0.3, -0.8], [-0.3, 0.8], [0.3, 0.8]].map(([x, z], i) => (
        <Box key={i} s={[0.05, 0.18, 0.05]} p={[x, 0.09, z]} m={m.oak} />
      ))}
    </group>
  )
}
