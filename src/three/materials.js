import * as THREE from 'three'
import { marbleTexture, oakTexture, walnutTexture, rugTexture, fabricTexture } from './textures'

// Shared interior materials (created once). Swap maps here for photographic PBR textures.
let M = null
export function interiorMaterials() {
  if (M) return M
  const std = (o) => new THREE.MeshStandardMaterial(o)
  const marble = marbleTexture()
  const marbleFloor = marble.clone()
  marbleFloor.repeat.set(3, 3)
  marbleFloor.needsUpdate = true
  const oak = oakTexture()
  const oakFurniture = oak.clone()
  oakFurniture.repeat.set(1, 1)
  oakFurniture.needsUpdate = true
  const fabric = fabricTexture()

  M = {
    marbleFloor: std({ map: marbleFloor, roughness: 0.18, metalness: 0.02, envMapIntensity: 0.8 }),
    marble: std({ map: marble, roughness: 0.15, metalness: 0.02 }),
    marbleDark: std({ map: marble, color: '#b9b2a7', roughness: 0.2 }),
    oakFloor: std({ map: oak, roughness: 0.55, color: '#f1e2cc' }),
    oak: std({ map: oakFurniture, roughness: 0.6, color: '#e9d2b1' }),
    deck: std({ map: oak, roughness: 0.8, color: '#a88b6b' }),
    walnut: std({ map: walnutTexture(), roughness: 0.5 }),
    wall: std({ color: '#f4f1ec', roughness: 0.92 }),
    wallCap: std({ color: '#ffffff', roughness: 1 }),
    base: std({ color: '#f3efe8', roughness: 0.85 }),
    ceiling: std({ color: '#d9d3c8', roughness: 1, side: THREE.DoubleSide }),
    glass: std({ color: '#cfe0f0', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 2 }),
    showerGlass: std({ color: '#e6f0f5', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
    mullion: std({ color: '#2e2a25', roughness: 0.4, metalness: 0.7 }),
    boucle: std({ map: fabric, color: '#f3ede3', roughness: 0.95 }),
    linen: std({ map: fabric, color: '#e0d2bd', roughness: 0.95 }),
    taupe: std({ map: fabric, color: '#b9a589', roughness: 0.95 }),
    sand: std({ map: fabric, color: '#d6c2a3', roughness: 0.95 }),
    white: std({ color: '#fbfaf7', roughness: 0.35 }),
    porcelain: std({ color: '#ffffff', roughness: 0.12, metalness: 0.05 }),
    brass: std({ color: '#c9a462', roughness: 0.28, metalness: 1 }),
    black: std({ color: '#151517', roughness: 0.35, metalness: 0.3 }),
    screen: std({ color: '#0b1018', roughness: 0.15, metalness: 0.5, emissive: '#1b2a44', emissiveIntensity: 0.4 }),
    mirror: std({ color: '#dfe6ee', roughness: 0.02, metalness: 1 }),
    cabinet: std({ color: '#efe6d8', roughness: 0.6 }),
    groove: std({ color: '#b8ab98', roughness: 0.8 }),
    rug: std({ map: rugTexture(), roughness: 1 }),
    leaf: std({ color: '#4e6f45', roughness: 0.75, flatShading: true }),
    leafDark: std({ color: '#3a5636', roughness: 0.8, flatShading: true }),
    pot: std({ color: '#d9cfc0', roughness: 0.9 }),
    potDark: std({ color: '#4a443d', roughness: 0.8 }),
    lampShade: std({ color: '#fff3dd', emissive: '#ffd49a', emissiveIntensity: 1.4, roughness: 1, side: THREE.DoubleSide }),
    lightStrip: std({ color: '#ffe8c4', emissive: '#ffd9a0', emissiveIntensity: 3, toneMapped: false }),
    downlight: std({ color: '#fff6e6', emissive: '#fff0d6', emissiveIntensity: 2.2, toneMapped: false }),
    books: ['#7d5a44', '#c7b9a2', '#33475b', '#9c8a6a', '#e5dccb', '#5a6b5a'].map((c) => std({ color: c, roughness: 0.8 })),
    highlight: new THREE.MeshBasicMaterial({ color: '#d8b878', transparent: true, opacity: 0.28, depthWrite: false }),
    highlightLine: new THREE.MeshBasicMaterial({ color: '#ecd7a6', toneMapped: false }),
  }
  return M
}
