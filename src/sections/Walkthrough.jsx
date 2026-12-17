import { useEffect, useState } from 'react'
import { story } from '../store'
import { WALK_STOPS } from '../data'

export default function Walkthrough() {
  const [stop, setStop] = useState(-1)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let raf
    let last = -2
    let lastP = -1
    const tick = () => {
      const local = story.s - 3
      let idx = -1
      if (local > 0.04 && local < 1.08) WALK_STOPS.forEach((w, i) => { if (local >= w.at - 0.09) idx = i })
      if (idx !== last) { last = idx; setStop(idx) }
      const p = Math.round(Math.min(1, Math.max(0, local)) * 200) / 200
      if (p !== lastP) { lastP = p; setProgress(p) }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])
  const w = WALK_STOPS[stop]
  return (
    <section id="walkthrough" className="relative h-[620vh]">
      <div className="sticky top-0 flex h-[100svh] items-end px-4 pb-24 md:px-10 lg:pb-14">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-navy-950/70 to-transparent" />
        <div className="relative flex w-full flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="min-h-[150px] max-w-lg">
            <div className="eyebrow mb-3">Interiors{w ? ' · Elegance in every detail' : ''}</div>
            {w ? (
              <div key={stop} className="animate-[fadeIn_.7s_ease]">
                <div className="text-[11px] tracking-[0.2em] text-ivory/50 uppercase">0{stop + 1} / 0{WALK_STOPS.length}</div>
                <h2 className="h-section mt-2">{w.title}</h2>
                <p className="body-copy mt-3 max-w-md !text-ivory/80">{w.copy}</p>
              </div>
            ) : (
              <div>
                <h2 className="h-section">Elegance in <span className="gold-italic">Every Detail</span></h2>
                <p className="body-copy mt-3 max-w-md">Natural stone, warm oak and soft light, composed room by room. Keep scrolling to walk through.</p>
              </div>
            )}
          </div>
          <div className="w-full md:w-[340px]">
            <div className="flex justify-between text-[10px] tracking-[0.18em] text-ivory/55 uppercase">
              {WALK_STOPS.map((x, i) => (
                <span key={x.title} className={i === stop ? 'text-gold-light' : ''}>{x.title.split(' ')[0]}</span>
              ))}
            </div>
            <div className="mt-3 h-px w-full bg-ivory/15">
              <div className="h-px bg-gold transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
