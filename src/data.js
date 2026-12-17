// ─────────────────────────────────────────────────────────────
//  Sample content for the demo. Replace with real project data.
// ─────────────────────────────────────────────────────────────

export const PROJECT = {
  name: 'Aurelia',
  fullName: 'Aurelia Luxury Residences',
  tagline: 'Experience Luxury Beyond Imagination',
  location: 'Marine Promenade, Waterfront District',
  // Replace with the real sales WhatsApp number (country code + number, digits only)
  whatsapp: '919999999999',
  phone: '+91 99999 99999',
  email: 'sales@aurelia-residences.example',
  rera: 'RERA No. DEMO/2026/000000 (sample)',
  brochure: './brochure.pdf',
}

// Geometry constants shared by the 3D scene (metres)
export const PODIUM_H = 9
export const FLOOR_H = 3.6
export const TOWER_FLOORS = 30
export const levelToIndex = (level) => level - 3 // levels 1-2 are the podium
import { ASSETS, TOWER_IMAGE as TI, TOWER_STACK as TS } from './config/assets'
// With the tower render, residences sit on the render's own storeys
const imgScale = TI.heightM / (TI.groundPx - TI.roofPx)
export const imageFloorH = TI.floorPx * imgScale
export const floorBaseY = (index) => {
  if (ASSETS.towerStack) return (TS.floorSurface + index * TS.floorPeriod) * TS.scaleY
  if (!ASSETS.tower && ASSETS.towerImage) {
    const f = Math.round((index / 29) * (TI.floors - 1))
    return (TI.groundPx - TI.podiumTopPx + f * TI.floorPx) * imgScale
  }
  return PODIUM_H + index * FLOOR_H
}

export const FLOORS = [
  { level: 5, name: 'Residence A', type: '3 BHK', area: '2,180 sq ft', view: 'City & Bay', price: '₹ 4.1 Cr', status: 'Available' },
  { level: 7, name: 'Residence A', type: '3 BHK + Study', area: '2,450 sq ft', view: 'Bay Panorama', price: '₹ 4.9 Cr', status: 'Available' },
  { level: 9, name: 'Sky Residence', type: '4 BHK', area: '3,120 sq ft', view: 'Sea & Skyline', price: '₹ 6.8 Cr', status: '2 Left' },
  { level: 11, name: 'Crown Penthouse', type: '4 BHK Duplex', area: '4,600 sq ft', view: '360° Horizon', price: '₹ 11.5 Cr', status: 'On Request' },
]

// Apartment rooms. Coordinates are in the apartment's local metres
// (x: -12..12 west→east, z: -8..8 back→front; balcony z: 8..10.6)
export const ROOMS = [
  { id: 'living', name: 'Living Room', x: [-12, 0], z: [0, 8], dims: '12.0 × 8.0 m', ft: '39\'4" × 26\'3"', note: 'Floor-to-ceiling bay views' },
  { id: 'dining', name: 'Dining', x: [0, 6], z: [0, 8], dims: '6.0 × 8.0 m', ft: '19\'8" × 26\'3"', note: 'Seats eight' },
  { id: 'kitchen', name: 'Kitchen', x: [6, 12], z: [0, 8], dims: '6.0 × 8.0 m', ft: '19\'8" × 26\'3"', note: 'Island with breakfast bar' },
  { id: 'master', name: 'Master Bedroom', x: [-12, -5], z: [-8, -1.5], dims: '7.0 × 6.5 m', ft: '23\'0" × 21\'4"', note: 'Walk-in wardrobe' },
  { id: 'bath1', name: 'Master Bath', x: [-5, -1.5], z: [-8, -4.5], dims: '3.5 × 3.5 m', ft: '11\'6" × 11\'6"', note: 'Freestanding tub' },
  { id: 'bath2', name: 'Guest Bath', x: [-5, -1.5], z: [-4.5, -1.5], dims: '3.5 × 3.0 m', ft: '11\'6" × 9\'10"', note: 'Walk-in shower' },
  { id: 'bed2', name: 'Bedroom 2', x: [-1.5, 3.5], z: [-8, -1.5], dims: '5.0 × 6.5 m', ft: '16\'5" × 21\'4"', note: 'Bay-facing' },
  { id: 'bed3', name: 'Bedroom 3 / Study', x: [3.5, 8.5], z: [-8, -1.5], dims: '5.0 × 6.5 m', ft: '16\'5" × 21\'4"', note: 'Flexible use' },
  { id: 'foyer', name: 'Private Foyer', x: [8.5, 12], z: [-8, -1.5], dims: '3.5 × 6.5 m', ft: '11\'6" × 21\'4"', note: 'Private lift lobby' },
  { id: 'balcony', name: 'Balcony', x: [-12, 6], z: [8, 10.6], dims: '18.0 × 2.6 m', ft: '59\'1" × 8\'6"', note: 'Glass balustrade' },
]

// Amenity photography lives in /public/images/ as <img>-800.webp and <img>-1600.webp.
// To change a photo, replace both files (16:9, WebP) and keep the names, or point `img` at new ones.
// Amenity copy is descriptive only: no sizes, counts or services until the project confirms them.
export const AMENITIES = [
  { id: 'pool', img: 'pool', title: 'Infinity Pool', tag: 'Leisure', copy: 'An infinity-edge pool with a sun deck, set against open views of the water.', pos: 'center 60%' },
  { id: 'gym', img: 'gym', title: 'Modern Gymnasium', tag: 'Wellness', copy: 'A light-filled gymnasium for cardio, strength and free-weight training.', pos: 'center' },
  { id: 'garden', img: 'garden', title: 'Landscaped Gardens', tag: 'Outdoors', copy: 'Green, landscaped grounds with shaded paths and quiet places to sit.', pos: 'center' },
  { id: 'club', img: 'club', title: 'The Clubhouse', tag: 'Social', copy: 'A residents\' clubhouse with a lounge and spaces to gather and entertain.', pos: 'center' },
  { id: 'rooftop', img: 'rooftop', title: 'Rooftop Lounge', tag: 'Evenings', copy: 'A lounge at the top of the tower for evenings above the water.', pos: 'center' },
  { id: 'kids', img: 'kids', title: "Children's Play Area", tag: 'Family', copy: 'A dedicated outdoor play area for younger residents.', pos: 'center' },
]

// Responsive WebP URL for an Unsplash photo id
export const unsplashUrl = (id, w, h) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fm=webp&fit=crop&q=72&w=${w}${h ? `&h=${h}` : ''}`

// Pricing overview (sample)
// Location: destination types only. Add real travel times in `time` (e.g. '12 min') once
// confirmed from the site plan; entries without a time show the name only.
export const LOCATION = [
  { name: 'Central business district', time: '' },
  { name: 'International airport', time: '' },
  { name: 'Schools & universities', time: '' },
  { name: 'Hospitals & healthcare', time: '' },
  { name: 'Fine dining & retail', time: '' },
  { name: 'Marina & yacht club', time: '' },
]

export const PRICE_LIST = [
  { name: '2 BHK Residence', carpet: '1,240 sq ft', floors: 'Levels 3–6', price: '₹ 2.85 Cr', id: '2bhk' },
  { name: '3 BHK Residence', carpet: '1,780 sq ft', floors: 'Levels 5–8', price: '₹ 4.10 Cr', id: '3bhk' },
  { name: 'Sky Residence 4 BHK', carpet: '3,120 sq ft', floors: 'Levels 9–10', price: '₹ 6.80 Cr', id: '3bhk' },
  { name: 'Crown Penthouse', carpet: '4,600 sq ft', floors: 'Level 11 duplex', price: 'On request', id: 'penthouse' },
]

export const whatsappLink = (text = `Hello, I'm interested in Aurelia Luxury Residences. Please share details.`) =>
  `https://wa.me/${PROJECT.whatsapp}?text=${encodeURIComponent(text)}`

export const CONFIGS = [
  {
    id: '2bhk',
    title: '2 BHK Residence',
    carpet: '1,240 sq ft',
    saleable: '1,690 sq ft',
    price: '₹ 2.85 Cr',
    priceNote: 'onwards · all-inclusive (sample)',
    features: ['2 bedrooms with en-suite baths', 'Bay-facing living & dining', 'Deck balcony 9 m wide', 'Italian marble flooring'],
    rooms: [
      { name: 'Living & Dining', dims: '6.4 × 4.2 m', r: [10, 10, 52, 40] },
      { name: 'Kitchen', dims: '3.0 × 3.6 m', r: [62, 10, 28, 26] },
      { name: 'Master Bedroom', dims: '4.2 × 3.9 m', r: [10, 50, 36, 30] },
      { name: 'Bedroom 2', dims: '3.6 × 3.3 m', r: [56, 50, 34, 30] },
      { name: 'Bath', dims: '2.4 × 1.8 m', r: [62, 36, 28, 14] },
      { name: 'Balcony', dims: '9.0 × 1.8 m', r: [10, 82, 80, 8] },
    ],
  },
  {
    id: '3bhk',
    title: '3 BHK Residence',
    // furnished 2D plan image (public/images/plans/plan-3bhk-800.webp and -full.webp)
    planImg: { src: 'plans/plan-3bhk', w: 1254, h: 1254 },
    carpet: '1,780 sq ft',
    saleable: '2,450 sq ft',
    price: '₹ 4.10 Cr',
    priceNote: 'onwards · all-inclusive (sample)',
    features: ['3 bedrooms + private study', 'Island kitchen with utility', 'Wraparound balcony 18 m', 'Private lift lobby'],
    rooms: [
      { name: 'Living Room', dims: '7.2 × 4.8 m', r: [10, 10, 40, 36] },
      { name: 'Dining', dims: '3.6 × 4.8 m', r: [50, 10, 20, 36] },
      { name: 'Kitchen', dims: '3.6 × 4.8 m', r: [70, 10, 20, 36] },
      { name: 'Master Bedroom', dims: '4.5 × 4.0 m', r: [10, 50, 28, 30] },
      { name: 'Bedroom 2', dims: '3.6 × 4.0 m', r: [38, 50, 24, 30] },
      { name: 'Bedroom 3', dims: '3.6 × 4.0 m', r: [62, 50, 28, 30] },
      { name: 'Balcony', dims: '18 × 1.6 m', r: [10, 82, 80, 8] },
    ],
  },
]

export const WALK_STOPS = [
  { at: 0.12, title: 'Living Room', copy: 'A twelve-metre wall of glass frames the bay, so the view becomes part of the room.' },
  { at: 0.38, title: 'Dining', copy: 'A marble table for eight beneath a linear brass pendant, set beside the view.' },
  { at: 0.52, title: 'Kitchen', copy: 'Stone surfaces, integrated appliances and a waterfall island made for gathering.' },
  { at: 0.72, title: 'Master Bedroom', copy: 'A calm retreat in oak and linen with a walk-in wardrobe and spa bath.' },
  { at: 0.92, title: 'Balcony', copy: 'Step out onto a glass-edged deck and let the evening settle over the water.' },
]
