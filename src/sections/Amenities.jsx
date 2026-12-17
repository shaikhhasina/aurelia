import { AMENITIES, PROJECT } from '../data'
import SectionHeading from '../components/SectionHeading'
import Photo from '../components/Photo'
import { scrollToSection } from '../scroll'
import { DownloadIcon } from '../components/Icons'

// Grid placement for an editorial rhythm: wide + narrow, three across, then wide feature
const LAYOUT = [
  'lg:col-span-7 h-[420px] lg:h-[540px]',
  'lg:col-span-5 h-[420px] lg:h-[540px]',
  'lg:col-span-4 h-[420px] lg:h-[460px]',
  'lg:col-span-4 h-[420px] lg:h-[460px]',
  'lg:col-span-4 h-[420px] lg:h-[460px]',
  'lg:col-span-7 h-[420px] lg:h-[460px]',
]

function AmenityCard({ a, i }) {
  return (
    <article
      data-clip
      className={`photo-card gold-frame pointer-events-auto group relative overflow-hidden rounded-[22px] bg-gradient-to-br from-navy-800 to-navy-950 transition-shadow duration-500 sm:col-span-1 ${LAYOUT[i]} ${i === 0 || i === 5 ? 'sm:col-span-2' : ''}`}
    >
      <Photo img={a.img} alt={`${a.title} at Aurelia — artist's impression`} pos={a.pos} ratio={0.5625} sizes={i === 0 || i === 5 ? '(min-width:1024px) 58vw, 100vw' : '(min-width:1024px) 34vw, (min-width:640px) 50vw, 100vw'} />
      <div className="photo-shade absolute inset-0" />
      <div className="absolute top-5 left-5 rounded-full border border-gold/35 bg-navy-950/55 px-3.5 py-1.5 text-[10px] tracking-[0.22em] text-gold-light uppercase backdrop-blur-md">{a.stat}</div>
      <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
        <div className="flex items-center gap-3 text-[10px] tracking-[0.3em] text-gold uppercase">
          <span>{String(i + 1).padStart(2, '0')}</span>
          <span className="h-px w-8 bg-gold/60 transition-all duration-700 group-hover:w-16" />
        </div>
        <h3 className="h-card mt-3 text-ivory">{a.title}</h3>
        <p className="mt-2 max-w-md text-[15px] leading-[1.65] text-ivory/80 transition-all duration-700 md:translate-y-2 md:opacity-80 md:group-hover:translate-y-0 md:group-hover:opacity-100">{a.copy}</p>
      </div>
    </article>
  )
}

const PILLARS = [
  ['Architecture', 'A slender tower of glass and pale stone, shaped to frame the bay from every room.'],
  ['Privacy', 'One residence per floor, each reached by a private lift lobby.'],
  ['Light', 'Floor-to-ceiling glazing lets the water and the changing sky become part of home.'],
]

export default function Amenities() {
  return (
    <section id="amenities" className="relative pt-32 pb-28 md:pt-44 md:pb-40">
      <div className="section-fade-top absolute inset-0" />
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10">
        {/* About */}
        <div id="about" className="grid scroll-mt-28 gap-10 border-b border-gold/15 pb-20 md:pb-24 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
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

        {/* Amenities */}
        <div className="pt-20 md:pt-24">
          <SectionHeading eyebrow="Amenities" lines={['A World of Privileges,', <span key="g" className="gold-italic">All Yours</span>]} intro="Leisure, wellness and hospitality across the podium deck, the gardens and the crown of the tower, reserved for residents and their guests." />
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 md:mt-20 lg:grid-cols-12 lg:gap-6">
          {AMENITIES.map((a, i) => (
            <AmenityCard key={a.id} a={a} i={i} />
          ))}
          <div data-clip className="gold-frame pointer-events-auto relative flex flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 p-8 sm:col-span-2 lg:col-span-5 md:p-10">
            <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
            <div>
              <div className="eyebrow">Private preview</div>
              <h3 className="h-card mt-4">Experience the amenities in person, with a host.</h3>
              <p className="body-copy mt-3 max-w-sm">Visits are arranged by appointment at the sales gallery on the Marine Promenade.</p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn-gold" onClick={() => scrollToSection('contact')}>Book a Private Visit</button>
              <a className="btn-ghost" href={PROJECT.brochure} download="Aurelia-Brochure.pdf"><DownloadIcon /> Brochure</a>
            </div>
          </div>
        </div>
        <p className="mt-6 text-[11px] text-ivory/35">Amenity images are artist's impressions for illustration only.</p>
      </div>
    </section>
  )
}
