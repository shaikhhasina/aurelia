import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { heroExit } from '../scroll'
import { useStore } from '../store'
import { FLOORS } from '../data'
import { FRAME_COUNT, FRAME_H, FRAME_W, slabLine } from '../config/buildingTrack'
import { BOTTOM, SCENE_H, TOP, drawScene } from './scene'

gsap.registerPlugin(ScrollTrigger)

// Scroll-scrubbed orbit of the building: 48 WebP frames drawn on a canvas.
// The canvas, the fallback image, the gold highlight and the hotspots share one box with the
// frame's own coordinates (1280 x 720), so they line up at every screen size.

const BUILDING_X = 530 // centre of the building in the frame
const BUILDING_W = 600
const AIR = 62 // sky kept above the roof
const SPLIT = 1200 // from this width the cards float on both sides of the building (see Floors.jsx)
const BUILDING_LEFT = 272
const BUILDING_RIGHT = 832
const BUILDING_BOTTOM = 676 // the entrance steps

// The hero opens on a still of the building at sunset and dissolves into the orbit on scroll.
// It lies in the same box, scaled so that its building covers the one in the video.
const SUNSET = { k: 0.916, x: 1246 + 640, base: 810 + 300, w: 2422, h: 1241, right: 426 }
const NIGHT = 1600 // plain navy carried on to the left for very wide screens
const sunsetStyle = {
  left: BUILDING_X - SUNSET.x * SUNSET.k - NIGHT, top: BUILDING_BOTTOM - SUNSET.base * SUNSET.k,
  width: SUNSET.w * SUNSET.k + NIGHT, height: SUNSET.h * SUNSET.k,
}
const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const LOWEST_Y = 470 // just below level 5: must stay clear of the info panel on phones

// Storey outline: from just under the floor slab to the underside of the slab above
const outline = (frame, level) => {
  const [ax, ay, bx, by] = slabLine(frame, level + 0.86)
  const [dx, dy, cx, cy] = slabLine(frame, level - 0.1)
  return `${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}`
}
const lerp = (a, b, t) => a + (b - a) * t
// Bitmaps made from the downloaded file are decoded off the main thread and stay decoded, so neither
// loading nor drawing holds up a scroll. Small or low-memory devices keep plain images to save memory.
const load = async (src) => {
  if (window.createImageBitmap && window.innerWidth > 820 && (navigator.deviceMemory || 8) > 2) {
    const res = await fetch(src)
    if (!res.ok) throw new Error(`${src}: ${res.status}`)
    return createImageBitmap(await res.blob())
  }
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}
// Marker position: middle of the storey, on the central glazing
const marker = (frame, level) => {
  const [ax, ay, bx, by] = slabLine(frame, level + 0.42)
  return [((ax + bx) / 2 / FRAME_W) * 100, ((ay + by) / 2 / FRAME_H) * 100]
}

// Coarse to fine: the whole orbit is usable after a few files, then fills in
function loadOrder(step = 1) {
  const seen = new Set()
  for (const s of [47, 16, 8, 4, 2, 1]) {
    if (s < step) break
    for (let i = 0; i < FRAME_COUNT; i += s) seen.add(i)
  }
  return [...seen]
}

export default function BuildingSequence({ sectionRef, panelRef }) {
  const level = useStore((s) => s.level)
  const setLevel = useStore((s) => s.setLevel)
  const [hover, setHover] = useState(null)
  const stage = useRef()
  const box = useRef()
  const canvas = useRef()
  const link = useRef()
  const layout = useRef(null)
  const view = useRef(null) // canvas reach and resolution
  const connectRef = useRef()
  const wash = useRef()
  const grade = useRef()
  const sunset = useRef()
  const [plate, setPlate] = useState('loading') // 'ready' or 'failed' (then the video's first frame is the hero)
  const spots = useRef()
  const settle = useRef(0) // 0 = hero layout, 1 = floors layout
  const bottomFade = useRef()
  const shapes = useRef({})
  const pins = useRef({})
  const frames = useRef([])
  const wanted = useRef(0)
  const drawn = useRef(-1)
  const url = useMemo(() => {
    const size = window.innerWidth <= 820 ? 960 : 1280
    return (i) => `./frames/building/${size}/frame-${String(i + 1).padStart(3, '0')}.webp`
  }, [])

  // Draw the closest loaded frame and move the overlay to that same frame
  const render = useCallback(() => {
    const list = frames.current
    let i = -1
    for (let d = 0; d < FRAME_COUNT && i < 0; d++) {
      if (list[wanted.current - d]) i = wanted.current - d
      else if (list[wanted.current + d]) i = wanted.current + d
    }
    if (i < 0 || !list[0] || !view.current || i === drawn.current) return
    const ctx = canvas.current?.getContext('2d', { alpha: false })
    if (!ctx) return // the fallback image and frame-1 hotspots stay in place
    drawScene(ctx, list[0], list[i], i, view.current)
    drawn.current = i
    connectRef.current?.()
    canvas.current.dataset.frame = i
    FLOORS.forEach(({ level: l }) => {
      shapes.current[l]?.setAttribute('points', outline(i, l))
      const pin = pins.current[l]
      if (!pin) return
      const [x, y] = marker(i, l)
      pin.style.left = `${x}%`
      pin.style.top = `${y}%`
    })
  }, [])

  // Camera. Two framings, blended by `settle` while the hero scrolls out:
  //  hero   : building right of the copy (above it on portrait screens)
  //  floors : building centred between the floating cards (above them on portrait screens)
  // Sizes are measured only when the layout changes; scrolling then only moves composited layers.
  const place = useCallback(() => {
    const m = layout.current
    if (!m) return
    const t = settle.current
    const e = t * t * (3 - 2 * t) // ease in and out, like a camera on a rail
    const [scale, x, y] = m.from.map((v, k) => lerp(v, m.to[k], e))
    box.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`
    spots.current.style.setProperty('--unscale', 1 / scale) // markers keep their size
    bottomFade.current.style.opacity = y + (FRAME_H + BOTTOM) * scale < m.h - 1 ? 1 : 0
    wash.current.style.opacity = 1 - e
    grade.current.style.opacity = e
    if (sunset.current) {
      const dusk = 1 - ramp(t, 0.04, 0.4)
      sunset.current.style.opacity = dusk
      sunset.current.style.visibility = dusk > 0 ? '' : 'hidden'
    }
    const ready = ramp(t, 0.34, 0.6) // the selected floor lights up once the sunset has cleared
    spots.current.style.opacity = ready
    spots.current.style.visibility = ready > 0.5 ? '' : 'hidden'
  }, [])

  // Gold line from the selected floor to its information card
  const connect = useCallback(() => {
    const m = layout.current
    if (!m || !link.current) return
    link.current.style.display = m.card ? '' : 'none'
    if (!m.card) return
    const [, , bx, by] = slabLine(Math.max(0, drawn.current), useStore.getState().level + 0.42)
    const [scale, x, y] = m.to
    const cy = Math.min(m.card.bottom, Math.max(m.card.top, by * scale + y))
    const ex = (m.card.left - x) / scale
    link.current.setAttribute('points', `${bx},${by} ${lerp(bx, ex, 0.5)},${by} ${lerp(bx, ex, 0.7)},${(cy - y) / scale} ${ex},${(cy - y) / scale}`)
  }, [])

  useEffect(() => {
    const measure = () => {
      const el = stage.current
      const panel = panelRef.current
      if (!el || !panel) return
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || h <= 0) return // hidden window
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0
      const portrait = w < 1024 && window.innerHeight > window.innerWidth
      const copy = document.querySelector('[data-hero-copy]')
      const copyTop = copy ? copy.parentElement.offsetTop + copy.offsetTop - nav : h * 0.4
      el.style.setProperty('--copy-top', `${copyTop}px`)
      // vertical position: air above the roof; if the scene is shorter than the screen, more sky
      const air = (s) => Math.min(TOP * s, Math.max(AIR * s, h - (FRAME_H + BOTTOM) * s))
      const framed = (s, centre) => [s, centre - BUILDING_X * s, air(s)]
      let from, to, card = null
      if (portrait) {
        const fill = (space, low) => Math.min(space / (AIR + low), (w - 20) / BUILDING_W)
        const hero = fill(copyTop + 6, BUILDING_BOTTOM)
        const floors = fill(Math.max(200, panel.offsetTop - 8), LOWEST_Y)
        from = [hero, Math.max(w / 2, w - SUNSET.right * SUNSET.k * hero) - BUILDING_X * hero, AIR * hero]
        to = [floors, w / 2 - BUILDING_X * floors, AIR * floors]
      } else {
        const full = h / (AIR + FRAME_H + BOTTOM)
        const [left, right] = panel.children
        const split = window.innerWidth >= SPLIT
        const a = split ? panel.offsetLeft + left.offsetLeft + left.offsetWidth + 24 : 12
        const b = split ? panel.offsetLeft + right.offsetLeft - 24 : panel.offsetLeft - 28
        const fit = h < 480 ? (h - 72) / (AIR / 2 + LOWEST_Y + 40) : full // small phones: 72 is the action bar
        // hero: roof just below the header line, water in front, right edge of the picture on the screen edge
        const H = h + nav
        const water = H * 0.075
        const s = Math.min((H - nav * 0.86 - water) / 725, (w * (w < SPLIT ? 0.42 : 0.47)) / 612) / SUNSET.k
        from = [s, w - (SUNSET.right * SUNSET.k + BUILDING_X) * s, h - water - BUILDING_BOTTOM * s]
        to = framed(Math.min(fit, (b - a) / (BUILDING_RIGHT - BUILDING_LEFT)), (a + b) / 2 - 12)
        if (h < 480) to[2] = (AIR / 2) * to[0]
        if (split) {
          const top = panel.offsetTop + right.offsetTop
          card = { left: panel.offsetLeft + right.offsetLeft, top: top + 28, bottom: top + right.offsetHeight - 28 }
        }
      }
      layout.current = { w, h, from, to, card }
      // the scene reaches past both screen edges in either framing; its resolution follows the size on screen
      const reach = (f) => Math.ceil((Math.max(0, f) + 24) / 20) * 20
      const left = reach(Math.max(from[1] / from[0], to[1] / to[0]))
      const right = reach(Math.max((w - from[1]) / from[0], (w - to[1]) / to[0]) - FRAME_W)
      const need = Math.max(from[0], to[0]) * Math.min(window.devicePixelRatio || 1, 2)
      const res = Math.min(1, Math.max(0.4, Math.ceil(need * 10) / 10))
      const v = view.current
      if (!v || v.left !== left || v.right !== right || v.res !== res) {
        view.current = { left, right, res }
        const width = left + FRAME_W + right
        canvas.current.width = Math.round(width * res)
        canvas.current.height = Math.round(SCENE_H * res)
        Object.assign(canvas.current.style, { left: `${-left}px`, width: `${width}px` })
        Object.assign(bottomFade.current.style, { left: `${-left}px`, width: `${width}px` })
        drawn.current = -1
        render()
      }
      place()
      connect()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(stage.current)
    ro.observe(panelRef.current)
    for (const card of panelRef.current.children) ro.observe(card)
    const copy = document.querySelector('[data-hero-copy]')
    if (copy) ro.observe(copy)
    return () => ro.disconnect()
  }, [connect, panelRef, place, render])

  useEffect(() => { connectRef.current = connect; connect() }, [connect, level])

  // Load frames once the first screen has settled, a few at a time
  useEffect(() => {
    let cancelled = false
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const queue = still ? [0] : loadOrder(navigator.connection?.saveData ? 4 : 1)
    const next = () => {
      if (cancelled || !queue.length) return
      const i = queue.shift()
      load(url(i))
        .then((frame) => {
          if (cancelled) return
          frames.current[i] = frame
          render()
        })
        .catch(() => {}) // a missing frame is skipped: the nearest loaded one is shown
        .finally(next)
    }
    const start = () => { for (let k = 0; k < 6; k++) next() }
    let idle
    const schedule = () => {
      idle = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 300)
    }
    if (document.readyState === 'complete') schedule()
    else window.addEventListener('load', schedule, { once: true })
    return () => {
      cancelled = true
      window.removeEventListener('load', schedule)
      if (window.cancelIdleCallback) cancelIdleCallback(idle)
      else clearTimeout(idle)
      frames.current = []
      drawn.current = -1
    }
  }, [render, url])

  // Scroll position → frame. The stage is held by position: sticky behind the hero and Floors,
  // which pins it without the spacer that would shift the site's other scroll triggers.
  useEffect(() => {
    const section = sectionRef.current
    const setCovered = useStore.getState().setCovered
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        start: 0, end: heroExit,
        onUpdate: (st) => { settle.current = st.progress; place() },
        onRefresh: (st) => { settle.current = st.progress; place() },
      })
      // the 3D scene is hidden behind the hero and this stage; wake it just before it is revealed
      // and rest again once the sections from Amenities down, which have their own backgrounds, cover it
      let shown
      let lower
      const update = () => setCovered(!(shown?.progress > 0) || lower?.progress > 0)
      shown = ScrollTrigger.create({ trigger: section, start: 'bottom 115%', end: 'max', onToggle: update, onRefresh: update })
      lower = ScrollTrigger.create({ trigger: '#amenities', start: 'top -20%', end: 'max', onToggle: update, onRefresh: update })
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const state = { frame: 0 }
      gsap.to(state, {
        frame: FRAME_COUNT - 1,
        ease: 'none',
        onUpdate: () => {
          wanted.current = Math.round(state.frame)
          render()
        },
        scrollTrigger: { trigger: section, start: 0, end: 'bottom bottom', scrub: 0.6 },
      })
    })
    return () => {
      ctx.revert()
      setCovered(true)
    }
  }, [place, render, sectionRef])

  // the first frame fills the whole scene as soon as it arrives, before the others load
  const first = (img) => {
    if (frames.current[0]) return
    frames.current[0] = img
    render()
  }

  return (
    <div ref={stage} className="sticky top-[var(--nav-h)] h-[calc(100svh-var(--nav-h))] overflow-x-clip bg-navy-950 [clip-path:inset(calc(-1*var(--nav-h))_0_0_0)]">
      <div ref={box} style={{ width: FRAME_W, height: FRAME_H }} className="absolute top-0 left-0 origin-top-left will-change-transform">
        <img
          ref={(el) => { if (el?.complete && el.naturalWidth) first(el) }}
          onLoad={(e) => first(e.currentTarget)}
          src={url(0)} alt="" width={FRAME_W} height={FRAME_H} className="absolute inset-0 h-full w-full" />
        <canvas ref={canvas} aria-hidden="true" style={{ top: -TOP, height: SCENE_H }} className="absolute max-w-none" />
        <div ref={bottomFade} style={{ bottom: -BOTTOM - 2 }} className="absolute h-[200px] bg-gradient-to-b from-transparent to-navy-950 opacity-0" />
        {plate !== 'failed' && (
          <div ref={sunset} style={sunsetStyle} className="hero-sunset absolute will-change-[opacity]">
            <img data-hero-plate src="./hero/sunset.webp" alt="Aurelia tower on the waterfront at sunset" width={SUNSET.w} height={SUNSET.h} fetchpriority="high"
              ref={(el) => { if (el?.complete && el.naturalWidth && plate === 'loading') setPlate('ready') }}
              onLoad={() => setPlate('ready')} onError={() => setPlate('failed')}
              style={{ width: SUNSET.w * SUNSET.k }}
              className={`absolute top-0 right-0 h-full max-w-none transition-opacity duration-700 ${plate === 'ready' ? 'opacity-100' : 'opacity-0'}`} />
          </div>
        )}
        <div ref={spots} className="absolute inset-0">
        <svg viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id="floor-gold" x1="0" x2="1">
              <stop offset="0" stopColor="#ecd7a6" stopOpacity=".5" />
              <stop offset=".5" stopColor="#d8b878" stopOpacity=".34" />
              <stop offset="1" stopColor="#c9a462" stopOpacity=".5" />
            </linearGradient>
          </defs>
          <polyline ref={link} className="floor-link" />
          {FLOORS.map(({ level: l }) => (
            <polygon
              key={l}
              ref={(el) => (shapes.current[l] = el)}
              points={outline(Math.max(0, drawn.current), l)}
              className={`floor-shape ${l === level ? 'is-selected' : hover === l ? 'is-hover' : ''}`}
              onClick={() => setLevel(l)}
              onPointerEnter={() => setHover(l)}
              onPointerLeave={() => setHover(null)}
            />
          ))}
        </svg>
        {FLOORS.map(({ level: l, name }) => {
          const [x, y] = marker(Math.max(0, drawn.current), l)
          return (
            <button
              key={l}
              ref={(el) => (pins.current[l] = el)}
              type="button"
              aria-label={`Select level ${l}, ${name}`}
              aria-pressed={l === level}
              onClick={() => setLevel(l)}
              onPointerEnter={() => setHover(l)}
              onPointerLeave={() => setHover(null)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="floor-pin"
            >
              {l === level && <span className="hotspot-ring absolute h-8 w-8 rounded-full border border-gold-light" />}
              <span className={`floor-pin-dot ${l === level ? 'is-selected' : ''}`}>{l}</span>
            </button>
          )
        })}
        </div>
      </div>
      <div ref={grade} className="stage-grade pointer-events-none absolute inset-0" />
      <div ref={wash} className="stage-wash pointer-events-none absolute inset-x-0 -top-[var(--nav-h)] bottom-0" />
    </div>
  )
}
