/**
 * What some sets do besides what's drawn on them, by set.
 *
 * `BENDS` is GLSL that moves the die's shape. It changes `at`, where a point of it is, and starts with:
 *
 * - `up`      which way is up from the table, and `size`, how far the middle of a side is from the middle of the die
 * - `hit`     jumps up to 1 when it hits something, and fades in about a second. `since` is the seconds since then
 * - `poke`    the seconds since someone clicked it, which is huge if nobody has
 * - `time`    in seconds
 * - `kind`    which kind it is, from 0, if the set has `KINDS`
 *
 * It's best kept to squashing, leaning and shifting, as the sides are flat and have few points to move.
 *
 * `KINDS` is how many kinds of it there are to pick from, which its look has as `dndKind`, from 0. Their names are in `lang`.
 *
 * `DAMAGE` is the sets that are for a type of damage, and have its name. Players and the GM can have them thrown for it: see ../damage.mjs.
 */
export const BENDS = {};
export const KINDS = {};
export const DAMAGE = [];
