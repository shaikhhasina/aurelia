import { useStore } from '../store'
import { FLOORS } from '../data'
import { scrollToSection } from '../scroll'

const CARD = 'float-card pointer-events-auto relative rounded-2xl p-5 lg:p-7 [@media(max-height:700px)]:!p-5'

// Two floating cards over the building: floor selection and the chosen residence.
// From 1200px they sit on both sides of the building, otherwise they stack (see SPLIT in BuildingSequence.jsx).
export default function Floors({ sectionRef, panelRef }) {
  const level = useStore((s) => s.level)
  const setLevel = useStore((s) => s.setLevel)
  const f = FLOORS.find((x) => x.level === level)
  return (
    <section id="floors" ref={sectionRef} className="relative h-[320vh] motion-reduce:h-[180vh]">
      <div className="sticky top-[var(--nav-h)] flex h-[calc(100svh-var(--nav-h))] items-end justify-center overflow-hidden px-4 pb-24 md:px-10 lg:items-center lg:justify-end lg:pr-24 lg:pb-0 max-lg:landscape:justify-end">
        <div ref={panelRef} className="reveal no-scrollbar relative flex max-h-full w-full max-w-[420px] flex-col gap-2.5 overflow-y-auto min-[1200px]:max-w-none min-[1200px]:flex-row min-[1200px]:items-center min-[1200px]:justify-between min-[1200px]:overflow-visible">
          <div className={`${CARD} min-[1200px]:w-[300px]`}>
            <div className="eyebrow">Residences</div>
            <h2 className="mt-3 hidden [@media(max-height:500px)]:!hidden font-display text-[2.1rem] leading-[1.08] font-light sm:block">Designed for the <span className="gold-italic">Extraordinary</span></h2>
            <p className="body-copy mt-3 hidden [@media(max-height:700px)]:!hidden !text-[14px] sm:block">One residence on every floor. Choose a level to view its home.</p>
            <div className="mt-4 grid grid-cols-4 gap-2 min-[1200px]:flex min-[1200px]:flex-col-reverse min-[1200px]:gap-1.5" role="tablist" aria-label="Select floor">
              {FLOORS.map((x) => (
                <button
                  key={x.level}
                  role="tab"
                  aria-selected={x.level === level}
                  onClick={() => setLevel(x.level)}
                  className={`rounded-xl border py-3 transition-all duration-300 min-[1200px]:flex min-[1200px]:items-center min-[1200px]:gap-4 min-[1200px]:px-4 min-[1200px]:py-2 ${x.level === level ? 'border-gold bg-gold/15 text-gold-light' : 'border-ivory/15 text-ivory/75 hover:border-ivory/40'}`}
                >
                  <div className="font-display text-2xl leading-none min-[1200px]:w-6">{x.level}</div>
                  <div className="mt-1 text-[8px] tracking-[0.2em] uppercase opacity-70 min-[1200px]:hidden">Level</div>
                  <div className="hidden text-[11px] tracking-[0.06em] min-[1200px]:block">{x.name}</div>
                </button>
              ))}
            </div>
          </div>
          <div className={`${CARD} min-[1200px]:w-[330px]`}>
            <div key={level} className="animate-[fadeIn_.5s_ease]">
              <div className="eyebrow mb-2 hidden min-[1200px]:block">Level {f.level}</div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-[1.75rem] leading-tight">{f.name}</h3>
                <span className="shrink-0 rounded-full bg-gold/15 px-3 py-1 text-[9px] tracking-[0.2em] text-gold uppercase">{f.status}</span>
              </div>
              <div className="hairline my-4" />
              <dl className="grid grid-cols-2 gap-y-4 text-sm">
                {[['Configuration', f.type], ['Carpet area', f.area], ['View', f.view], ['Starting at', f.price]].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[10px] tracking-[0.18em] text-ivory/60 uppercase">{k}</dt>
                    <dd className="mt-1 text-ivory">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <button className="btn-gold mt-5 w-full justify-center" onClick={() => scrollToSection('plan')}>
              View Residence Layout
            </button>
            <p className="mt-3 hidden [@media(max-height:700px)]:!hidden text-center text-[10px] text-ivory/55 lg:block">Tip: you can also select levels 5, 7, 9 and 11 on the building</p>
          </div>
        </div>
      </div>
    </section>
  )
}
