import { Children, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { whenStill } from '../idle'

const ATTRS = { position: 3, normal: 3, uv: 2 }

// position/normal/uv only, always indexed, moved into the parent's space
function normalized(mesh, toParent) {
  const src = mesh.geometry
  const g = new THREE.BufferGeometry()
  const count = src.attributes.position.count
  for (const [name, size] of Object.entries(ATTRS)) {
    g.setAttribute(name, src.attributes[name]?.clone() ?? new THREE.BufferAttribute(new Float32Array(count * size), size))
  }
  g.setIndex(src.index ? Array.from(src.index.array) : Array.from({ length: count }, (_, i) => i))
  return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toParent, mesh.matrixWorld))
}

let pending = 0
export const mergesPending = () => pending > 0

// Static furniture is written as hundreds of small meshes. This joins the ones that share a material,
// so a frame needs a few dozen draw calls instead of several hundred. Children must never move.
// They are built one at a time, between scrolls, because building them all at once freezes the page.
export default function Merged({ children }) {
  const items = Children.toArray(children)
  const source = useRef()
  const groups = useRef(new Map())
  const [step, setStep] = useState(0)
  const [parts, setParts] = useState(null)

  useLayoutEffect(() => {
    if (parts) return
    pending++
    return () => { pending-- }
  }, [parts])

  useLayoutEffect(() => {
    if (parts) return
    groups.current.delete(step)
    const found = new Map()
    source.current.updateWorldMatrix(true, true)
    const toParent = source.current.matrixWorld.clone().invert()
    source.current.traverse((o) => {
      if (!o.isMesh) return
      const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`
      if (!found.has(key)) found.set(key, { key, material: o.material, cast: o.castShadow, receive: o.receiveShadow, geos: [] })
      found.get(key).geos.push(normalized(o, toParent))
    })
    groups.current.set(step, found)
    let stop = false
    whenStill(10, () => stop).then(() => {
      if (stop) return
      if (step < items.length - 1) return setStep(step + 1)
      const joined = new Map()
      groups.current.forEach((found) => found.forEach(({ geos, ...p }) => {
        if (!joined.has(p.key)) joined.set(p.key, { ...p, geos: [] })
        joined.get(p.key).geos.push(...geos)
      }))
      groups.current.clear()
      setParts([...joined.values()].map(({ geos, ...p }) => ({ ...p, geometry: mergeGeometries(geos) })))
    })
    return () => { stop = true }
  }, [step])

  if (!parts) return <group ref={source}>{items[step]}</group>
  return parts.map((p) => (
    <mesh key={p.key} geometry={p.geometry} material={p.material} castShadow={p.cast} receiveShadow={p.receive} />
  ))
}
