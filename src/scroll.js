import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { story, useStore } from './store'

gsap.registerPlugin(ScrollTrigger)
// after a slow frame (the 3D scene waking up) let scroll animations catch up instead of trailing behind
gsap.ticker.lagSmoothing(500, 400)

export const SECTION_IDS = ['hero', 'floors', 'plan', 'walkthrough', 'amenities', 'residences', 'contact']

// Scroll distance over which the hero hands over to the Floors view
export const heroExit = () => window.innerHeight * 0.6

// Story position at the top of each section → used to scroll to exact camera states
export function scrollToSection(id, offset = 0.02) {
  const el = document.getElementById(id)
  if (!el) return
  // story sections land exactly on their camera state; inner blocks (about, location) clear the nav
  const inner = !SECTION_IDS.includes(id)
  const y = el.getBoundingClientRect().top + window.scrollY + (inner ? -96 : el.offsetHeight * offset)
  window.scrollTo({ top: y, behavior: 'smooth' })
}

// Builds a scrubbed GSAP timeline that maps page scroll → story.s.
// Each section contributes a segment proportional to its height, so the camera
// always sits at exactly s = i when section i reaches the top of the viewport.
export function createStory() {
  let tl
  const proxy = { s: 0 }
  const build = () => {
    tl?.scrollTrigger?.kill()
    tl?.kill()
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean)
    tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: document.body,
        start: 0,
        end: () => document.documentElement.scrollHeight - window.innerHeight,
        scrub: 1.1,
        onUpdate: () => {
          // which section is in view (for nav highlighting)
          const mid = window.scrollY + window.innerHeight * 0.45
          let idx = 0
          els.forEach((el, i) => { if (el.offsetTop <= mid) idx = i })
          if (useStore.getState().section !== idx) useStore.getState().setSection(idx)
        },
      },
    })
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    els.forEach((el, i) => {
      const start = el.offsetTop
      const next = i < els.length - 1 ? els[i + 1].offsetTop : maxScroll
      const end = Math.min(next, maxScroll)
      if (end <= start) return
      tl.fromTo(proxy, { s: i }, { s: i + Math.min(1, (end - start) / el.offsetHeight), duration: end - start, immediateRender: false }, start)
    })
    tl.eventCallback('onUpdate', () => (story.s = proxy.s))
  }
  build()
  let t
  let w = window.innerWidth
  let h = window.innerHeight
  const onResize = () => {
    // phones: the address bar sliding in or out must not rebuild the timeline mid-scroll
    const dh = Math.abs(window.innerHeight - h)
    if (ScrollTrigger.isTouch === 1 && window.innerWidth === w && dh > 0 && dh < h * 0.25) return
    w = window.innerWidth
    h = window.innerHeight
    clearTimeout(t)
    t = setTimeout(() => { build(); ScrollTrigger.refresh() }, 200)
  }
  window.addEventListener('resize', onResize)
  return () => {
    window.removeEventListener('resize', onResize)
    tl?.scrollTrigger?.kill()
    tl?.kill()
  }
}
