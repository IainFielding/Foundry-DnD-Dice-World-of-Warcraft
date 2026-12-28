/**
 * What some dice leave on the table as they roll: snow, footprints, embers. It fades soon after they land, and always goes when
 * they do. Whoever rolls picks whether theirs do, in Dice So Nice's settings, and everyone sees the same.
 *
 * Everything on the table is drawn as one mesh, so a lot of it costs little.
 */

import { systemId } from "./dice.mjs";
import { ICONS, ICONS_ACROSS } from "./icons.mjs";
import { TRAILS } from "./looks/trails.mjs";

export { TRAILS };

const KINDS = ["icon", "powder", "ember", "slime", "ring"];
// How many marks there can be at once. After that the oldest go
const MOST = 768;
// How far off the table a die can be and still leave something, against its size
const NEAR = 1.2;

const VERTEX = /* glsl */`
  attribute vec4 place;     // Where on the table it is, its size and which way it's turned
  attribute vec4 about;     // Its kind, picture, age from 0 to 1, and a number of its own
  attribute vec4 tint;      // Its colour, and how solid it is
  attribute float spill;
  uniform float lift;
  varying vec2 at;
  varying vec4 what;
  varying vec4 ink;
  varying float light;
  void main() {
    at = position.xy * 2.0;
    what = about;
    ink = tint;
    light = spill;
    float c = cos(place.w), s = sin(place.w);
    vec2 turned = vec2((c * position.x) - (s * position.y), (s * position.x) + (c * position.y)) * place.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(place.x + turned.x, lift, place.y - turned.y, 1.0);
  }`;

const FRAGMENT = /* glsl */`
  uniform sampler2D icons;
  uniform float globalBloom;
  varying vec2 at;
  varying vec4 what;
  varying vec4 ink;
  varying float light;
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    f = f * f * (3.0 - (2.0 * f));
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  void main() {
    float r = length(at), age = what.z, own = what.w * 90.0, solid = 0.0, glow = 1.0;
    vec3 colour = ink.rgb;
    float rough = noise((at * 2.6) + own), fine = noise((at * 9.0) + own);
    if ( what.x < 0.5 ) {
      vec2 cell = vec2(mod(what.y, ${ICONS_ACROSS}.0), floor(what.y / ${ICONS_ACROSS}.0));
      float shape = texture2D(icons, (cell + 0.5 + (at * vec2(0.5, -0.5))) / ${ICONS_ACROSS}.0).r;
      float soft = clamp(fwidth(shape), 0.04, 0.4);
      solid = smoothstep(0.5 - soft, 0.5 + soft, shape);
      // With a dark outline, so it shows on any map
      float round_ = smoothstep(0.12, 0.42, shape) * 0.6;
      colour = mix(vec3(0.01), colour * (0.88 + (0.24 * at.y)), solid);
      glow = solid;
      solid = max(solid, round_);
    }
    else if ( what.x < 1.5 ) {
      // Thins from its edges as it goes, down to the grains
      solid = smoothstep(1.0, 0.25, r + ((rough - 0.5) * 0.7) + (age * 0.45));
      solid *= mix(1.0, smoothstep(0.30, 0.65, fine), 0.35 + (0.65 * age));
      colour *= 0.86 + (0.24 * fine);
    }
    else if ( what.x < 2.5 ) {
      // White hot, then red, then ash
      float heat = clamp(1.25 - (age * 1.5) - (r * 0.75) + ((rough - 0.5) * 0.9), 0.0, 1.0);
      solid = smoothstep(0.95, 0.45, r + ((rough - 0.5) * 0.8));
      vec3 ash = vec3(0.012, 0.010, 0.010);
      colour = mix(ash, colour, smoothstep(0.05, 0.40, heat * (0.6 + (0.8 * fine))));
      colour = mix(colour, vec3(1.0, 0.95, 0.85), smoothstep(0.75, 1.0, heat) * 0.7);
      solid *= mix(0.55, 1.0, smoothstep(0.0, 0.3, heat));
      glow = smoothstep(0.15, 0.6, heat);
    }
    else if ( what.x < 3.5 ) {
      // Runs together where marks overlap, thinner at its edges, with a wet shine here and there
      float edge = r + ((rough - 0.5) * 0.30) + (age * 0.30);
      solid = smoothstep(0.98, 0.55, edge) * 0.8;
      colour *= 0.62 + (0.5 * fine) + (0.25 * smoothstep(0.6, 0.1, r));
      colour = mix(colour, vec3(1.0), smoothstep(0.13, 0.05, length(at - vec2(-0.20, 0.25))) * step(0.72, what.w) * 0.8);
    }
    else {
      float wide = mix(0.14, 0.05, age), away = abs(r - 0.82);
      solid = smoothstep(wide, wide * 0.4, away);
      solid = max(solid, smoothstep(0.20, 0.10, length(at - vec2(-0.34, 0.40))) * 0.8 * step(age, 0.7));
    }
    solid *= ink.a;
    if ( globalBloom > 0.5 ) {
      // Only what glows. The rest is left out of this picture
      if ( (light * solid) < 0.004 ) discard;
      gl_FragColor = vec4(colour * light * glow * solid * 0.35, solid);
      return;
    }
    if ( solid < 0.004 ) discard;
    // Dice So Nice turns what's brighter than this towards white, and its glow is added to it, so leave room for that
    gl_FragColor = vec4(colour * (1.0 - (light * glow * 0.3)), solid);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Whether any set leaves something. */
export const HAS_TRAILS = Object.keys(TRAILS).length > 0;

/** A colour such as "e0a836", in the linear light that shaders work in. */
const linear = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(n => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);

/** The marks on the table: where each is and how old. Kept apart from how they're drawn, so it can be tested. */
export class Marks {
  /** @param {() => number} [random] */
  constructor(random = Math.random) {
    this.random = random;
    this.list = [];
  }

  /**
   * Follow a die, and leave marks behind it.
   * @param {object} die    What {@link follow} gave, which this changes.
   * @param {{x: number, y: number, z: number}} at   Where it is now.
   * @param {number} now    In seconds.
   */
  roll(die, at, now) {
    const { trail, size } = die;
    const down = at.y < (NEAR * size);
    if ( !down || !die.last ) {
      die.last = down ? { x: at.x, z: at.z } : null;
      return;
    }
    const step = trail.every * size;
    let [dx, dz] = [at.x - die.last.x, at.z - die.last.z];
    let far = Math.hypot(dx, dz);
    // Dice can go a long way between two pictures, so fill in what's between
    while ( far >= step ) {
      const [wayX, wayZ] = [dx / far, dz / far];
      die.last.x += wayX * step;
      die.last.z += wayZ * step;
      this.leave(die, trail, die.last, [wayX, wayZ], now);
      if ( trail.also && (this.random() < trail.also.often) ) this.leave(die, { ...trail.also, life: trail.life }, die.last, [wayX, wayZ], now);
      [dx, dz] = [at.x - die.last.x, at.z - die.last.z];
      far = Math.hypot(dx, dz);
    }
  }

  /** Leave one mark. */
  leave(die, { kind, icons, colours, size, life, strong, spread = 0, walk, grow = 0, glow = 0, dull = false }, at, [wayX, wayZ], now) {
    const { random } = this;
    let aside = (random() - 0.5) * 2 * spread * die.size;
    // Turned any way round, unless it's a footprint. Up the picture is -z on the table
    let turn = random() * Math.PI * 2;
    if ( walk !== undefined ) {
      die.foot = -(die.foot ?? 1);
      aside = die.foot * walk * die.size;
      turn = Math.atan2(-wayX, -wayZ);
    }
    const [from, to] = colours.map(linear);
    const mix = random();
    this.list.push({
      die, life, strong, grow, glow, born: now, turn,
      // Slime only has a wet shine where this is high
      own: random() * (dull ? 0.7 : 1),
      x: at.x - (wayZ * aside), z: at.z + (wayX * aside),
      size: size * die.size * (0.85 + (random() * 0.3)) * (walk === undefined ? 1 : 1.1),
      kind: KINDS.indexOf(kind), icon: icons ? ICONS.indexOf(icons[Math.floor(random() * icons.length)]) : 0,
      colour: from.map((n, i) => n + ((to[i] - n) * mix))
    });
    if ( this.list.length > MOST ) this.list.shift();
  }

  /**
   * Drop the marks that have gone.
   * @param {number} now
   * @param {(die: object) => boolean} here   Whether a die's still on the table. Nothing's left once it's gone.
   */
  clear(now, here) {
    this.list = this.list.filter(mark => ((now - mark.born) < mark.life) && here(mark.die));
  }
}

/**
 * Add the choice to the options of each set with a trail, in Dice So Nice's settings. They leave one unless it's turned off.
 * @param {object} factory                    Dice So Nice's `DiceFactory`.
 * @param {(key: string) => string} localize
 */
export function offerTrails(factory, localize) {
  for ( const set of Object.keys(TRAILS) ) {
    const system = factory?.systems?.get(systemId(set));
    if ( !system?.addSettingBoolean ) continue;
    system.addSettingBoolean({ id: "trail", name: localize("SOGROM_DND_DICE.Trail.Name"), defaultValue: true });
    // It read what's saved when it was added, before it had this
    system.loadSettings();
  }
}

/** Whether whoever rolled a die wants its trail. Dice So Nice keeps their choices with what the die's made of. */
function wanted(dice) {
  let wants = true;
  dice.traverse?.(({ material }) => { if ( material?.userData?.appearance?.systemSettings?.trail === false ) wants = false; });
  return wants;
}

/**
 * Make those sets' dice leave their marks. If Dice So Nice has changed too much for that, they just don't.
 * @param {object} dice3d          Dice So Nice's API.
 * @param {(scene: object) => void} redraw   From {@link keepDrawing}, to go on drawing while marks fade.
 * @param {{value: object}} icons            The sheet of pictures, once it's loaded.
 * @param {object} three                     Its graphics library.
 */
export function useTrails(dice3d, redraw, icons, three) {
  const marks = new Marks();
  const following = new Set();
  const attribute = size => new three.InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(three.DynamicDrawUsage);
  const geometry = new three.InstancedBufferGeometry();
  geometry.setAttribute("position", new three.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  for ( const [name, size] of [["place", 4], ["about", 4], ["tint", 4], ["spill", 1]] ) geometry.setAttribute(name, attribute(size));
  geometry.instanceCount = 0;
  const { globalBloom = { value: 0 } } = dice3d.uniforms ?? {};
  const material = new three.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
    uniforms: { icons, globalBloom, lift: { value: 0.001 } } });
  const mesh = new three.Mesh(geometry, material);
  mesh.name = "SDND_trails";
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;           // Under the dice's shadows
  mesh.raycast = () => {};         // Never in the way of picking up a die
  // Dice So Nice draws anything that isn't on this layer in black, in its picture of what glows
  mesh.layers.enable(1);

  const inScene = o => { while ( o?.parent ) o = o.parent; return !!o && (o === mesh.parent); };
  const write = now => {
    const [place, about, tint, spill] = ["place", "about", "tint", "spill"].map(name => geometry.getAttribute(name));
    marks.list.forEach((mark, i) => {
      const age = (now - mark.born) / mark.life;
      // In quickly, then out slowly, and out with its die when Dice So Nice fades that
      const fade = Math.min(1, age * 25) * Math.min(1, (1 - age) * 2.2) * (mark.die.mesh.material?.opacity ?? 1);
      place.setXYZW(i, mark.x, mark.z, mark.size * (1 + (mark.grow * age)), mark.turn);
      about.setXYZW(i, mark.kind, mark.icon, age, mark.own);
      tint.setXYZW(i, ...mark.colour, mark.strong * fade);
      spill.setX(i, mark.glow);
    });
    for ( const it of [place, about, tint, spill] ) it.needsUpdate = true;
    geometry.instanceCount = marks.list.length;
  };

  let last = 0;
  mesh.onBeforeRender = (renderer, scene) => {
    const now = performance.now() / 1000;
    if ( now === last ) return;
    last = now;
    for ( const die of following ) {
      if ( !inScene(die.mesh) ) following.delete(die);
      else if ( die.rolling ) marks.roll(die, die.mesh.parent.position, now);
    }
    marks.clear(now, die => inScene(die.mesh));
    write(now);
    if ( marks.list.length ) redraw(scene);
  };

  for ( const [set, trail] of Object.entries(TRAILS) ) {
    const system = dice3d.DiceFactory?.systems?.get(systemId(set));
    if ( typeof system?.on !== "function" ) continue;
    system.on(0, ({ dice } = {}) => {
      const scene = dice3d.box?.scene;
      // A hidden roll gives nothing away
      if ( !scene || !dice?.parent || dice.options?.ghost || dice.options?.secret || !wanted(dice) ) return;
      const size = dice3d.box.dicefactory?.baseScale ?? dice3d.DiceFactory.baseScale;
      if ( !(size > 0) ) return;
      material.uniforms.lift.value = size * 0.004;
      if ( mesh.parent !== scene ) scene.add(mesh);
      following.add({ mesh: dice, trail, size, rolling: true });
    });
    system.on(2, ({ dice } = {}) => {
      for ( const die of following ) if ( die.mesh === dice ) die.rolling = false;
    });
  }
  return { mesh, marks };
}
