import { Logo } from '../components/Nav'
import { PROJECT, whatsappLink } from '../data'
import { scrollToSection } from '../scroll'

const LINKS = [['about', 'About'], ['floors', 'Residences'], ['plan', 'Floor Plans'], ['walkthrough', 'Interiors'], ['amenities', 'Amenities'], ['location', 'Location'], ['residences', 'Pricing'], ['contact', 'Contact']]

export default function Footer() {
  return (
    <footer className="pointer-events-auto relative bg-navy-950 px-5 pt-20 pb-28 md:px-10 lg:pb-10">
      <div className="mx-auto grid max-w-[1400px] gap-12 border-t border-gold/15 pt-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-ivory/50">Waterfront residences on the Marine Promenade. One home on every floor.</p>
        </div>
        <div>
          <div className="eyebrow">Explore</div>
          <ul className="mt-5 grid grid-cols-2 gap-y-3 text-sm text-ivory/70">
            {LINKS.map(([id, l]) => (
              <li key={id}><button className="hover:text-gold-light" onClick={() => scrollToSection(id)}>{l}</button></li>
            ))}
          </ul>
        </div>
        <div>
          <div className="eyebrow">Sales Gallery</div>
          <div className="mt-5 space-y-2 text-sm text-ivory/70">
            <p>{PROJECT.location}</p>
            <p>{PROJECT.phone}</p>
            <p>{PROJECT.email}</p>
            <a className="inline-block pt-2 text-gold-light hover:underline" href={whatsappLink()} target="_blank" rel="noopener noreferrer">WhatsApp the sales team →</a>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-14 max-w-[1400px] text-[11px] leading-relaxed text-ivory/35">
        This is a concept demonstration. Renderings and amenity images are artist's impressions; all specifications, areas and prices shown are sample data. {PROJECT.rera}
      </p>
      <div className="mx-auto mt-6 flex max-w-[1400px] flex-col justify-between gap-3 border-t border-ivory/10 pt-6 text-[11px] text-ivory/40 md:flex-row">
        <span>© {new Date().getFullYear()} {PROJECT.fullName}</span>
        <span>Designed &amp; Developed by <span className="text-gold">Digital by Hasina</span></span>
      </div>
    </footer>
  )
}
