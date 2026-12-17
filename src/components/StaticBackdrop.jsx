// Lightweight backdrop used while the 3D scene loads and on devices without WebGL.
export default function StaticBackdrop() {
  const floors = Array.from({ length: 30 })
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: 'linear-gradient(180deg,#09122a 0%,#1d3f7d 45%,#6d8fc8 72%,#e0b48f 80%,#122340 81%,#0a1428 100%)' }}>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {[[60, 420, 140], [230, 520, 110], [380, 470, 90], [1120, 470, 120], [1270, 380, 150], [1450, 500, 110]].map(([x, y, w], i) => (
          <rect key={i} x={x} y={y} width={w} height={730 - y} fill="#7d93b4" opacity="0.55" />
        ))}
        <g>
          {floors.map((_, i) => (
            <g key={i}>
              <rect x="706" y={140 + i * 19} width="188" height="16" rx="5" fill={i % 7 === 3 ? '#e9c88e' : '#4f7fc3'} opacity={0.95} />
              <rect x="698" y={156 + i * 19} width="204" height="3" rx="1.5" fill="#eef0f2" />
            </g>
          ))}
          <rect x="694" y="96" width="212" height="44" rx="8" fill="none" stroke="#eef0f2" strokeWidth="3" />
          <rect x="712" y="104" width="176" height="30" rx="4" fill="#ffd9a6" opacity="0.8" />
        </g>
        <rect x="520" y="712" width="560" height="22" rx="6" fill="#f3dcb5" opacity="0.9" />
        <rect x="0" y="732" width="1600" height="168" fill="#13294a" />
        <rect x="760" y="732" width="80" height="168" fill="url(#refl)" opacity="0.35" />
        <defs>
          <linearGradient id="refl" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#7fa6dd" />
            <stop offset="1" stopColor="#13294a" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  )
}
