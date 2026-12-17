import { lazy, Suspense, useEffect, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Nav from './components/Nav'
import CtaDock from './components/CtaDock'
import StaticBackdrop from './components/StaticBackdrop'
import Hero from './sections/Hero'
import Floors from './sections/Floors'
import FloorPlan from './sections/FloorPlan'
import Walkthrough from './sections/Walkthrough'
import Amenities from './sections/Amenities'
import Configurations from './sections/Configurations'
import Contact from './sections/Contact'
import Footer from './sections/Footer'
import { createStory } from './scroll'
import { story, useStore } from './store'

const Experience = lazy(() => import('./three/Experience'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

export default function App() {
  const [webgl] = useState(hasWebGL)
  const setLowPower = useStore((s) => s.setLowPower)

  useEffect(() => {
    const small = window.matchMedia('(max-width: 820px)').matches
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4
    setLowPower(small || weak || /[?&]lite/.test(location.search))
  }, [setLowPower])

  // Scroll → story timeline, reveal & parallax animations
  useEffect(() => {
    const kill = createStory()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctx = gsap.context(() => {
      ScrollTrigger.batch('.reveal', {
        start: 'top 88%',
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: reduce ? 0 : 1.1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
        onLeaveBack: (els) => gsap.to(els, { opacity: 0, y: 40, duration: reduce ? 0 : 0.5, overwrite: true }),
      })
      if (!reduce) {
        // cinematic heading reveals: each line rises out of its mask
        gsap.utils.toArray('[data-lines]').forEach((h) => {
          gsap.fromTo(h.querySelectorAll('.line-mask > span'), { yPercent: 112 }, {
            yPercent: 0, duration: 1.5, ease: 'expo.out', stagger: 0.1,
            scrollTrigger: { trigger: h, start: 'top 86%', toggleActions: 'play none none reverse' },
          })
        })
        ScrollTrigger.batch('[data-fade]', {
          start: 'top 90%',
          onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.08, overwrite: true }),
        })
        // photo cards unveil with a clip-path wipe (GPU-friendly, runs once per card)
        gsap.set('[data-clip]', { clipPath: 'inset(18% 0% 0% 0% round 22px)', opacity: 0 })
        ScrollTrigger.batch('[data-clip]', {
          start: 'top 92%',
          onEnter: (els) => gsap.to(els, { clipPath: 'inset(0% 0% 0% 0% round 22px)', opacity: 1, duration: 1.4, ease: 'expo.out', stagger: 0.12, overwrite: true, onComplete() { els.forEach((e) => (e.style.clipPath = '')) } }),
        })
      }
      if (!reduce)
        gsap.utils.toArray('[data-speed]').forEach((el) => {
          gsap.fromTo(el, { yPercent: -parseFloat(el.dataset.speed) * 50 }, {
            yPercent: parseFloat(el.dataset.speed) * 50,
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
          })
        })
    })
    const onMove = (e) => {
      story.mouse.x = (e.clientX / window.innerWidth) * 2 - 1
      story.mouse.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove)
    // fonts & layout settle → recompute trigger positions
    const t = setTimeout(() => window.dispatchEvent(new Event('resize')), 600)
    return () => {
      kill()
      ctx.revert()
      clearTimeout(t)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <>
      <div id="scene-layer" className="fixed inset-0 z-0">
        {webgl ? (
          <Suspense fallback={<StaticBackdrop />}>
            <Experience />
          </Suspense>
        ) : (
          <StaticBackdrop />
        )}
      </div>
      <Nav />
      <CtaDock />
      <main className="pointer-events-none relative z-10">
        <Hero />
        <Floors />
        <FloorPlan />
        <Walkthrough />
        <Amenities />
        <Configurations />
        <Contact />
        <Footer />
      </main>
      {!webgl && (
        <div className="fixed right-4 bottom-4 z-50 rounded-full bg-navy-800/90 px-4 py-2 text-[11px] text-ivory/70">
          3D view unavailable on this device — showing the lightweight version.
        </div>
      )}
    </>
  )
}
