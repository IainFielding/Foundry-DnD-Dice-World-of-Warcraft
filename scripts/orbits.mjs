/**
 * Moves what orbits some sets' dice, such as gems. The pieces are in the dice's models, all in the middle of the die, and a set's
 * `ORBITS` in looks/extras.mjs says where each goes and what colour it is. It's all worked out on the graphics card, so the dice that
 * Dice So Nice throws are the same as without them: they go through the table and other dice, and can't change a result.
 *
 * Ghost dice and coins have none.
 */

import { HIT_FADE, HURT, KIND, NEAR, NEAR_WORDS, asks, glsl } from "./glsl.mjs";
import { KINDS, ORBITS } from "./looks/extras.mjs";

const uses = (set, words) => asks(ORBITS[set], words);

/** Whether what orbits a set's dice minds them hitting something. */
export const orbitFeels = set => uses(set, "hit");

/** Whether it goes by what's near the die on the table. */
export const orbitNotices = set => uses(set, "near|toward|close|kin|together");

/** Whether it goes by how hurt a character is. */
export const orbitMinds = set => uses(set, "hurt");

/** Whether it gives off light that spills. */
export const orbitGlows = set => /\bglow =/.test(ORBITS[set] ?? "");

/** Whether a material is that of the pieces. */
export const isOrbit = material => material.userData?.orbit?.count > 0;

const WHERE = set => /* glsl */`
    float piece = floor(uv.x + 0.5), part = piece / dndPieces, time = dndTime;
    vec3 own = fract(sin(vec3(piece + 1.0) * vec3(12.9898, 78.233, 37.719)) * 43758.5453);
    ${orbitFeels(set) ? `float hit = dndHitHard * exp(-clamp(time - dndHitAt, 0.0, 99.0) * ${HIT_FADE.toFixed(1)});` : ""}
    ${KINDS[set] && uses(set, "kind") ? "float kind = dndKind;" : ""}
    ${orbitNotices(set) ? NEAR_WORDS : ""}
    ${orbitMinds(set) ? "float hurt = dndHurt;" : ""}
    float turn = (part * 6.28318) + (time * 0.6), far = 1.3, high = 0.0, spin = 0.0, grow = 1.0, level = 1.0;
    float rough = 0.4, metal = 0.0;
    vec3 paint = vec3(0.5), shine = vec3(0.0), glow = vec3(0.0);
    { ${glsl(ORBITS[set])} }
    dndPaint = clamp(paint, 0.0, 1.0);
    dndShine = max(shine, 0.0);
    dndSpill = max(glow, 0.0);
    dndSurface = clamp(vec2(rough, metal), 0.0, 1.0);
    // The table's directions, seen from the die, so the pieces stay level as it tumbles. Or the die's own, so they tumble too
    mat3 seen = transpose(mat3(modelMatrix));
    float scale = max(length(seen[1]), 0.000001);
    mat3 ways = level > 0.5 ? mat3(normalize(seen[0]), normalize(seen[1]), normalize(seen[2])) : mat3(1.0);
    vec3 out_ = (ways[0] * cos(turn)) + (ways[2] * sin(turn)), along = (ways[2] * cos(turn)) - (ways[0] * sin(turn));
    // Not down through the table, which is at a height of 0
    float up = high * dndReach;
    if ( level > 0.5 ) up = max(up, (dndSize * grow) - (modelMatrix[3].y / scale));
    float c = cos(spin), s = sin(spin);
    mat3 dndFaces = mat3((along * c) + (out_ * s), ways[1], (out_ * c) - (along * s));
    vec3 dndMiddle = (out_ * far * dndReach) + (ways[1] * up);`;

/**
 * Put a set's pieces where they go, in their material's shader.
 * @param {object} shader
 * @param {string} set
 * @param {{count: number, size: number, reach: number}} about   What the model's file says about them.
 * @param {object} time   The clock.
 * @param {string} glowOnly   What ends the shader early when only what glows is drawn.
 */
export function addOrbit(shader, set, { count, size, reach }, time, glowOnly) {
  Object.assign(shader.uniforms, { dndTime: time, dndPieces: { value: count }, dndSize: { value: size }, dndReach: { value: reach } });
  const passed = "varying vec3 dndPaint, dndShine, dndSpill;\nvarying vec2 dndSurface;\n";
  shader.vertexShader = `uniform float dndTime, dndPieces, dndSize, dndReach${orbitFeels(set) ? ", dndHitAt, dndHitHard" : ""};${
    KINDS[set] && uses(set, "kind") ? KIND : ""}${orbitNotices(set) ? NEAR : ""}${orbitMinds(set) ? HURT : ""}\n${passed}${shader.vertexShader}`
    .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>${WHERE(set)}
    objectNormal = dndFaces * objectNormal;`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>
    transformed = dndMiddle + (dndFaces * transformed * grow);`);
  shader.fragmentShader = `${passed}${shader.fragmentShader}`
    .replace("#include <map_fragment>", "#include <map_fragment>\n    diffuseColor.rgb = dndPaint;\n    totalEmissiveRadiance += dndShine;")
    .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n    roughnessFactor = dndSurface.x;\n    metalnessFactor = dndSurface.y;");
  if ( orbitGlows(set) ) shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_fragment>",
    `diceGlow += dndSpill;\n    ${glowOnly}\n    #include <lights_physical_fragment>`);
}
