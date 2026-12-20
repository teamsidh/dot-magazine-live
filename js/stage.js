// DOT. Magazine · the WebGL stage.
//
// One fixed, transparent canvas that sits BETWEEN two DOM layers: giant mastheads are under it and must show
// through wherever a picture is transparent; captions and line-work are above it. Everything is drawn with
// premultiplied alpha. Raw WebGL2, with a WebGL1 fallback. No library.
//
// Two programs:
//   'cover'  the tower picture: image-space camera, luminance pseudo-depth pointer parallax, raking light,
//            paper grain, edge feather to paper and the circular reveal from its sun (ported from v3).
//   'world'  the fifteen room pictures as sprites in world units. A room that is still "in print" is a
//            halftone of round dots in its floor's ink, sun included (a pale disc with a firmer rim). When
//            the dot lights the sun (`lit` 0 → 1) the sun alone turns to true colour; as the room is built
//            (`built` 0 → 1) full colour develops outwards from it: dots swell, bridge and open into the picture.
//            A sprite with no texture yet draws only a flat disc in its tone where its sun will be.
//
// Coordinates. World: x right, y DOWN, any unit. Screen: CSS px from the top-left of the canvas.
//   sx = (x - view.x) * view.unit + width / 2      sy = (y - view.y) * view.unit + height / 2
//
// Nothing here allocates per frame, and render() draws only when something it shows has changed.

const LUMA = [0.299, 0.587, 0.114];

/** The look. Every number the shaders use, in one place. `stage.look` is a live copy you may tune. */
export const LOOK = {
  // ── halftone ("in print") ──────────────────────────────────────────────────────────────────────
  angle: 30,            // screen angle in degrees. The grid is fixed to the picture and centred on its sun.
  paperCut: 0.035,      // darkness (0 = paper, 1 = black) below this prints no dot of its own
  tone: 0.8,            // tone curve: printed coverage = toneGain * darkness^tone (mid sandstone ≈ 45%)
  toneGain: 1.25,       // levels: scales that coverage (clamped to 1)
  toneHi: 1.0,          // levels: darkness that already prints solid (white point of the ink)
  crisp: 1.0,           // local contrast: each dot is pushed away from the tone of its wider neighbourhood by this much
  minCover: 0.12,       // matted pictures: at least this coverage wherever the picture is opaque, so white walls still print
  shadow: 0.5,          // translucent pixels (the soft cast shadow) print at this fraction of their darkness
  dotMax: 0.575,        // dot radius = dotMax * sqrt(coverage), in cells (0.564 makes coverage exact; 0.5 = neighbours touch)
  gain: 0.06,           // ink gain: dots closer than about half of this (in cells) bridge with a soft neck
  toneLod: -0.8,        // mip bias of the tone taps; 0 = one texel per cell (softest), negative = more detail
  edge: 0.72,           // half width of a dot's anti-aliased edge, in device px
  minDot: 0.9,          // a dot is never drawn smaller than this radius (device px): it fades instead of flickering
  flat: [2.4, 4.6],     // device px per cell: below the first the screen is a flat tint, above the second it is dots
  // ── the sun before the dot lights it (`lit` = 0) ───────────────────────────────────────────────
  sunPale: 0.13,        // coverage printed inside the unlit sun disc (its orange would otherwise print as a heavy blot)
  sunRim: 0.46,         // coverage of the ring of dots at its rim
  sunRimCells: 1.15,    // width of that rim, in cells
  sunKey: [0.26, 0.44], // how near #E8490F a pixel must be to count as sun (rgb distance: all sun … none)
  sunOnly: 0.04,        // `built` over which the sun-only rule lets go: at rest whatever stands in front of the lit sun stays in print
  litIn: 0.15,          // `lit` over which the colour disc opens from nothing
  placeholder: 0.3,     // a sprite with no texture yet: opacity of the flat tone disc drawn at its sun (0 = draw nothing)
  // ── development frontier ───────────────────────────────────────────────────────────────────────
  sunPad: 1.03,         // the colour disc at rest is this much larger than the sun, so the sun's own edge is clean
  restBand: 1.25,       // width of the frontier at rest, in cells
  band: 0.17,           // width of the frontier while developing, in picture heights ...
  bandCells: 4.5,       // ... but never fewer cells than this
  bandIn: 0.10,         // `built` over which the frontier widens from restBand to band and its noise fades in
  noise: 0.045,         // how far the frontier wanders, in picture heights
  noiseFreq: [3.1, 8.3],// two octaves of that wander, in cycles per picture height
  jitter: 0.24,         // each cell develops a little early or late (fraction of the band)
  swell: 0.42,          // ink dots grow by this much just ahead of the colour ...
  swellAt: 0.36,        // ... reaching it at this point of the band (0 = outer edge, 1 = full colour)
  inkOut: 0.66,         // ... and the ink is gone by this point
  colourIn: 0.10,       // colour dots start to open at this point of the band ...
  colourFull: 0.80,     // ... and have merged into the picture by this point
  colourDot: 0.74,      // radius of a fully open colour dot, in cells (0.707 covers the cell)
  colourGoo: 0.26,      // how softly neighbouring colour dots flow together (cells)
  floor: 0.84,          // from here to 1 the picture also fades in per pixel, so the join is seamless
  inkGate: 0.2,         // `ink` over which the sun fades in when a room is first discovered
  // ── lens ───────────────────────────────────────────────────────────────────────────────────────
  lensEdge: 12,         // soft edge of the lens in CSS px ...
  lensCells: 1.7,       // ... but never narrower than this many cells, so dots can open at its rim
  // ── shared ─────────────────────────────────────────────────────────────────────────────────────
  grain: 0.022,         // paper grain, peak to peak (±0.011), only where something is drawn
  parallax: [0.002, 0.010],   // rooms: uv shift per unit pointer = a + b * depth, depth = 1 − luminance
  coverParallax: [0.004, 0.016],
  coverLight: 0.035,    // raking light that follows the pointer on the cover
  coverGrainEdge: 0.16, // cover: grain on bare paper fades out over this fraction of the picture toward its edges (no visible rectangle)
  mipBias: -0.5,        // picture sampling: stay on the sharp level until the picture is drawn 1.4× smaller
  feather: 0.02,        // pictures fade to nothing over this fraction at their edges
  // ── life at rest: a living collage, never a wobble filter (all of it scaled by stage.life.amount) ──
  sway: 0.0021,         // foliage: how far green things lean in the wind, in picture widths
  breath: 0.0042,       // the sun: heat shimmer on its rim, in picture heights
  glow: 0.03,           // ... and how much its light swells
  shimmer: 0.055,       // blue planes (water, glaze, cloth): moving light, as a fraction of their brightness
  inkBreath: 0.05,      // rooms in print: the dots swell and thin in a slow wave
  speedStretch: 0.9,    // halftone at full scroll speed: dots stretch this much along the camera's travel (and swell a little)
  speedTwist: 9,        // ... and the screen angle turns by up to this many degrees with sideways travel
  misreg: 0.012,        // ... and the colour plates slip apart by this much (picture heights) along the travel
  inkRough: 0.9,        // printed dots have a rough edge, this many device px; the developed picture is clean
  sunLight: 0.8,        // the lit sun lights the model: strength of the relief shading that turns toward it
  // ── real depth (a room with a depth map; without one it falls back to the luminance parallax above) ──
  depthFocus: 0.6,      // the depth that stands still (about where a model meets its plinth): nearer things travel one way, further ones the other
  depthPointer: 0.065,   // parallax per unit of pointer (−0.5…0.5), in picture heights per unit of depth
  depthTravel: 0.085,   // parallax per unit of camera travel (stage.life.vx, vy: −1…1)
  depthMax: 0.04,       // … and the eye's offset is never more than this (times a depth of at most 0.4: 0.016 of the picture)
  depthStep: 0.1,       // stepping in: far away (sprite.away = 1) near things are this much smaller about the model's foot, per unit of depth
  depthRelief: 1.0,     // relief shading from the depth map, lit from the room's sun (times sunLight and the sprite's light)
  depthDevelop: 5,    // while a room develops, the nearest things lead the furthest by about this many widths of the frontier
  coverDepth: [0.004, 0.02],   // the cover with its depth map: uv shift per unit pointer = a + b * depth
};

// ───────────────────────────────────────────────── shaders ────────────────────────────────────────────────

const VS_COVER = `
ATTR vec2 aPos;
void main(){ gl_Position = vec4(aPos * 2. - 1., 0., 1.); }`;

// The cover. Same maths as v3; the only changes are that paper is now transparent (premultiplied output)
// and that the raking light falls on the model only, because it can no longer light the page around it.
const FS_COVER = `
uniform sampler2D uTex;
uniform vec2 uRes, uC, uM, uSun;
uniform vec4 uCam;     /* zoom, reveal, time, image aspect */
uniform vec4 uOpt;     /* lod, grain, light, feather */
uniform vec4 uPar;     /* parallax a, parallax b, grain edge, sun radius (picture heights) */
uniform vec4 uLife;    /* time, foliage sway, sun rim shimmer, blue shimmer */
uniform sampler2D uTexA, uTexB;   /* two sharper cuts of parts of the picture (the relay close-ups) */
uniform vec4 uRectA, uRectB;      /* where each lies in the picture: u0, v0, u1, v1 */
uniform vec4 uDet;                /* how much of A, of B (0 = not there), their lods */
uniform sampler2D uDepth;         /* the picture's depth map in its top half (white = near) */
uniform vec4 uDp;                 /* how much of the depth map is in play (0 … 1), v scale of the depth half, parallax a, b */
uniform sampler2D uFigT;          /* the figure that is alive: its matte in the top half, the weight of its moving part in the bottom half */
uniform vec4 uFigBox;             /* the frame of that file in the picture: u0, v0, u1, v1 */
uniform vec4 uFig;                /* the pivot of the moving part (picture uv), its angle now (radians; 0 = still), half a texel of one half (v) */
uniform vec3 uPaper;
vec3 detail(sampler2D t, vec4 r, float m, float lod, vec2 uv, vec3 col){
  vec2 q = (uv - r.xy) / (r.zw - r.xy);
  vec2 e = min(q, 1. - q) * (r.zw - r.xy);
  float w = smoothstep(0., .012, min(e.x, e.y)) * m;
  return mix(col, TEXC(t, clamp(q, 0., 1.), lod).rgb, w);
}
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  float zoom = uCam.x, reveal = uCam.y, ia = uCam.w;
  vec2 s = vec2(gl_FragCoord.x / uRes.x - .5, .5 - gl_FragCoord.y / uRes.y);
  float A = uRes.x / uRes.y;
  vec2 uv = uC + vec2(s.x * A / ia, s.y) / zoom;
  /* outside the opening dot, or outside the picture: the page shows through */
  float slack = (uPar.x + uPar.y) * .6 / zoom;
  float d0 = length((uv - uSun) * vec2(ia, 1.));
  if (d0 > reveal + slack * 1.3 + .001 || uv.x < -slack || uv.y < -slack || uv.x > 1. + slack || uv.y > 1. + slack) { FRAG = vec4(0.); return; }
  /* pseudo depth: darker, warmer stone sits nearer, so it travels further with the pointer */
  /* read from a blurred level: a sharp depth step (a dark opening in a bright screen) would tear the picture where it shifts */
  vec3 pre = TEXC(uTex, clamp(uv, 0., 1.), uOpt.x + 4.).rgb;
  float depth = 1. - dot(pre, vec3(.299, .587, .114));
  vec2 lumShift = uM * (uPar.x + uPar.y * depth) / zoom;
  if (uDp.x > 0.) {
    /* real depth (it fades in over the luminance guess when the map arrives): two steps toward the point really seen */
    vec2 cu = clamp(uv, 0., 1.);
    float dz = TEXC(uDepth, vec2(cu.x, cu.y * uDp.y), 0.).r;
    vec2 q = clamp(uv + uM * (uDp.z + uDp.w * dz) / zoom, 0., 1.);
    dz = TEXC(uDepth, vec2(q.x, q.y * uDp.y), 0.).r;
    lumShift = mix(lumShift, uM * (uDp.z + uDp.w * dz) / zoom, uDp.x);
  }
  uv += lumShift;
  /* one figure of the relay is alive: only its moving part (an arm and its tool) turns a little about its pivot */
  if (uFig.z != 0.) {
    vec2 fq = (uv - uFigBox.xy) / (uFigBox.zw - uFigBox.xy);
    if (fq.x > 0. && fq.x < 1. && fq.y > 0. && fq.y < 1.) {
      float wgt = TEXC(uFigT, vec2(fq.x, .5 + uFig.w + fq.y * (.5 - 2. * uFig.w)), 0.).r;
      if (wgt > .004) {
        vec2 r = (uv - uFig.xy) * vec2(ia, 1.);
        float a = uFig.z * wgt, ca = cos(a), sa = sin(a);
        uv = uFig.xy + vec2(ca * r.x + sa * r.y, -sa * r.x + ca * r.y) / vec2(ia, 1.);
      }
    }
  }
  /* life at rest (only once the dot has opened the picture): leaves lean in the wind, the rim of the sun shimmers */
  float live = smoothstep(1.3, 1.58, reveal);
  float blue = 0., sunB = 0.;
  if (live > 0. && uLife.y + uLife.z + uLife.w > 0.) {
    vec3 w = TEXC(uTex, clamp(uv, 0., 1.), uOpt.x + 2.).rgb;
    float green = smoothstep(.012, .07, w.g - max(w.r * .985, w.b));
    float ph = uLife.x * 1.15 + uv.x * 23. + uv.y * 15.;
    float gust = .55 + .45 * sin(uLife.x * .37 + uv.x * 5. - uv.y * 3.);
    uv += vec2(sin(ph) + .45 * sin(ph * 2.3 + 1.7), .3 * cos(ph * .8)) * (uLife.y * green * gust * live);
    vec2 sd = (uv - uSun) * vec2(ia, 1.);
    float ds = length(sd) / max(uPar.w, 1e-4);
    float ring = smoothstep(.86, .985, ds) * (1. - smoothstep(1.015, 1.1, ds));
    if (ring > 0.) {
      /* the sun's own orange only: the clay screen is a near colour and must not ripple where the rim passes behind it */
      float sunny = 1. - smoothstep(.09, .19, distance(w, vec3(.91, .286, .059)));
      float bare = 1. - smoothstep(.03, .1, distance(w, uPaper));
      float ang = atan(sd.y, sd.x);
      float wob = .55 * sin(ang * 7. + uLife.x * .8) + .45 * sin(ang * 13. - uLife.x * 1.25);
      uv += (sd / max(length(sd), 1e-4)) * vec2(1. / ia, 1.) * (wob * uLife.z * ring * max(sunny, bare) * live);
    }
    sunB = live * (1. - smoothstep(.9, 1.02, ds));
    blue = live;
  }
  vec3 col = TEXC(uTex, clamp(uv, 0., 1.), uOpt.x).rgb;
  if (uDet.x > 0.) col = detail(uTexA, uRectA, uDet.x, uDet.z, uv, col);
  if (uDet.y > 0.) col = detail(uTexB, uRectB, uDet.y, uDet.w, uv, col);
  if (blue > 0.) {
    float bl = smoothstep(.1, .26, col.b - max(col.r, col.g));
    col *= 1. + uLife.w * bl * sin(uv.x * 90. - uv.y * 55. + uLife.x * 1.4) * sin(uv.y * 70. + uLife.x * .9);
    float sn = 1. - smoothstep(.2, .4, distance(col, vec3(.91, .286, .059)));
    col *= 1. + sunB * sn * uLife.z * 6. * sin(uLife.x * .7);
  }
  vec2 e = smoothstep(vec2(0.), vec2(uOpt.w), uv) * smoothstep(vec2(0.), vec2(uOpt.w), 1. - uv);
  float edge = e.x * e.y;
  /* the dot opens into the picture */
  float d = length((uv - uSun) * vec2(ia, 1.));
  float inside = 1. - smoothstep(reveal - .006, reveal, d);
  float k = smoothstep(.10, .30, reveal);
  vec3 orange = vec3(.91, .286, .059);
  float a = inside * mix(1., edge, k);
  vec3 rgb = inside * mix(orange, col * edge, k);
  /* raking light that follows the pointer (on the model, not on the paper), then paper grain */
  float light = 1. - smoothstep(0., .9, length(s - vec2(uM.x, -uM.y) * .5));
  float model = smoothstep(.03, .16, distance(mix(orange, col, k), uPaper));
  rgb += light * uOpt.z * model * a;
  /* the page around the picture has no grain: on bare paper it thins out toward the picture's edges, so no rectangle shows */
  float ed = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y));
  float gm = max(model, smoothstep(0., max(uPar.z, 1e-4), ed));
  rgb += (h(gl_FragCoord.xy + uCam.z) - .5) * uOpt.y * a * gm;
  FRAG = vec4(clamp(rgb, 0., a), a);
}`;

const VS_WORLD = `
ATTR vec2 aPos;
uniform vec4 uRect;    /* clip-space x, y of the top-left corner, then width and (negative) height */
VARY vec2 vUv;
void main(){
  vUv = aPos;
  gl_Position = vec4(uRect.xy + aPos * uRect.zw, 0., 1.);
}`;

// A room picture. `n` below is the development field: 0 at the outer edge of the frontier, 1 where the
// picture is in full colour. It is a disc around the sun (plus a little noise) united with the lens.
const FS_WORLD = `
uniform sampler2D uTex;
uniform vec3 uTone;
uniform vec3 uInkW;    /* luminance weights divided by the paper colour: paper has darkness 0 exactly */
uniform vec4 uSun;     /* xy: sun centre in picture space (x in picture heights), z: colour radius, w: band width */
uniform vec4 uState;   /* ink, fade, noise amplitude, colour gate */
uniform vec4 uGrid;    /* cells, device px per cell, lod of the tone taps, lod of the picture */
uniform vec4 uLens;    /* xy: centre in picture space, z: radius (0 = off), w: band width */
uniform vec4 uExt;     /* aspect, radius that the noise must leave alone (the sun), reach, darkness that prints solid */
uniform vec4 uPtr;     /* eased pointer x, y, time, grain */
uniform vec4 uRot;     /* cos, sin of the screen angle, parallax a, parallax b */
uniform vec4 uA;       /* paperCut, gamma, dotMax, gain */
uniform vec4 uB;       /* swell, colourDot, jitter, colourGoo */
uniform vec4 uC;       /* colourIn, colourFull, floor, edge */
uniform vec4 uD;       /* swellAt, inkOut, noiseFreq 1, noiseFreq 2 */
uniform vec4 uE;       /* flat lo, flat hi, minDot, feather */
uniform vec4 uF;       /* tone exponent, minimum coverage (0 for an opaque picture), shadow weight, sun-only gate (1 at rest … 0 developing) */
uniform vec4 uG;       /* sun radius (picture heights), pale coverage, rim coverage, rim width (picture heights) */
uniform vec4 uH;       /* sun key lo, sun key hi, tone gain, local contrast */
uniform vec4 uLife;    /* time, foliage sway, sun rim shimmer, blue shimmer */
uniform vec4 uVel;     /* camera travel in screen-grid space (unit x, y), dot stretch, ink breathing */
uniform vec4 uFx;      /* this room's own event: aged (1 = sepia … 0), unripe greens (1 … 0), light sweep position, light sweep strength */
uniform vec4 uFx2;     /* a second event: kind (1 contours, 2 swatches, 3 blocks, 4 pixels), progress 0…1, -, - */
uniform vec4 uLamp;    /* the dot as a light: x (picture heights), y, strength, 1 while the reader holds the sun away from its place */
uniform vec4 uMis;     /* at speed the colour slips out of register along the travel: uv offset x, y, ink roughness (cells), - */
uniform sampler2D uDepth;   /* this room's depth map in the top half of the texture (white = near, black = nothing there) */
uniform vec4 uDp;      /* how much of the depth map is in play (0 = none … 1; it fades in when the map arrives), v scale of the depth half, the depth that stands still, develop lead (frontier widths per unit depth) */
uniform vec4 uEye;     /* the eye's offset: x, y (uv per unit depth), dolly (1 = far away … 0 = here: near things grow as the reader steps in), relief strength */
uniform vec4 uFoot;    /* where the model stands, uv x, y: the dolly grows from here */
uniform vec4 uAct;     /* the reader's hand in this room: kind (the room's number, 0 = none), strength 0…1, a, b */
uniform vec4 uAct2;    /* … c, d; then zw: the sun leans toward a pointer that comes near (a vector in picture heights, 0 = at rest) */
VARY vec2 vUv;

float gR, gB, gAmp, gNz, gCells, gAsp, gRmin, gLead;
float depthAt(vec2 uv){ vec2 c = clamp(uv, 0., 1.); return TEXC(uDepth, vec2(c.x, c.y * uDp.y), 0.).r; }
/* the matte in the bottom half: 1 on the model, 0 on the paper and on the sun */
float matteAt(vec2 uv){ vec2 c = clamp(uv, 0., 1.); return TEXC(uDepth, vec2(c.x, 1. - uDp.y + c.y * (2. * uDp.y - .5)), 0.).r; }
/* how far a thing at depth z travels, per unit of the eye's offset (nothing travels where there is nothing) */
float travel(float z){ return (z - uDp.z) * smoothstep(.04, .28, z); }

float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 x){
  vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y);
}
float grainHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float sq(float x){ return x * x; }

/* how much of a premultiplied sample is the orange of the sun (0…1) */
float sunny(vec4 s){
  if (s.a < .02) return 0.;
  return (1. - smoothstep(uH.x, uH.y, distance(s.rgb / s.a, vec3(.91, .286, .059)))) * smoothstep(.3, .8, s.a);
}
/* printed coverage (0…1) of a premultiplied sample at picture point pc (x in picture heights).
   darkness: 0 for paper and for nothing at all, 1 for black; tone curve darkness^0.6; a floor wherever the
   picture is opaque; and the unlit sun, which prints as a pale disc with a firmer rim. */
float rawK(vec4 s){ return (s.a - dot(s.rgb, uInkW)) * mix(uF.z, 1., smoothstep(.55, .95, s.a)); }
float coverage(vec4 s, float kWide, vec2 pc){
  float k = rawK(s);
  k += uH.w * (k - kWide);                       /* local contrast, so edges survive the screen */
  k = clamp((k - uA.x) / (uExt.w - uA.x), 0., 1.);
  float c = min(1., uH.z * pow(max(k, 1e-5), uF.x)) * step(1e-4, k);
  c = max(c, uF.y * smoothstep(.5, .9, s.a));
  float ds = length(pc - uSun.xy);
  if (ds < uG.x + uG.w) {
    float ring = mix(uG.y, uG.z, smoothstep(uG.x - uG.w, uG.x - .3 * uG.w, ds));
    c = mix(c, ring, sunny(s) * (1. - smoothstep(uG.x, uG.x + .6 * uG.w, ds)));
  }
  return c;
}
float dotRadius(float c){ return uA.z * sqrt(max(c, 0.)); }
float lensField(vec2 p){ return (uLens.z + .5 * uLens.w - length(p - uLens.xy)) / uLens.w; }

/* One cell of the screen: (ink dot signed distance, ink opacity, colour dot signed distance, colour opacity) */
vec4 cell(vec2 id, vec2 q){
  vec2 pc = uSun.xy + vec2(uRot.x * id.x - uRot.y * id.y, uRot.y * id.x + uRot.x * id.y) / gCells;
  vec2 uvc = vec2(pc.x / gAsp, pc.y);
  vec4 s = TEXLOD(uTex, clamp(uvc, 0., 1.), uGrid.z);
  float n = (gR + gB - length(id) / gCells) / gB - gAmp * gNz + gLead;
  /* at rest only the sun itself is in colour (main() masks the picture to it), so the ink stays put underneath:
     whatever stands in front of the sun is still in print */
  float ni = mix(n, min(n, -2.), uF.w);
  if (uLens.z > 0.) { float lf = lensField(pc); n = max(n, lf); ni = max(ni, lf); }
  float jit = (h21(id) - .5) * uB.z;
  n += jit; ni += jit;
  vec2 dv = q - id - .5;
  dv -= uVel.xy * (dot(dv, uVel.xy) * uVel.z);                 /* at speed the dots stretch along the camera's travel */
  float dq = length(dv);
  vec2 eb = smoothstep(vec2(0.), vec2(uE.w), uvc) * smoothstep(vec2(0.), vec2(uE.w), 1. - uvc);
  float kw = uH.w > 0. ? rawK(TEXLOD(uTex, clamp(uvc, 0., 1.), uGrid.z + 2.5)) : 0.;
  float r = dotRadius(coverage(s, uH.w > 0. ? kw : rawK(s), pc)) * eb.x * eb.y * uState.x;
  r *= 1. + uB.x * smoothstep(0., uD.x, ni);
  r *= 1. + uVel.w * sin(uLife.x * .9 + (id.x + id.y * .6) * .19) + uVel.z * .32;
  float o1 = sq(min(1., r / gRmin)) * (1. - smoothstep(uD.x, uD.y, ni));
  float r2 = uB.y * smoothstep(uC.x, uC.y, n);
  float o2 = sq(min(1., r2 / gRmin));
  return vec4(dq - max(r, gRmin), o1, dq - max(r2, gRmin), o2);
}
/* opacity of the union: mostly the nearest dot, blended where dots have run together */
float blend4(vec4 sd, vec4 op, float k){
  float m = min(min(sd.x, sd.y), min(sd.z, sd.w));
  vec4 w = max(vec4(0.), 1. - (sd - m) / k); w *= w;
  return dot(w, op) / (w.x + w.y + w.z + w.w);
}

void main(){
  gAsp = uExt.x; gCells = uGrid.x; gR = uSun.z; gB = uSun.w; gNz = 0.; gAmp = uState.z / gB;
  float cellPx = uGrid.y, reach = uExt.z;
  gRmin = uE.z / cellPx;
  vec2 p = vec2(vUv.x * gAsp, vUv.y);
  float d = length(p - uSun.xy);
  float nLo = uC.x - reach, nHi = max(1., uD.y + reach);

  /* with a depth map the room develops front to back: what stands nearest the reader comes into colour first */
  float dz = 0.; gLead = 0.;
  if (uDp.x > 0.) { dz = depthAt(vUv); gLead = uDp.w * (dz - .55) * smoothstep(.04, .28, dz); }
  float n = (gR + gB - d) / gB + gLead;
  if (gAmp > 0. && n > nLo - gAmp && n < nHi + gAmp) {
    gNz = (vnoise(p * uD.z) * .64 + vnoise(p * uD.w + 17.3) * .36) * 2. - 1.;
    gNz *= smoothstep(uExt.y, uExt.y + .14, d);
    n -= gAmp * gNz;
  }
  float nL = -1e3;
  if (uLens.z > 0.) { nL = lensField(p); n = max(n, nL); }

  /* the picture, where any of it can show */
  vec4 C = vec4(0.);
  float covC = 0., pm = 1.;
  if (n > nLo) {
    C = TEXLOD(uTex, vUv, uGrid.w);
    vec2 uv2 = vUv;
    if (uDp.x < 1. && dot(uPtr.xy, uPtr.xy) > 1e-9) {
      float lum = dot(C.rgb, vec3(.299, .587, .114)) + (1. - C.a) * .94;
      uv2 = vUv + uPtr.xy * (uRot.z + uRot.w * (1. - lum)) * (1. - uDp.x);
    }
    if (uDp.x > 0.) {
      /* real depth: the eye moves (pointer, tilt, the camera's own travel) and steps in; every point is shifted by its
         own depth, in two steps toward the point that is really seen */
      float g = travel(dz);
      vec2 q = vUv + uEye.xy * g + (vUv - uFoot.xy) * (uEye.z * g);
      g = travel(depthAt(q));
      uv2 += uEye.xy * g + (vUv - uFoot.xy) * (uEye.z * g);
    }
    /* life at rest: leaves lean in the wind, the rim of the sun shimmers with heat */
    vec4 wd = vec4(0.);
    float ds = d / max(uG.x, 1e-4);
    if (uLife.y + uLife.z > 0. || uFx.y > 0.) {
      wd = TEXLOD(uTex, clamp(uv2, 0., 1.), uGrid.w + 2.);
      vec3 w = wd.rgb / max(wd.a, .05);
      float green = smoothstep(.012, .07, w.g - max(w.r * .985, w.b)) * smoothstep(.2, .6, wd.a);
      float ph = uLife.x * 1.15 + p.x * 17. + p.y * 11.;
      float gust = .55 + .45 * sin(uLife.x * .37 + p.x * 3.7 - p.y * 2.2);
      uv2 += vec2(sin(ph) + .45 * sin(ph * 2.3 + 1.7), .3 * cos(ph * .8)) * (uLife.y * green * gust);
      /* Verdant: the leaves lean after the reader's hand, most where it is */
      if (uAct.x > 8.5 && uAct.x < 9.5) uv2 -= uAct2.xy * (green * exp(-sq(length(p - uAct.zw) / .42)));
      float ring = smoothstep(.86, .985, ds) * (1. - smoothstep(1.015, 1.1, ds));
      if (ring > 0. && uLife.z > 0.) {
        vec2 sd = p - uSun.xy;
        float ang = atan(sd.y, sd.x);
        float wob = .55 * sin(ang * 7. + uLife.x * .8) + .45 * sin(ang * 13. - uLife.x * 1.25);
        float mine = max(sunny(wd), 1. - smoothstep(.02, .3, wd.a));
        uv2 += (sd / max(d, 1e-4)) * vec2(1. / gAsp, 1.) * (wob * uLife.z * ring * mine);
      }
      /* the dot notices a pointer that comes near: its rim swells toward it */
      if (uAct2.z != 0. || uAct2.w != 0.) {
        vec2 sd = p - uSun.xy; float bl = length(uAct2.zw);
        float toward = max(0., dot(sd / max(d, 1e-4), uAct2.zw / bl));
        float rim = smoothstep(.55, 1., ds) * (1. - smoothstep(1., 1. + .5 * bl / max(uG.x, 1e-4) + .02, ds));
        float mine = max(sunny(wd), 1. - smoothstep(.02, .3, wd.a));
        uv2 -= (sd / max(d, 1e-4)) * vec2(1. / gAsp, 1.) * (bl * toward * toward * rim * mine);
      }
    }
    float fxA = 1.;
    if (uFx2.x > 2.5 && uFx2.y < 1.) {
      if (uFx2.x < 3.5) {
        /* Tectonics: the model is assembled, block by block, each lowered into its place */
        vec2 g = floor(p * vec2(5., 6.));
        float kk = clamp(uFx2.y * 1.7 - h21(g + 3.) * .7, 0., 1.); kk = 1. - (1. - kk) * (1. - kk) * (1. - kk);
        uv2.y += (1. - kk) * (.07 + .07 * h21(g));
        fxA = smoothstep(0., .3, kk);
      } else {
        /* Interface: the picture resolves from coarse pixels, as a machine draws it */
        float kk = uFx2.y, N = mix(16., 150., kk * kk);
        vec2 q = vec2(N * gAsp, N);
        uv2 = mix((floor(uv2 * q) + .5) / q, uv2, smoothstep(.82, 1., kk));
      }
    }
    float actIn = 0.;
    if (uAct.y > 0.) {
      if (uAct.x > 3.5 && uAct.x < 4.5) {
        /* Common Ground: the reader pulls the two halves apart; let go and they meet again */
        float sd = vUv.x < .5 ? -1. : 1.;
        uv2.x -= sd * uAct.z; uv2.y -= sd * uAct.w;
        fxA *= smoothstep(0., .003, (uv2.x - .5) * sd);
      } else if (uAct.x > 10.5 && uAct.x < 11.5) {
        /* Interface: where the reader looks, the picture is what the machine sees: a grid of samples */
        vec2 q = vec2(34. * gAsp, 34.), qp = (floor(vUv * q) + .5) / q;
        actIn = step(length(qp * vec2(gAsp, 1.) - uAct.zw), uAct2.x * uAct.y);
        if (actIn > .5) uv2 = qp + (uv2 - vUv);
      }
    }
    if (uv2 != vUv) C = TEXLOD(uTex, clamp(uv2, 0., 1.), uGrid.w);
    /* at speed the colour slips out of register along the camera's travel, like a sheet moving through a press */
    if (uMis.x != 0. || uMis.y != 0.) {
      vec4 Ca = TEXLOD(uTex, clamp(uv2 + uMis.xy, 0., 1.), uGrid.w), Cb = TEXLOD(uTex, clamp(uv2 - uMis.xy, 0., 1.), uGrid.w);
      C = vec4(Ca.r, C.g, Cb.b, max(C.a, .5 * (Ca.a + Cb.a)));
      C.rgb = min(C.rgb, vec3(C.a));
    }
    C *= fxA;
    if (C.a > .02) {
      vec3 c0 = C.rgb / C.a;
      float sn = sunny(C);
      /* blue planes catch a moving light; the sun's own light swells */
      float bl = smoothstep(.1, .26, c0.b - max(c0.r, c0.g));
      float k = 1. + uLife.w * bl * sin(p.x * 52. - p.y * 33. + uLife.x * 1.4) * sin(p.y * 41. + uLife.x * .9);
      k += sn * uLife.z * 6. * sin(uLife.x * .7) * (1. - smoothstep(.9, 1.02, ds));
      /* the room's own event */
      if (uFx.w > 0.) k += uFx.w * (exp(-sq((p.x * .82 + p.y * .57 - uFx.z) / .16)) - .24) * (1. - sn);
      /* the dot is a light: faces that look toward it brighten, faces that look away fall into shade (relief from tone) */
      if (uLamp.z > 0.) {
        vec2 ld = uLamp.xy - p; float dl = length(ld); vec2 dir = ld / max(dl, 1e-4);
        vec4 ta = TEXLOD(uTex, clamp(uv2 + dir * vec2(1. / gAsp, 1.) * .014, 0., 1.), uGrid.w + 2.2);
        vec4 tb = TEXLOD(uTex, clamp(uv2 - dir * vec2(1. / gAsp, 1.) * .014, 0., 1.), uGrid.w + 2.2);
        float la = dot(ta.rgb, vec3(.299, .587, .114)) + (1. - ta.a) * .94, lb = dot(tb.rgb, vec3(.299, .587, .114)) + (1. - tb.a) * .94;
        float fall = 1. / (1. + dl * dl * 1.6);
        float slope = (lb - la) * 3.2;
        if (uDp.x > 0. && uEye.w > 0.) {
          /* the depth map is a relief: what rises toward the sun catches it, what falls away from it is in shade */
          vec2 st = dir * vec2(1. / gAsp, 1.) * .022;
          float za = depthAt(uv2 + st), zb = depthAt(uv2 - st);
          slope = mix(slope, slope * .55 + (zb - za) * 9. * uEye.w * matteAt(uv2), uDp.x);
        }
        k += uLamp.z * (clamp(slope, -.46, .55) * fall + .1 * exp(-dl * dl * 9.)) * (1. - sn);
      }
      if (uAct.y > 0. && uAct.x > 12.5 && uAct.x < 13.5) k += uAct.y * .5 * exp(-sq((length(p - uAct.zw) - uAct2.x) / .05)) * (1. - sn);      /* Keystone: what the reader sends reaches the keystone and runs on through the stone */
      c0 *= k;
      if (uAct.y > 0.) {
        float l = dot(c0, vec3(.299, .587, .114)), ns = 1. - sn;
        if (uAct.x < 1.5) {
          /* Portrait: the reader frames the picture; what is left out of the frame is not exposed */
          vec2 fr = uAct2.xy - abs(vUv - uAct.zw);
          float inside = smoothstep(-.0015, .0015, fr.x) * smoothstep(-.002, .002, fr.y);
          c0 = mix(c0, vec3(l) * .3 + vec3(.66, .645, .61), (1. - inside) * uAct.y * .9 * ns);
          c0 *= 1. + .05 * inside * uAct.y * ns;
        } else if (uAct.x < 2.5) {
          /* Atmosphere: the hour of the day: a cool morning at one end, a low gold evening at the other */
          vec3 tint = uAct.z > 0. ? vec3(1.1, .93, .7) * (1. - .16 * uAct.z) : vec3(.86, .97, 1.12);
          c0 = mix(c0, c0 * tint, abs(uAct.z) * uAct.y * ns);
        } else if (uAct.x > 4.5 && uAct.x < 5.5) {
          /* Patina: a hand drawn across the building: age on one side of it, the restored stone on the other */
          float ed = vUv.x + .05 * (vnoise(p * 6.) - .5) + .012 * (vnoise(p * 31.) - .5);
          float aged = smoothstep(uAct.z + .004, uAct.z - .004, ed) * ns * uAct.y;
          c0 = mix(c0, mix(vec3(l), l * vec3(1.14, .95, .68), .9) * (.66 + .22 * vnoise(p * 19.) + .1 * vnoise(p * 67.)), aged * .96);
          c0 = mix(c0, vec3(1., .965, .9), (1. - smoothstep(.0, .0032, abs(ed - uAct.z))) * ns * uAct.y * .55);      /* the edge of the hand's pass: a clean line */
        } else if (uAct.x > 6.5 && uAct.x < 7.5) {
          /* Matter: under the reader's hand the model is cut: the material in section, hatched as it is drawn */
          float inside = (1. - smoothstep(uAct2.x - .012, uAct2.x, length(p - uAct.zw))) * uAct.y;
          float t = abs(fract((p.x + p.y) * 46.) - .5) * 2.;
          float w = mix(.12, .8, clamp(1.25 - l * 1.3, 0., 1.));
          float ln = 1. - smoothstep(w - .14, w + .02, t);
          c0 = mix(c0, mix(vec3(.957, .937, .894), uTone, ln * .95), inside * ns);
        } else if (uAct.x > 7.5 && uAct.x < 8.5) {
          /* Palette: one sample is picked from the board; the rest step back to a grey proof */
          vec2 e = (p - uAct.zw) * vec2(1.55, 1.);
          float pick = 1. - smoothstep(uAct2.x * .7, uAct2.x * 1.25, length(e));
          c0 = mix(c0, vec3(l) * vec3(1.03, 1., .93) * .88 + .1, (1. - max(pick, sn)) * uAct.y * .92);
          c0 *= 1. + .07 * pick * uAct.y * ns;
        } else if (uAct.x > 8.5 && uAct.x < 9.5) {
          /* Verdant: where the hand has passed the green is lush */
          float green = smoothstep(.0, .05, c0.g - max(c0.r * .985, c0.b));
          c0 = mix(c0, c0 * vec3(.8, 1.2, .72) + vec3(0., .03, 0.), green * uAct.y * exp(-sq(length(p - uAct.zw) / .5)));
        } else if (uAct.x > 10.5 && uAct.x < 11.5) {
          vec2 q = vec2(34. * gAsp, 34.), g = abs(fract(vUv * q) - .5);
          c0 = mix(c0, uTone, actIn * .3 * step(.44, max(g.x, g.y)) * ns);
        } else if (uAct.x > 11.5 && uAct.x < 12.5) {
          /* School of Thought: while the reader holds, the building goes back to the pencil study it began as */
          float inside = (1. - smoothstep(uAct2.x - .05, uAct2.x, length(p - uAct.zw) + .03 * (vnoise(p * 11.) - .5))) * uAct.y;
          if (inside > .003) {
            vec2 e = vec2(1. / gAsp, 1.) * .0035;
            vec4 sx0 = TEXLOD(uTex, clamp(uv2 - vec2(e.x, 0.), 0., 1.), uGrid.w + 1.), sx1 = TEXLOD(uTex, clamp(uv2 + vec2(e.x, 0.), 0., 1.), uGrid.w + 1.);
            vec4 sy0 = TEXLOD(uTex, clamp(uv2 - vec2(0., e.y), 0., 1.), uGrid.w + 1.), sy1 = TEXLOD(uTex, clamp(uv2 + vec2(0., e.y), 0., 1.), uGrid.w + 1.);
            vec3 lw = vec3(.299, .587, .114);
            float gm = abs(dot(sx1.rgb - sx0.rgb, lw) + .9 * (sx0.a - sx1.a)) + abs(dot(sy1.rgb - sy0.rgb, lw) + .9 * (sy0.a - sy1.a));
            float pencil = smoothstep(.035, .2, gm) * (.75 + .25 * vnoise(p * 140.));
            float shade = (1. - smoothstep(.2, .55, l)) * step(.5, fract((p.x - p.y) * 70.)) * .28;
            c0 = mix(c0, mix(vec3(.962, .945, .905), vec3(.17, .19, .26), clamp(pencil + shade, 0., 1.)), inside * ns);
          }
        } else if (uAct.x > 13.5 && uAct.x < 14.5) {
          /* Almanac: the reader turns the day; the gnomon's shadow swings across the dial */
          float sd = uAct.z < 0. ? 1. : -1., sx = (p.x - uSun.x) * sd, len = abs(uAct.z) * .62;
          float top = uSun.y + .1 + sx * mix(1.5, .32, abs(uAct.z));
          float shade = smoothstep(0., .02, sx) * (1. - smoothstep(len * .8, len, sx)) * smoothstep(0., .02, p.y - top);
          c0 *= mix(vec3(1.), vec3(.56, .58, .7), shade * uAct.y * ns);
        }
      }
      if (uFx2.x > .5 && uFx2.x < 2.5) {
        float l = dot(c0, vec3(.299, .587, .114));
        if (uFx2.x < 1.5) {
          /* Terrain: the land is surveyed: contour lines rise through the model and stay, faint, like a map under it */
          float hgt = (1. - p.y) + (vnoise(p * 2.6 + 4.) - .5) * .34 + (vnoise(p * 6.1) - .5) * .06;
          float f = abs(fract(hgt * 13. - uLife.x * .03) - .5);
          float line = 1. - smoothstep(.035, .075, f);
          float sweep = exp(-sq((hgt - (uFx2.y * 1.6 - .3)) / .22)) * (1. - smoothstep(.9, 1., uFx2.y));
          c0 = mix(c0, mix(uTone, vec3(1.), .0), line * (.2 + .75 * sweep) * (1. - sn));
          /* the reader sets the level: under it the model is ground, drawn as the map of itself */
          if (uAct.y > 0. && uAct.x > 2.5 && uAct.x < 3.5) {
            float under = smoothstep(uAct.z + .008, uAct.z - .008, hgt) * uAct.y * (1. - sn);
            float rim = (1. - smoothstep(.0, .014, abs(hgt - uAct.z))) * uAct.y * (1. - sn);
            c0 = mix(c0, mix(vec3(.945, .925, .88) - .1 * (1. - l), uTone, line * .85), under * .93);
            c0 = mix(c0, uTone, rim);
          }
        } else {
          /* Palette: the picture is laid out chip by chip: each band of it takes its colour in turn */
          float bandN = floor(vUv.x * 6.);
          float on = smoothstep(0., .16, uFx2.y * 1.2 - bandN / 6.);
          float edge = (1. - smoothstep(.0, .012, abs(fract(vUv.x * 6.) - .0))) * (1. - on);
          c0 = mix(mix(vec3(l) * vec3(1.03, 1., .93), c0, max(on, sn)), uTone, edge * .5);
        }
      }
      if (uFx.x > 0.) {
        float R = (1. - uFx.x) * 1.7;
        float aged = smoothstep(R - .16, R + .1, d + .05 * (vnoise(p * 9.) - .5)) * (1. - sn);
        float l = dot(c0, vec3(.299, .587, .114));
        c0 = mix(c0, mix(vec3(l), l * vec3(1.16, .98, .74), .85) * .96 + .02, aged * .92);
      }
      if (uFx.y > 0.) {
        float green = smoothstep(.0, .05, c0.g - max(c0.r * .985, c0.b));
        float th = vnoise(p * 15.) * .7 + .3 * (1. - clamp(p.y, 0., 1.));
        float raw = green * smoothstep(th - .12, th + .12, uFx.y * 1.25 - .12);
        float l = dot(c0, vec3(.299, .587, .114));
        c0 = mix(c0, l * vec3(1.02, .95, .82) + .05, raw * .9);
      }
      C.rgb = min(c0, vec3(1.)) * C.a;
    }
    vec2 e = smoothstep(vec2(0.), vec2(uE.w), uv2) * smoothstep(vec2(0.), vec2(uE.w), 1. - uv2);
    /* at rest only the sun itself is in colour; this opens to the whole picture as the room starts to develop */
    if (uF.w > 0.) {
      /* the sun is a broad field of orange: fine orange things in front of it (a brick lattice) are not the sun */
      vec4 wide = TEXLOD(uTex, clamp(uv2, 0., 1.), uGrid.w + 3.);
      float field = wide.a < .02 ? 0. : 1. - smoothstep(uH.x, uH.y, distance(wide.rgb / wide.a, vec3(.91, .286, .059)));
      pm = mix(1., sunny(C) * smoothstep(.3, .7, field), uF.w * (1. - clamp(nL, 0., 1.)));
    }
    C *= e.x * e.y;
    /* the reader has taken the sun out of the picture: a pale ghost stays where it was */
    if (uLamp.w > 0.) C *= 1. - .86 * uLamp.w * sunny(C) * (1. - smoothstep(1.0, 1.08, d / max(uG.x, 1e-4)));
    covC = smoothstep(uC.z, 1., n);
  }

  /* the screen: ink dots, and the colour dots that open inside the frontier */
  float covT = 0.;
  if (n < nHi || pm < .999) {
    float micro = smoothstep(uE.x, uE.y, cellPx);
    float t1 = 0., c2 = 0.;
    if (micro > 0.) {
      vec2 po = p - uSun.xy;
      vec2 q = vec2(uRot.x * po.x + uRot.y * po.y, -uRot.y * po.x + uRot.x * po.y) * gCells + .5;
      vec2 base = floor(q);
      vec2 f = q - base - .5;
      vec2 sg = vec2(f.x < 0. ? -1. : 1., f.y < 0. ? -1. : 1.);
      vec4 a = cell(base, q), b = cell(base + vec2(sg.x, 0.), q), c = cell(base + vec2(0., sg.y), q), e = cell(base + sg, q);
      float aa = uC.w / cellPx;
      float sd1 = smin(smin(a.x, b.x, uA.w), smin(c.x, e.x, uA.w), uA.w);
      sd1 += (grainHash(floor(gl_FragCoord.xy * .6) + 7.) - .5) * uMis.z;        /* ink on paper: the edge of a printed dot is never clean (colour is) */
      t1 = (1. - smoothstep(-aa, aa, sd1)) * blend4(vec4(a.x, b.x, c.x, e.x), vec4(a.y, b.y, c.y, e.y), uA.w);
      if (n > nLo) {
        float sd2 = smin(smin(a.z, b.z, uB.w), smin(c.z, e.z, uB.w), uB.w);
        c2 = (1. - smoothstep(-aa, aa, sd2)) * blend4(vec4(a.z, b.z, c.z, e.z), vec4(a.w, b.w, c.w, e.w), uB.w);
      }
    }
    if (micro < 1.) {
      /* too small to be dots: the same ink as an even tint, so nothing shimmers or beats */
      vec4 sf = TEXLOD(uTex, vUv, uGrid.z);
      float ni = max(mix(n, min(n, -2.), uF.w), nL);
      float r = dotRadius(coverage(sf, rawK(sf), p)) * uState.x * (1. + uB.x * smoothstep(0., uD.x, ni));
      float f1 = min(1., 3.1416 * r * r) * (1. - smoothstep(uD.x, uD.y, ni));
      float f2 = sq(smoothstep(uC.x, uC.y, n));
      t1 = mix(f1, t1, micro); c2 = mix(f2, c2, micro);
    }
    covT = t1; covC = max(covC, c2);
  }

  vec4 o = C * (covC * pm * uState.w);
  o += vec4(uTone, 1.) * (covT * (1. - o.a));
  o.rgb = clamp(o.rgb + (grainHash(gl_FragCoord.xy + uPtr.z) - .5) * uPtr.w * o.a, 0., o.a);
  FRAG = o * uState.y;
}`;

// A sprite that has no texture yet: a flat disc where its sun will be. uCol is premultiplied.
const FS_DISC = `
uniform vec4 uCol;
uniform float uPx;     /* radius of the disc in device px */
VARY vec2 vUv;
void main(){
  float d = length(vUv - .5) * 2. * (uPx + 1.);
  FRAG = uCol * (1. - smoothstep(uPx - .75, uPx + .75, d));
}`;

// ───────────────────────────────────────────────── helpers ────────────────────────────────────────────────

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** '#1D2F55' | [29,47,85] | [0.11,0.18,0.33] → [r,g,b] in 0…1 */
export function toRgb(c) {
  if (typeof c === 'string') {
    let h = c.trim().replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const v = parseInt(h, 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }
  const big = c[0] > 1 || c[1] > 1 || c[2] > 1;
  return big ? [c[0] / 255, c[1] / 255, c[2] / 255] : [c[0], c[1], c[2]];
}

/**
 * v3 `place`: the cover camera that puts picture point (u, v) at screen position (sx, sy), each −0.5…0.5
 * from the centre of a vw × vh stage, at a zoom (picture height / stage height).
 */
export function coverPlace(u, v, sx, sy, zoom, vw, vh, aspect) {
  return { cx: u - (sx * (vw / vh)) / (aspect * zoom), cy: v - sy / zoom, zoom };
}

// WebGL1 can only build mipmaps for power-of-two textures. Pick the size that keeps most of the detail.
const potFor = (n) => { let p = 1; while (p < n * 0.75) p *= 2; return p; };

// ───────────────────────────────────────────────── the stage ──────────────────────────────────────────────

/**
 * @param {HTMLCanvasElement} canvas  the fixed #stage canvas
 * @param {object} options
 * @param {number[]|string} options.paper       page paper, [r,g,b] 0…1 or a hex string
 * @param {boolean} [options.forceGL1]          testing: skip WebGL2
 * @param {boolean} [options.forceNoLod]        testing: WebGL1 without EXT_shader_texture_lod
 * @param {number}  [options.maxPixels=7.5e6]   drawing-buffer budget; the pixel ratio drops to stay under it
 * @param {boolean} [options.failIfMajorPerformanceCaveat=false]
 * @returns the stage, or null if WebGL is unavailable
 */
export function createStage(canvas, options = {}) {
  const paper = toRgb(options.paper || '#F6F1E7');
  const attrs = {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
    preserveDrawingBuffer: false, powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: !!options.failIfMajorPerformanceCaveat,
  };
  let gl = null, gl2 = false;
  try {
    if (!options.forceGL1) gl = canvas.getContext('webgl2', attrs);
    if (gl) gl2 = true; else gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
  } catch (e) { gl = null; }
  if (!gl) return null;

  const look = Object.assign({}, LOOK, { coverDepth: LOOK.coverDepth.slice(), sunKey: LOOK.sunKey.slice(), flat: LOOK.flat.slice(), noiseFreq: LOOK.noiseFreq.slice(), parallax: LOOK.parallax.slice(), coverParallax: LOOK.coverParallax.slice() });
  const view = { x: 0, y: 0, unit: 1 };
  const cover = { cx: 0.35, cy: 0.5, zoom: 1, reveal: 0 };
  const mouse = { x: 0, y: 0 };
  const lens = { x: 0, y: 0, r: 0 };
  const lamp = { x: 0, y: 0, id: null, hold: 0 };   // the sun, held by the reader: where it is (stage px), whose it is, 0…1
  const halftone = { cells: 48 };
  const grain = { coverFps: 30, worldFps: 0 };   // how often the grain alone redraws a still picture (0 = it rests)
  // Life at rest. `amount` 0…1 scales all of it (0 = a still picture, and no redraws); `fps` is how often a resting
  // frame is redrawn; `vx, vy` is the camera's travel (−1…1 each, screen axes), which stretches the halftone.
  const life = { amount: 0, fps: 30, vx: 0, vy: 0, gain: 1 };          // gain: extra lean of the leaves when the pictures are drawn small
  const drift = { x: 0, y: 0 };                  // added to the pointer: a slow drift, or the tilt of a phone
  const sprites = [];
  const byId = new Map();
  const stats = { frames: 0, skipped: 0, drawn: 0, culled: 0, textures: 0, bytes: 0 };
  const info = { webgl2: gl2, lod: true, highp: true, renderer: '', software: false, maxTextureSize: 0 };

  let mode = 'off';
  let width = 1, height = 1, dpr = 1;          // CSS size of the stage and the pixel ratio actually used
  let sizeW = 0, sizeH = 0;                    // explicit size given to resize(), if any
  let dprCap = 0;                              // 0 = automatic (2, or 1.5 under 900px)
  let lost = false, dead = false, dirty = true;
  let mx = 0, my = 0, lastT = -1, grainTick = -1, grainTime = 0, lifeTime = 0;
  let snap = new Float64Array(64);             // what the last drawn frame showed
  let lodExt = false, maxTex = 2048, maxDim = 4096;
  let progCover = null, progWorld = null, progDisc = null, quad = null;
  let coverTex = null, coverAspect = 0.8, coverSunR = 0.2, coverVersion = 0;
  let coverDepth = null, blackTex = null;                      // the cover's depth map; one black texel for samplers with nothing to read
  // The figures of the cover picture (the relay), one alive at a time: `figure.i` says which (−1 = none) and
  // `figure.angle` (radians) how far its moving part is turned about its pivot just now. 0 = the picture as painted.
  const figures = [];                            // per figure: { t (texture), box [u0,v0,u1,v1], pivot [u,v] }
  const figure = { i: -1, angle: 0 };
  const coverSun = [0.352, 0.272];
  const lostFns = [], restoredFns = [];
  let scratch = null;

  // ── GL set-up ────────────────────────────────────────────────────────────────────────────────

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      if (!gl.isContextLost()) console.warn('DOT stage: shader did not compile\n' + gl.getShaderInfoLog(s));
      gl.deleteShader(s); return null;
    }
    return s;
  }
  function program(vsSrc, fsSrc, names) {
    const prec = info.highp ? 'highp' : 'mediump';
    const vsHead = gl2 ? '#version 300 es\n#define ATTR in\n#define VARY out\n' : '#define ATTR attribute\n#define VARY varying\n';
    const fsHead = gl2
      ? `#version 300 es\nprecision ${prec} float;\nprecision ${prec} sampler2D;\n#define VARY in\n#define TEXLOD textureLod\n#define TEXC textureLod\nout vec4 fragColor;\n#define FRAG fragColor\n`
      : (lodExt ? '#extension GL_EXT_shader_texture_lod : enable\n' : '') + `precision ${prec} float;\n#define VARY varying\n`
        + (lodExt ? '#define TEXLOD texture2DLodEXT\n' : '#define TEXLOD(t, u, l) texture2D(t, u)\n')
        + '#define TEXC(t, u, l) texture2D(t, u)\n#define FRAG gl_FragColor\n';
    const vs = compile(gl.VERTEX_SHADER, vsHead + vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsHead + fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn('DOT stage: program did not link\n' + gl.getProgramInfoLog(p));
      gl.deleteProgram(p); return null;
    }
    const u = { program: p };
    for (const n of names) u[n] = gl.getUniformLocation(p, n);
    return u;
  }
  function setup() {
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    info.highp = !!(hp && hp.precision > 0);
    lodExt = !gl2 && !options.forceNoLod && !!gl.getExtension('EXT_shader_texture_lod');
    info.lod = gl2 || lodExt;
    maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
    const vp = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    maxDim = Math.min(maxTex, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || maxTex, vp ? Math.min(vp[0], vp[1]) : maxTex);
    info.maxTextureSize = maxTex;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    info.renderer = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
    info.software = /swiftshader|llvmpipe|software|basic render/i.test(info.renderer);

    progCover = program(VS_COVER, FS_COVER, ['uTex', 'uRes', 'uC', 'uM', 'uSun', 'uCam', 'uOpt', 'uPar', 'uPaper', 'uLife', 'uTexA', 'uTexB', 'uRectA', 'uRectB', 'uDet', 'uDepth', 'uDp', 'uFigT', 'uFigBox', 'uFig']);
    progWorld = program(VS_WORLD, FS_WORLD, ['uTex', 'uRect', 'uTone', 'uInkW', 'uSun', 'uState', 'uGrid', 'uLens', 'uExt', 'uPtr', 'uRot', 'uA', 'uB', 'uC', 'uD', 'uE', 'uF', 'uG', 'uH', 'uLife', 'uVel', 'uFx', 'uFx2', 'uLamp', 'uMis', 'uDepth', 'uDp', 'uEye', 'uFoot', 'uAct', 'uAct2']);
    progDisc = program(VS_WORLD, FS_DISC, ['uRect', 'uCol', 'uPx']);
    if (!progCover || !progWorld || !progDisc) return false;

    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    // a sampler must never look at an empty unit: sprites without a depth map read this one black texel
    blackTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, blackTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    return true;
  }
  if (!setup()) return null;

  // ── textures ─────────────────────────────────────────────────────────────────────────────────

  /** Upload a decoded image (or ImageBitmap made with premultiplyAlpha:'premultiply', or a canvas). */
  function upload(image, wantMips, isSprite) {
    const w = image.naturalWidth || image.videoWidth || image.width, h = image.naturalHeight || image.videoHeight || image.height;
    if (!w || !h) return null;
    let tw = w, th = h, mips = wantMips && info.lod;
    if (mips && !gl2) {
      if (isSprite) { tw = potFor(w); th = potFor(h); } else mips = false;      // GL1: the cover stays as v3 had it
    }
    const lim = Math.min(maxTex, 4096);
    if (tw > lim || th > lim) { const k = Math.min(lim / tw, lim / th); tw = Math.max(1, Math.round(tw * k)); th = Math.max(1, Math.round(th * k)); if (mips && !gl2) { tw = potFor(tw / 0.76) > lim ? lim : potFor(tw); th = potFor(th); } }
    let src = image;
    if (tw !== w || th !== h) {
      scratch = scratch || document.createElement('canvas');
      scratch.width = tw; scratch.height = th;
      const c2 = scratch.getContext('2d');
      c2.clearRect(0, 0, tw, th);
      c2.imageSmoothingQuality = 'high';
      c2.drawImage(image, 0, 0, tw, th);
      src = scratch;
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
    catch (e) { gl.deleteTexture(tex); if (src === scratch) scratch.width = scratch.height = 1; return null; }   // e.g. a tainted image
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mips) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (src === scratch) scratch.width = scratch.height = 1;
    const bytes = Math.round(tw * th * 4 * (mips ? 4 / 3 : 1));
    stats.textures++; stats.bytes += bytes;
    return { tex, w: tw, h: th, mips, bytes };
  }
  function release(t) {
    if (!t) return;
    if (!lost) gl.deleteTexture(t.tex);
    stats.textures--; stats.bytes -= t.bytes;
  }

  // ── public: pictures ─────────────────────────────────────────────────────────────────────────

  // Sharper cuts of parts of the cover picture (the relay close-ups), in two slots. `rect` is [u0, v0, u1, v1] in the
  // picture; `detail.mix` (0…1) is how much of them shows. Without them the cover picture alone is drawn, as before.
  const details = [null, null];
  const detail = { mix: 0 };
  function setDetail(slot, image, rect) {
    if (lost || dead || (slot !== 0 && slot !== 1)) return false;
    const old = details[slot];
    if (!image) { if (old) { release(old.t); details[slot] = null; dirty = true; } return true; }
    const t = upload(image, gl2, false);
    if (!t) return false;
    if (old) release(old.t);
    details[slot] = { t, rect: rect.slice(0, 4) }; dirty = true;
    return true;
  }

  /**
   * The cover's depth map: a picture whose TOP HALF is the depth of the cover picture (white = near). It fades in over
   * the luminance guess the cover used before. Pass null to take it away: the cover is then drawn exactly as before.
   */
  function setCoverDepth(image) {
    if (lost || dead) return false;
    if (!image) { if (coverDepth) { release(coverDepth); coverDepth = null; dirty = true; } return true; }
    const t = upload(image, false, false);
    if (!t) return false;
    release(coverDepth); coverDepth = t; t.k = 0; dirty = true;
    return true;
  }

  /**
   * A figure of the cover picture that can move (manifest.figures.list[i]): `image` has the figure's matte in its top
   * half and the weight of its moving part in the bottom half (0 at the pivot … 1 at the tool); `box` is the frame of
   * that file in the picture and `pivot` the point the part turns about, both in picture uv. null takes it away.
   */
  function setFigure(i, image, o = {}) {
    if (lost || dead || !(i >= 0 && i < 8)) return false;
    const old = figures[i];
    if (!image) { if (old) { release(old.t); figures[i] = null; dirty = true; } return true; }
    if (!o.box || !o.pivot) return false;
    const t = upload(image, false, false);
    if (!t) return false;
    if (old) release(old.t);
    figures[i] = { t, box: o.box.slice(0, 4), pivot: o.pivot.slice(0, 2) }; dirty = true;
    return true;
  }

  function setCover(image, o = {}) {
    if (lost || dead) return false;
    if (o.aspect) coverAspect = o.aspect;
    if (o.sun) { coverSun[0] = o.sun[0]; coverSun[1] = o.sun[1]; }
    if (o.sunR) coverSunR = o.sunR;
    const t = upload(image, true, false);
    if (!t) return false;
    release(coverTex); coverTex = t; coverVersion++; dirty = true;
    return true;
  }

  /**
   * Add a room picture. World rectangle, top-left origin, y down.
   * @param {object} o  { id, x, y, w, h, tone, origin:[u,v], sunR, alpha, built, ink, fade, lit, cells }
   * @returns the live sprite. Mutable state, read every frame:
   *   built 0…1  halftone → full colour, developing outward from the sun (default 0)
   *   lit   0…1  the sun: 0 = still in print (a pale disc of dots with a firmer rim, in the floor tone),
   *              1 = lit by the dot (true colour; whatever stands in front of it stays in print). Default 1.
   *   ink   0…1  scales the dots and the sun (0 = nothing visible)        fade 0…1  final opacity
   *   cells      dot rows across this picture; 0 = stage.halftone.cells
   * Until setTexture() gives it a picture, a sprite draws only a flat disc in its tone where its sun will be.
   */
  function addSprite(o) {
    if (byId.has(o.id)) removeSprite(o.id);
    const s = {
      id: o.id, x: +o.x || 0, y: +o.y || 0, w: o.w == null ? 1 : +o.w, h: o.h == null ? 0.75 : +o.h,
      tone: toRgb(o.tone || '#141312'), origin: [o.origin ? +o.origin[0] : 0.5, o.origin ? +o.origin[1] : 0.3],
      sunR: o.sunR == null ? 0.1 : +o.sunR, alpha: o.alpha !== false,
      built: o.built == null ? 0 : +o.built, ink: o.ink == null ? 1 : +o.ink, fade: o.fade == null ? 1 : +o.fade,
      lit: o.lit == null ? 1 : +o.lit,          // 0 = the sun is still in print (a pale ring of dots), 1 = the dot has lit it (true colour)
      cells: o.cells == null ? 0 : +o.cells,    // dot rows across this picture; 0 = use stage.halftone.cells
      // the room's own event: aged 1…0 (sepia gives way to colour from the sun), raw 1…0 (greens ripen),
      // sweep (position of a band of light across the picture) and light (its strength, 0 = none)
      fx: { aged: 0, raw: 0, sweep: 0, light: 0, kind: 0, k: 1 },   // kind/k: 1 contours · 2 swatches · 3 blocks · 4 pixels, and how far it has played
      light: 0,                                 // how strongly the dot (its sun) lights the model, 0…1
      act: { kind: 0, k: 0, a: 0, b: 0, c: 0, d: 0 },   // the reader's own action in this room (js/motion.js drives it; kind = the room's number)
      bulge: [0, 0],                            // the sun leans toward a pointer that is near: a vector in picture heights
      lampOff: [0, 0],                          // the light's place, moved from the sun without taking the sun out (picture heights)
      // with a depth map (setDepth): `away` 1…0 is the reader stepping in (far away the model is pressed flat; as it
      // falls to 0 the near things grow toward the reader), from `foot` [u, v], the point of the picture the model stands on
      away: 0, foot: [0.5, o.foot == null ? 0.86 : +o.foot],
    };
    Object.defineProperty(s, '_t', { value: { lo: null, hi: null, dp: null, v: 0 }, enumerable: false });
    sprites.push(s); byId.set(s.id, s); dirty = true;
    if (snap.length < 40 + sprites.length * 28) { const g = new Float64Array(40 + (sprites.length + 8) * 28); g.set(snap); snap = g; }
    return s;
  }
  function removeSprite(id) {
    const s = byId.get(id); if (!s) return;
    release(s._t.lo); release(s._t.hi); release(s._t.dp); s._t.lo = s._t.hi = s._t.dp = null;
    sprites.splice(sprites.indexOf(s), 1); byId.delete(id); dirty = true;
  }
  const spriteOf = (id) => (id && typeof id === 'object' ? id : byId.get(id));

  function setTexture(id, image, level = 'lo') {
    const s = spriteOf(id);
    if (!s || lost || dead) return false;
    const t = upload(image, true, true);
    if (!t) return false;
    const key = level === 'hi' ? 'hi' : 'lo';
    release(s._t[key]); s._t[key] = t; s._t.v++; dirty = true;
    return true;
  }
  /** A room's depth map: a picture whose TOP HALF is the depth of the room picture (white = near, black = nothing). null takes it away. */
  function setDepth(id, image) {
    const s = spriteOf(id);
    if (!s || lost || dead) return false;
    if (!image) { if (s._t.dp) { release(s._t.dp); s._t.dp = null; s._t.v++; dirty = true; } return true; }
    const t = upload(image, false, false);
    if (!t) return false;
    release(s._t.dp); s._t.dp = t; t.k = 0; s._t.v++; dirty = true;
    return true;
  }
  const hasDepth = (id) => { const s = spriteOf(id); return !!s && !!s._t.dp; };
  function dropTexture(id, level = 'hi') {
    const s = spriteOf(id); if (!s) return;
    const key = level === 'hi' ? 'hi' : 'lo';
    if (!s._t[key]) return;
    release(s._t[key]); s._t[key] = null; s._t.v++; dirty = true;
  }
  const hasTexture = (id, level) => { const s = spriteOf(id); return !!s && !!(level ? s._t[level] : (s._t.hi || s._t.lo)); };

  // ── public: size ─────────────────────────────────────────────────────────────────────────────

  /** Call on window resize. Pass the stage size in CSS px to keep it in step with the layout; default: the canvas box. */
  function resize(cssW, cssH) {
    if (dead) return;
    if (cssW > 0 && cssH > 0) { sizeW = cssW; sizeH = cssH; } else if (cssW === null) { sizeW = sizeH = 0; }
    width = sizeW || canvas.clientWidth || window.innerWidth || 1;
    height = sizeH || canvas.clientHeight || window.innerHeight || 1;
    const cap = dprCap || ((window.innerWidth || width) < 900 ? 1.5 : 2);
    let r = Math.min(window.devicePixelRatio || 1, cap);
    const budget = options.maxPixels || 7.5e6;
    if (width * height * r * r > budget) r = Math.sqrt(budget / (width * height));
    const bw = clamp(Math.round(width * r), 1, maxDim), bh = clamp(Math.round(height * r), 1, maxDim);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    dpr = bh / height;
    if (!lost) gl.viewport(0, 0, bw, bh);
    dirty = true;
  }
  /** Lower (or restore with 0) the pixel-ratio cap, e.g. if frames run long on a weak GPU. */
  function setDprCap(c) { dprCap = c > 0 ? c : 0; resize(); }

  // ── public: geometry helpers (pure; pass `out` to avoid garbage) ─────────────────────────────

  function worldToScreen(x, y, out = { x: 0, y: 0 }) {
    out.x = (x - view.x) * view.unit + width / 2; out.y = (y - view.y) * view.unit + height / 2; return out;
  }
  function screenToWorld(sx, sy, out = { x: 0, y: 0 }) {
    out.x = (sx - width / 2) / view.unit + view.x; out.y = (sy - height / 2) / view.unit + view.y; return out;
  }
  /** On-screen rectangle of a sprite, CSS px. */
  function spriteRect(id, out = { x: 0, y: 0, w: 0, h: 0 }) {
    const s = spriteOf(id); if (!s) return null;
    out.x = (s.x - view.x) * view.unit + width / 2; out.y = (s.y - view.y) * view.unit + height / 2;
    out.w = s.w * view.unit; out.h = s.h * view.unit; return out;
  }
  /** On-screen circle of a sprite's sun, CSS px (its full size, whatever `ink` is). */
  function spriteSun(id, out = { x: 0, y: 0, r: 0 }) {
    const s = spriteOf(id); if (!s) return null;
    out.x = (s.x + s.origin[0] * s.w - view.x) * view.unit + width / 2;
    out.y = (s.y + s.origin[1] * s.h - view.y) * view.unit + height / 2;
    out.r = s.sunR * s.h * view.unit; return out;
  }
  /** Is the sprite's rectangle on screen (with an optional margin in CSS px)? */
  function spriteVisible(id, margin = 0) {
    const s = spriteOf(id); if (!s) return false;
    const x = (s.x - view.x) * view.unit + width / 2, y = (s.y - view.y) * view.unit + height / 2;
    return x + s.w * view.unit > -margin && y + s.h * view.unit > -margin && x < width + margin && y < height + margin;
  }
  /** Cover picture point (u, v) → CSS px, for the camera in `stage.cover` (or one you pass). */
  function coverToScreen(u, v, out = { x: 0, y: 0 }, cam = cover) {
    out.x = ((u - cam.cx) * cam.zoom * coverAspect * (height / width) + 0.5) * width;
    out.y = ((v - cam.cy) * cam.zoom + 0.5) * height; return out;
  }
  function screenToCover(sx, sy, out = { u: 0, v: 0 }, cam = cover) {
    out.u = cam.cx + ((sx / width - 0.5) * (width / height)) / (coverAspect * cam.zoom);
    out.v = cam.cy + (sy / height - 0.5) / cam.zoom; return out;
  }
  /** On-screen circle of the cover sun, CSS px. */
  function coverSunCircle(out = { x: 0, y: 0, r: 0 }, cam = cover) {
    coverToScreen(coverSun[0], coverSun[1], out, cam); out.r = coverSunR * cam.zoom * height; return out;
  }
  /** v3 `place` for this stage: camera that puts picture point (u,v) at (sx,sy) ∈ −0.5…0.5 at a zoom. */
  const place = (u, v, sx, sy, zoom) => coverPlace(u, v, sx, sy, zoom, width, height, coverAspect);

  // ── drawing ──────────────────────────────────────────────────────────────────────────────────

  const bare = [];                              // sprites on screen that have no texture yet (reused every frame)
  const unit01 = (v, d) => { v = v == null ? d : +v; return v !== v ? d : clamp(v, 0, 1); };
  let si = 0, changed = false;
  const mark = (v) => { if (snap[si] !== v) { snap[si] = v; changed = true; } si++; };

  function drawCover(t) {
    const u = progCover, bw = canvas.width, bh = canvas.height;
    gl.disable(gl.BLEND);
    gl.useProgram(u.program);
    gl.bindTexture(gl.TEXTURE_2D, coverTex.tex);
    gl.uniform1i(u.uTex, 0);
    gl.uniform2f(u.uRes, bw, bh);
    gl.uniform2f(u.uC, cover.cx, cover.cy);
    gl.uniform2f(u.uM, mx, my);
    gl.uniform2f(u.uSun, coverSun[0], coverSun[1]);
    gl.uniform4f(u.uCam, cover.zoom, cover.reveal, t, coverAspect);
    const lod = coverTex.mips ? Math.max(0, Math.log2(coverTex.h / Math.max(1, cover.zoom * bh)) + look.mipBias) : 0;
    gl.uniform4f(u.uOpt, lod, look.grain, look.coverLight, look.feather);
    gl.uniform4f(u.uPar, look.coverParallax[0], look.coverParallax[1], look.coverGrainEdge, coverSunR);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, coverDepth ? coverDepth.tex : blackTex); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uDepth, 3);
    gl.uniform4f(u.uDp, coverDepth ? coverDepth.k : 0, coverDepth ? 0.5 - 0.5 / coverDepth.h : 0.5, look.coverDepth[0], look.coverDepth[1]);
    const fg = figures[figure.i] || null, fa = fg ? +figure.angle || 0 : 0;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, fg ? fg.t.tex : blackTex); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uFigT, 4);
    if (fg) { gl.uniform4f(u.uFigBox, fg.box[0], fg.box[1], fg.box[2], fg.box[3]); gl.uniform4f(u.uFig, fg.pivot[0], fg.pivot[1], fa, 0.5 / fg.t.h); }
    else { gl.uniform4f(u.uFigBox, 0, 0, 1, 1); gl.uniform4f(u.uFig, 0, 0, 0, 0); }
    const la = clamp(life.amount, 0, 1);
    gl.uniform4f(u.uLife, lifeTime, look.sway * 0.8 * la, look.breath * la, look.shimmer * la);
    gl.uniform3f(u.uPaper, paper[0], paper[1], paper[2]);
    const dm = clamp(detail.mix, 0, 1); let ma = 0, mb = 0, la0 = 0, lb0 = 0;
    for (let i = 0; i < 2; i++) {
      const d = details[i]; if (!d || dm <= 0) continue;
      gl.activeTexture(i ? gl.TEXTURE2 : gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, d.t.tex);
      const lodD = d.t.mips ? Math.max(0, Math.log2(d.t.h / Math.max(1, (d.rect[3] - d.rect[1]) * cover.zoom * bh)) + look.mipBias) : 0;
      if (i) { mb = dm; lb0 = lodD; gl.uniform4f(u.uRectB, d.rect[0], d.rect[1], d.rect[2], d.rect[3]); }
      else { ma = dm; la0 = lodD; gl.uniform4f(u.uRectA, d.rect[0], d.rect[1], d.rect[2], d.rect[3]); }
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uTexA, ma > 0 ? 1 : 0); gl.uniform1i(u.uTexB, mb > 0 ? 2 : 0);
    gl.uniform4f(u.uDet, ma, mb, la0, lb0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    stats.drawn = 1; stats.culled = 0;
  }

  function drawWorld(t) {
    const u = progWorld, L = look, W = width, H = height, unit = view.unit;
    gl.enable(gl.BLEND);
    gl.useProgram(u.program);
    gl.uniform1i(u.uTex, 0);
    gl.uniform3f(u.uInkW, LUMA[0] / paper[0], LUMA[1] / paper[1], LUMA[2] / paper[2]);
    gl.uniform4f(u.uPtr, mx, my, t, L.grain);
    // the screen turns a few degrees with the camera's sideways travel, and comes back as it stops
    const ang = ((L.angle + L.speedTwist * clamp(life.vx, -1, 1)) * Math.PI) / 180;
    gl.uniform4f(u.uRot, Math.cos(ang), Math.sin(ang), L.parallax[0], L.parallax[1]);
    gl.uniform4f(u.uA, L.paperCut, L.gamma, L.dotMax, L.gain);
    gl.uniform4f(u.uB, L.swell, L.colourDot, L.jitter, L.colourGoo);
    gl.uniform4f(u.uC, L.colourIn, L.colourFull, L.floor, L.edge);
    gl.uniform4f(u.uD, L.swellAt, L.inkOut, L.noiseFreq[0], L.noiseFreq[1]);
    gl.uniform4f(u.uE, L.flat[0], L.flat[1], L.minDot, L.feather);
    gl.uniform4f(u.uH, L.sunKey[0], Math.max(L.sunKey[1], L.sunKey[0] + 1e-3), L.toneGain, info.lod ? L.crisp : 0);
    const la = clamp(life.amount, 0, 1);
    gl.uniform4f(u.uLife, lifeTime, L.sway * la * clamp(life.gain || 1, 1, 4), L.breath * la, L.shimmer * la);
    // the camera's travel, turned into the screen's own grid: dots stretch along it
    const sp = Math.min(1, Math.hypot(life.vx, life.vy));
    if (sp > 1e-3) { const dxn = life.vx / Math.hypot(life.vx, life.vy), dyn = life.vy / Math.hypot(life.vx, life.vy); gl.uniform4f(u.uVel, Math.cos(ang) * dxn + Math.sin(ang) * dyn, -Math.sin(ang) * dxn + Math.cos(ang) * dyn, L.speedStretch * sp, L.inkBreath * la); }
    else gl.uniform4f(u.uVel, 1, 0, 0, L.inkBreath * la);
    const misX = sp > 1e-3 ? life.vx / Math.hypot(life.vx, life.vy) : 0, misY = sp > 1e-3 ? life.vy / Math.hypot(life.vx, life.vy) : 0;

    gl.uniform1i(u.uDepth, 3);
    let drawn = 0, culled = 0, boundDp = null;
    bare.length = 0;
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i], tex = s._t.hi || s._t.lo;
      if (!(s.ink > 0) || !(s.fade > 0)) { culled++; continue; }
      const sx = (s.x - view.x) * unit + W / 2, sy = (s.y - view.y) * unit + H / 2, sw = s.w * unit, sh = s.h * unit;
      if (!(sx + sw > 0 && sy + sh > 0 && sx < W && sy < H && sw > 0 && sh > 0)) { culled++; continue; }
      if (!tex) { if (L.placeholder > 0 && s.sunR > 0) bare.push(s); else culled++; continue; }   // no picture yet: its sun only, below

      const cells = clamp(s.cells > 0 ? +s.cells : +halftone.cells || 48, 8, 160);
      const asp = s.w / s.h, hPx = sh * dpr, cellPx = hPx / cells;
      const ink = clamp(s.ink, 0, 1), built = unit01(s.built, 0), lit = unit01(s.lit, 1);
      const ox = s.origin[0] * asp, oy = s.origin[1];

      // the frontier: radius of full colour, width of the band, how far it wanders
      const bandDev = Math.max(L.band, L.bandCells / cells), bandRest = L.restBand / cells;
      const open = smooth(0, L.bandIn, built);
      const band = bandRest + (bandDev - bandRest) * open;
      const sunFull = (s.sunR * L.sunPad + 0.004) * ink;
      let R, amp = 0;
      // the lens: a round window of colour under the pointer
      let lx = 0, ly = 0, lr = 0, lb = 1;
      if (lens.r > 0 && built < 1) {
        const rr = lens.r * ink, edge = Math.max(L.lensEdge, (L.lensCells * sh) / cells);
        if (lens.x + rr + edge > sx && lens.x - rr - edge < sx + sw && lens.y + rr + edge > sy && lens.y - rr - edge < sy + sh) {
          lx = (lens.x - sx) / sh; ly = (lens.y - sy) / sh; lr = rr / sh; lb = edge / sh;
        }
      }
      // how far (in field units) a pixel must look to see every cell that can touch it
      const reach = 0.75 / (Math.min(band, lr > 0 ? lb : band) * cells) + L.jitter * 0.5;
      // unlit, the colour disc is closed (pushed wholly behind its own soft edge); lighting it opens it to the size of the sun
      const r0 = sunFull * lit - (1 - smooth(0, L.litIn, lit)) * band * (1.2 + reach + L.jitter);
      if (built >= 1) R = 100;
      else {
        const far = Math.hypot(Math.max(ox, asp - ox), Math.max(oy, 1 - oy));
        const end = far + L.noise + bandDev * Math.max(0, L.inkOut + reach - 1) + 0.01;
        R = r0 + (end - r0) * built;
        amp = L.noise * open;
      }

      gl.bindTexture(gl.TEXTURE_2D, tex.tex);
      gl.uniform4f(u.uRect, (sx / W) * 2 - 1, 1 - (sy / H) * 2, (sw / W) * 2, -(sh / H) * 2);
      gl.uniform3f(u.uTone, s.tone[0], s.tone[1], s.tone[2]);
      gl.uniform4f(u.uSun, ox, oy, R, band);
      gl.uniform4f(u.uState, ink, clamp(s.fade, 0, 1), amp, smooth(0, L.inkGate, ink));
      const lodC = tex.mips ? Math.max(0, 0.5 * Math.log2((tex.w / (sw * dpr)) * (tex.h / hPx)) + L.mipBias) : 0;
      const lodT = tex.mips ? Math.max(0, 0.5 * Math.log2((tex.w / (cells * asp)) * (tex.h / cells)) + L.toneLod) : 0;
      gl.uniform4f(u.uGrid, cells, cellPx, lodT, lodC);
      gl.uniform4f(u.uLens, lx, ly, lr, lb);
      gl.uniform4f(u.uExt, asp, sunFull * lit, reach, Math.max(L.toneHi, L.paperCut + 0.05));
      gl.uniform4f(u.uF, L.tone, s.alpha === false ? 0 : L.minCover, L.shadow, built >= 1 ? 0 : 1 - smooth(0, L.sunOnly, built));
      gl.uniform4f(u.uG, s.sunR, L.sunPale, L.sunRim, L.sunRimCells / cells);
      gl.uniform4f(u.uFx, s.fx.aged, s.fx.raw, s.fx.sweep, s.fx.light);
      gl.uniform4f(u.uFx2, s.fx.kind || 0, unit01(s.fx.k, 1), 0, 0);
      const held = lamp.hold > 0 && lamp.id === s.id ? clamp(lamp.hold, 0, 1) : 0;
      const lpx = (held > 0 ? ox + ((lamp.x - sx) / sh - ox) * held : ox) + s.lampOff[0], lpy = (held > 0 ? oy + ((lamp.y - sy) / sh - oy) * held : oy) + s.lampOff[1];
      const ac = s.act, acK = built > 0.55 && ac.kind ? clamp(ac.k, 0, 1) : 0;
      gl.uniform4f(u.uAct, acK > 0 ? ac.kind : 0, acK, ac.a, ac.b);
      gl.uniform4f(u.uAct2, ac.c, ac.d, built >= 1 ? s.bulge[0] : 0, built >= 1 ? s.bulge[1] : 0);
      gl.uniform4f(u.uLamp, lpx, lpy, built > 0.5 ? L.sunLight * clamp(s.light || 0, 0, 1.5) * (1 + 0.9 * held) : 0, held);
      // real depth: only where colour can show, and only for a room that has its map
      const dp = built > 0.01 ? s._t.dp : null;
      if (dp !== boundDp || !drawn) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, dp ? dp.tex : blackTex); gl.activeTexture(gl.TEXTURE0); boundDp = dp; }
      if (dp) {
        const lead = L.depthDevelop * smooth(0, L.bandIn, built) * (1 - smooth(0.7, 1, built));
        // (the eye never strays further than the maps hold: beyond about 0.016 of the picture a plinth edge would double)
        let ex = mx * L.depthPointer + clamp(life.vx, -1, 1) * L.depthTravel, ey = my * L.depthPointer + clamp(life.vy, -1, 1) * L.depthTravel;
        const el = Math.hypot(ex, ey); if (el > L.depthMax) { ex *= L.depthMax / el; ey *= L.depthMax / el; }
        gl.uniform4f(u.uDp, dp.k, 0.5 - 0.5 / dp.h, L.depthFocus, built < 1 ? lead * dp.k : 0);
        gl.uniform4f(u.uEye, (ex * dp.k) / asp, ey * dp.k, L.depthStep * clamp(s.away || 0, 0, 1) * dp.k, L.depthRelief);
        gl.uniform4f(u.uFoot, s.foot[0], s.foot[1], 0, 0);
      } else { gl.uniform4f(u.uDp, 0, 0.5, L.depthFocus, 0); gl.uniform4f(u.uEye, 0, 0, 0, 0); }
      gl.uniform4f(u.uMis, built > 0.02 && sp > 0.03 ? (misX * L.misreg * sp) / asp : 0, built > 0.02 && sp > 0.03 ? misY * L.misreg * sp : 0, L.inkRough / Math.max(1, cellPx), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      drawn++;
    }
    if (bare.length) {
      const d = progDisc;
      gl.useProgram(d.program);
      for (let i = 0; i < bare.length; i++) {
        const s = bare[i], ink = clamp(s.ink, 0, 1);
        const cx = (s.x + s.origin[0] * s.w - view.x) * unit + W / 2, cy = (s.y + s.origin[1] * s.h - view.y) * unit + H / 2;
        const rPx = s.sunR * s.h * unit * ink * dpr, half = (rPx + 1) / dpr;
        const a = clamp(L.placeholder, 0, 1) * clamp(s.fade, 0, 1) * smooth(0, L.inkGate, ink);
        gl.uniform4f(d.uRect, ((cx - half) / W) * 2 - 1, 1 - ((cy - half) / H) * 2, ((2 * half) / W) * 2, -((2 * half) / H) * 2);
        gl.uniform4f(d.uCol, s.tone[0] * a, s.tone[1] * a, s.tone[2] * a, a);
        gl.uniform1f(d.uPx, rPx);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        drawn++;
      }
      bare.length = 0;
    }
    stats.drawn = drawn; stats.culled = culled;
  }

  /**
   * Draw one frame. Cheap no-op when the mode is 'off', or when nothing it shows has changed and nothing is moving.
   * @param {number} [timeSeconds] any monotonic clock (gsap.ticker time, performance.now()/1000)
   * @returns {boolean} true if a frame was drawn
   */
  function render(timeSeconds) {
    if (lost || dead) return false;
    const t = timeSeconds == null ? performance.now() / 1000 : timeSeconds;
    const dt = lastT < 0 ? 1 / 60 : clamp(t - lastT, 0, 0.1);
    lastT = t;

    // has anything on screen changed since the last frame we drew?
    si = 0; changed = dirty;
    const m = mode === 'cover' ? 1 : mode === 'world' ? 2 : 0;
    mark(m); mark(canvas.width); mark(canvas.height);
    if (m === 0) {
      if (changed) { gl.clear(gl.COLOR_BUFFER_BIT); dirty = false; stats.frames++; stats.drawn = 0; return true; }
      return false;
    }
    // the pointer eases toward its target, at the same rate whatever the frame rate
    const ease = 1 - Math.pow(0.94, dt * 60);
    const gx = mouse.x + drift.x, gy = mouse.y + drift.y, ex = gx - mx, ey = gy - my;
    if (Math.abs(ex) + Math.abs(ey) > 1e-4) { mx += ex * ease; my += ey * ease; } else { mx = gx; my = gy; }
    mark(Math.round(mx * 700)); mark(Math.round(my * 700));       // (a step of 1/700 moves nothing by more than a fiftieth of a pixel: the slow drift alone never asks for 60 frames a second)
    if (m === 1) {
      if (!coverTex) { if (changed) { gl.clear(gl.COLOR_BUFFER_BIT); dirty = false; } return false; }
      mark(cover.cx); mark(cover.cy); mark(cover.zoom); mark(cover.reveal); mark(coverVersion);
      mark(Math.round(detail.mix * 200) * (details[0] ? 1 : 0)); mark(Math.round(detail.mix * 200) * (details[1] ? 2 : 0));
      if (coverDepth && coverDepth.k < 1) coverDepth.k = Math.min(1, coverDepth.k + dt * 1.6);      // the depth map fades in
      mark(coverDepth ? coverDepth.k : -1);
      mark(figures[figure.i] ? figure.i + 1 : 0); mark(figures[figure.i] ? Math.round((+figure.angle || 0) * 2e4) : 0);
    } else {
      mark(view.x); mark(view.y); mark(view.unit); mark(halftone.cells);
      mark(lens.x); mark(lens.y); mark(lens.r); mark(sprites.length);
      for (let i = 0; i < sprites.length; i++) {
        const s = sprites[i];
        mark(s.x); mark(s.y); mark(s.w); mark(s.h); mark(s.built); mark(s.ink); mark(s.fade);
        mark(s.tone[0]); mark(s.tone[1]); mark(s.tone[2]); mark(s.origin[0]); mark(s.origin[1]); mark(s.sunR); mark(s._t.v);
        mark(unit01(s.lit, 1)); mark(+s.cells || 0); mark(s.alpha === false ? 0 : 1);
        if (s._t.dp && s._t.dp.k < 1 && s.built > 0.01) s._t.dp.k = Math.min(1, s._t.dp.k + dt * 2.2);      // a depth map that has just arrived fades in
        mark(s._t.dp ? Math.round((s.away || 0) * 500) + s._t.dp.k : 0);
        mark(s.fx.aged); mark(s.fx.raw); mark(s.fx.light > 0 ? s.fx.sweep : 0); mark(s.fx.light); mark(s.fx.kind ? s.fx.k : 0); mark(s.light || 0);
        if (s.act.k > 0) { mark(s.act.kind); mark(s.act.k); mark(s.act.a); mark(s.act.b); mark(s.act.c); mark(s.act.d); } else { mark(0); mark(0); mark(0); mark(0); mark(0); mark(0); }
        mark(s.bulge[0]); mark(s.bulge[1]); mark(s.lampOff[0]); mark(s.lampOff[1]);
      }
      mark(Math.round(life.vx * 200)); mark(Math.round(life.vy * 200));
      mark(lamp.hold); mark(lamp.hold > 0 ? lamp.x : 0); mark(lamp.hold > 0 ? lamp.y : 0);
    }
    // the grain is alive whenever a frame is drawn; on a still picture it redraws at its own slow rate, or rests
    mark(life.amount > 0 ? 1 : 0);
    const fps = life.amount > 0 ? Math.max(life.fps, m === 1 ? grain.coverFps : grain.worldFps) : m === 1 ? grain.coverFps : grain.worldFps;
    if (!changed && fps > 0) { const tick = Math.floor(t * fps); if (tick !== grainTick) { grainTick = tick; changed = true; } }
    if (!changed) { stats.skipped++; return false; }
    if (fps > 0) grainTick = Math.floor(t * fps);
    grainTime = t % 10;
    lifeTime = t % 3600;

    gl.clear(gl.COLOR_BUFFER_BIT);
    if (m === 1) drawCover(grainTime); else drawWorld(grainTime);
    dirty = false; stats.frames++;
    return true;
  }

  // ── context loss ─────────────────────────────────────────────────────────────────────────────

  function onLost(e) {
    e.preventDefault();
    lost = true;
    coverTex = null; coverDepth = null; details[0] = details[1] = null; figures.length = 0;
    for (const s of sprites) { s._t.lo = s._t.hi = s._t.dp = null; s._t.v++; }
    stats.textures = 0; stats.bytes = 0;
    for (const fn of lostFns) fn();
  }
  function onRestored() {
    if (dead) return;
    lost = false;
    if (!setup()) { lost = true; return; }
    resize();
    for (const fn of restoredFns) fn();      // textures are gone: give them again with setCover / setTexture
  }
  canvas.addEventListener('webglcontextlost', onLost, false);
  canvas.addEventListener('webglcontextrestored', onRestored, false);

  function destroy() {
    if (dead) return;
    dead = true;
    canvas.removeEventListener('webglcontextlost', onLost, false);
    canvas.removeEventListener('webglcontextrestored', onRestored, false);
    if (!lost) {
      release(coverTex); release(coverDepth); for (const d of details) if (d) release(d.t);
      for (const f of figures) if (f) release(f.t);
      for (const s of sprites) { release(s._t.lo); release(s._t.hi); release(s._t.dp); }
      if (blackTex) gl.deleteTexture(blackTex);
      if (progCover) gl.deleteProgram(progCover.program);
      if (progWorld) gl.deleteProgram(progWorld.program);
      if (progDisc) gl.deleteProgram(progDisc.program);
      if (quad) gl.deleteBuffer(quad);
    }
    coverTex = null; sprites.length = 0; byId.clear();
    lostFns.length = 0; restoredFns.length = 0;
  }

  resize();

  return {
    get mode() { return mode; },
    set mode(v) { v = v === 'cover' || v === 'world' ? v : 'off'; if (v !== mode) { mode = v; dirty = true; } },
    cover, view, mouse, lens, lamp, halftone, grain, life, drift, look, sprites, stats, info, figure,
    get width() { return width; }, get height() { return height; }, get dpr() { return dpr; },
    get lost() { return lost; },
    get coverAspect() { return coverAspect; }, get coverSun() { return coverSun; }, get coverSunR() { return coverSunR; },
    setCover, setCoverDepth, setFigure, hasFigure: (i) => !!figures[i], setDetail, detail, addSprite, removeSprite, setTexture, setDepth, hasDepth, dropTexture, hasTexture,
    sprite: (id) => byId.get(id) || null,
    resize, setDprCap, render, invalidate() { dirty = true; },
    worldToScreen, screenToWorld, spriteRect, spriteSun, spriteVisible,
    coverToScreen, screenToCover, coverSunCircle, place,
    onContextLost(fn) { lostFns.push(fn); }, onContextRestored(fn) { restoredFns.push(fn); },
    destroy,
  };
}
