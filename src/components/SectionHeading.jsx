// Eyebrow + display title whose lines rise out of a mask when scrolled into view (see App.jsx)
export default function SectionHeading({ eyebrow, lines, intro, align = 'left', className = '', id }) {
  return (
    <div id={id} className={`${align === 'center' ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      <div className={`eyebrow flex items-center gap-4 ${align === 'center' ? 'justify-center' : ''}`} data-fade>
        <span className="h-px w-10 bg-gold" /> {eyebrow}
      </div>
      <h2 className="h-section mt-5 text-ivory" data-lines>
        {lines.map((l, i) => (
          <span key={i} className="line-mask"><span>{l}</span></span>
        ))}
      </h2>
      {intro && <p className={`body-copy mt-6 max-w-xl ${align === 'center' ? 'mx-auto' : ''}`} data-fade>{intro}</p>}
    </div>
  )
}
