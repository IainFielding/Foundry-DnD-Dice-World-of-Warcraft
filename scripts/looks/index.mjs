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
 * `dndRough` and `dndMetal`, from 0 to 1, are how rough it is and how much like metal. A look that doesn't set them is as its model is.
 *
 * A set that glows shines brighter when a die rolls its highest number, and dims at its lowest. On the others a gleam crosses the die,
 * or its colour drains away. For its own way to react, a look uses `dndBest` and `dndWorst`, which go from 0 to 1 as each comes on, and `dndSince`, the seconds since it landed.
 *
 * `dndHit` jumps up to 1 when a die hits something, and fades in about a second. `dndPoke` is the seconds since someone clicked it.
 * `dndNear` is which way the nearest die is and `dndClose` how close, from 0 to 1. `dndKin` is how close the nearest of the same set is,
 * and `dndTogether` the seconds there's been one about, so that something can go faster in company without jumping.
 * `dndLuck` is from 0 to 1, and different each time a die's thrown, for what only some should do. It's 0 for dice that stay still.
 * `dndStill` is 0 while a die rolls, and rises to 1 as it settles, for what should hide until then. It falls again if it's knocked.
 *
 * `dndHurt` is how hurt the character of whoever rolled it is, from 0 to 1. It's 0 unless they've turned that on, so a set has to look right
 * without it.
 *
 * extras.mjs has what else a set can do: bend, and come in several kinds, which are `dndKind`.
 *
 * "#e0a836" is a colour and "@bat" a picture: see ../glsl.mjs.
 */
export { WARCRAFT as CODE } from "./warcraft.mjs";
