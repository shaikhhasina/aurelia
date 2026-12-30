import { create } from 'zustand'

// Mutable, per-frame values (not React state, so the 3D loop never re-renders React).
//  s      : story position. Integer = top of section N, fraction = progress through it.
//  mouse  : normalised pointer for subtle parallax
export const story = { s: 0, mouse: { x: 0, y: 0 } }

export const useStore = create((set) => ({
  level: 7,
  setLevel: (level) => set({ level }),
  activeRoom: null,
  setActiveRoom: (activeRoom) => set({ activeRoom }),
  section: 0,
  setSection: (section) => set({ section }),
  prefConfig: null,
  lowPower: false,
  setLowPower: (lowPower) => set({ lowPower }),
  // 0 = lowest … 2 = full; stepped by the frame-rate monitor in Experience.jsx
  frozen: false,
  // true while the hero and the building sequence hide the 3D scene, which then stops rendering
  covered: true,
  setCovered: (covered) => set({ covered }),
  quality: 2,
  setQuality: (quality) => set({ quality }),
}))
if (typeof window !== 'undefined') { window.__story = story; window.__aurelia = useStore } // handy for debugging

// DOM layer (fixed, behind the content) that drei <Html> labels are portalled into
export const sceneLayer = { get current() { return document.getElementById('scene-layer') } }
