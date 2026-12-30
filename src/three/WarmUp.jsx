import { useEffect } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { ASSETS } from '../config/assets'
import { story } from '../store'
import { whenStill } from '../idle'
import { mergesPending } from './Merged'

const VIEWS = [2.3, 3.07, 3.3, 4.1] // story positions to prepare: dollhouse, surroundings, interior, exterior
const LAYER = 31 // used to draw a few objects at a time
const BUDGET = 10 // ms of work per step

const drawable = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite
const materials = (o) => [].concat(o.material || [])

// Prepares the 3D scene while the building stage hides it. Doing this on the first visible frame
// froze scrolling for seconds; here shaders, textures and geometry are loaded in short steps.
export default function WarmUp({ onDone, offscreen }) {
  if (ASSETS.towerStack) useGLTF(ASSETS.towerStack, false, true) // wait for the tower model
  const get = useThree((st) => st.get)
  useEffect(() => {
    let stop = false
    const breathe = (ms) => whenStill(ms, () => stop)
    // same output settings as the real render: post-processing draws into a texture first
    const target = offscreen ? new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }) : null
    // put the scene into a view, use it synchronously, then restore the scroll position
    const inView = (s, use) => {
      const st = get()
      const now = story.s
      story.s = s
      st.internal.subscribers.forEach((sub) => { if (!sub.priority) sub.ref.current(st, 0.016) })
      st.gl.setRenderTarget(target)
      try { return use(st) } finally {
        if (!target) st.gl.clear() // never show a half-drawn scene
        st.gl.setRenderTarget(null)
        story.s = now
      }
    }
    const list = (s) => inView(s, ({ scene }) => {
      const out = []
      scene.traverseVisible((o) => { if (drawable(o)) out.push(o) })
      return out
    })
    // Lights join the group's layer: their number is part of each shader
    const draw = ({ gl, scene, camera }, group) => {
      const culled = group.map((o) => o.frustumCulled)
      const mask = camera.layers.mask
      group.forEach((o) => { o.layers.enable(LAYER); o.frustumCulled = false })
      camera.layers.set(LAYER)
      gl.render(scene, camera)
      camera.layers.mask = mask
      group.forEach((o, i) => { o.layers.disable(LAYER); o.frustumCulled = culled[i] })
    }

    const run = async () => {
      try {
        do await breathe(200); while (!stop && mergesPending())
        get().scene.traverse((o) => { if (o.isLight) o.layers.enable(LAYER) })
        const compiled = new Set()
        const drawn = new Set()
        for (const s of VIEWS) {
          const items = list(s)
          // 1. shaders, compiled by the browser in the background
          const key = (o) => materials(o).map((m) => m.uuid + m.transparent).join() + !!o.isInstancedMesh
          const todo = items.filter((o) => !compiled.has(key(o)) && compiled.add(key(o)))
          const waiting = []
          while (todo.length && !stop) {
            inView(s, ({ gl, scene, camera }) => {
              const t = performance.now()
              do waiting.push(gl.compileAsync(todo.shift(), camera, scene)); while (todo.length && performance.now() - t < BUDGET)
            })
            await breathe()
          }
          await Promise.all(waiting)
          // 2. textures
          const textures = new Set(items.flatMap((o) => materials(o).flatMap((m) => Object.values(m).filter((v) => v?.isTexture && v.image && !v.isRenderTargetTexture))))
          for (const t of textures) {
            if (stop) return
            if (drawn.has(t)) continue
            drawn.add(t)
            get().gl.initTexture(t)
            await breathe(8)
          }
          // 3. geometry
          const fresh = items.filter((o) => {
            const k = o.geometry?.uuid + key(o)
            return !drawn.has(k) && drawn.add(k)
          })
          while (fresh.length && !stop) {
            inView(s, (st) => {
              const t = performance.now()
              do draw(st, fresh.splice(0, 4)); while (fresh.length && performance.now() - t < BUDGET)
            })
            await breathe()
          }
        }
      } catch (err) {
        console.warn('3D warm-up skipped:', err)
      }
      target?.dispose()
      if (!stop) onDone(true)
    }
    run()
    return () => {
      stop = true
    }
  }, [get, offscreen, onDone])
  return null
}
