import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { scrollToSection } from '../scroll'

const LINKS = [
  ['floors', 'Residences'],
  ['plan', 'Floor Plans'],
  ['walkthrough', 'Interiors'],
  ['amenities', 'Amenities'],
  ['location', 'Location'],
  ['residences', 'Pricing'],
  ['contact', 'Contact'],
]

export function Logo({ className = '' }) {
  return (
    <span className={`flex items-center gap-3 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
        <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9" fill="none" stroke="#d8b878" strokeWidth="1.2" />
        <path d="M20 8 L30 32 H26.4 L20 15.6 L13.6 32 H10 Z" fill="#d8b878" />
        <path d="M15.6 26 H24.4" stroke="#d8b878" strokeWidth="1.2" />
      </svg>
      <span className="leading-none">
        <span className="block font-display text-xl tracking-[0.28em] text-ivory">AURELIA</span>
        <span className="mt-1 block text-[8px] tracking-[0.42em] text-gold uppercase">Luxury Residences</span>
      </span>
    </span>
  )
}

export default function Nav() {
  const section = useStore((s) => s.section)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const go = (id) => {
    setOpen(false)
    scrollToSection(id)
  }
  const activeId = ['hero', 'floors', 'plan', 'walkthrough', 'amenities', 'residences', 'contact'][section]
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* backdrop appears once the page scrolls so links never sit on top of content */}
      <div
        className={`absolute inset-0 border-b transition-all duration-500 ${
          scrolled || open ? 'border-gold/15 bg-navy-950/72 shadow-[0_12px_40px_-20px_rgba(0,0,0,.7)] backdrop-blur-xl backdrop-saturate-150' : 'border-transparent bg-gradient-to-b from-navy-950/55 to-transparent'
        }`}
      />
      <div className={`relative mx-auto flex max-w-[1500px] items-center justify-between px-5 transition-all duration-500 md:px-10 ${scrolled ? 'py-3' : 'py-4 md:py-6'}`}>
        <button onClick={() => go('hero')} aria-label="Aurelia home">
          <Logo />
        </button>
        <nav className="hidden items-center gap-6 xl:gap-8 lg:flex">
          {LINKS.map(([id, label]) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={`relative text-[10.5px] font-medium tracking-[0.2em] uppercase transition-colors ${activeId === id ? 'text-gold-light' : 'text-ivory/75 hover:text-ivory'}`}
            >
              {label}
              <span className={`absolute -bottom-1.5 left-0 h-px bg-gold transition-all duration-500 ${activeId === id ? 'w-full' : 'w-0'}`} />
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <button onClick={() => go('contact')} className="hidden rounded-full bg-gradient-to-br from-gold-light to-gold-deep px-5 py-2.5 text-[10px] font-semibold tracking-[0.22em] text-navy-900 uppercase shadow-[0_8px_24px_-10px_rgba(216,184,120,.8)] transition hover:brightness-110 sm:block">
            Book a Visit
          </button>
          <button className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
            <span className={`h-px w-6 bg-ivory transition ${open ? 'translate-y-[3.5px] rotate-45' : ''}`} />
            <span className={`h-px w-6 bg-ivory transition ${open ? '-translate-y-[3.5px] -rotate-45' : ''}`} />
          </button>
        </div>
      </div>
      <div className={`fixed inset-0 -z-10 flex flex-col pt-16 items-center justify-center gap-7 bg-navy-950/95 backdrop-blur-xl transition-opacity duration-500 lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        {LINKS.map(([id, label]) => (
          <button key={id} onClick={() => go(id)} className="font-display text-[2.1rem] leading-tight text-ivory hover:text-gold">
            {label}
          </button>
        ))}
        <button onClick={() => go('contact')} className="btn-gold mt-4">Book a Private Visit</button>
      </div>
    </header>
  )
}
