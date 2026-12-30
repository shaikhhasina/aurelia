import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AMENITIES, PROJECT } from '../data'
import SectionHeading from '../components/SectionHeading'
import { scrollToSection } from '../scroll'
import { DownloadIcon, ArrowIcon } from '../components/Icons'

gsap.registerPlugin(ScrollTrigger)

const N = AMENITIES.length
const wrap = (i) => (i + N) % N
const pad = (i) => String(i + 1).padStart(2, '0')
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Responsive WebP (800 / 1200 / 1600), lazy by default
function Img({ a, sizes, className = '', eager = false }) {
  const b = `./images/${a.img}`
  return (
    <img
      src={`${b}-1200.webp`}
      srcSet={`${b}-800.webp 800w, ${b}-1200.webp 1200w, ${b}-1600.webp 1600w`}
      sizes={sizes}
      alt={`${a.title} at Aurelia, artist's impression`}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      width="1600"
      height="900"
      draggable="false"
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
      style={{ objectPosition: a.pos }}
    />
  )
}

function Arrow({ dir, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={dir < 0 ? 'Previous amenity' : 'Next amenity'}
      className="group flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A66B]/45 text-[#e6cf9f] transition duration-500 hover:border-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#101D32] md:h-14 md:w-14"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-500 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d={dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  )
}

// One of the two smaller frames on the right: shows a following amenity; click to feature it
function SideCard({ index, onSelect, cardRef }) {
  const a = AMENITIES[index]
  return (
    <button
      ref={cardRef}
      onClick={() => onSelect(index)}
      aria-label={`Show ${a.title}`}
      className="am-card group relative block h-full w-full overflow-hidden rounded-[4px] bg-[#0f1a2e] text-left [transform-style:preserve-3d]"
    >
      <div data-parallax className="absolute inset-x-0 -top-[8%] h-[116%]">
        <div className="am-zoom absolute inset-0">
          <Img key={a.id} a={a} sizes="(min-width:1024px) 30vw, 50vw" className="am-fade-in" />
        </div>
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,13,26,0)_35%,rgba(7,13,26,.9)_100%)] transition-opacity duration-700 group-hover:opacity-80" />
      <div className="absolute inset-0 ring-1 ring-[#C9A66B]/0 ring-inset transition duration-700 group-hover:ring-[#C9A66B]/50" />
      <div key={a.id} className="am-fade-in absolute inset-x-0 bottom-0 p-4 md:p-6 [transform:translateZ(30px)]">
        <div className="text-[9.5px] font-medium tracking-[0.3em] text-[#C9A66B] uppercase">{pad(index)} · {a.tag}</div>
        <div className="mt-1.5 font-display text-[1.2rem] leading-tight font-medium text-[#F5F1E8] md:text-[1.6rem]">{a.title}</div>
        <div className="mt-2 hidden items-center gap-2 text-[10px] tracking-[0.22em] text-[#F5F1E8]/70 uppercase transition-colors group-hover:text-[#e6cf9f] md:flex">
          View <span className="h-px w-6 bg-current transition-all duration-500 group-hover:w-10" />
        </div>
      </div>
    </button>
  )
}

export default function Amenities() {
  const root = useRef()
  const stage = useRef()
  const tilt = useRef()
  const imgs = useRef([])
  const sideA = useRef()
  const sideB = useRef()
  const [active, setActive] = useState(0)
  const prevActive = useRef(0)
  const dirRef = useRef(1)
  const touchX = useRef(null)

  const select = useCallback((i, dir) => {
    setActive((cur) => {
      const next = wrap(i)
      if (next === cur) return cur
      dirRef.current = dir ?? (next > cur ? 1 : -1)
      return next
    })
  }, [])
  const next = () => select(active + 1, 1)
  const prev = () => select(active - 1, -1)

  // selection transition: the new photograph wipes in over the previous one with a slow settle
  useLayoutEffect(() => {
    const from = prevActive.current
    prevActive.current = active
    imgs.current.forEach((el, i) => {
      if (!el) return
      gsap.set(el, { zIndex: i === active ? 3 : i === from ? 2 : 1, autoAlpha: i === active || i === from ? 1 : 0 })
    })
    const el = imgs.current[active]
    if (!el || from === active) return
    if (reduced()) {
      gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 })
      return
    }
    const d = dirRef.current
    gsap.fromTo(el,
      { clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', scale: 1.12 },
      { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.25, ease: 'expo.inOut', overwrite: true })
    gsap.fromTo(stage.current.querySelectorAll('[data-copy] > *'),
      { y: 26, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.07, delay: 0.35, overwrite: true })
    gsap.fromTo([sideA.current, sideB.current],
      { autoAlpha: 0.35, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true })
  }, [active])

  // scroll entrance, parallax and pointer depth
  useEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '[data-am-gallery]', start: 'top 78%', once: true } })
      tl.fromTo('[data-am-main]', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' })
        .fromTo('[data-am-main] [data-scale]', { scale: 1.25 }, { scale: 1, duration: 1.9, ease: 'expo.out' }, '<0.2')
        .fromTo('[data-am-side]', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', stagger: 0.15 }, '<0.1')
        .fromTo('[data-copy] > *', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'expo.out', stagger: 0.08 }, '-=0.9')
        .fromTo('[data-am-nav] > li', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.06 }, '-=0.8')
      gsap.utils.toArray('[data-parallax]').forEach((el, i) => {
        gsap.fromTo(el, { yPercent: -4 - i }, {
          yPercent: 4 + i, ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
        })
      })
      gsap.fromTo('[data-am-glow]', { yPercent: -20 }, { yPercent: 20, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } })
    }, root)

    // subtle 3D depth: the gallery tilts toward the pointer on devices with a mouse
    let off = () => {}
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && tilt.current) {
      const el = tilt.current
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.9, ease: 'power3.out' })
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' })
      const move = (e) => {
        const r = el.getBoundingClientRect()
        ry(((e.clientX - r.left) / r.width - 0.5) * 4)
        rx(-((e.clientY - r.top) / r.height - 0.5) * 3)
      }
      const leave = () => { rx(0); ry(0) }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      off = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
    }
    return () => { off(); ctx.revert() }
  }, [])

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next() }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
  }
  const a = AMENITIES[active]

  return (
    <section id="amenities" ref={root} className="relative overflow-hidden bg-[#0a1220] pt-32 pb-28 md:pt-44 md:pb-40">
      {/* atmosphere */}
      <div data-am-glow className="pointer-events-none absolute -top-40 right-[-10%] h-[60vh] w-[60vw] rounded-full bg-[radial-gradient(closest-side,rgba(201,166,107,.14),transparent)] blur-2xl" />
      <div className="pointer-events-none absolute bottom-0 left-[-10%] h-[50vh] w-[50vw] rounded-full bg-[radial-gradient(closest-side,rgba(48,72,120,.35),transparent)] blur-2xl" />

      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
        {/* About (unchanged content) */}
        <div id="about" className="grid scroll-mt-28 gap-10 border-b border-[#C9A66B]/15 pb-20 md:pb-24 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <SectionHeading eyebrow="About Aurelia" lines={['A New Perspective', <span key="g" className="gold-italic">on Luxury Living</span>]} />
          <div className="lg:pt-14">
            <p className="body-copy !text-ivory/80" data-fade>
              Aurelia rises from the Marine Promenade as a single, quiet gesture of glass and light. Each home occupies its own floor, opening to the water and the skyline, with the calm of a private residence and the services of a resort.
            </p>
            <div className="mt-10 grid gap-8 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {PILLARS.map(([t, c], i) => (
                <div key={t} data-fade>
                  <div className="font-display text-sm text-gold italic">0{i + 1}</div>
                  <div className="mt-2 font-display text-[1.6rem] leading-tight text-ivory">{t}</div>
                  <p className="mt-2 text-[14px] leading-[1.7] text-ivory/60">{c}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="flex flex-col justify-between gap-8 pt-20 md:pt-28 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="eyebrow" data-fade>Amenities</div>
            <h2 className="mt-5 font-display text-[2.6rem] leading-[1.02] font-medium tracking-[-0.01em] text-[#F5F1E8] md:text-[4.2rem] lg:text-[5rem]" data-lines>
              <span className="line-mask"><span>Every day, an</span></span>
              <span className="line-mask"><span className="hero-gold">extraordinary escape.</span></span>
            </h2>
            <p className="mt-6 max-w-xl text-[15px] leading-[1.8] text-[#F5F1E8]/65 md:text-[16px]" data-fade>
              Leisure, wellness and places to gather, reserved for residents and their guests. Choose an amenity to explore it.
            </p>
          </div>
          <div className="flex items-center gap-5 pointer-events-auto" data-fade>
            <div className="font-display text-[#F5F1E8]" aria-hidden="true">
              <span className="text-[2.4rem] leading-none text-[#C9A66B] tabular-nums">{pad(active)}</span>
              <span className="mx-2 text-[#F5F1E8]/30">/</span>
              <span className="text-lg text-[#F5F1E8]/50 tabular-nums">{pad(N - 1)}</span>
            </div>
            <Arrow dir={-1} onClick={prev} />
            <Arrow dir={1} onClick={next} />
          </div>
        </div>

        {/* Asymmetrical gallery */}
        <div data-am-gallery className="mt-12 [perspective:1800px] md:mt-16">
          <div ref={tilt} className="pointer-events-auto grid gap-4 [transform-style:preserve-3d] md:gap-5 lg:h-[clamp(520px,68vh,700px)] lg:grid-cols-12">
            {/* featured */}
            <div
              ref={stage}
              data-am-main
              className="am-card group relative overflow-hidden rounded-[4px] bg-[#0f1a2e] aspect-[4/5] sm:aspect-[16/11] lg:col-span-8 lg:aspect-auto lg:h-full"
              onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
              onTouchEnd={(e) => {
                if (touchX.current == null) return
                const dx = e.changedTouches[0].clientX - touchX.current
                touchX.current = null
                if (Math.abs(dx) > 50) (dx < 0 ? next : prev)()
              }}
            >
              <div data-parallax className="absolute inset-x-0 -top-[8%] h-[116%]">
                <div className="am-zoom absolute inset-0">
                  <div data-scale className="absolute inset-0">
                    {AMENITIES.map((x, i) => (
                      <div key={x.id} ref={(el) => (imgs.current[i] = el)} className="absolute inset-0 will-change-[clip-path,transform]" style={{ visibility: i === 0 ? 'visible' : 'hidden', opacity: i === 0 ? 1 : 0 }} aria-hidden={i !== active}>
                        <Img a={x} sizes="(min-width:1024px) 64vw, 100vw" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {/* gradients: a gentle floor for the copy and a soft left vignette */}
              <div className="pointer-events-none absolute inset-0 z-[4] bg-[linear-gradient(180deg,rgba(7,13,26,.25)_0%,rgba(7,13,26,0)_26%,rgba(7,13,26,0)_48%,rgba(7,13,26,.82)_100%)]" />
              <div className="pointer-events-none absolute inset-0 z-[4] bg-[linear-gradient(90deg,rgba(7,13,26,.45)_0%,rgba(7,13,26,0)_45%)]" />
              <div className="absolute top-5 left-5 z-[5] flex items-center gap-3 md:top-8 md:left-8">
                <span className="h-px w-8 bg-[#C9A66B]" />
                <span className="text-[10px] font-medium tracking-[0.32em] text-[#e6cf9f] uppercase">Featured</span>
              </div>
              <div data-copy className="absolute inset-x-0 bottom-0 z-[5] max-w-2xl p-6 md:p-10 lg:p-12 [transform:translateZ(40px)]" aria-live="polite">
                <div className="text-[10.5px] font-medium tracking-[0.32em] text-[#C9A66B] uppercase">{pad(active)} · {a.tag}</div>
                <h3 className="mt-3 font-display text-[2.2rem] leading-[1.02] font-medium text-[#F5F1E8] md:text-[3.4rem]">{a.title}</h3>
                <p className="mt-3 max-w-lg text-[14.5px] leading-[1.75] text-[#F5F1E8]/82 md:text-[16px]">{a.copy}</p>
              </div>
            </div>

            {/* two smaller frames: the next two amenities */}
            <div className="grid grid-cols-2 gap-4 md:gap-5 lg:col-span-4 lg:grid-cols-1 lg:grid-rows-2">
              <div data-am-side className="relative aspect-square sm:aspect-[4/3] lg:aspect-auto">
                <SideCard index={wrap(active + 1)} onSelect={(i) => select(i, 1)} cardRef={sideA} />
              </div>
              <div data-am-side className="relative aspect-square sm:aspect-[4/3] lg:aspect-auto">
                <SideCard index={wrap(active + 2)} onSelect={(i) => select(i, 1)} cardRef={sideB} />
              </div>
            </div>
          </div>
        </div>

        {/* Amenity navigation */}
        <ul
          data-am-nav
          role="tablist"
          aria-label="Amenities"
          onKeyDown={onKey}
          className="pointer-events-auto no-scrollbar -mx-5 mt-8 flex snap-x gap-2 overflow-x-auto px-5 md:mx-0 md:mt-10 md:grid md:grid-cols-3 md:gap-x-6 md:gap-y-1 md:overflow-visible md:px-0 lg:grid-cols-6"
        >
          {AMENITIES.map((x, i) => (
            <li key={x.id} className="shrink-0 snap-start" role="presentation">
              <button
                role="tab"
                aria-selected={i === active}
                tabIndex={i === active ? 0 : -1}
                onClick={() => select(i)}
                className={`group relative w-full py-4 pr-4 text-left transition-colors duration-500 max-md:rounded-full max-md:border max-md:px-4 max-md:py-2.5 ${i === active ? 'text-[#F5F1E8] max-md:border-[#C9A66B] max-md:bg-[#C9A66B]/15' : 'text-[#F5F1E8]/45 hover:text-[#F5F1E8]/85 max-md:border-[#F5F1E8]/15'}`}
              >
                <span className="absolute inset-x-0 top-0 hidden h-px bg-[#F5F1E8]/12 md:block" />
                <span className={`absolute top-0 left-0 hidden h-px bg-[#C9A66B] transition-all duration-700 ease-out md:block ${i === active ? 'w-full' : 'w-0 group-hover:w-1/3'}`} />
                <span className={`mr-3 text-[10px] tracking-[0.2em] tabular-nums md:block md:mr-0 md:mb-1.5 ${i === active ? 'text-[#C9A66B]' : ''}`}>{pad(i)}</span>
                <span className="font-display text-[1.05rem] font-medium whitespace-nowrap md:text-[1.2rem]">{x.title}</span>
              </button>
            </li>
          ))}
        </ul>

        {/* private preview */}
        <div className="mt-14 flex flex-col items-start justify-between gap-6 border-t border-[#C9A66B]/20 pt-10 md:flex-row md:items-center" data-fade>
          <div>
            <div className="font-display text-[1.7rem] leading-tight font-medium text-[#F5F1E8] md:text-[2rem]">Experience the amenities in person, with a host.</div>
            <p className="mt-2 text-[14px] text-[#F5F1E8]/60">Visits are arranged by appointment at the sales gallery on the Marine Promenade.</p>
          </div>
          <div className="pointer-events-auto flex flex-wrap gap-3">
            <button className="btn-rect-gold" onClick={() => scrollToSection('contact')}>Book a Private Visit <ArrowIcon /></button>
            <a className="btn-rect-line" href={PROJECT.brochure} download="Aurelia-Brochure.pdf"><DownloadIcon /> Brochure</a>
          </div>
        </div>
        <p className="mt-6 text-[11px] text-ivory/35">Amenity images are artist's impressions for illustration only.</p>
      </div>
    </section>
  )
}

const PILLARS = [
  ['Architecture', 'A slender tower of glass and pale stone, shaped to frame the bay from every room.'],
  ['Privacy', 'One residence per floor, each reached by a private lift lobby.'],
  ['Light', 'Floor-to-ceiling glazing lets the water and the changing sky become part of home.'],
]
