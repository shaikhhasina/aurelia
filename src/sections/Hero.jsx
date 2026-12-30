import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { heroExit, scrollToSection } from '../scroll'

export default function Hero() {
  const root = useRef()
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let onMove
    const ctx = gsap.context(() => {
      if (!reduce) {
        const tl = gsap.timeline({ delay: 0.25, defaults: { ease: 'expo.out' } })
        tl.from('[data-hero-line] > span', { yPercent: 110, duration: 1.6, stagger: 0.14 })
          .from('[data-hero-fade]', { opacity: 0, y: 22, duration: 1.2, stagger: 0.1 }, '-=1.1')
      }
      // copy drifts up and fades as the camera starts to move
      gsap.to('[data-hero-wrap]', {
        opacity: 0, y: -60, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: '40% top', scrub: true },
      })
      gsap.to('[data-hero-cue]', { opacity: 0, ease: 'none', scrollTrigger: { start: 0, end: () => heroExit() * 0.35, scrub: true, invalidateOnRefresh: true } })
      // depth: the scene and the copy drift a few pixels in opposite directions with the pointer
      const plate = document.querySelector('[data-hero-plate]')
      if (reduce || !plate) return
      gsap.from(plate, { scale: 1.05, transformOrigin: '78% 80%', duration: 3.2, ease: 'power2.out' })
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
      const drift = (el, prop) => gsap.quickTo(el, prop, { duration: 1.6, ease: 'power3.out' })
      const px = drift(plate, 'x'), py = drift(plate, 'y'), cx = drift('[data-hero-copy]', 'x'), cy = drift('[data-hero-copy]', 'y')
      onMove = (e) => {
        if (window.scrollY > heroExit()) return
        const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5
        px(x * -22); py(y * -10); cx(x * 9); cy(y * 5)
      }
      window.addEventListener('pointermove', onMove, { passive: true })
    }, root)
    return () => {
      window.removeEventListener('pointermove', onMove)
      ctx.revert()
    }
  }, [])

  return (
    <section id="hero" ref={root} className="relative flex h-[100svh] min-h-[560px] flex-col landscape:min-h-[340px] pt-[var(--nav-h)]">
      <div data-hero-wrap className="relative mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-end px-5 pb-20 md:px-10 landscape:justify-center landscape:pb-10">
        <div data-hero-copy className="hero-copy-shadow max-w-[44rem] landscape:max-w-[46vw] landscape:xl:max-w-[44rem]">
          <h1 className="hero-title font-display font-medium text-[#F7F3EA]">
            <span data-hero-line className="line-mask"><span>Luxury Living.</span></span>
            <span data-hero-line className="line-mask"><span className="hero-gold">Redefined.</span></span>
          </h1>
          <p data-hero-fade className="hero-lead mt-4 font-display text-[#F5F1E8]/90 lg:mt-5">
            Exclusive waterfront residences, thoughtfully designed for an exceptional lifestyle.
          </p>
          <div data-hero-fade className="pointer-events-auto mt-7 flex flex-wrap items-center gap-x-9 gap-y-3 landscape:gap-x-6 landscape:xl:gap-x-9 lg:mt-9 [@media(max-height:480px)]:mt-4">
            <button className="btn-hero" onClick={() => scrollToSection('contact')}>Book a Private Visit</button>
            <button className="link-hero" onClick={() => scrollToSection('floors')}>Explore residences</button>
          </div>
        </div>
      </div>
      <button data-hero-cue onClick={() => scrollToSection('floors')} aria-label="Scroll to the residences"
        className="hero-cue pointer-events-auto absolute bottom-4 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center text-[#e0b962]">
        <svg width="30" height="16" viewBox="0 0 30 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 2l13 12L28 2" /></svg>
      </button>
    </section>
  )
}
