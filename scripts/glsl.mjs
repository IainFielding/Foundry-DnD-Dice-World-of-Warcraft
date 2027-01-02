import { ICONS, ICONS_ACROSS } from "./icons.mjs";

/** A colour such as "e0a836", turned into the linear light that shaders work in. */
function rgb(hex) {
  const light = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(n => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
  return `vec3(${light.map(n => n.toFixed(4)).join(", ")})`;
}

/**
 * Fill in the two things GLSL doesn't have, so the looks are easier to read: "#e0a836" is a colour and "@bat" a picture's number.
 * @param {string} code
 */
export function glsl(code) {
  return code.replace(/#([0-9a-f]{6})\b/g, (_, hex) => rgb(hex)).replace(/@([a-z0-9-]*[a-z0-9])/g, (_, name) => {
    const i = ICONS.indexOf(name);
    if ( i < 0 ) throw new Error(`No icon called ${name}`);
    return `${i}.0`;
  });
}

/** How a die did, for the sets that react to it. It's left out of the others' shaders. */
export const LIVELY = /* glsl */`
  uniform float dndMood;        // 1 if this die rolled its highest number, -1 for its lowest
  uniform float dndMoodAt;      // When it landed
  uniform float dndSeed;        // A number of this die's own, from 0 to 1
  float dndSince;               // How long ago it landed, in seconds. Below 0 while it rolls
  float dndBest;                // How far it's come round to having rolled its highest number, from 0 to 1
  float dndWorst;               // And its lowest
  float dndDrained = 0.0;       // How much of the colour a look takes out of the seams too, from 0 to 1`;

/** How fast a flash from a knock goes: after a second it's down to exp(-this). */
export const HIT_FADE = 4;

/** What a die has hit, for the sets that flash when they do. It's left out of the others' shaders. */
export const KNOCKS = /* glsl */`
  uniform float dndHitAt;       // When it last hit something
  uniform float dndHitHard;     // And how hard, from 0 to 1
  float dndHit;                 // How bright the flash from that is now, from 0 to 1`;

/** When someone clicked a die, for the sets that mind. It's left out of the others' shaders. */
export const POKES = /* glsl */`
  uniform float dndPokeAt;
  float dndPoke;                // How long ago that was, in seconds. It's huge if nobody has`;

/** What a look's made of, if it says: how rough, and how much like metal, from 0 to 1. Below 0 it's as the model has it. */
export const SURFACE = /* glsl */`
  float dndRough = -1.0;
  float dndMetal = -1.0;`;

/** What else is on the table, for the sets that notice. It's left out of the others' shaders. */
export const NEAR = /* glsl */`
  uniform vec3 dndNear;         // Which way the nearest die is, in this die's own directions. All 0 until there's been one
  uniform float dndToward;      // The same as an angle round the die, on the table
  uniform float dndClose;       // How close it is, from 0 to 1, when they touch
  uniform float dndApart;       // How far off its middle is, in the table's units. Only tendrils use this
  uniform float dndKin;         // How close the nearest of the same set is
  uniform float dndTogether;    // How long there's been one of those about, in seconds. It goes slower the further off it is
  uniform float dndGrab;        // From 0 to 1, as it grabs the nearest once everything has landed. It's 0 while any roll
  uniform vec4 dndLag;          // How far behind two points that trail after it are, one tied to the other, against how far the die reaches
  uniform float dndLuck;        // From 0 to 1, and different each time it's thrown. It's 0 for dice that stay still
  uniform float dndStill;       // From 0 while it rolls to 1 once it has lain still a while. It never jumps`;

/** The same, by the shorter names that bends and orbits use. */
export const NEAR_WORDS = "float toward = dndToward, close = dndClose, kin = dndKin, together = dndTogether, grab = dndGrab; vec4 lag = dndLag; vec3 near = dndNear;";

/** How hurt the character of whoever rolled it is, for the sets that show it. It's left out of the others' shaders. */
export const HURT = /* glsl */`
  uniform float dndHurt;        // From 0, not at all, to 1, down. It's 0 unless they've asked for it to show`;

/** Whether some code uses any of these words, other than in a comment. */
export const asks = (code, words) => new RegExp(`\\b(${words})\\b`).test((code ?? "").replace(/\/\/.*$/gm, ""));

/** Which kind of a set it is, for those with several to pick from. */
export const KIND = /* glsl */`
  uniform float dndKind;`;

/**
 * What the looks draw with. Every pixel of every die works these out on every frame, so they're kept short.
 *
 * Distances are in the models' units: a d20 is 200 across, and the number on it 34 tall.
 */
export const TOOLS = /* glsl */`
  uniform float dndTime;
  uniform float dndReach;       // How far the middle of a side is from its edges
  uniform float dndLow;         // How far the number is below the middle, as a part of that. Only on the d10
  uniform sampler2D dndIcons;
  uniform sampler2D dndCrests;
  uniform float dndClass;       // Which of the symbols on dndCrests is this set's
  varying vec3 dndSpot;         // Where this is on the die
  varying vec3 dndEye;          // Where it's seen from
  // Where this is on the pictures. Dice So Nice nudges its own, vMapUv, into the triangle at each one's edges, so how that changes
  // from pixel to pixel is wrong there, and would leave a line of specks. This
  // is bigger, as only which way it runs matters. If it were the same, graphics cards may take the two for one, and edges flicker
  varying vec2 dndPlaceOnMap;
  vec3 dndFacing;               // Which way the side faces
  vec3 dndUp;                   // Which way is up for the side's number
  vec3 dndAlong;                // And which way is right
  vec3 dndInto;                 // Which way we're looking, bent as glass would
  vec3 dndOwn;                  // Numbers that are this side's own
  float dndPixel;               // How far apart pixels are on the die
  float dndUnit = 1.0;          // How big the last picture from dndPlace is
  vec3 dndGlow = vec3(0.0);     // Light that spills off the die
  // Turned so that a die's flat sides pass through a grid at every depth
  const mat3 DND_TILT = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60);

  vec3 dndHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  // Smooth noise: three numbers at once, from 0 to 1
  vec3 dndNoise(vec3 p) {
    vec3 i = floor(p), f = p - i;
    f = f * f * f * ((f * ((f * 6.0) - 15.0)) + 10.0);
    vec2 o = vec2(0.0, 1.0);
    return mix(
      mix(mix(dndHash(i), dndHash(i + o.yxx), f.x), mix(dndHash(i + o.xyx), dndHash(i + o.yyx), f.x), f.y),
      mix(mix(dndHash(i + o.xxy), dndHash(i + o.yxy), f.x), mix(dndHash(i + o.xyy), dndHash(i + 1.0), f.x), f.y), f.z);
  }
  // The same with finer detail in it
  vec3 dndCloud(vec3 p) {
    vec3 wide = dndNoise(p);
    return (wide * 0.68) + (dndNoise((p * 2.3) + (wide * 0.9) + 7.3) * 0.32);
  }
  vec2 dndTurn(vec2 at, float angle) {
    float c = cos(angle), s = sin(angle);
    return vec2((c * at.x) - (s * at.y), (s * at.x) + (c * at.y));
  }
  // A line, given how far this is from its middle and half its width
  float dndLine(float away, float wide) {
    float soft = max(dndPixel * 0.8, 0.25);
    return 1.0 - smoothstep(wide - soft, wide + soft, abs(away));
  }
  // Where this is on its side of the die, from the middle of its number, the same way up as that
  vec2 dndFlat() {
    return vec2(dot(dndSpot, dndAlong), dot(dndSpot, dndUp) + (dndLow * dndReach));
  }
  // How far to the side things look when they're this deep in the die
  vec2 dndShift(float far) {
    return vec2(dot(dndInto, dndAlong), dot(dndInto, dndUp)) * far;
  }
  // Somewhere inside the die, this far in from what we see
  vec3 dndDeep(float far) {
    return dndSpot + (dndInto * far);
  }
  // How bright a glow in the middle of the die is from here, as if its sides were glass
  float dndCore(float size) {
    vec3 near = dndSpot - (dndInto * dot(dndSpot, dndInto));
    return exp(-dot(near, near) / (size * size));
  }
  // A solid ball inside the die, as if its sides were glass. Gives how much of it is here, from 0 to 1, and which way it faces where
  // we see it. It's the same ball through every side. A "size" of 1 would touch the nearest side. To look back at whoever's looking,
  // an eye's pupil is where "faces" is close to normalize(dndEye). The d2's flat, so its ball is squashed to fit
  float dndBall(float size, out vec3 faces) {
    float side = dot(dndSpot, dndFacing);
    bool thin = side < (dndReach * 0.5);
    float wide = size * (thin ? dndReach * 0.6 : side), tall = thin ? (wide * 1.2) / max(side, 0.001) : 1.0;
    vec3 from = dndSpot + (dndFacing * side * (tall - 1.0));
    vec3 way = normalize(dndInto + (dndFacing * dot(dndInto, dndFacing) * (tall - 1.0)));
    float along = dot(from, way), off = max(dot(from, from) - (along * along), 0.0), soft = max(dndPixel, wide * 0.01);
    faces = normalize(from - (way * (along + sqrt(max((wide * wide) - off, 0.0)))));
    return 1.0 - smoothstep(wide - soft, wide + soft, sqrt(off));
  }
  // Squares "size" wide with a picture in each. Gives where this is on the nearest one, from -1 to 1 each way, and its own numbers
  vec2 dndPlace(vec2 p, float size, out vec3 which) {
    p.x += mod(floor(p.y / size), 2.0) * size * 0.5;
    vec2 cell = floor(p / size);
    which = dndHash(vec3(cell, dndOwn.x * 50.0) + 3.0);
    dndUnit = size * 0.40;
    return ((p / size) - cell - 0.5 - ((which.xy - 0.5) * 0.18)) / 0.40;
  }
  // How much of a set's class symbol is here, from 0 to 1
  float dndCrest(vec2 at) {
    vec2 inside = step(abs(at), vec2(1.0));
    vec2 cell = vec2(mod(dndClass, 4.0), floor(dndClass / 4.0));
    float ink = textureLod(dndCrests, (cell + 0.5 + (clamp(at, -1.0, 1.0) * vec2(0.5, -0.5))) / 4.0, 0.0).r;
    float soft = clamp(1.4 * dndPixel / dndUnit, 0.06, 0.45);
    return smoothstep(0.5 - soft, 0.5 + soft, ink) * inside.x * inside.y;
  }
  // How much of a picture is here, from 0 to 1
  float dndIcon(float which, vec2 at) {
    vec2 inside = step(abs(at), vec2(1.0));
    vec2 cell = vec2(mod(which, ${ICONS_ACROSS}.0), floor(which / ${ICONS_ACROSS}.0));
    float ink = textureLod(dndIcons, (cell + 0.5 + (clamp(at, -1.0, 1.0) * vec2(0.5, -0.5))) / ${ICONS_ACROSS}.0, 0.0).r;
    float soft = clamp(1.4 * dndPixel / dndUnit, 0.08, 0.45);
    return smoothstep(0.5 - soft, 0.5 + soft, ink) * inside.x * inside.y;
  }
  // How far it is to the nearest star, in cubes "1" wide, and its own numbers. None is cut off
  float dndSpeck(vec3 p, out vec3 which) {
    p = DND_TILT * p;
    vec3 cube = floor(p);
    which = dndHash(cube + 77.0);
    return length(p - cube - 0.35 - (0.3 * dndHash(cube + 177.0)));
  }
  // Overlapping scales. How far this is from the middle of its scale, from 0 to 1, and which one it is
  float dndScales(vec2 p, out vec2 cell) {
    float top = ceil((p.y + 1.0) * 2.0);
    for ( int i = 0; i < 5; i++ ) {
      float row = top - float(i), odd = mod(row, 2.0);
      cell = vec2((2.0 * floor(((p.x - odd) / 2.0) + 0.5)) + odd, row);
      float far = length(p - vec2(cell.x, row * 0.5));
      if ( far < 1.0 ) return far;
    }
    return 1.0;
  }
  // Uneven tiles, as in stained glass. How far it is to the tile's edge, and its own numbers
  float dndTiles(vec2 p, out vec3 which) {
    vec2 cube = floor(p), to = vec2(0.0), beside = vec2(0.0);
    float near = 9.0, next = 9.0;
    for ( int i = 0; i < 9; i++ ) {
      vec2 cell = cube + vec2(i % 3, i / 3) - 1.0;
      vec3 own = dndHash(vec3(cell, dndOwn.x * 50.0) + 9.0);
      vec2 off = cell + 0.15 + (0.7 * own.xy) - p;
      float far = dot(off, off);
      if ( far < near ) { next = near; beside = to; near = far; to = off; which = own; }
      else if ( far < next ) { next = far; beside = off; }
    }
    return 0.5 * (next - near) / max(length(beside - to), 0.0001);
  }
  // Hexagons 1 across. How far it is to the edge, and which one it is
  float dndHexes(vec2 p, out vec2 cell) {
    const vec2 step2 = vec2(1.0, 1.7320508);
    vec4 middle = floor(vec4(p, p - vec2(0.5, 0.8660254)) / step2.xyxy) + 0.5;
    vec4 off = vec4(p - (middle.xy * step2), p - ((middle.zw + 0.5) * step2));
    bool first = dot(off.xy, off.xy) < dot(off.zw, off.zw);
    cell = first ? middle.xy : middle.zw + 57.0;
    vec2 at = abs(first ? off.xy : off.zw);
    return 0.5 - max(dot(at, vec2(0.5, 0.8660254)), at.x);
  }`;
