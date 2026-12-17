// ─────────────────────────────────────────────────────────────────────────────
//  REPLACEABLE 3D ASSETS
//
//  Every model in this demo is procedural (built in code) so the site loads with
//  no downloads. To swap in licensed architectural models, drop .glb files into
//  /public/models/ and set the matching path below. The procedural version is
//  used whenever a value is null.
//
//  Models should be in metres, Y-up, and origin-centred as described below.
//  Compress with:  npx gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp
// ─────────────────────────────────────────────────────────────────────────────
export const ASSETS = {
  // Tower as a photoreal render (cut-out, dusk-graded WebP). Used when `tower` is null.
  // Shown on a plane facing the hero camera; camera moves stay near the render's viewpoint.
  towerImage: './images/tower-dusk.webp',
  // Whole residential tower. Any size/origin: it is scaled so its height fits the scene
  // (TOWER_GLB below) and centred on the ground. null = the procedural tower.
  // Compress first: npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp
  tower: null,            // e.g. './models/aurelia-tower.glb'
  // Tower stacked from a GLB with identical typical floors (see TOWER_STACK below). Takes priority.
  towerStack: import.meta.env.VITE_TOWER_URL || './models/aurelia-tower-stack.glb',
  // One furnished apartment floor. Origin at floor-level centre, 24 × 16 m, balcony toward +Z.
  apartment: null,        // e.g. '/models/residence-a.glb'
  // Individual furniture pieces (origin at floor centre of each piece)
  sofa: null,             // curved living-room sofa
  diningSet: null,        // table + 8 chairs
  bed: null,              // king bed with headboard
  // Surrounding skyline buildings (single building, will be instanced)
  skylineBuilding: null,
}

// How the tower model is fitted into the scene (metres)
export const TOWER_GLB = {
  height: 129, // model height after scaling (roof ≈ 120 m, crown above)
  windowGlow: 1, // warm lit-window strength at dusk (0 = off)
}

// Calibration of the tower render (pixels in the 1024 × 1536 source image)
export const TOWER_IMAGE = {
  width: 1024,
  height: 1536,
  groundPx: 1500, // y of the ground line at the front corner
  roofPx: 15, // y of the roof edge
  centerPx: 505, // x of the building's centre line
  podiumTopPx: 1293, // y where the residential floors begin
  floorPx: 54.3, // height of one storey in the image
  floors: 22, // residential storeys visible in the render
  heightM: 127, // real height, ground to roof (sets the scale)
  planeZ: 13.5, // the plane sits just in front of the residence model
  yaw: 0.12, // radians: faces the hero camera
}

// Stacked tower: calibration of the Sketchfab model "residential complex modern apartment
// building" (model units, Y-up). One typical storey is repeated to `floors` storeys.
export const TOWER_STACK = {
  floorPeriod: 1.933, // height of one storey in the model
  bandStart: 7.3, // model y where the repeated storey slice starts
  floorSurface: 7.45, // model y of that storey's floor
  bandsInModel: 9, // typical storeys in the original model above bandStart
  floors: 9, // typical storeys: 9 = the model's real height (12 levels, ≈ 53 m); raise to stack more
  scaleY: 1.862, // storey = 3.6 m
  scaleXZ: 2.27, // slightly wider plate (≈ 25 × 27 m) so the residence fits
  heightM: 53, // finished height, used to frame the camera shots
  center: [6.22, -8.39], // model x, z of the building's centre
  windowGlow: 1.35, // warm lit-interior strength at dusk
}
