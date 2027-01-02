import { offer, systemId } from "./dice.mjs";
import { HIT_FADE, HURT, KIND, KNOCKS, LIVELY, NEAR, NEAR_WORDS, POKES, SURFACE, TOOLS, asks, glsl } from "./glsl.mjs";
import { BENDS, KINDS, ORBITS } from "./looks/extras.mjs";
import { CODE } from "./looks/index.mjs";
import { addOrbit, isOrbit, orbitFeels, orbitGlows, orbitMinds, orbitNotices, orbitPokes } from "./orbits.mjs";
import { classNumber, crestLoader } from "./pictures.mjs";

/** What moves on every set, by set. scripts/looks/index.mjs says how they're written. */
export const LOOKS = Object.fromEntries(Object.entries(CODE).map(([set, code]) => [set, glsl(code)]));

/** Whether a set gives off light that spills off the die. */
export const glows = set => /\bglow =/.test(LOOKS[set]);

/** Whether a set's look, or its bend, goes by what's near it on the table. */
const looksRound = set => asks(LOOKS[set], "dnd(Near|Toward|Close|Kin|Together|Grab|Luck|Still)");
const bendsRound = set => asks(BENDS[set], "near|toward|close|kin|together|grab");

/** Whether a set's dice notice others on the table. */
export const notices = set => looksRound(set) || bendsRound(set) || orbitNotices(set);

/** Whether a set's look, or its bend, goes by how hurt a character is. */
const looksHurt = set => asks(LOOKS[set], "dndHurt");
const bendsHurt = set => asks(BENDS[set], "hurt");

/** Whether a set's dice can show how hurt their roller's character is. */
export const minds = set => looksHurt(set) || bendsHurt(set) || orbitMinds(set);

/** Whether a set's look or shape changes with time, or anything orbits it. Those that don't needn't be drawn again. */
export const moves = set => /\btime\b/.test(LOOKS[set]) || !!BENDS[set] || !!ORBITS[set] || notices(set) || minds(set);

/** Whether a set's look has its own way to react to what its die rolled. */
const ownWay = set => /\bdnd(Best|Mood|Since|Worst)\b/.test(LOOKS[set]);

/** Whether a set's dice react to what they roll: all but those that never move. */
export const reacts = set => ownWay(set) || glows(set) || moves(set);

/** Whether a set's look says what it's made of. */
const surfaced = set => /\bdnd(Metal|Rough)\b/.test(LOOKS[set]);

/** Whether a set's dice flash when they hit something. */
export const flashes = set => /\bdndHit(At|Hard)?\b/.test(LOOKS[set]);

/** Whether a set's dice do anything when they hit something: flash, bend, or move what orbits them. */
export const feels = set => flashes(set) || !!BENDS[set] || orbitFeels(set);

/** Whether a set's look minds being clicked. */
const seesPokes = set => /\bdndPoke\b/.test(LOOKS[set]);

/** Whether a set's dice do anything when they're clicked. */
export const pokes = set => seesPokes(set) || /\bpoke\b/.test(BENDS[set] ?? "") || orbitPokes(set);

/** Whether a set's kinds bend in their own ways. */
const bendsByKind = set => !!KINDS[set] && /\bkind\b/.test(BENDS[set] ?? "");

/** What a set that glows does if it has no way of its own. Its light swells as it lands on its highest number, and sinks on its lowest. */
const SWELL = /* glsl */`
      float dndSwell = (1.0 + (dndBest * (0.35 + (0.12 * sin(dndSince * 2.4)) + (0.9 * exp(-dndSince * 2.2))))) * (1.0 - (0.75 * dndWorst));
      shine *= dndSwell;
      rim *= dndSwell;
      glow *= dndSwell;
      paint *= 1.0 - (0.35 * dndWorst);`;

/**
 * What the other sets do if they have no way of their own. A bright gleam crosses the die as it lands on its highest number, and again
 * every few seconds, with its edges lit. On its lowest, the colour drains out of it.
 */
const GLEAM = /* glsl */`
      float dndSweep = (mod(max(dndSince, 0.0), 3.4) - 0.9) - dot(normalize(dndSpot), vec3(0.48, 0.60, 0.64));
      float dndGleam = smoothstep(0.26, 0.02, abs(dndSweep)) * dndBest;
      paint *= 1.0 + (0.20 * dndBest);
      paint = mix(paint, (paint * 1.4) + vec3(0.30, 0.26, 0.18), dndGleam);
      shine += (vec3(1.0, 0.86, 0.58) * 0.45 * dndGleam) + (paint * 0.8 * dndBest * exp(-dndSince * 3.0));
      rim += vec3(1.0, 0.62, 0.18) * dndBest * (0.30 + dndGleam);
      paint = mix(paint, vec3(dot(paint, vec3(0.30, 0.59, 0.11)) * 0.55), dndWorst * 0.9);
      shine *= 1.0 - (0.9 * dndWorst);
      rim *= 1.0 - (0.9 * dndWorst);`;

// How long to leave between pictures when nothing else is moving, in milliseconds
const REDRAW = 50;

// Dice So Nice draws the table as fast as the screen can go while there are animated dice on it. While they lie still, it's kept
// to about 30 times a second, by leaving out a picture this soon after the last, in milliseconds
const STILL = 30;

// How often to check whether the player's back, while Foundry is in a tab they can't see
const HIDDEN = 500;

// The moment that's shown of dice that don't move, in seconds
const PAUSED = 20;

// Dice So Nice first draws only what glows. By here it has added its own effects to that, and we can leave before all the lighting
const GLOW_ONLY = /* glsl */`if ( diceGlowPass() ) {
      gl_FragColor = vec4(diceGlow * opacity, opacity);
      return;
    }`;

/**
 * Whether a material is from one of our models that has a look. Ghost dice and coins don't. The models also say they're
 * `animated`, but Dice So Nice reads that as "draw this on every frame", so it's only left on for those that do move.
 */
const hasLook = material => material.userData?.reach > 0;

/**
 * How far the middle of each shape of die is from the side it lands on, by how far the middle of that side is from its edges, which is
 * what the models say. They're the d10, d20, d8, d12, d6, d4 and d2.
 */
const FEET = [[29.242, 60.4], [30.353, 79.5], [40.825, 57.7], [44.201, 71.5], [51.962, 52], [56.569, 40], [90, 7]];

/** How far a die's middle is above the table once it's lying on it. */
export const footOf = reach => FEET.toSorted((a, b) => Math.abs(a[0] - reach) - Math.abs(b[0] - reach))[0][1];

/** What moves a set's shape. The look stays where it was on the die, and moves with it. */
const bend = set => !BENDS[set] ? "" : /* glsl */`
    {
      vec3 at = transformed, up = normalize((inverse(modelMatrix) * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      float time = dndTime, size = dndReach, foot = dndFoot, since = clamp(time - dndHitAt, 0.0, 99.0);
      float hit = dndHitHard * exp(-since * ${HIT_FADE.toFixed(1)});
      ${pokes(set) ? "float poke = clamp(time - dndPokeAt, 0.0, 9999.0);" : ""}
      ${bendsByKind(set) ? "float kind = dndKind;" : ""}
      ${bendsRound(set) ? NEAR_WORDS : ""}
      ${bendsHurt(set) ? "float hurt = dndHurt;" : ""}
      { ${BENDS[set]} }
      transformed = at;
    }`;

/**
 * Add a set's look to its material's shader.
 *
 * The colour picture's alpha says what goes where. From 0.1 up to 1 it's how much of the look shows: none on the numbers and
 * close round them. Below 0.1 it's the seams between the sides, which some sets light up.
 * @param {object} shader
 * @param {string} set
 * @param {object} about            What the model's file says about its material.
 * @param {number} about.reach      How far the middle of a side is from its edges.
 * @param {number} about.low        How far the number is below that, as a part of it.
 * @param {{time: object, icons: object, crests: object}} uniforms   Shared by all the dice.
 */
export function addLook(shader, set, { reach, low }, { time, icons, crests }) {
  Object.assign(shader.uniforms, { dndTime: time, dndIcons: icons, dndCrests: crests, dndReach: { value: reach }, dndLow: { value: low },
    dndClass: { value: Math.max(0, classNumber(set)) } });
  if ( BENDS[set] ) shader.uniforms.dndFoot = { value: footOf(reach) };
  const senses = BENDS[set] ? `uniform float dndTime, dndReach, dndFoot, dndHitAt, dndHitHard${pokes(set) ? ", dndPokeAt" : ""};${bendsByKind(set) ? KIND : ""}${bendsRound(set) ? NEAR : ""}${bendsHurt(set) ? HURT : ""}\n` : "";
  shader.vertexShader = `${senses}varying vec3 dndSpot;\nvarying vec3 dndEye;\nvarying vec2 dndPlaceOnMap;\n${shader.vertexShader}`
    .replace("#include <begin_vertex>", `#include <begin_vertex>
    dndSpot = position;
    dndPlaceOnMap = vMapUv * 7.0;
    dndEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;${bend(set)}`);
  shader.fragmentShader = `${TOOLS}\n${reacts(set) ? LIVELY : ""}${flashes(set) ? KNOCKS : ""}${seesPokes(set) ? POKES : ""}${KINDS[set] ? KIND : ""}${surfaced(set) ? SURFACE : ""}${looksRound(set) ? NEAR : ""}${looksHurt(set) ? HURT : ""}\n${shader.fragmentShader}`
    // The picture's alpha isn't how see-through it is, so put that back for when Dice So Nice fades the dice out
    .replace("#include <map_fragment>", `#include <map_fragment>
    float dndRoom = clamp((sampledDiffuseColor.a - 0.1) / 0.9, 0.0, 1.0);
    float dndSeam = clamp((0.1 - sampledDiffuseColor.a) / 0.1, 0.0, 1.0);
    diffuseColor.a = opacity;
    dndFacing = normalize(cross(dFdx(dndSpot), dFdy(dndSpot)));
    if ( dot(dndFacing, dndSpot) < 0.0 ) dndFacing = -dndFacing;
    dndPixel = max(length(fwidth(dndSpot)), 0.0001);
    // Every side's part of the pictures is the same way up as its number, so how those run over the die says which way that is.
    // This compares a pixel with the ones beside it, which may be on a number, so it can't wait until those have been left out
    vec2 across = dFdx(dndPlaceOnMap), down = dFdy(dndPlaceOnMap);
    dndUp = ((dFdx(dndSpot) * down.x) - (dFdy(dndSpot) * across.x)) * sign((across.x * down.y) - (across.y * down.x));
    if ( (dndRoom + dndSeam) > 0.0 ) {
      dndUp = normalize(dndUp - (dndFacing * dot(dndUp, dndFacing)));
      dndAlong = cross(dndUp, dndFacing);
      dndOwn = dndHash(floor((dndFacing * 9.0) + 0.5) + 40.0);
      dndInto = refract(normalize(dndSpot - dndEye), dndFacing, 0.75);
      vec2 spot = dndFlat(), q = spot / dndReach;
      vec3 side = dndOwn, paint = diffuseColor.rgb, shine = vec3(0.0), rim = vec3(0.0), glow = vec3(0.0);
      float time = dndTime;
      ${reacts(set) ? `dndSince = clamp(time - dndMoodAt, -1.0, 9999.0);   // While it rolls that's huge, and exp() of it would draw it black
      dndBest = max(dndMood, 0.0) * smoothstep(0.05, 0.5, dndSince);
      dndWorst = max(-dndMood, 0.0) * smoothstep(0.3, 1.8, dndSince);` : ""}
      ${flashes(set) ? `dndHit = dndHitHard * exp(-clamp(time - dndHitAt, 0.0, 99.0) * ${HIT_FADE.toFixed(1)});` : ""}
      ${seesPokes(set) ? "dndPoke = clamp(time - dndPokeAt, 0.0, 9999.0);" : ""}
      { ${LOOKS[set]} }${ownWay(set) || !reacts(set) ? "" : glows(set) ? SWELL : GLEAM}
      ${ownWay(set) ? "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11)) * 0.35), dndDrained);" : ""}
      diffuseColor.rgb = mix(diffuseColor.rgb, clamp(paint, 0.0, 1.0), dndRoom);
      totalEmissiveRadiance += (max(shine, 0.0) * dndRoom) + (rim * dndSeam * 0.6);
      // Kept low, or it hides the numbers
      dndGlow = (max(glow, 0.0) * dndRoom * 0.5) + (rim * dndSeam * 0.2);
    }`);
  // The numbers and the edges stay as the model has them
  if ( surfaced(set) ) shader.fragmentShader = shader.fragmentShader.replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
    if ( dndRough >= 0.0 ) roughnessFactor = mix(roughnessFactor, clamp(dndRough, 0.0, 1.0), dndRoom);
    if ( dndMetal >= 0.0 ) metalnessFactor = mix(metalnessFactor, clamp(dndMetal, 0.0, 1.0), dndRoom);`);
  if ( glows(set) ) shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_fragment>",
    `diceGlow += dndGlow;\n    ${GLOW_ONLY}\n    #include <lights_physical_fragment>`);
}

/**
 * Make drawing the table cheaper while nothing on it moves. Dice So Nice draws it as fast as the screen can go for as long as
 * there are animated dice on it, and each time it draws every shadow again, and the glow over the whole screen. This leaves out
 * some pictures, and keeps the shadows from last time. The screen goes on showing the last picture when one's left out. The
 * glow is drawn with every picture, as what glows moves, and would jump if it were kept.
 * @param {object} box                Dice So Nice's table.
 * @param {() => boolean} ours        Whether any of our dice are on it. If not, this does nothing.
 */
function saveWork(box, ours) {
  const { renderScene } = box;
  let places = [];
  let drawn = -Infinity;

  /** Whether everything is where it was for the last picture. Fading dice count as moving. */
  const still = () => {
    const now = (box.scene?.children ?? []).flatMap(o => [o.id, o.visible, ...(o.position ?? []), ...(o.quaternion ?? []), o.scale?.x]);
    const same = (now.length === places.length) && now.every((n, i) => n === places[i]);
    places = now;
    return same && !box.fadingDice?.length;
  };

  /** Whether another pack's dice are glowing. Those are left as they are. */
  const others = () => {
    let found = false;
    box.scene?.traverseVisible?.(({ material }) => {
      const { emissive, userData } = material ?? {};
      if ( !userData || hasLook(material) ) return;
      // Sogrom's other dice modules glow by their colour, and are animated
      if ( userData.glow || (((emissive?.r + emissive?.g + emissive?.b) > 0) && !userData.animated) ) found = true;
    });
    return found;
  };

  box.renderScene = function(...args) {
    const nothingMoved = still();
    // Its effects, and dice being thrown or carried, need every picture
    const saving = ours() && nothingMoved && !box.diceAnimating;
    const now = performance.now();
    if ( saving && ((now - drawn) < STILL) && !others() ) return;
    drawn = now;
    const shadows = saving ? box.renderer?.shadowMap : null;
    const update = shadows?.autoUpdate;
    if ( shadows ) shadows.autoUpdate = false;
    try {
      renderScene.apply(this, args);
    } finally {
      if ( shadows ) shadows.autoUpdate = update;
    }
  };
}

/**
 * Keep the table drawn while there are animated dice or trails on it, but no more often than slow movement needs. Dice So Nice
 * draws animated dice itself, but as fast as the screen can go, and doesn't know about trails.
 * @param {object} dice3d
 * @returns {(scene: object) => void}  To call whenever an animated die or a trail is drawn. It stops by itself once none are.
 */
export function keepDrawing(dice3d) {
  let drawn = 0;
  let timer = null;
  let saving = null;
  const wait = ms => { timer = setTimeout(next, ms); };
  const next = () => {
    timer = null;
    // Dice So Nice may be drawing already, such as while dice roll
    const left = drawn + REDRAW - performance.now();
    if ( left > 1 ) wait(left);
    else if ( globalThis.document?.hidden ) wait(HIDDEN);
    else dice3d.box?.renderScene();
  };
  return scene => {
    if ( scene !== dice3d.box?.scene ) return;      // The preview in its settings, which draws itself
    drawn = performance.now();
    if ( saving !== dice3d.box ) {
      saving = dice3d.box;
      saveWork(saving, () => (performance.now() - drawn) < (4 * REDRAW));
    }
    if ( timer === null ) wait(REDRAW);
  };
}

/**
 * Add the choice to the options of each set that moves, in Dice So Nice's settings. Whoever rolls picks, and everyone sees the same.
 * @param {object} factory                    Dice So Nice's `DiceFactory`.
 * @param {(key: string) => string} localize
 */
export const offerMovement = (factory, localize) => offer(factory, Object.keys(LOOKS).filter(moves), "animate", localize("SOGROM_DND_DICE.Animate.Name"));

/**
 * Draw the sets' looks, and make them move. If Dice So Nice has changed too much for that, they're left as plain dice.
 * @param {object} dice3d          Dice So Nice's API.
 * @param {(scene: object) => void} [redraw]   From {@link keepDrawing}.
 * @returns {{icons: {value: object}, crests: {value: object}}}   Where the looks' pictures go once they're loaded. The class
 *   symbols load by themselves.
 */
export function animateDice(dice3d, redraw = keepDrawing(dice3d)) {
  const pictures = { icons: { value: null }, crests: { value: null } };
  const clock = dice3d.uniforms?.time;
  if ( !clock ) return pictures;
  const stopped = { value: PAUSED };
  const needCrests = crestLoader(pictures.crests);
  for ( const set of Object.keys(LOOKS) ) {
    const system = dice3d.DiceFactory?.systems?.get(systemId(set));
    if ( !system?.registerProcessMaterialCallback || !system.registerBeforeShaderCompileCallback ) continue;
    // Whoever rolls can have theirs stay still. Dice with different options never share a material
    const active = appearance => moves(set) && (appearance?.systemSettings?.animate !== false);
    // Leave the material's `customProgramCacheKey` alone. Dice So Nice gives each changed shader a key of its own, so it isn't
    // shared with other dice, and throws our changes away if the key is anything else
    system.registerProcessMaterialCallback((type, material, appearance) => {
      const orbits = isOrbit(material);
      if ( !hasLook(material) && !orbits ) return;
      material.userData.animated = active(appearance);
      if ( orbits ? orbitGlows(set) : glows(set) ) material.userData.glow = true;
      if ( classNumber(set) >= 0 ) needCrests();
      if ( active(appearance) ) material.onBeforeRender = (renderer, scene) => redraw(scene);
    });
    system.registerBeforeShaderCompileCallback((shader, material) => {
      // Dice So Nice draws dice that use its clock on every frame, so only those that move have it
      const time = active(material.userData.appearance) ? clock : stopped;
      if ( hasLook(material) ) addLook(shader, set, material.userData, { ...pictures, time });
      else if ( isOrbit(material) && ORBITS[set] ) addOrbit(shader, set, material.userData.orbit, time, GLOW_ONLY);
    });
  }
  return pictures;
}
