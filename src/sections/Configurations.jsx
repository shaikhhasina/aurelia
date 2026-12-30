import SectionBackdrop from '../components/SectionBackdrop'
import { useState } from 'react'
import { CONFIGS, PRICE_LIST, PROJECT, LOCATION, whatsappLink } from '../data'
import SectionHeading from '../components/SectionHeading'
import { DownloadIcon, WhatsAppIcon } from '../components/Icons'
import { useStore } from '../store'
import { scrollToSection } from '../scroll'
import PlanViewer from '../components/PlanViewer'

function Plan({ cfg }) {
  const [hover, setHover] = useState(null)
  const r = cfg.rooms[hover]
  return (
    <div className="relative">
      <svg viewBox="0 0 100 92" className="w-full" role="img" aria-label={`${cfg.title} floor plan`}>
        <rect x="8" y="8" width="84" height="84" rx="1.5" fill="#0a1428" stroke="#d8b878" strokeOpacity=".5" strokeWidth=".4" />
        {cfg.rooms.map((rm, i) => {
          const [x, y, w, h] = rm.r
          const on = hover === i
          return (
            <g key={rm.name} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(i)} className="cursor-pointer">
              <rect x={x + 0.6} y={y + 0.6} width={w - 1.2} height={h - 1.2} rx="0.8"
                fill={on ? 'rgba(216,184,120,0.28)' : rm.name === 'Balcony' ? 'rgba(120,160,210,0.12)' : 'rgba(246,241,231,0.05)'}
                stroke={on ? '#ecd7a6' : 'rgba(246,241,231,0.35)'} strokeWidth={on ? 0.6 : 0.35} style={{ transition: 'all .3s' }} />
              <text x={x + w / 2} y={y + h / 2 - (h > 12 ? 1 : -0.6)} textAnchor="middle" fontSize={h > 12 ? 2.6 : 2.1} fill={on ? '#ecd7a6' : '#f6f1e7'} fontFamily="Montserrat" style={{ pointerEvents: 'none' }}>
                {rm.name}
              </text>
              {h > 12 && (
                <text x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle" fontSize="2" fill="rgba(246,241,231,.5)" fontFamily="Montserrat" style={{ pointerEvents: 'none' }}>
                  {rm.dims}
                </text>
              )}
            </g>
          )
        })}
        <path d="M86 4 l2 -3 l2 3 M88 1 v6" stroke="#d8b878" strokeWidth=".4" fill="none" />
        <text x="88" y="10" fontSize="2" fill="#d8b878" textAnchor="middle">N</text>
      </svg>
      <div className="mt-3 h-6 text-center text-sm text-gold-light">{r ? `${r.name} · ${r.dims}` : <span className="text-ivory/40">Hover a room for dimensions</span>}</div>
    </div>
  )
}

export default function Configurations() {
  const [tab, setTab] = useState(1)
  const cfg = CONFIGS[tab]
  const book = (id = cfg.id) => {
    useStore.setState({ prefConfig: id })
    scrollToSection('contact')
  }
  return (
    <section id="residences" className="relative py-28 md:py-40">
      <SectionBackdrop />
      <div className="absolute inset-0 bg-navy-950/88" />
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10">
        {/* Location */}
        <div id="location" className="grid scroll-mt-28 gap-12 border-b border-gold/15 pb-20 md:pb-24 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <SectionHeading eyebrow="Location" lines={['Connected to Everything', <span key="g" className="gold-italic">That Matters</span>]} intro={`Set on the ${PROJECT.location.split(',')[0]}, Aurelia keeps the waterfront at your door and the city within easy reach.`} />
          <div className="lg:pt-14">
            <ul className="divide-y divide-gold/15 border-y border-gold/15">
              {LOCATION.map((l) => (
                <li key={l.name} data-fade className="flex items-center justify-between gap-6 py-4">
                  <span className="flex items-center gap-4 font-display text-[1.4rem] text-ivory">
                    <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                    {l.name}
                  </span>
                  {l.time && <span className="text-[13px] tracking-[0.08em] text-gold-light">{l.time}</span>}
                </li>
              ))}
            </ul>
            {!LOCATION.some((l) => l.time) && <p className="mt-4 text-[11px] text-ivory/40">Travel times will be published with the final site plan.</p>}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-8 pt-20 md:flex-row md:items-end md:pt-24">
          <SectionHeading eyebrow="Pricing" lines={['Your Gateway to', <span key="g" className="gold-italic">Exceptional Living</span>]} intro="Two residence plans, with indicative pricing for every home in the tower. Our team will share current availability and payment plans." />
          <div className="pointer-events-auto inline-flex self-start rounded-full border border-gold/25 bg-navy-900/60 p-1 backdrop-blur md:self-auto" data-fade role="tablist">
            {CONFIGS.map((c, i) => (
              <button key={c.id} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
                className={`rounded-full px-6 py-3 text-[11px] tracking-[0.22em] uppercase transition ${tab === i ? 'bg-gold text-navy-900' : 'text-ivory/70 hover:text-ivory'}`}>
                {c.id.replace('bhk', ' BHK')}
              </button>
            ))}
          </div>
        </div>
        <div key={cfg.id} data-clip className="gold-frame pointer-events-auto mt-14 grid items-center gap-10 rounded-[28px] bg-gradient-to-br from-navy-900/90 to-navy-950/90 p-6 md:p-12 lg:grid-cols-[1.15fr_1fr]">
          {cfg.planImg ? <PlanViewer plan={cfg.planImg} title={cfg.title} /> : <Plan cfg={cfg} />}
          <div>
            <h3 className="h-card !text-[2.25rem]">{cfg.title}</h3>
            <div className="mt-6 grid grid-cols-2 gap-6">
              <div>
                <div className="text-[10px] tracking-[0.2em] text-ivory/50 uppercase">Carpet area</div>
                <div className="mt-1 font-display text-3xl text-gold-light">{cfg.carpet}</div>
              </div>
              <div>
                <div className="text-[10px] tracking-[0.2em] text-ivory/50 uppercase">Saleable area</div>
                <div className="mt-1 font-display text-3xl">{cfg.saleable}</div>
              </div>
            </div>
            <div className="hairline my-7" />
            <div className="text-[10px] tracking-[0.2em] text-ivory/50 uppercase">Price</div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-display text-5xl">{cfg.price}</span>
              <span className="text-xs text-ivory/50">{cfg.priceNote}</span>
            </div>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {cfg.features.map((f) => (
                <li key={f} className="flex items-start gap-3 text-[15px] text-ivory/80">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" /> {f}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-3">
              <button className="btn-gold" onClick={() => book()}>Book a Private Visit</button>
              <a className="btn-ghost" href={PROJECT.brochure} download="Aurelia-Brochure.pdf"><DownloadIcon /> Download Brochure</a>
              <a className="btn-wa" href={whatsappLink(`Hello, please share the price sheet for the ${cfg.title} at Aurelia Luxury Residences.`)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Price on WhatsApp</a>
            </div>
          </div>
        </div>
        {/* price list */}
        <div className="mt-16 md:mt-24">
          <div className="flex items-end justify-between gap-6" data-fade>
            <h3 className="h-card">Price list</h3>
            <span className="text-[11px] text-ivory/45">All-inclusive · sample figures</span>
          </div>
          <div className="mt-6 divide-y divide-gold/15 border-y border-gold/15">
            {PRICE_LIST.map((p) => (
              <div key={p.name} data-fade className="pointer-events-auto grid grid-cols-2 items-center gap-x-4 gap-y-2 py-5 transition-colors hover:bg-gold/[0.04] md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] md:px-4">
                <div className="col-span-2 font-display text-2xl text-ivory md:col-span-1">{p.name}</div>
                <div className="text-sm text-ivory/70"><span className="mr-2 text-[10px] tracking-[0.18em] text-ivory/40 uppercase md:hidden">Carpet</span>{p.carpet}</div>
                <div className="text-sm text-ivory/70"><span className="mr-2 text-[10px] tracking-[0.18em] text-ivory/40 uppercase md:hidden">Floors</span>{p.floors}</div>
                <div className="font-display text-2xl text-gold-light">{p.price}</div>
                <button onClick={() => book(p.id)} className="justify-self-start rounded-full border border-gold/50 px-5 py-2.5 text-[10px] tracking-[0.2em] text-gold-light uppercase transition hover:bg-gold hover:text-navy-900 md:justify-self-end">Enquire</button>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-6 text-center text-[11px] text-ivory/35">Areas, prices and plans are sample data for this demo and not an offer.</p>
      </div>
    </section>
  )
}
