/** Loads the pictures that the looks draw with. */

import { CLASSES, MODULE_ID } from "./dice.mjs";
import { ICONS, ICONS_ACROSS } from "./icons.mjs";

const SHEET = `modules/${MODULE_ID}/assets/dice/icons.webp`;
// The class symbols are read from the player's own dnd5e system and never kept here, like the ampersand
const CREST = set => `systems/dnd5e/icons/svg/${set}.svg`;
// The system doesn't have the Artificer's. It's in the official module the class is from, in white on a painting
const FORGE = "dnd-forge-artificer";
const FORGE_CREST = `modules/${FORGE}/assets/journal-art/artificer-icon.webp`;
// The sheet of class symbols: how many there are across it, how big each is, and how far from its outline one still has a
// value, as part of half its size
const [ACROSS, CELL, REACH] = [4, 256, 0.14];
// How much of its place each one fills
const FILLS = 0.89;

export async function loadImage(src) {
  const image = new Image();
  image.src = foundry.utils.getRoute(src);
  await image.decode();
  return image;
}

/** Draw on a square canvas, and read back one channel of it from 0 to 1. */
export function drawn(size, channel, draw) {
  const context = new OffscreenCanvas(size, size).getContext("2d", { willReadFrequently: true });
  draw(context);
  const { data } = context.getImageData(0, 0, size, size);
  return Float32Array.from({ length: size * size }, (_, i) => data[(i * 4) + channel] / 255);
}

/** Where the middle of a see-through picture's shape is, and how far it reaches from there, as parts of its width. */
export function extent(image) {
  const size = 256;
  const tall = image.height / image.width;
  // Shrunk to fit if it's taller than it's wide
  const wide = size / Math.max(1, tall);
  const shape = drawn(size, 3, context => context.drawImage(image, 0, 0, wide, wide * tall));
  const points = [];
  shape.forEach((n, i) => { if ( n > 0.5 ) points.push([(i % size) + 0.5, Math.floor(i / size) + 0.5]); });
  const [x, y] = [0, 1].map(c => {
    const [low, high] = points.reduce(([a, b], p) => [Math.min(a, p[c]), Math.max(b, p[c])], [size, 0]);
    return (low + high) / 2;
  });
  const reach = points.reduce((far, p) => Math.max(far, Math.hypot(p[0] - x, p[1] - y)), 0);
  return { x: x / wide, y: y / wide, reach: reach / wide };
}

/**
 * Turn a shape into how far each point is from its outline: 0.5 on it, up to 1 inside and down to 0 outside. Drawn from that,
 * it's sharp at any size.
 * @param {Float32Array} shape   From 0 to 1, `size` across.
 * @param {number} size
 * @param {number} reach         How far from the outline to look.
 */
export function distances(shape, size, reach) {
  const count = size * size;
  // How far each point is from the nearest one on the other side of the outline, squared. Down each column first, where that's
  // only counting, then along each row, where it's the lowest of the curves that start from each column's
  const other = new Float32Array(count);
  const best = new Float32Array(count);
  const [from, starts, column] = [new Int32Array(size), new Float64Array(size + 1), new Float64Array(size)];
  for ( const side of [true, false] ) {
    const target = i => (shape[i] > 0.5) !== side;
    for ( let x = 0; x < size; x++ ) {
      for ( let y = 0, far = Infinity; y < size; y++ ) other[(y * size) + x] = far = target((y * size) + x) ? 0 : far + 1;
      for ( let y = size - 1, far = Infinity; y >= 0; y-- ) {
        const i = (y * size) + x;
        far = Math.min(far + 1, other[i]);
        other[i] = far;
      }
    }
    for ( let y = 0; y < size; y++ ) {
      const row = y * size;
      let last = -1;
      for ( let x = 0; x < size; x++ ) {
        if ( other[row + x] === Infinity ) continue;
        column[x] = other[row + x] ** 2;
        let start = -Infinity;
        while ( last >= 0 ) {
          const u = from[last];
          start = ((column[x] + (x * x)) - (column[u] + (u * u))) / (2 * (x - u));
          if ( start > starts[last] ) break;
          last--;
        }
        last++;
        from[last] = x;
        starts[last] = last ? start : -Infinity;
      }
      const end = last;
      for ( let x = 0, k = 0; x < size; x++ ) {
        const i = row + x;
        if ( target(i) ) continue;
        while ( (k < end) && (starts[k + 1] < x) ) k++;
        best[i] = end < 0 ? reach : Math.min(reach, Math.sqrt(((x - from[k]) ** 2) + column[from[k]]));
      }
    }
  }
  return best.map((far, i) => 0.5 + ((shape[i] > 0.5 ? 0.5 : -0.5) * far / reach));
}

/**
 * Cut the biggest white shape out of a picture, leaving the rest see-through.
 * @param {Uint8ClampedArray} data   The picture's pixels, which are changed.
 * @param {number} wide
 */
export function keepWhite(data, wide) {
  const count = data.length / 4;
  const white = i => Math.min(data[i * 4], data[(i * 4) + 1], data[(i * 4) + 2]);
  const seen = new Uint8Array(count);
  let best = [];
  for ( let from = 0; from < count; from++ ) {
    if ( seen[from] || (white(from) < 215) ) continue;
    const shape = [from];
    seen[from] = 1;
    for ( const i of shape ) {
      const x = i % wide;
      for ( const to of [x ? i - 1 : -1, x < wide - 1 ? i + 1 : -1, i - wide, i + wide] ) {
        if ( (to < 0) || (to >= count) || seen[to] || (white(to) < 215) ) continue;
        seen[to] = 1;
        shape.push(to);
      }
    }
    if ( shape.length > best.length ) best = shape;
  }
  for ( let i = 0; i < count; i++ ) data[(i * 4) + 3] = 0;
  for ( const i of best ) data[(i * 4) + 3] = 255;
}

/** The Artificer's symbol, or a cog for a player who doesn't have the module it's in. */
async function artificerCrest() {
  const ours = !game.modules.has(FORGE);
  const image = await loadImage(ours ? SHEET : FORGE_CREST);
  const across = ours ? image.width / ICONS_ACROSS : image.width;
  const canvas = new OffscreenCanvas(across, ours ? across : image.height);
  const context = canvas.getContext("2d");
  const cog = ICONS.indexOf("cog");
  if ( ours ) context.drawImage(image, -(cog % ICONS_ACROSS) * across, -Math.floor(cog / ICONS_ACROSS) * across);
  else context.drawImage(image, 0, 0);
  const picture = context.getImageData(0, 0, canvas.width, canvas.height);
  // Our own sheet holds how far each point is from the outline, which is at half
  if ( ours ) picture.data.forEach((n, i, all) => { if ( (i % 4) < 3 ) all[i] = n > 127 ? 255 : 0; });
  keepWhite(picture.data, canvas.width);
  context.putImageData(picture, 0, 0);
  return canvas;
}

/** A class's symbol, on nothing. */
export const classCrest = set => set === "artificer" ? artificerCrest() : loadImage(CREST(set));

/** A class's number on the sheet of symbols, or -1. */
export const classNumber = set => CLASSES.indexOf(set);

/** Draw every class's symbol on one sheet. */
async function crestSheet() {
  const size = ACROSS * CELL;
  const data = new Uint8Array(size * size * 4);
  await Promise.all(CLASSES.map(async (set, n) => {
    const image = await classCrest(set);
    const { x, y, reach } = extent(image);
    const wide = CELL * FILLS / 2 / reach;
    const shape = drawn(CELL, 3, context => context.drawImage(image, (CELL / 2) - (x * wide), (CELL / 2) - (y * wide), wide, wide * image.height / image.width));
    distances(shape, CELL, REACH * CELL / 2).forEach((value, i) => {
      const [left, top] = [(n % ACROSS) * CELL, Math.floor(n / ACROSS) * CELL];
      const to = (((top + Math.floor(i / CELL)) * size) + left + (i % CELL)) * 4;
      data.fill(Math.round(value * 255), to, to + 3);
      data[to + 3] = 255;
    });
  }));
  return { data, size };
}

/** The graphics library Dice So Nice draws with. */
export const loadThree = () => import(foundry.utils.getRoute("modules/dice-so-nice/libs/three.module.min.js"));

/** Put a picture where the shaders read it from, on dice that are already there too. */
async function show(uniform, make) {
  const three = await loadThree();
  const texture = await make(three);
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = three.LinearFilter;
  texture.needsUpdate = true;
  uniform.value = texture;
}

const without = err => console.warn(`${MODULE_ID} | Couldn't load some of the pictures on the dice, so they're left off:`, err);

/**
 * Load the small pictures that looks draw. Until they're ready, or if they can't be, the looks go without.
 * @param {{value: object}} icons   The uniform that shaders read them from.
 * @returns {Promise<void>}
 */
export const loadIcons = icons => show(icons, async three => new three.Texture(await loadImage(SHEET))).catch(without);

/**
 * The same for the class symbols, which take some working out, so it's only done once a class's dice are used.
 * @param {{value: object}} crests
 * @returns {() => Promise<void>}   To call whenever they're needed.
 */
export function crestLoader(crests) {
  let loading;
  return () => loading ??= show(crests, async three => {
    const { data, size } = await crestSheet();
    return new three.DataTexture(data, size, size);
  }).catch(without);
}
