import { useStore } from '../store'
import { FLOORS, ROOMS } from '../data'

export default function FloorPlan() {
  const level = useStore((s) => s.level)
  const activeRoom = useStore((s) => s.activeRoom)
  const setActiveRoom = useStore((s) => s.setActiveRoom)
  const f = FLOORS.find((x) => x.level === level)
  const room = ROOMS.find((r) => r.id === activeRoom)
  return (
    <section id="plan" className="relative h-[230vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-between px-4 pt-24 pb-24 md:justify-center md:px-10 md:pt-0 md:pb-0">
        <div className="pointer-events-auto reveal w-full max-w-[360px]">
          <div className="eyebrow">Floor Plans · Level {level}</div>
          <h2 className="mt-3 font-display text-[2.3rem] leading-[1.06] font-light md:text-[3.25rem]">Thoughtfully <span className="gold-italic">Crafted</span> Spaces</h2>
          <p className="body-copy mt-4 hidden md:block">
            {f.name}, furnished and in plan. Scroll to orbit the home; select a room or a gold marker to see its dimensions.
          </p>
          <ul className="no-scrollbar mt-6 hidden max-h-[46vh] space-y-1 overflow-auto md:block">
            {ROOMS.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => setActiveRoom(activeRoom === r.id ? null : r.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${activeRoom === r.id ? 'bg-gold/15 text-gold-light' : 'text-ivory/75 hover:bg-ivory/5'}`}
                >
                  <span>{r.name}</span>
                  <span className="text-[11px] tabular-nums text-ivory/50">{r.dims}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="pointer-events-auto no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:hidden">
          {ROOMS.map((r) => (
            <button key={r.id} onClick={() => setActiveRoom(activeRoom === r.id ? null : r.id)} className={`shrink-0 rounded-full border px-3 py-2 text-[11px] ${activeRoom === r.id ? 'border-gold bg-gold text-navy-900' : 'border-ivory/20 bg-navy-900/70 text-ivory/80'}`}>
              {r.name}
            </button>
          ))}
        </div>
        {room && (
          <div key={room.id} className="pointer-events-auto glass absolute top-24 right-4 w-[250px] animate-[fadeIn_.4s_ease] rounded-2xl p-5 md:top-auto md:right-10 md:bottom-12 md:w-[290px] lg:right-24">
            <div className="eyebrow">Selected room</div>
            <div className="mt-2 font-display text-[1.75rem] leading-tight">{room.name}</div>
            <div className="hairline my-3" />
            <div className="flex justify-between text-sm"><span className="text-ivory/55">Metric</span><span>{room.dims}</span></div>
            <div className="mt-1 flex justify-between text-sm"><span className="text-ivory/55">Imperial</span><span>{room.ft}</span></div>
            <div className="mt-3 text-[12px] text-gold-light">{room.note}</div>
          </div>
        )}
        <div className="pointer-events-none absolute right-10 bottom-10 hidden text-right md:block" style={{ display: room ? 'none' : undefined }}>
          <div className="font-display text-5xl text-ivory/90">{f.area.split(' ')[0]}</div>
          <div className="text-[10px] tracking-[0.24em] text-ivory/55 uppercase">sq ft · {f.type}</div>
          <div className="mt-2 text-[10px] text-ivory/35">Sample dimensions for demonstration</div>
        </div>
      </div>
    </section>
  )
}
