// Photographic backdrop, shown while the 3D scene loads and on devices without WebGL.
// Replace public/images/photos/hero-*.webp with the project's own render (keep the names).
export default function StaticBackdrop() {
  const base = './images/photos/hero'
  return (
    <div className="absolute inset-0 bg-[#0b1426]">
      <div className="absolute inset-x-0 top-[var(--nav-h)] bottom-[var(--bar-h)] overflow-hidden bg-[#2a2c48]">
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet={`${base}-portrait.webp`} />
        <source srcSet={`${base}-1280.webp 1280w, ${base}-1920.webp 1920w, ${base}-2560.webp 2560w`} sizes="100vw" />
        <img src={`${base}-1920.webp`} alt="Luxury residences at dusk" className="kenburns absolute inset-0 h-full w-full object-cover object-[78%_center] max-[820px]:object-center" fetchPriority="high" decoding="async" />
      </picture>
      </div>
    </div>
  )
}
