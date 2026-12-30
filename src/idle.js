import { useStore } from './store'

// Lets heavy preparation run in short steps without ever interrupting a scroll.
let lastScroll = 0
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { lastScroll = performance.now() }, { passive: true })

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

// Resolves after `ms`, once the page has been still for a moment. While the building stage hides the
// 3D scene there is time to wait; once the scene is due on screen, carry on so that it appears soon.
export async function whenStill(ms = 20, stopped = () => false) {
  await pause(ms)
  while (!stopped() && useStore.getState().covered && performance.now() - lastScroll < 300) await pause(100)
}
