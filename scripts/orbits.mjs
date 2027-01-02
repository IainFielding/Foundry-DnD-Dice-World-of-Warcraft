/**
 * Moves what orbits some sets' dice, such as gems. The pieces are in the dice's models, all in the middle of the die, and a set's
 * `ORBITS` in looks/extras.mjs says where each goes and what colour it is. It's all worked out on the graphics card, so the dice that
 * Dice So Nice throws are the same as without them: they go through the table and other dice, and can't change a result.
 *
 * Tendrils are pieces that grow out of the die instead. They lie on the table round it, and can reach for the nearest die.
 *
 * Ghost dice and coins have none.
 */

import { HIT_FADE, HURT, KIND, NEAR, NEAR_WORDS, asks, glsl } from "./glsl.mjs";
import { KINDS, ORBITS } from "./looks/extras.mjs";

const uses = (set, words) => asks(ORBITS[set], words);

/** Whether what orbits a set's dice minds them hitting something. */
export const orbitFeels = set => uses(set, "hit");

/** Whether it minds someone clicking them. */
export const orbitPokes = set => uses(set, "poke");

/** Whether it goes by what's near the die on the table. */
export const orbitNotices = set => uses(set, "near|toward|close|kin|together|grab|lag|stretch");

/** Whether it goes by how hurt a character is. */
export const orbitMinds = set => uses(set, "hurt");

/** Whether it goes by what its die rolled. */
const orbitReacts = set => uses(set, "best|worst");

/** Whether it gives off light that spills. */
export const orbitGlows = set => /\bglow =/.test(ORBITS[set] ?? "");

/** Whether a material is that of the pieces. */
export const isOrbit = material => material.userData?.orbit?.count > 0;

/** Where a tendril is, this far along it from 0 to 1. It bends over `over`, waves to the side, and stays above the table. */
const PATH = /* glsl */`
  vec3 dndPath(float t, vec3 begin, vec3 over, vec3 end, vec3 side, vec3 up, float low) {
    vec3 at = mix(mix(begin, over, t), mix(over, end, t), t) + (side * t);
    return at + (up * max(low - dot(at, up), 0.0));
  }
`;

/** Puts a piece where it orbits. */
const ROUND = /* glsl */`
    mat3 ways = level > 0.5 ? table : mat3(1.0);
    vec3 out_ = (ways[0] * cos(turn)) + (ways[2] * sin(turn)), along = (ways[2] * cos(turn)) - (ways[0] * sin(turn));
    // Not down through the table, which is at a height of 0
    float up = high * dndReach;
    if ( level > 0.5 ) up = max(up, low);
    float c = cos(spin), s = sin(spin);
    mat3 dndFaces = mat3((along * c) + (out_ * s), ways[1], (out_ * c) - (along * s));
    vec3 dndMiddle = (out_ * far * dndReach) + (ways[1] * up);`;

/** Lays a tendril from the die to the table, or to the nearest die. Only those on that side of the die reach for it. */
const REACHING = set => /* glsl */`
    float nearest = ${orbitNotices(set) ? "dndToward" : "0.0"}, off = turn - nearest;
    float reaching = clamp(stretch, 0.0, 1.0) * smoothstep(-0.7, 0.2, cos(off)), from = turn - (0.9 * reaching * sin(off));
    vec3 out_ = (table[0] * cos(from)) + (table[2] * sin(from));
    vec3 ahead = (table[0] * cos(nearest)) + (table[2] * sin(nearest)), beside = (table[2] * cos(nearest)) - (table[0] * sin(nearest));
    // Inside even a d4, whose sides are close to its middle
    vec3 begin = ((out_ * 0.25) + (table[1] * high)) * dndReach;
    // Its tip lies on the table, or goes a little into the other die, as those are different sizes and it should touch any
    float hold = (own.x - 0.5) * 2.4;
    vec3 rest = ((out_ * far) - table[1]) * dndReach;
    vec3 held = (ahead * ((${orbitNotices(set) ? "dndApart" : "0.0"} / scale) - (cos(hold) * 0.5 * dndReach))) + (((beside * sin(hold) * 0.5) + (table[1] * (own.y - 0.6) * 0.6)) * dndReach);
    vec3 end = mix(rest, held, reaching), over = mix(begin, end, 0.5) + (table[1] * dndReach * (0.35 + (0.5 * own.z)));
    if ( slack > 0.0 ) {
      // Blown back by how far each half trails behind, but never longer than it is
      vec4 blown = ${orbitNotices(set) ? "dndLag" : "vec4(0.0)"} * slack;
      vec2 flat_ = vec2(cos(from), sin(from)), middle = (flat_ * (0.12 + (0.5 * far))) + (blown.xy * 1.3), tail = (flat_ * far) + (blown.zw * 1.8);
      middle *= min(1.0, (0.7 * far) / max(length(middle), 0.001));
      tail *= (far * (1.0 + (0.15 * min(length(blown.zw), 1.0)))) / max(length(tail), 0.35 * far);
      vec3 lies = ((table[0] * tail.x) + (table[2] * tail.y) + (table[1] * (lift - 1.0))) * dndReach;
      vec3 arch = ((table[0] * middle.x) + (table[2] * middle.y) + (table[1] * ((0.9 * lift) - 0.35))) * dndReach;
      end = mix(lies, held, reaching);
      over = mix(arch, mix(begin, end, 0.5) + (table[1] * dndReach * 0.5), reaching);
    }
    vec3 beside_ = normalize(cross(end - begin, table[1])) * dndReach * (1.0 - (reaching * tip)), across = beside_ * sway;
    float bow = (tip * 4.2) + (own.x * 6.28318);
    float wave = (tip * 6.0) - (time * 2.0) + (piece * 1.7);
    vec3 dndMiddle = dndPath(tip, begin, over, end, (across * sin(wave)) + (beside_ * curl * sin(bow)), table[1], low);
    vec3 ahead_ = normalize(dndPath(tip + 0.01, begin, over, end, (across * sin(wave + 0.06)) + (beside_ * curl * sin(bow + 0.042)), table[1], low) - dndMiddle);
    vec3 side = normalize(cross(ahead_, table[1]) + (out_ * 0.0001));
    mat3 dndFaces = mat3(side, cross(side, ahead_), ahead_);`;

const WHERE = (set, tendril) => /* glsl */`
    float piece = floor(uv.x + 0.5), part = piece / dndPieces, tip = uv.y, time = dndTime;
    vec3 own = fract(sin(vec3(piece + 1.0) * vec3(12.9898, 78.233, 37.719)) * 43758.5453);
    ${orbitFeels(set) ? `float hit = dndHitHard * exp(-clamp(time - dndHitAt, 0.0, 99.0) * ${HIT_FADE.toFixed(1)});` : ""}
    ${orbitPokes(set) ? "float poke = clamp(time - dndPokeAt, 0.0, 9999.0);" : ""}
    ${KINDS[set] && uses(set, "kind") ? "float kind = dndKind;" : ""}
    ${orbitNotices(set) ? NEAR_WORDS : ""}
    ${orbitMinds(set) ? "float hurt = dndHurt;" : ""}
    ${orbitReacts(set) ? `float landed = clamp(time - dndMoodAt, -1.0, 9999.0);
    float best = max(dndMood, 0.0) * smoothstep(0.05, 0.5, landed), worst = max(-dndMood, 0.0) * smoothstep(0.3, 1.8, landed);` : ""}
    float turn = (part * 6.28318) + (time * 0.6), far = 1.3, high = 0.0, spin = 0.0, grow = 1.0, level = 1.0, stretch = 0.0, sway = 0.15;
    float slack = 0.0, curl = 0.0, lift = 0.0, rough = 0.4, metal = 0.0;
    vec3 paint = vec3(0.5), shine = vec3(0.0), glow = vec3(0.0);
    { ${glsl(ORBITS[set])} }
    dndPaint = clamp(paint, 0.0, 1.0);
    dndShine = max(shine, 0.0);
    dndSpill = max(glow, 0.0);
    dndSurface = clamp(vec2(rough, metal), 0.0, 1.0);
    // The table's directions, seen from the die, so the pieces stay level as it tumbles. Or the die's own, so they tumble too
    mat3 seen = transpose(mat3(modelMatrix));
    mat3 table = mat3(normalize(seen[0]), normalize(seen[1]), normalize(seen[2]));
    float scale = max(length(seen[1]), 0.000001), low = (dndSize * grow) - (modelMatrix[3].y / scale);
    ${tendril ? REACHING(set) : ROUND}`;

/**
 * Put a set's pieces where they go, in their material's shader.
 * @param {object} shader
 * @param {string} set
 * @param {{count: number, size: number, reach: number, tendril: boolean}} about   What the model's file says about them.
 * @param {object} time   The clock.
 * @param {string} glowOnly   What ends the shader early when only what glows is drawn.
 */
export function addOrbit(shader, set, { count, size, reach, tendril }, time, glowOnly) {
  Object.assign(shader.uniforms, { dndTime: time, dndPieces: { value: count }, dndSize: { value: size }, dndReach: { value: reach } });
  const passed = "varying vec3 dndPaint, dndShine, dndSpill;\nvarying vec2 dndSurface;\n";
  shader.vertexShader = `uniform float dndTime, dndPieces, dndSize, dndReach${orbitReacts(set) ? ", dndMood, dndMoodAt" : ""}${orbitFeels(set) ? ", dndHitAt, dndHitHard" : ""}${orbitPokes(set) ? ", dndPokeAt" : ""};${
    KINDS[set] && uses(set, "kind") ? KIND : ""}${orbitNotices(set) ? NEAR : ""}${orbitMinds(set) ? HURT : ""}\n${tendril ? PATH : ""}${passed}${shader.vertexShader}`
    .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>${WHERE(set, tendril)}
    objectNormal = dndFaces * objectNormal;`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>
    transformed = dndMiddle + (dndFaces * transformed * grow);`);
  shader.fragmentShader = `${passed}${shader.fragmentShader}`
    .replace("#include <map_fragment>", "#include <map_fragment>\n    diffuseColor.rgb = dndPaint;\n    totalEmissiveRadiance += dndShine;")
    .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n    roughnessFactor = dndSurface.x;\n    metalnessFactor = dndSurface.y;");
  if ( orbitGlows(set) ) shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_fragment>",
    `diceGlow += dndSpill;\n    ${glowOnly}\n    #include <lights_physical_fragment>`);
}
