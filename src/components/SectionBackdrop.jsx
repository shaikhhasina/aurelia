// The video building behind the lower sections (last frame of the orbit). The image is fixed to the
// screen and clipped to its section, so neighbouring sections share one still, continuous background.
export default function SectionBackdrop() {
  return (
    <div className="absolute inset-0 bg-navy-950 [clip-path:inset(0)]" aria-hidden="true">
      <img src="./frames/building/1280/frame-048.webp" alt="" width="1280" height="720" loading="lazy" decoding="async" className="fixed inset-x-0 top-[var(--nav-h)] h-[calc(100lvh-var(--nav-h))] w-full object-cover object-[36%_top]" />
    </div>
  )
}
