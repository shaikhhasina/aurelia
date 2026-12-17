import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { PROJECT, whatsappLink } from '../data'
import { scrollToSection } from '../scroll'
import { ArrowIcon, DownloadIcon, WhatsAppIcon } from '../components/Icons'

const FEATURES = ['Waterfront Living', 'Private Residences', 'Exceptional Amenities']

export default function Hero() {
  const root = useRef()
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctx = gsap.context(() => {
      if (!reduce) {
        const tl = gsap.timeline({ delay: 0.25, defaults: { ease: 'expo.out' } })
        tl.from('[data-hero-eyebrow]', { opacity: 0, x: -24, duration: 1.2 })
          .from('[data-hero-line] > span', { yPercent: 110, duration: 1.6, stagger: 0.12 }, '-=0.9')
          .from('[data-hero-fade]', { opacity: 0, y: 22, duration: 1.2, stagger: 0.1 }, '-=1.1')
          .from('[data-hero-feature]', { opacity: 0, y: 16, duration: 1.1, stagger: 0.1 }, '-=1.0')
      }
      // copy drifts up and fades as the camera starts to move
      gsap.to('[data-hero-wrap]', {
        opacity: 0, y: -60, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: '50% top', scrub: true },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="hero" ref={root} className="relative flex h-[100svh] min-h-[600px] flex-col pt-[var(--nav-h)]">
      {/* readability: a soft dusk wash behind the copy only, leaving the building on the right clear */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(8,15,30,.82)_0%,rgba(8,15,30,.6)_28%,rgba(8,15,30,.18)_50%,transparent_62%)] max-lg:bg-[linear-gradient(180deg,rgba(8,15,30,0)_28%,rgba(8,15,30,.6)_55%,rgba(8,15,30,.9)_100%)]" />

      <div data-hero-wrap className="relative mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-end px-5 pb-8 md:px-10 lg:justify-center lg:pb-0">
        <div className="max-w-[38rem]">
          <div data-hero-eyebrow className="mb-4 text-[10.5px] font-medium tracking-[0.36em] text-[#dcc08c] uppercase lg:mb-5 lg:text-[12px]">
            {PROJECT.fullName}
          </div>
          <h1 className="font-display text-[2.7rem] leading-[1.0] font-medium tracking-[-0.012em] text-[#F5F1E8] sm:text-[3.6rem] lg:text-[clamp(4rem,6.2vw,6.4rem)] [@media(max-height:800px)]:lg:text-[4.4rem]">
            <span data-hero-line className="line-mask"><span>Luxury Living.</span></span>
            <span data-hero-line className="line-mask"><span className="hero-gold">Redefined.</span></span>
          </h1>
          <p data-hero-fade className="mt-5 max-w-[27rem] font-sans text-[15px] leading-[1.75] text-[#F5F1E8]/85 md:text-[16px] lg:mt-6">
            Exclusive waterfront residences, thoughtfully designed for an exceptional lifestyle.
          </p>
          <div data-hero-fade className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3 lg:mt-9">
            <button className="btn-rect-gold" onClick={() => scrollToSection('contact')}>
              Book a Private Visit <ArrowIcon />
            </button>
            <button className="btn-rect-line" onClick={() => scrollToSection('floors')}>Explore Residences</button>
          </div>
          <div data-hero-fade className="pointer-events-auto mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-[10.5px] font-medium tracking-[0.2em] uppercase lg:mt-7">
            <a className="inline-flex items-center gap-2 border-b border-[#C9A66B]/50 pb-1 text-[#e6cf9f] transition hover:border-[#C9A66B] hover:text-[#F5F1E8]" href={PROJECT.brochure} download="Aurelia-Brochure.pdf">
              <DownloadIcon /> Download Brochure
            </a>
            <a className="inline-flex items-center gap-2 border-b border-[#F5F1E8]/30 pb-1 text-[#F5F1E8]/90 transition hover:border-[#F5F1E8] hover:text-[#F5F1E8]" href={whatsappLink()} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> WhatsApp Enquiry
            </a>
          </div>
        </div>
      </div>

      {/* bottom feature bar */}
      <div className="pointer-events-auto relative border-t border-[#C9A66B]/35 bg-[#F5F1E8]">
        <ul className="mx-auto grid h-[var(--bar-h)] max-w-[1500px] grid-cols-3 items-center px-2 md:px-10">
          {FEATURES.map((f, i) => (
            <li key={f} data-hero-feature className="relative flex h-full items-center justify-center px-2 text-center">
              {i > 0 && <span className="absolute top-1/2 left-0 h-[38%] w-px -translate-y-1/2 bg-[#C9A66B]/70" aria-hidden="true" />}
              <span className="hero-feature font-display text-[0.8rem] leading-snug font-medium text-[#101D32] uppercase sm:text-[0.95rem] lg:text-[1.1rem]">{f}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
