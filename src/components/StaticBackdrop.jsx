// Shown on devices without WebGL, and while the 3D scene loads: the building from the orbit video,
// dimmed so the text above it stays readable.
export default function StaticBackdrop() {
  return (
    <div className="absolute inset-0 bg-navy-950">
      <img src="./frames/building/1280/frame-048.webp" alt="" width="1280" height="720" decoding="async" className="absolute inset-x-0 top-[var(--nav-h)] h-[calc(100%-var(--nav-h))] w-full object-cover object-[36%_top]" />
      <div className="absolute inset-0 bg-navy-950/70" />
    </div>
  )
}
