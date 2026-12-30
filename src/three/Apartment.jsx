import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import { interiorMaterials } from './materials'
import { story, useStore, sceneLayer } from '../store'
import { ROOMS } from '../data'
import { modes } from './storyMath'
import Merged from './Merged'
import { ASSETS } from '../config/assets'
import {
  Box, RB, Cyl, CurvedSofa, RoundCoffeeTable, Armchair, DiningSet, Bed, Plant, FloorLamp,
  Kitchen, MediaWall, Bath, Study, Lounger,
} from './Furniture'

const H = 3.3 // clear ceiling height
const T = 0.15 // interior wall thickness

// Build a straight wall with door/window gaps. axis 'x' runs along x at fixed z.
function wallPieces(axis, fixed, from, to, gaps = [], t = T, h = H) {
  const pieces = []
  let cur = from
  const sorted = [...gaps].sort((a, b) => a[0] - b[0])
  for (const [g0, g1] of [...sorted, [to, to]]) {
    if (g0 > cur + 0.01) {
      const len = g0 - cur
      const mid = (g0 + cur) / 2
      pieces.push(axis === 'x' ? { s: [len, h, t], p: [mid, h / 2, fixed] } : { s: [t, h, len], p: [fixed, h / 2, mid] })
    }
    cur = Math.max(cur, g1)
  }
  return pieces
}

function Walls() {
  const m = interiorMaterials()
  const pieces = useMemo(
    () => [
      // exterior
      ...wallPieces('x', -8, -12.15, 12.15, [[-1.2, -0.1], [2.1, 3.2], [4.0, 8.0]], 0.3),
      ...wallPieces('z', -12, -8, 8, [[-7.8, -5.8]], 0.3),
      ...wallPieces('z', 12, -8, 8, [], 0.3),
      // interior
      ...wallPieces('x', -1.5, -12, 12, [[-7.3, -5.7], [-4.3, -3.3], [0.2, 1.2], [5.2, 6.2], [9.4, 11.2]]),
      ...wallPieces('z', -5, -8, -1.5, [[-6.2, -5.2]]),
      ...wallPieces('x', -4.5, -5, -1.5),
      ...wallPieces('z', -1.5, -8, -1.5),
      ...wallPieces('z', 3.5, -8, -1.5),
      ...wallPieces('z', 8.5, -8, -1.5),
    ],
    []
  )
  // window glazing in exterior openings
  const glazing = [
    { s: [1.1, H, 0.03], p: [-0.65, H / 2, -8] },
    { s: [1.1, H, 0.03], p: [2.65, H / 2, -8] },
    { s: [4.0, H, 0.03], p: [6.0, H / 2, -8] },
    { s: [0.03, H, 2.0], p: [-12, H / 2, -6.8] },
  ]
  return (
    <group>
      {pieces.map((w, i) => (
        <group key={i}>
          <Box s={w.s} p={w.p} m={m.wall} />
          {/* bright cut-top cap for the dollhouse look */}
          <Box s={[w.s[0] + 0.002, 0.02, w.s[2] + 0.002]} p={[w.p[0], H + 0.01, w.p[2]]} m={m.wallCap} cast={false} />
        </group>
      ))}
      {glazing.map((g, i) => (
        <Box key={'g' + i} s={g.s} p={g.p} m={m.glass} cast={false} />
      ))}
      {/* skirting-level door frames */}
      {[[-6.5, -1.5], [-3.8, -1.5], [0.7, -1.5], [5.7, -1.5]].map(([x, z], i) => (
        <Box key={'d' + i} s={[1.62, 0.06, 0.18]} p={[x, 2.25, z]} m={m.oak} />
      ))}
    </group>
  )
}

// Front & side curtain wall with slim bronze mullions
function CurtainWall() {
  const m = interiorMaterials()
  const mullions = []
  for (let x = -12; x <= 12.01; x += 1.5) {
    if (x > -4.9 && x < -2.3) continue
    mullions.push(<Box key={x} s={[0.06, H, 0.08]} p={[x, H / 2, 8]} m={m.mullion} />)
  }
  return (
    <group>
      <Box s={[7.2, H, 0.03]} p={[-8.4, H / 2, 8]} m={m.glass} cast={false} />
      <Box s={[14.4, H, 0.03]} p={[4.8, H / 2, 8]} m={m.glass} cast={false} />
      {/* open sliding panel stacked in front of fixed glass */}
      <Box s={[2.4, H, 0.03]} p={[-6.0, H / 2, 8.08]} m={m.glass} cast={false} />
      {mullions}
      <Box s={[24.1, 0.08, 0.1]} p={[0, H - 0.04, 8]} m={m.mullion} />
      <Box s={[24.1, 0.06, 0.1]} p={[0, 0.03, 8]} m={m.mullion} />
    </group>
  )
}

function Floors() {
  const m = interiorMaterials()
  return (
    <group>
      {/* thick white base like an architectural dollhouse model */}
      <Box s={[24.6, 0.6, 16.6]} p={[0, -0.3, 0]} m={m.base} />
      <Box s={[18.3, 0.6, 2.9]} p={[-2.85, -0.3, 9.45]} m={m.base} />
      {/* finishes */}
      <Box s={[24, 0.02, 9.5]} p={[0, 0.01, 3.25]} m={m.marbleFloor} cast={false} />
      <Box s={[7, 0.02, 6.5]} p={[-8.5, 0.01, -4.75]} m={m.oakFloor} cast={false} />
      <Box s={[10, 0.02, 6.5]} p={[3.5, 0.01, -4.75]} m={m.oakFloor} cast={false} />
      <Box s={[3.5, 0.02, 6.5]} p={[-3.25, 0.012, -4.75]} m={m.marbleDark} cast={false} />
      <Box s={[3.5, 0.02, 6.5]} p={[10.25, 0.01, -4.75]} m={m.marbleFloor} cast={false} />
      <Box s={[18, 0.02, 2.6]} p={[-3, 0.01, 9.3]} m={m.deck} cast={false} />
      {/* rugs */}
      <Box s={[5.6, 0.012, 5.2]} p={[-8.4, 0.026, 4.2]} m={m.rug} cast={false} />
      <Box s={[3.2, 0.012, 3.6]} p={[-8.5, 0.026, -5.0]} m={m.rug} cast={false} />
    </group>
  )
}

function Balcony() {
  const m = interiorMaterials()
  return (
    <group>
      <Box s={[18, 1.1, 0.03]} p={[-3, 0.55, 10.58]} m={m.glass} cast={false} />
      <Box s={[0.03, 1.1, 2.6]} p={[-12, 0.55, 9.3]} m={m.glass} cast={false} />
      <Box s={[0.03, 1.1, 2.6]} p={[6, 0.55, 9.3]} m={m.glass} cast={false} />
      <Box s={[18, 0.05, 0.08]} p={[-3, 1.1, 10.58]} m={m.brass} />
      <Lounger position={[-1.6, 0, 9.3]} rotation={[0, Math.PI / 2, 0]} />
      <Lounger position={[1.6, 0, 9.3]} rotation={[0, Math.PI / 2, 0]} />
      <Cyl rt={0.3} h={0.42} p={[0, 0.21, 9.3]} m={m.white} />
      <RB s={[2.4, 0.5, 0.6]} p={[-10.5, 0.25, 10.1]} m={m.pot} rad={0.04} />
      <Plant position={[-11.1, 0.3, 10.1]} scale={0.9} />
      <Plant position={[-9.9, 0.3, 10.1]} scale={0.75} />
      <Armchair position={[-8.2, 0, 9.3]} rotation={[0, Math.PI / 2, 0]} fabric={m.sand} />
      <Armchair position={[4.6, 0, 9.3]} rotation={[0, -Math.PI / 2, 0]} fabric={m.sand} />
    </group>
  )
}

// Framed abstract artworks (replaceable with real art textures)
function Art() {
  const mats = useMemo(() => {
    const mk = (a, b, c) => {
      const cv = document.createElement('canvas')
      cv.width = 256
      cv.height = 320
      const g = cv.getContext('2d')
      const grd = g.createLinearGradient(0, 0, 256, 320)
      grd.addColorStop(0, a)
      grd.addColorStop(1, b)
      g.fillStyle = grd
      g.fillRect(0, 0, 256, 320)
      g.fillStyle = c
      g.beginPath()
      g.arc(150, 130, 70, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = 'rgba(255,255,255,.5)'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(20, 250)
      g.bezierCurveTo(90, 200, 160, 300, 236, 230)
      g.stroke()
      const t = new THREE.CanvasTexture(cv)
      t.colorSpace = THREE.SRGBColorSpace
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })
    }
    return [mk('#d9c3a5', '#8f6f52', '#f3e4c8'), mk('#c9d3dc', '#5d728a', '#e8d2a8'), mk('#e7dccb', '#b48a62', '#2f3d52')]
  }, [])
  const m = interiorMaterials()
  const spots = [
    [[-9.2, 1.7, -1.4], mats[0], [1.3, 1.6]],
    [[-1.0, 1.7, -1.4], mats[1], [1.6, 1.1]],
    [[3.0, 1.7, -1.4], mats[2], [1.6, 1.1]],
    [[-8.5, 1.9, -7.83], mats[1], [1.0, 1.2]],
  ]
  return spots.map(([p, mat, [w, h]], i) => (
    <group key={i} position={p}>
      <Box s={[w + 0.08, h + 0.08, 0.04]} m={m.oak} />
      <mesh position={[0, 0, 0.022]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  ))
}

function Ceiling() {
  const m = interiorMaterials()
  const ref = useRef()
  const lights = useMemo(() => {
    const out = []
    for (let x = -10.5; x <= 10.6; x += 3) for (const z of [2, 6]) out.push([x, z])
    for (const x of [-8.5, 1, 6, 10.2]) out.push([x, -4.5])
    return out
  }, [])
  useFrame(() => {
    if (ref.current) ref.current.visible = modes(story.s).interior > 0.01
  })
  return (
    <group ref={ref} visible={false}>
      <Merged>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.ceiling}>
        <planeGeometry args={[24.2, 16.2]} />
      </mesh>
      <mesh position={[-3, H, 9.3]} rotation={[Math.PI / 2, 0, 0]} material={m.ceiling}>
        <planeGeometry args={[18, 2.6]} />
      </mesh>
      {lights.map(([x, z], i) => (
        <Cyl key={i} rt={0.07} h={0.02} p={[x, H - 0.012, z]} m={m.downlight} seg={16} />
      ))}
      <Box s={[11.6, 0.02, 0.05]} p={[-6, H - 0.02, 7.7]} m={m.lightStrip} cast={false} />
      </Merged>
    </group>
  )
}

function Hotspots() {
  const group = useRef()
  const activeRoom = useStore((st) => st.activeRoom)
  const setActiveRoom = useStore((st) => st.setActiveRoom)
  const els = useRef([])
  useFrame(() => {
    const on = modes(story.s).hotspots
    if (group.current) group.current.visible = on
    els.current.forEach((el) => {
      if (!el) return
      el.style.opacity = on ? 1 : 0
      el.style.pointerEvents = on ? 'auto' : 'none'
    })
  })
  const main = ROOMS.filter((r) => ['living', 'dining', 'kitchen', 'master', 'bed2', 'bed3', 'bath1', 'balcony'].includes(r.id))
  return (
    <group ref={group} visible={false}>
      {main.map((r, i) => {
        const cx = (r.x[0] + r.x[1]) / 2
        const cz = (r.z[0] + r.z[1]) / 2
        const active = activeRoom === r.id
        return (
          <Html key={r.id} position={[cx, 2.2, cz]} portal={sceneLayer} center zIndexRange={[20, 0]} ref={(el) => (els.current[i] = el)} style={{ opacity: 0, transition: 'opacity .4s' }}>
            <button
              onClick={() => setActiveRoom(active ? null : r.id)}
              className="group relative flex items-center gap-2 whitespace-nowrap"
              aria-label={`${r.name}, ${r.dims}`}
            >
              <span className="relative flex h-4 w-4 items-center justify-center">
                <span className="hotspot-ring absolute inset-0 rounded-full border border-gold" />
                <span className="h-2.5 w-2.5 rounded-full bg-gold shadow-[0_0_12px_#d8b878]" />
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[10px] font-medium tracking-[0.18em] uppercase transition-all duration-300 ${active ? '' : 'hidden sm:inline'} ${
                  active ? 'bg-gold text-navy-900' : 'bg-navy-900/80 text-ivory group-hover:bg-navy-800'
                }`}
              >
                {r.name}
                {active && <span className="ml-2 font-semibold">{r.dims}</span>}
              </span>
            </button>
          </Html>
        )
      })}
    </group>
  )
}

function RoomHighlight() {
  const m = interiorMaterials()
  const activeRoom = useStore((st) => st.activeRoom)
  const room = ROOMS.find((r) => r.id === activeRoom)
  const ref = useRef()
  useFrame(({ clock }) => {
    m.highlight.opacity = 0.34 + Math.sin(clock.elapsedTime * 2.5) * 0.1
    if (ref.current) ref.current.visible = !!room && modes(story.s).plan > 0.3
  })
  if (!room) return null
  const w = room.x[1] - room.x[0]
  const d = room.z[1] - room.z[0]
  const cx = (room.x[0] + room.x[1]) / 2
  const cz = (room.z[0] + room.z[1]) / 2
  return (
    <group ref={ref}>
      <mesh position={[cx, 0.05, cz]} rotation={[-Math.PI / 2, 0, 0]} material={m.highlight}>
        <planeGeometry args={[w - 0.1, d - 0.1]} />
      </mesh>
      {[
        [[w, 0.03, 0.04], [cx, 0.06, room.z[0] + 0.05]],
        [[w, 0.03, 0.04], [cx, 0.06, room.z[1] - 0.05]],
        [[0.04, 0.03, d], [room.x[0] + 0.05, 0.06, cz]],
        [[0.04, 0.03, d], [room.x[1] - 0.05, 0.06, cz]],
      ].map(([s, p], i) => (
        <mesh key={i} position={p} material={m.highlightLine}>
          <boxGeometry args={s} />
        </mesh>
      ))}
    </group>
  )
}

function InteriorLights() {
  const refs = useRef([])
  const pts = [
    [-7, 1.9, 4, '#ffd7a8'],
    [3, 1.9, 4, '#ffdcb0'],
    [9, 1.9, 4, '#ffe2bd'],
    [-8.5, 1.9, -4.6, '#ffd2a0'],
    [4, 1.9, -4.6, '#ffd8aa'],
  ]
  useFrame(() => {
    const k = modes(story.s).interior
    refs.current.forEach((l) => l && (l.intensity = 2.6 * k))
  })
  return pts.map(([x, y, z, c], i) => (
    <pointLight key={i} ref={(el) => (refs.current[i] = el)} position={[x, y, z]} color={c} intensity={0} distance={9} decay={2} />
  ))
}

function GLTFApartment({ url }) {
  const { scene } = useGLTF(url)
  return <primitive object={scene} />
}

export default function Apartment({ yRef }) {
  const group = useRef()
  useFrame(() => {
    const md = modes(story.s)
    if (!group.current) return
    group.current.visible = md.apartment
    group.current.position.y = yRef.current
  })
  return (
    <group ref={group} visible={false}>
      {ASSETS.apartment ? (
        <GLTFApartment url={ASSETS.apartment} />
      ) : (
        <>
          <Merged>
          <Floors />
          <Walls />
          <CurtainWall />
          <Balcony />
          <MediaWall />
          <CurvedSofa position={[-9.3, 0, 4.2]} />
          <RoundCoffeeTable position={[-9.0, 0, 4.2]} />
          <Armchair position={[-10.9, 0, 7.1]} rotation={[0, Math.PI * 0.82, 0]} />
          <Armchair position={[-1.6, 0, 6.6]} rotation={[0, -Math.PI * 0.75, 0]} fabric={interiorMaterials().sand} />
          <FloorLamp position={[-0.8, 0, 7.4]} />
          <Plant position={[-11.4, 0, 0.7]} tall />
          <Plant position={[-0.6, 0, 0.6]} tall scale={0.85} />
          <DiningSet position={[3.0, 0, 4.0]} />
          <Kitchen />
          <Bed position={[-8.5, 0, -6.62]} />
          <RB s={[1.5, 0.45, 0.45]} p={[-8.5, 0.23, -5.05]} m={interiorMaterials().taupe} rad={0.06} />
          <RB s={[0.62, 2.6, 3.8]} p={[-11.55, 1.3, -3.6]} m={interiorMaterials().oak} rad={0.01} />
          {[-5.0, -4.05, -3.1, -2.15].map((z) => (
            <Box key={z} s={[0.01, 2.4, 0.008]} p={[-11.23, 1.3, z]} m={interiorMaterials().groove} cast={false} />
          ))}
          <Bed position={[1.0, 0, -6.72]} width={1.7} length={2.0} />
          <Bath variant="master" />
          <Bath variant="guest" />
          <Study />
          {/* foyer: private lift + console */}
          <RB s={[2.4, 3.3, 2.5]} p={[10.8, 1.65, -6.75]} m={interiorMaterials().walnut} rad={0.01} />
          <Box s={[1.2, 2.3, 0.03]} p={[10.6, 1.15, -5.49]} m={interiorMaterials().brass} />
          <RB s={[0.4, 0.8, 1.6]} p={[8.85, 0.4, -3.4]} m={interiorMaterials().marble} rad={0.02} />
          <Plant position={[11.4, 0, -2.2]} scale={0.8} />
          <Art />
          </Merged>
          <Ceiling />
        </>
      )}
      <RoomHighlight />
      <Hotspots />
      <InteriorLights />
    </group>
  )
}
