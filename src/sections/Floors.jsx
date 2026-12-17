import { useStore } from '../store'
import { FLOORS } from '../data'
import { scrollToSection } from '../scroll'

export default function Floors() {
  const level = useStore((s) => s.level)
  const setLevel = useStore((s) => s.setLevel)
  const f = FLOORS.find((x) => x.level === level)
  return (
    <section id="floors" className="relative h-[180vh]">
      <div className="sticky top-0 flex h-[100svh] items-end justify-end px-4 pb-24 md:items-center md:px-10 md:pb-0 lg:pr-24">
        <div className="pointer-events-auto glass reveal w-full max-w-[420px] rounded-3xl p-5 md:p-8">
          <div className="eyebrow">Residences</div>
          <h2 className="mt-3 hidden font-display text-[2.1rem] leading-[1.08] font-light sm:block md:text-[2.6rem]">Designed for the <span className="gold-italic">Extraordinary</span></h2>
          <p className="body-copy mt-3 hidden !text-[14px] sm:block">One residence on every floor. Choose a level to view its home.</p>
          <div className="mt-4 grid grid-cols-4 gap-2 sm:mt-6" role="tablist" aria-label="Select floor">
            {FLOORS.map((x) => (
              <button
                key={x.level}
                role="tab"
                aria-selected={x.level === level}
                onClick={() => setLevel(x.level)}
                className={`rounded-xl border py-3 transition-all duration-300 ${x.level === level ? 'border-gold bg-gold/15 text-gold-light' : 'border-ivory/15 text-ivory/70 hover:border-ivory/40'}`}
              >
                <div className="font-display text-2xl leading-none">{x.level}</div>
                <div className="mt-1 text-[8px] tracking-[0.2em] uppercase opacity-70">Level</div>
              </button>
            ))}
          </div>
          <div key={level} className="mt-4 animate-[fadeIn_.5s_ease] sm:mt-6">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-[1.75rem] leading-tight">{f.name}</h3>
              <span className="rounded-full bg-gold/15 px-3 py-1 text-[9px] tracking-[0.2em] text-gold uppercase">{f.status}</span>
            </div>
            <div className="hairline my-4" />
            <dl className="grid grid-cols-2 gap-y-4 text-sm">
              {[['Configuration', f.type], ['Carpet area', f.area], ['View', f.view], ['Starting at', f.price]].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[10px] tracking-[0.18em] text-ivory/50 uppercase">{k}</dt>
                  <dd className="mt-1 text-ivory">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <button className="btn-gold mt-5 w-full justify-center sm:mt-7" onClick={() => scrollToSection('plan')}>
            View Residence Layout
          </button>
          <p className="mt-3 hidden text-center text-[10px] text-ivory/45 lg:block">Tip: on desktop you can also click levels 5, 7, 9 and 11 on the tower</p>
        </div>
      </div>
    </section>
  )
}
