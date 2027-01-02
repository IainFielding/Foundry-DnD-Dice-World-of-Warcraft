/**
 * What some sets do besides what's drawn on them, by set.
 *
 * `BENDS` is GLSL that moves the die's shape. It changes `at`, where a point of it is, and starts with:
 *
 * - `up`      which way is up from the table, and `size`, how far the middle of a side is from its edges
 * - `foot`    how far the middle of the die is above the table when it's lying on it. To squash it without lifting it, keep `-foot` still
 * - `hit`     jumps up to 1 when it hits something, and fades in about a second. `since` is the seconds since then
 * - `poke`    the seconds since someone clicked it, which is huge if nobody has
 * - `time`    in seconds
 * - `kind`    which kind it is, from 0, if the set has `KINDS`
 * - `near`    which way the nearest die is, and `close`, how close, from 0 to 1, when they touch
 * - `kin`     how close the nearest of the same set is, and `together`, how many seconds there's been one about
 * - `grab`    goes from 0 to 1 once everything has landed, if there's a die near enough to grab, and back when more are thrown
 * - `hurt`    how hurt the roller's character is, from 0 to 1, if they've asked for that to show
 *
 * It's best kept to squashing, leaning and shifting, as the sides are flat and have few points to move.
 *
 * `KINDS` is how many kinds of it there are to pick from, which its look has as `dndKind`, from 0. Their names are in `lang`.
 *
 * `DAMAGE` is the sets that are for a type of damage, and have its name. Players and the GM can have them thrown for it: see ../damage.mjs.
 *
 * `ORBITS` is GLSL for what orbits the die. Its shapes are in the model: see tools/dice/orbits.json. It's run for each piece, and has:
 *
 * - `piece`   which one it is, from 0, and `part`, how far round that is, from 0 to 1. `own` is three numbers of its own
 * - `time`, `hit`, `poke`, `kind`, `close`, `kin`, `together`, `grab`, `lag` and `hurt`, as a bend has, and `toward`, the angle round to the nearest die
 * - `best` and `worst`, from 0 to 1, as it comes round to having rolled its highest number or its lowest
 *
 * and can change where it is: `turn`, its angle round the die, `far` and `high`, against how far the die reaches, `spin`, its own
 * angle, `grow`, its size, and `level`, which is 0 to have it tumble with the die. `paint`, `shine`, `glow`, `rough` and `metal` are as in a look.
 *
 * If its shape is `tendril`, they grow out of the die instead, and lie on the table. `tip` is how far along one this is, from 0 at the die
 * to 1. `far` is where its end lies, `grow` how thick it is, `sway` how much it waves, and `stretch`, from 0 to 1, how far it reaches for the
 * nearest die, such as `smoothstep(0.0, 0.35, close)`. `spin` and `level` do nothing.
 * To have them trail behind as the die rolls and swing when it stops, set `slack` to 1. Then `curl` is how much each bends where it lies, and
 * `lift` raises its tip off the table. `lag` is how far behind they are: `length(lag.zw)` is 0 once they've settled.
 *
 * `DRAGS` is the sets whose tendrils can drag the die they've caught closer: see ../drag.mjs. They only do once a player turns it on.
 */
export const BENDS = {};
export const ORBITS = {};
export const KINDS = {};
export const DRAGS = {};
export const DAMAGE = [];
