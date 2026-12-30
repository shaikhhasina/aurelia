import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { heroExit, scrollToSection } from '../scroll'

const LINKS = [
  ['floors', 'Residences'],
  ['plan', 'Floor Plans'],
  ['walkthrough', 'Interiors'],
  ['amenities', 'Amenities'],
  ['location', 'Location'],
  ['residences', 'Pricing'],
  ['contact', 'Contact'],
]

export function Logo({ className = '', light = false }) {
  return (
    <span className={`flex items-center gap-4 ${className}`}>
      <span className="font-display text-[2.6rem] leading-none font-medium text-[#C9A66B] italic" aria-hidden="true">A</span>
      <span className={`h-9 w-px ${light ? 'bg-[#C9A66B]/60' : 'bg-gold/50'}`} aria-hidden="true" />
      <span className="text-left leading-none">
        <span className={`block font-display text-[1.45rem] font-medium tracking-[0.2em] ${light ? 'text-[#101D32]' : 'text-ivory'}`}>AURELIA</span>
        <span className={`mt-1 block text-[8px] tracking-[0.42em] uppercase ${light ? 'text-[#101D32]/70' : 'text-gold'}`}>Luxury Residences</span>
      </span>
    </span>
  )
}

// Header: clear over the hero scene, then ivory with navy text and champagne-gold accents
export default function Nav() {
  const section = useStore((s) => s.section)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [top, setTop] = useState(true) // still over the hero scene
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 24)
      setTop(window.scrollY < heroExit() * 0.25)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const clear = top && !open
  const go = (id) => {
    setOpen(false)
    scrollToSection(id)
  }
  const activeId = ['hero', 'floors', 'plan', 'walkthrough', 'amenities', 'residences', 'contact'][section]
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className={`absolute inset-0 border-b border-[#C9A66B]/30 bg-[#F5F1E8] transition duration-500 ${clear ? 'opacity-0' : ''} ${scrolled ? 'shadow-[0_10px_30px_-18px_rgba(16,29,50,.45)]' : ''}`} />
      <div className={`relative mx-auto flex h-[var(--nav-h)] max-w-[1500px] items-center justify-between gap-6 px-5 transition-[height] duration-500 md:px-10`}>
        <button onClick={() => go('hero')} aria-label="Aurelia home" className="shrink-0">
          <Logo light={!clear} />
        </button>
        <nav className="hidden items-center min-[1240px]:flex" aria-label="Main">
          <ul className="flex items-center gap-7 xl:gap-10">
            {LINKS.map(([id, label]) => (
              <li key={id}>
                <button
                  onClick={() => go(id)}
                  aria-current={activeId === id ? 'true' : undefined}
                  className={`group relative py-2 text-[11px] font-medium tracking-[0.18em] uppercase transition-colors ${clear ? 'text-[#F5F1E8] hover:text-[#edcf8b]' : activeId === id ? 'text-[#101D32]' : 'text-[#101D32]/70 hover:text-[#101D32]'}`}
                >
                  {label}
                  <span className={`absolute -bottom-0.5 left-1/2 h-px -translate-x-1/2 bg-[#C9A66B] transition-all duration-500 ${activeId === id ? 'w-full' : 'w-0 group-hover:w-full'}`} />
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <button onClick={() => go('contact')} className={`hidden border px-6 py-3 text-[10.5px] font-semibold tracking-[0.22em] uppercase transition-colors duration-300 hover:border-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#101D32] sm:block ${clear ? 'border-[#e0b962] bg-transparent text-[#edcf8b]' : 'border-[#101D32] bg-[#101D32] text-[#F5F1E8]'}`}>
            Book a Visit
          </button>
          <button className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 min-[1240px]:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
            <span className={`h-px w-6 transition ${clear ? 'bg-[#F5F1E8]' : 'bg-[#101D32]'} ${open ? 'translate-y-[3.5px] rotate-45' : ''}`} />
            <span className={`h-px w-6 transition ${clear ? 'bg-[#F5F1E8]' : 'bg-[#101D32]'} ${open ? '-translate-y-[3.5px] -rotate-45' : ''}`} />
          </button>
        </div>
      </div>
      {/* mobile menu */}
      <div className={`fixed inset-x-0 top-[var(--nav-h)] bottom-0 -z-10 flex flex-col items-center justify-center gap-6 bg-[#F5F1E8] transition-opacity duration-500 min-[1240px]:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        {LINKS.map(([id, label]) => (
          <button key={id} onClick={() => go(id)} className="font-display text-[2rem] leading-tight font-medium text-[#101D32] hover:text-[#9c7d45]">
            {label}
          </button>
        ))}
        <span className="my-1 h-px w-16 bg-[#C9A66B]" />
        <button onClick={() => go('contact')} className="border border-[#101D32] bg-[#101D32] px-8 py-4 text-[11px] font-semibold tracking-[0.22em] text-[#F5F1E8] uppercase">Book a Private Visit</button>
      </div>
    </header>
  )
}
