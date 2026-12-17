import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const MAX = 4

// Furnished floor-plan image: click (or tap) to zoom at that point, drag to pan,
// and a full-screen viewer with wheel/pinch zoom, +/- buttons and keyboard support.
export default function PlanViewer({ plan, title }) {
  const [zoomed, setZoomed] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const [full, setFull] = useState(false)
  const fine = useRef(typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches)
  const small = `./images/${plan.src}-800.webp`
  const large = `./images/${plan.src}-full.webp`

  const at = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    return `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`
  }
  const onClick = (e) => {
    if (!fine.current) return setFull(true) // touch screens go straight to the full-screen viewer
    setOrigin(at(e))
    setZoomed((z) => !z)
  }

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-[18px] bg-[#f6efe2] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)] ring-1 ring-gold/25">
        <button
          type="button"
          onClick={onClick}
          onMouseMove={(e) => zoomed && setOrigin(at(e))}
          onMouseLeave={() => setZoomed(false)}
          aria-label={`${title} floor plan. ${fine.current ? 'Click to zoom' : 'Tap to view full screen'}`}
          className={`group relative block w-full ${zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
          style={{ aspectRatio: `${plan.w} / ${plan.h}` }}
        >
          <img
            src={small}
            srcSet={`${small} 800w, ${large} ${plan.w}w`}
            sizes="(min-width:1024px) 46vw, 100vw"
            alt={`${title}: furnished floor plan with room dimensions`}
            width={plan.w}
            height={plan.h}
            loading="lazy"
            decoding="async"
            draggable="false"
            className="absolute inset-0 h-full w-full object-contain transition-transform duration-500 ease-out"
            style={{ transform: zoomed ? 'scale(2.2)' : 'scale(1)', transformOrigin: origin }}
          />
          <span className={`pointer-events-none absolute bottom-3 left-3 rounded-full bg-navy-950/75 px-3.5 py-1.5 text-[10px] tracking-[0.2em] text-ivory uppercase backdrop-blur transition-opacity ${zoomed ? 'opacity-0' : 'opacity-0 group-hover:opacity-100 max-lg:opacity-100'}`}>
            {fine.current ? '⊕ Click to zoom' : '⤢ Tap to enlarge'}
          </span>
        </button>
      </div>
      <button
        type="button"
        onClick={() => setFull(true)}
        className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-navy-950/80 text-ivory ring-1 ring-gold/40 backdrop-blur transition hover:bg-gold hover:text-navy-900"
        aria-label="View floor plan full screen"
        title="Full screen"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
      </button>
      <div className="mt-3 text-center text-[12px] text-ivory/45">Furnished layout, indicative only · {fine.current ? 'click to zoom, or open full screen' : 'tap to view full screen'}</div>
      {full && <Fullscreen src={large} title={title} onClose={() => setFull(false)} />}
    </div>
  )
}

function Fullscreen({ src, title, onClose }) {
  const [view, setView] = useState({ s: 1, x: 0, y: 0 })
  const box = useRef()
  const pointers = useRef(new Map())
  const pinch = useRef(null)
  const drag = useRef(null)

  const clamp = useCallback((v) => {
    const s = Math.min(MAX, Math.max(1, v.s))
    const r = box.current?.getBoundingClientRect()
    const lim = (r ? Math.min(r.width, r.height) : 800) * (s - 1) / 2
    return { s, x: s === 1 ? 0 : Math.max(-lim, Math.min(lim, v.x)), y: s === 1 ? 0 : Math.max(-lim, Math.min(lim, v.y)) }
  }, [])
  // zoom toward a screen point
  const zoomTo = useCallback((s2, cx, cy) => {
    setView((v) => {
      const r = box.current.getBoundingClientRect()
      const px = (cx ?? r.left + r.width / 2) - (r.left + r.width / 2)
      const py = (cy ?? r.top + r.height / 2) - (r.top + r.height / 2)
      const k = Math.min(MAX, Math.max(1, s2)) / v.s
      return clamp({ s: v.s * k, x: px - (px - v.x) * k, y: py - (py - v.y) * k })
    })
  }, [clamp])

  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current()
      if (e.key === '+' || e.key === '=') setView((v) => clamp({ ...v, s: v.s * 1.5 }))
      if (e.key === '-') setView((v) => clamp({ ...v, s: v.s / 1.5 }))
      if (e.key === '0') setView({ s: 1, x: 0, y: 0 })
    }
    window.addEventListener('keydown', onKey)
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); html.style.overflow = prev }
  }, [clamp])

  // page scrolling is locked while open, so the wheel only zooms
  const onWheel = (e) => zoomTo(view.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY)

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s }
      drag.current = null
    } else {
      drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }
    }
  }
  const move = (e) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      zoomTo(pinch.current.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d, (a.x + b.x) / 2, (a.y + b.y) / 2)
    } else if (drag.current) {
      const dx = e.clientX - drag.current.x
      const dy = e.clientY - drag.current.y
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.current.moved = true
      if (view.s > 1) setView((v) => clamp({ ...v, x: drag.current.vx + dx, y: drag.current.vy + dy }))
    }
  }
  const up = (e) => {
    const wasTap = drag.current && !drag.current.moved && pointers.current.size === 1
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    if (wasTap) zoomTo(view.s > 1 ? 1 : 2.5, e.clientX, e.clientY) // tap / click toggles zoom at that point
    drag.current = null
  }

  const btn = 'flex h-11 w-11 items-center justify-center rounded-full border border-ivory/30 text-ivory transition hover:border-gold hover:text-gold-light disabled:opacity-30'
  return createPortal(
    <div className="fixed inset-0 z-[90] flex animate-[fadeIn_.3s_ease] flex-col bg-[#05090f]/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${title} floor plan`}>
      <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-8 md:py-4">
        <div className="min-w-0">
          <div className="text-[10px] tracking-[0.28em] text-gold uppercase">Floor plan</div>
          <div className="truncate font-display text-xl text-ivory md:text-2xl">{title}</div>
        </div>
        <div className="flex items-center gap-2">
          <button className={btn} onClick={() => zoomTo(view.s / 1.5)} disabled={view.s <= 1} aria-label="Zoom out">
            <svg viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth="1.6"><path d="M5 12h14" /></svg>
          </button>
          <span className="w-12 text-center text-[12px] text-ivory/70 tabular-nums">{Math.round(view.s * 100)}%</span>
          <button className={btn} onClick={() => zoomTo(view.s * 1.5)} disabled={view.s >= MAX} aria-label="Zoom in">
            <svg viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth="1.6"><path d="M5 12h14M12 5v14" /></svg>
          </button>
          <button className={`${btn} hidden sm:flex`} onClick={() => setView({ s: 1, x: 0, y: 0 })} disabled={view.s === 1} aria-label="Reset zoom">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" /></svg>
          </button>
          <button className={`${btn} ml-1 md:ml-3`} onClick={onClose} aria-label="Close full screen">
            <svg viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth="1.6"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        </div>
      </div>
      <div
        ref={box}
        className={`relative min-h-0 flex-1 touch-none overflow-hidden select-none ${view.s > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={onWheel}
      >
        <img
          src={src}
          alt={`${title}: furnished floor plan with room dimensions`}
          draggable="false"
          className="absolute inset-0 m-auto max-h-full max-w-full p-3 md:p-6"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, transition: pointers.current.size ? 'none' : 'transform .35s cubic-bezier(.2,.7,.2,1)' }}
        />
      </div>
      <div className="px-4 py-3 text-center text-[11px] text-ivory/45">
        <span className="hidden md:inline">Click to zoom · drag to move · scroll to zoom · Esc to close</span>
        <span className="md:hidden">Tap to zoom · pinch and drag · ✕ to close</span>
      </div>
    </div>,
    document.body,
  )
}
