# Aurelia Luxury Residences — Scroll-driven 3D Real Estate Demo

A single-page luxury real estate site. One 3D canvas stays on screen the whole time. As you scroll, the camera flies from the waterfront tower to the selected floor, then over a furnished dollhouse view of the apartment, through the rooms at eye level, and back out over the amenities.

**Stack:** React 18 + Vite 5 · Three.js · React Three Fiber · Drei · @react-three/postprocessing · GSAP ScrollTrigger · Tailwind CSS v4 · Zustand

---

## Run locally

Requires **Node.js 18+** (20 LTS or newer recommended).

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build and preview:

```bash
npm run build      # outputs to /dist
npm run preview    # http://localhost:4173
```

Add `?lite` to the URL to force the low-power mode (no reflections, shadows or bloom).

## Deploy to Vercel

**Option A: Dashboard**
1. Push this folder to a GitHub, GitLab or Bitbucket repository.
2. On vercel.com choose **Add New → Project** and import the repo.
3. Vercel detects Vite automatically: build command `npm run build`, output directory `dist`. Click **Deploy**.

**Option B: CLI**
```bash
npm i -g vercel
vercel          # first deploy (creates a preview URL)
vercel --prod   # promote to production
```

`vercel.json` already sets the framework and long-term caching for hashed assets.

---

## The scroll story

| Section | Story position `s` | What the camera does |
|---|---|---|
| 1 Hero | 0 → 1 | Shares one pinned building with Floors (`src/sections/BuildingStory.jsx`). The orbit starts with the first scroll while the copy fades. The 3D scene loads behind it, then rests |
| 2 Floors | 1 → 2 | Pinned building orbit: 48 video frames scrubbed by scroll, with clickable gold floor hotspots. The 3D scene rests behind it and moves to the dollhouse view |
| 3 Floor plan | 2 → 3 | Floors above lift away, the city fades to navy, and the furnished residence orbits as a dollhouse with clickable room hotspots |
| 4 Walkthrough | 3 → 4 | Drops to eye level: living → dining → kitchen → hallway → master bedroom → balcony |
| 5 Amenities | 4 → 5 | Flies out over the podium pool deck and gardens |
| 6 Configurations | 5 → 6 | Wide orbit of the tower |
| 7 Contact | 6 → 7 | Front view across the water |

How it works:
- `src/scroll.js` builds one scrubbed GSAP ScrollTrigger timeline that maps page scroll to `story.s`. Each section's segment is proportional to its height, so the animation reverses naturally when scrolling up.
- `src/three/storyMath.js` holds all camera keyframes (`keyframes()`) and the mode blends (`modes()`). Edit these to change the choreography.
- `src/three/Experience.jsx` → `CameraRig` samples the keyframes every frame and damps the camera toward them.

## Building orbit (Floors section)

- `src/components/BuildingSequence.jsx` draws `public/frames/building/` on a canvas. Scrolling down plays the frames forward, scrolling up plays them in reverse. No video or audio is played.
- There are 48 frames in two sizes: 1280 px (about 3.7 MB) and 960 px for screens up to 820 px wide (about 2.4 MB). They load after the first screen, coarse to fine, and the closest loaded frame is shown. Frame 1 is also a plain image, used as the fallback and for `prefers-reduced-motion`.
- `src/config/buildingTrack.js` holds the building's position in every frame. The highlight and hotspots read it, so **a new video needs new tracking values**.
- To export the frames again from `public/videos/building-orbit.mp4`:

```bash
ffmpeg -i public/videos/building-orbit.mp4 -an -vf "fps=12" -frames:v 48 -c:v libwebp -quality 74 -compression_level 6 -preset photo public/frames/building/1280/frame-%03d.webp
ffmpeg -i public/videos/building-orbit.mp4 -an -vf "fps=12,scale=960:-2:flags=lanczos" -frames:v 48 -c:v libwebp -quality 72 -compression_level 6 -preset photo public/frames/building/960/frame-%03d.webp
```

## Project structure

```
src/
  App.jsx                 page layout, WebGL detection, reveal/parallax animations
  scroll.js               GSAP ScrollTrigger → story position
  store.js                shared state (selected floor, active room, etc.)
  data.js                 ALL sample content: floors, rooms, amenities, prices, contact
  config/assets.js        ★ replaceable GLB model slots
  components/             Nav (blurs on scroll), CtaDock (floating Visit / Brochure / WhatsApp),
                          SectionHeading, Photo (responsive lazy WebP), Icons, StaticBackdrop (no-WebGL fallback)
  sections/               Hero, Floors, FloorPlan, Walkthrough, Amenities, Configurations, Contact, Footer
  three/
    Experience.jsx        persistent <Canvas>, camera rig, lights, environment, post-processing
    World.jsx             sky shader, water reflections, skyline, city lights, palms, podium & pool
    Tower.jsx             procedural 30-storey tower, floor highlight, floor callout
    Apartment.jsx         furnished residence shell, hotspots, room highlight, interior lights
    Furniture.jsx         procedural furniture (curved sofa, dining set, beds, kitchen, baths …)
    materials.js          interior materials (marble, oak, walnut, boucle, brass, glass …)
    textures.js           procedural canvas textures (no downloads)
public/brochure.pdf       sample brochure for the "Download Brochure" button
```

## The 3D scene

- **Tower** (`three/Tower.jsx`): 30 storeys at true scale (3.6 m floor-to-floor). Each storey has a wraparound balcony slab with a warm-lit soffit line, a frameless glass balustrade with a bronze top rail, reflective glazing with varied lit interiors, and warm-lit travertine piers. Every storey is its own group, so the floors above the chosen residence can lift away for the dollhouse view.
- **Setting** (`three/World.jsx`): a dusk sky with clouds and a western afterglow. Water reflects the scene in real time (plain reflective water in low-power mode). A curved stone promenade with glass balustrade, lamps and palms. Landscaped grounds, canopy trees and streets. A podium with a stone colonnade, lit lobby and entrance canopy. The distant skyline across the bay is merged into one draw call, with window textures scaled to each building's real size.
- **Light**: hemisphere sky fill, a warm rim light from the afterglow, and a dusk environment for reflections. Bloom applies only to genuine light sources (soffits, lamps, uplights).

## Your tower model (GLB)

The tower is your Sketchfab model, `public/models/aurelia-tower-stack.glb`, set in `ASSETS.towerStack` in `src/config/assets.js`. It is shown at its real height: a podium plus 10 residential storeys and a roof, about 53 m tall. The human figure in the original file was removed, and the model was compressed from 18.7 MB to 1.7 MB with meshopt; the decoder is bundled, so nothing loads from a CDN.

- **Fitting:** `TOWER_STACK` holds the storey height in model units (`floorPeriod`), where the storeys start (`bandStart`, `floorSurface`), the scale (`scaleY`, `scaleXZ`, the plate is widened ×1.22 so the furnished residence fits), the centring offset and the height in metres. The exterior camera shots scale with `heightM`.
- **Materials:** the model has no textures, so `three/StackedTower.jsx` gives it warm travertine, bronze, glass railings and glazing that shows lit interiors at dusk.
- **Floor-lift effect:** the model is cut into podium, storeys and roof. The storeys are drawn with instancing, so the chosen storey can glow gold and the storeys above can lift away for the dollhouse view. Parts taller than one storey (such as full-height columns) are kept separate and stretch to follow.
- **Residence levels:** the floor selector offers levels 5, 7, 9 and 11 (`FLOORS` in `src/data.js`); prices list levels 3 to 11.

**Licence:** check the licence on the model's Sketchfab page. If it is CC BY, add the author's credit (for example in the footer) before you publish the site.

Other tower options stay in the project: set `ASSETS.towerStack = null` to use the dusk render (`public/images/tower-dusk.webp`), and also `ASSETS.towerImage = null` for the procedural tower.

## Using a GLB tower model

To use a different single-piece `.glb` model instead:

1. Compress it with `npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 2048`. The meshopt decoder is bundled, so nothing loads from a CDN.
2. Put it in `public/models/`, set `ASSETS.tower` in `src/config/assets.js`, and set `ASSETS.towerStack = null`.
3. Adjust `TOWER_GLB` (height in metres and the dusk window-glow strength) to taste.

The model is drawn in three parts with clipping planes, so the gold floor highlight, the floors lifting away and the dollhouse reveal still work. The procedural tower shows while the model loads.

## Replaceable assets ★

Everything 3D is **procedural**: built in code with generated textures, so the site has no model downloads and no loading screen. To use licensed architectural models instead:

1. Put optimised `.glb` files in `public/models/`.
2. Set the matching path in **`src/config/assets.js`** (`tower`, `apartment`, …). Any slot left `null` keeps the procedural version.
3. Use metres, Y-up. The tower origin is at ground centre. The apartment origin is at floor-level centre, about 24 × 16 m, with the balcony toward +Z.
4. Compress first: `npx gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`

Other things you can swap:
- **Textures:** `src/three/textures.js` and `materials.js`. Replace the canvas textures with photographic PBR maps.
- **Amenity photos:** `public/images/<name>-800.webp` and `<name>-1600.webp` (16:9). Replace both files to change a photo; the names are set by `img` in `AMENITIES` in `src/data.js`. `<Photo>` serves the right size with `srcset` and lazy loading. It also still accepts an Unsplash id (`id`) or any URL (`src`).
- **Artwork in the apartment:** `Art()` in `Apartment.jsx`.

## Content to replace before going live

All of it lives in `src/data.js`:
- `PROJECT.whatsapp` is a placeholder number (`919999999999`). Set the real sales number: country code + number, digits only.
- Phone, email, RERA number, floors, prices, areas and amenity copy are **sample data**.
- The enquiry form validates and shows a success state, but it does not send anything yet. Connect it in `src/sections/Contact.jsx` → `submit()` (for example a Vercel serverless function, Formspree or your CRM).
- `public/brochure.pdf` is a placeholder. Replace it with the real brochure.

## Typography

- **Cormorant Garamond** (headings) and **Montserrat** (body, navigation, buttons), self-hosted via `@fontsource`.
- Scale (see `src/index.css`): hero 80–88 px desktop / about 42 px mobile, section headings `.h-section` 48–56 px, card headings `.h-card` 28–32 px, body `.body-copy` 15–16 px at 1.75 line height.
- `.gold-italic` gives the champagne-gold italic highlight used on selected heading words.

## Call-to-action buttons

- **Book a Visit:** nav, hero, amenities, pricing rows and the floating dock all scroll to the enquiry form (pricing rows also preselect the configuration).
- **Download Brochure:** links to `PROJECT.brochure` (`public/brochure.pdf`).
- **WhatsApp:** every WhatsApp link uses `whatsappLink()` in `src/data.js`; the form version includes the visitor's details and visit date.

## Header & hero

- **Header** (`src/components/Nav.jsx`): sticky ivory bar (#F5F1E8), navy links (#101D32), champagne-gold accents (#C9A66B) and a rectangular Book a Visit button. On phones the links open in an ivory full-screen menu.
- **Hero** (`src/sections/Hero.jsx`): copy on the left, the 3D building on the right, and an ivory feature strip at the bottom (Waterfront Living · Private Residences · Exceptional Amenities). The header and strip heights are `--nav-h` and `--bar-h` in `src/index.css`, so everything fits the first screen.
- **3D setting**: golden-dusk sky, hazy headlands instead of a toy skyline, palms and clipped shrubs instead of low-poly trees. The hero camera is the first keyframe in `src/three/storyMath.js`.
- **Lower sections and photo fallback**: Location, Pricing and Contact use the last orbit frame as their background (`src/components/SectionBackdrop.jsx`). The same frame shows when WebGL is unavailable (`StaticBackdrop.jsx`). Add `?nowebgl` to the address to preview it.

## Floor plan images

The 3 BHK plan in the Pricing section is an image (`public/images/plans/plan-3bhk-800.webp` and `-full.webp`) with click-to-zoom and a full-screen viewer (`src/components/PlanViewer.jsx`). To add one for another plan, put `plan-<id>-800.webp` and `plan-<id>-full.webp` in that folder and add `planImg: { src: 'plans/plan-<id>', w, h }` to that plan in `CONFIGS` (`src/data.js`). Plans without an image keep the interactive drawing.

## Performance & fallbacks

- **Low-power mode** turns on automatically on screens ≤ 820 px, or on devices with ≤ 4 CPU cores or ≤ 4 GB memory. It disables water reflections, shadows and bloom, and lowers pixel ratio.
- A frame-rate monitor lowers resolution, bloom, reflections and shadows on slower graphics, and raises them again when there is headroom.
- **No WebGL** (or if the 3D scene crashes): the photographic hero replaces the canvas and all content still works.
- Scroll reveals (heading line masks, fades, clip-path photo wipes) use GSAP ScrollTrigger batches and run once per element. `prefers-reduced-motion` turns them off.
- Three.js, R3F and GSAP are split into separate cached chunks. The 3D scene is lazy-loaded.

## Hero

The hero opens on `public/hero/sunset.webp` and dissolves into the scroll-driven building video (`src/components/BuildingSequence.jsx`).
The picture is 2422 x 1241: the original 1672 x 941 scene with extra sky and water added around it. If you replace it, update `SUNSET` in that file so its building still lines up with the one in the video.
