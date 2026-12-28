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
 * "#e0a836" is a colour and "@bat" a picture: see ../glsl.mjs.
 */
export { WARCRAFT as CODE } from "./warcraft.mjs";
