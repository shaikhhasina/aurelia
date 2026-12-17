import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { PROJECT, whatsappLink } from '../data'
import { scrollToSection } from '../scroll'
import { WhatsAppIcon, DownloadIcon, CalendarIcon } from './Icons'

// Always-available enquiry actions: a slim dock on desktop, a bottom bar on mobile.
export default function CtaDock() {
  const section = useStore((s) => s.section)
  const [past, setPast] = useState(false)
  useEffect(() => {
    const on = () => setPast(window.scrollY > window.innerHeight * 0.6)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const show = past && section !== 6
  return (
    <>
      {/* desktop dock */}
      <div className={`fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col gap-2 transition-all duration-700 lg:flex ${show ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-6 opacity-0'}`}>
        <button onClick={() => scrollToSection('contact')} className="group flex items-center justify-end gap-3" aria-label="Book a private visit">
          <span className="rounded-full bg-navy-950/80 px-3 py-1.5 text-[10px] tracking-[0.2em] text-ivory uppercase opacity-0 backdrop-blur transition group-hover:opacity-100">Book a Visit</span>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-gold-deep text-navy-900 shadow-[0_10px_30px_-10px_rgba(216,184,120,.8)]"><CalendarIcon className="h-5 w-5" /></span>
        </button>
        <a href={PROJECT.brochure} download="Aurelia-Brochure.pdf" className="group flex items-center justify-end gap-3" aria-label="Download brochure">
          <span className="rounded-full bg-navy-950/80 px-3 py-1.5 text-[10px] tracking-[0.2em] text-ivory uppercase opacity-0 backdrop-blur transition group-hover:opacity-100">Brochure</span>
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-navy-950/75 text-gold-light backdrop-blur-md transition group-hover:border-gold"><DownloadIcon className="h-5 w-5" /></span>
        </a>
        <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-end gap-3" aria-label="WhatsApp enquiry">
          <span className="rounded-full bg-navy-950/80 px-3 py-1.5 text-[10px] tracking-[0.2em] text-ivory uppercase opacity-0 backdrop-blur transition group-hover:opacity-100">WhatsApp</span>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1f9d55] text-white shadow-[0_10px_30px_-12px_rgba(37,211,102,.9)] transition group-hover:bg-[#25d366]"><WhatsAppIcon className="h-5 w-5" /></span>
        </a>
      </div>
      {/* mobile & tablet bar */}
      <div className={`fixed inset-x-0 bottom-0 z-30 border-t border-gold/15 bg-navy-950/90 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl transition-transform duration-500 lg:hidden ${show ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="mx-auto grid max-w-xl grid-cols-3 gap-2">
          <button onClick={() => scrollToSection('contact')} className="flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-gold-light to-gold-deep text-[10px] font-semibold tracking-[0.12em] text-navy-900 uppercase">
            <CalendarIcon /> Visit
          </button>
          <a href={PROJECT.brochure} download="Aurelia-Brochure.pdf" className="flex h-12 items-center justify-center gap-2 rounded-full border border-gold/45 text-[10px] tracking-[0.12em] text-gold-light uppercase">
            <DownloadIcon /> Brochure
          </a>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#1f9d55] text-[10px] tracking-[0.12em] text-white uppercase">
            <WhatsAppIcon /> WhatsApp
          </a>
        </div>
      </div>
    </>
  )
}
