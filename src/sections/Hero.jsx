import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { PROJECT, whatsappLink } from '../data'
import { scrollToSection } from '../scroll'
import { ArrowIcon, DownloadIcon, WhatsAppIcon } from '../components/Icons'

export default function Hero() {
  const root = useRef()
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctx = gsap.context(() => {
      if (!reduce) {
        const tl = gsap.timeline({ delay: 0.3, defaults: { ease: 'expo.out' } })
        tl.from('[data-hero-eyebrow]', { opacity: 0, x: -24, duration: 1.2 })
          .from('[data-hero-line] > span', { yPercent: 110, duration: 1.6, stagger: 0.12 }, '-=0.9')
          .from('[data-hero-fade]', { opacity: 0, y: 24, duration: 1.2, stagger: 0.1 }, '-=1.1')
      }
      // copy drifts up and fades as the camera starts to move
      gsap.to('[data-hero-wrap]', {
        opacity: 0, y: -70, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: '55% top', scrub: true },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="hero" ref={root} className="relative h-[100svh] min-h-[620px]">
      {/* readability: a soft dark wash behind the copy only, leaving the tower clear */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,13,28,.78)_0%,rgba(6,13,28,.5)_30%,rgba(6,13,28,.08)_52%,transparent_64%)] max-lg:bg-[linear-gradient(180deg,rgba(6,13,28,0)_30%,rgba(6,13,28,.55)_58%,rgba(6,13,28,.88)_100%)]" />
      <div data-hero-wrap className="relative mx-auto flex h-full max-w-[1500px] flex-col justify-end px-5 pb-12 md:px-10 lg:justify-center lg:pb-0">
        <div className="max-w-[34rem]">
          <div data-hero-eyebrow className="eyebrow mb-5 flex items-center gap-4 lg:mb-7">
            <span className="h-px w-12 bg-gold" /> {PROJECT.fullName}
          </div>
          <h1 className="font-display text-[2.6rem] leading-[1.02] font-light tracking-[-0.015em] text-ivory sm:text-[3.4rem] lg:text-[4.5rem] xl:text-[5rem]">
            <span data-hero-line className="line-mask"><span>Luxury Living.</span></span>
            <span data-hero-line className="line-mask"><span className="gold-italic">Redefined.</span></span>
          </h1>
          <p data-hero-fade className="body-copy mt-6 max-w-[27rem] !text-ivory/85 lg:mt-7">
            Exclusive waterfront residences, thoughtfully designed for an exceptional lifestyle.
          </p>
          <div data-hero-fade className="pointer-events-auto mt-8 flex flex-wrap items-center gap-3 sm:gap-4 lg:mt-10">
            <button className="btn-gold" onClick={() => scrollToSection('contact')}>
              Book a Private Visit <ArrowIcon />
            </button>
            <button className="btn-ghost" onClick={() => scrollToSection('floors')}>Explore Residences</button>
          </div>
          <div data-hero-fade className="pointer-events-auto mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-[11px] font-medium tracking-[0.18em] uppercase lg:mt-8">
            <a className="inline-flex items-center gap-2 border-b border-gold/40 pb-1 text-gold-light transition hover:border-gold" href={PROJECT.brochure} download="Aurelia-Brochure.pdf">
              <DownloadIcon /> Download Brochure
            </a>
            <a className="inline-flex items-center gap-2 border-b border-[#7fe3a6]/30 pb-1 text-[#9ae8b8] transition hover:border-[#7fe3a6]" href={whatsappLink()} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> WhatsApp Enquiry
            </a>
          </div>
        </div>
      </div>
      <button
        onClick={() => scrollToSection('floors')}
        className="pointer-events-auto absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-[9px] tracking-[0.36em] text-ivory/60 uppercase lg:flex [@media(max-height:820px)]:!hidden"
        aria-label="Scroll down"
      >
        Scroll
        <span className="relative h-11 w-6 rounded-full border border-ivory/40">
          <span className="scroll-dot absolute top-2 left-1/2 -ml-[2px] h-2 w-[4px] rounded-full bg-gold" />
        </span>
      </button>
    </section>
  )
}
