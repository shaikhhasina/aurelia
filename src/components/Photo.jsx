import { useState } from 'react'
import { unsplashUrl } from '../data'

// Responsive, lazy-loaded WebP photo.
//  img : local name → ./images/<img>-800.webp & -1600.webp   (preferred)
//  id  : an Unsplash photo id (served as WebP from Unsplash's CDN)
//  src : any single image URL
export default function Photo({ img, id, src, alt, sizes = '(min-width: 1024px) 50vw, 100vw', pos = 'center', ratio = 0.66, eager = false }) {
  const [state, setState] = useState('loading')
  const widths = [480, 800, 1200, 1600]
  const srcSet = img
    ? `./images/${img}-800.webp 800w, ./images/${img}-1600.webp 1600w`
    : id ? widths.map((w) => `${unsplashUrl(id, w, Math.round(w * ratio))} ${w}w`).join(', ') : undefined
  if (img) src = `./images/${img}-1600.webp`
  if (state === 'error') return null
  return (
    <img
      className="photo"
      src={src || unsplashUrl(id, 1200, Math.round(1200 * ratio))}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      width="1200"
      height={Math.round(1200 * ratio)}
      style={{ objectPosition: pos }}
      data-loaded={state === 'loaded'}
      onLoad={() => setState('loaded')}
      onError={() => setState('error')}
    />
  )
}
