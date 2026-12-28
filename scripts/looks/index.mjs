/**
 * What moves on every set, by set. Each is GLSL that starts with:
 *
 * - `spot`   where this is on its side of the die, from the middle of the number, and `q`, the same with the side's edges at 1
 * - `side`   three numbers that are this side's own, so sides aren't all alike
 * - `time`   in seconds
 *
 * and sets `paint`, its colour. It can also set `shine`, light it gives out, `rim`, the light of the seams between the sides, and
 * `glow`, light that spills off the die. Glow draws the table twice, so it's only for things that give off light.
 *
 * A set that glows shines brighter when a die rolls its highest number, and dims at its lowest. For its own way to react, a look
 * uses `dndBest` and `dndWorst`, which go from 0 to 1 as each comes on, and `dndSince`, the seconds since it landed.
 *
 * `dndHit` jumps up to 1 when a die hits something, and fades in about a second.
 *
 * "#e0a836" is a colour and "@bat" a picture: see ../glsl.mjs.
 */
export { WARCRAFT as CODE } from "./warcraft.mjs";
