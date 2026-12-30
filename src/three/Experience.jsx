import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import World from './World'
import Tower from './Tower'
import Apartment from './Apartment'
import WarmUp from './WarmUp'
import { interiorMaterials } from './materials'
import { story, useStore } from '../store'
import { whenStill } from '../idle'
import { floorBaseY, levelToIndex } from '../data'
import { keyframes, sampleCamera, modes, lerp } from './storyMath'

function CameraRig({ yRef }) {
  const { camera, size } = useThree()
  const level = useStore((st) => st.level)
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), look: new THREE.Vector3(), first: true }), [])
  // after resting behind the building sequence, resume at the current shot instead of gliding from the old one
  const covered = useStore((st) => st.covered)
  useEffect(() => {
    if (covered) return
    tmp.first = true
    yRef.current = floorBaseY(levelToIndex(useStore.getState().level))
  }, [covered, tmp, yRef])
  useFrame(({ clock }, dt) => {
    const d = Math.min(dt, 0.05)
    // glide between floors when a new one is selected
    const targetY = floorBaseY(levelToIndex(level))
    yRef.current = window.__snap ? targetY : THREE.MathUtils.damp(yRef.current, targetY, 3.2, d)
    const frames = keyframes(yRef.current, size.width / size.height)
    const fov = sampleCamera(frames, story.s, tmp.pos, tmp.tgt)
    const md = modes(story.s)
    // slow cinematic drift in the hero + gentle pointer parallax outside the residence
    const t = clock.elapsedTime
    const outside = 1 - md.interior
    tmp.pos.x += Math.sin(t * 0.08) * 10 * md.hero + story.mouse.x * 2.2 * outside * (1 - md.plan)
    tmp.pos.y += Math.sin(t * 0.11) * 3 * md.hero - story.mouse.y * 1.4 * outside * (1 - md.plan)
    tmp.pos.z += Math.cos(t * 0.08) * 6 * md.hero
    // tiny head-bob style sway while walking through
    tmp.tgt.x += Math.sin(t * 0.6) * 0.04 * md.interior + story.mouse.x * 0.6 * md.interior
    tmp.tgt.y += Math.sin(t * 0.9) * 0.02 * md.interior - story.mouse.y * 0.3 * md.interior
    if (tmp.first) {
      camera.position.copy(tmp.pos)
      tmp.look.copy(tmp.tgt)
      tmp.first = false
    } else {
      const k = window.__snap ? 1 : 1 - Math.exp(-d * 9)
      camera.position.lerp(tmp.pos, k)
      tmp.look.lerp(tmp.tgt, k)
    }
    camera.lookAt(tmp.look)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = window.__snap ? fov : lerp(camera.fov, fov, 1 - Math.exp(-d * 6))
      camera.updateProjectionMatrix()
    }
  })
  return null
}

function Lights({ yRef }) {
  const studio = useRef()
  const target = useMemo(() => new THREE.Object3D(), [])
  const dusk = useRef()
  const lowPower = useStore((st) => st.lowPower)
  const quality = useStore((st) => st.quality)
  useFrame(() => {
    const md = modes(story.s)
    const y = yRef.current
    if (studio.current) {
      studio.current.position.set(10, y + 26, 16)
      target.position.set(0, y, 0)
      target.updateMatrixWorld()
      studio.current.intensity = 0.35 + md.plan * 2.6
    }
    if (dusk.current) dusk.current.intensity = 1.75 * (1 - md.plan * 0.6)
  })
  return (
    <>
      {/* dusk: cool sky fill, warm afterglow rim from the west, soft front fill */}
      <hemisphereLight args={['#b3a8c6', '#2e2a30', 0.95]} />
      <ambientLight intensity={0.12} color="#c9d6f0" />
      {/* low sunset sun: long, soft shadows from the palms across the grounds and promenade */}
      <directionalLight
        ref={dusk}
        position={[-400, 105, -115]}
        color="#ffb27a"
        intensity={1.3}
        castShadow={!lowPower && quality >= 2}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.06}
        shadow-radius={6}
        shadow-camera-left={-170}
        shadow-camera-right={170}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-camera-near={200}
        shadow-camera-far={700}
      />
      <directionalLight position={[160, 90, 320]} color="#a9b9e8" intensity={0.45} />
      <primitive object={target} />
      <directionalLight
        ref={studio}
        target={target}
        color="#fff6ea"
        castShadow={!lowPower}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-near={1}
        shadow-camera-far={70}
      />
    </>
  )
}

function Reflections() {
  // Local, download-free dusk environment for glass, water and metal reflections
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#1a2a52']} />
      <Lightformer form="rect" intensity={1.4} color="#7f95d6" position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
      <Lightformer form="rect" intensity={2.2} color="#f2a98f" position={[-14, 1.2, -4]} rotation-y={Math.PI / 3} scale={[26, 2.2, 1]} />
      <Lightformer form="rect" intensity={1.2} color="#c7a3c4" position={[0, 1, -14]} scale={[40, 3, 1]} />
      <Lightformer form="rect" intensity={0.8} color="#9fb3e8" position={[14, 3, 4]} rotation-y={-Math.PI / 2} scale={[20, 6, 1]} />
      <Lightformer form="ring" intensity={1.6} color="#ffe2b8" position={[8, 2, 10]} scale={3} />
    </Environment>
  )
}

// Frame-rate watchdog: steps resolution and effects down on slower GPUs (laptop integrated
// graphics) and back up when there is headroom, so scrolling stays smooth.
const DPR = [0.8, 1.1, 1.75]
function Quality() {
  const quality = useStore((st) => st.quality)
  const setDpr = useThree((st) => st.setDpr)
  useEffect(() => { setDpr(Math.min(window.devicePixelRatio || 1, DPR[quality])) }, [quality, setDpr])
  if (/[?&]hq/.test(location.search)) return null // full quality for screenshots
  return (
    <PerformanceMonitor
      bounds={() => [40, 58]}
      flipflops={4}
      onDecline={() => { const q = useStore.getState().quality; if (q > 0) useStore.getState().setQuality(q - 1) }}
      onIncline={() => { const q = useStore.getState().quality; if (q < 2) useStore.getState().setQuality(q + 1) }}
    />
  )
}

export default function Experience() {
  const lowPower = useStore((st) => st.lowPower)
  const quality = useStore((st) => st.quality)
  const effects = !lowPower && quality >= 1
  const frozen = useStore((st) => st.frozen) // stills rendering only
  const covered = useStore((st) => st.covered)
  const [warm, setWarm] = useState(false)
  // the scene is built one part at a time, between scrolls
  const [built, setBuilt] = useState(0)
  useEffect(() => {
    let stop = false
    whenStill(150, () => stop).then(() => { 
      if (stop) return
      if (built === 2) interiorMaterials() // draws the wood, marble and fabric textures
      setBuilt((n) => Math.min(n + 1, 5))
    })
    return () => { stop = true }
  }, [built])
  const yRef = useRef(floorBaseY(levelToIndex(useStore.getState().level)))
  return (
    <Canvas
      shadows={!lowPower}
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      frameloop={frozen || covered || !warm ? 'never' : 'always'}
      gl={{ antialias: !lowPower ? false : true, powerPreference: 'high-performance', toneMappingExposure: 1.05 }}
      camera={{ fov: 40, near: 0.3, far: 12000, position: [36, 12, 214] }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault())
        gl.localClippingEnabled = true // the GLB tower is split per storey with clipping planes
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.debug.checkShaderErrors = import.meta.env.DEV // the check makes the page wait for the graphics driver
      }}
      eventSource={document.getElementById('root')}
      eventPrefix="client"
    >
      <Quality />
      <CameraRig yRef={yRef} />
      <Lights yRef={yRef} />
      <Suspense fallback={null}>
        <Reflections />
        {built >= 1 && <World />}
        {built >= 2 && <Tower yRef={yRef} />}
        {built >= 4 && <Apartment yRef={yRef} />}
        {built >= 5 && !warm && <WarmUp onDone={setWarm} offscreen={effects} />}
      </Suspense>
      {effects && (
        <EffectComposer multisampling={quality === 2 ? 4 : 0} disableNormalPass>
          <Bloom mipmapBlur intensity={0.7} luminanceThreshold={1.0} luminanceSmoothing={0.25} radius={0.65} />
          <Vignette eskil={false} offset={0.3} darkness={0.45} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
