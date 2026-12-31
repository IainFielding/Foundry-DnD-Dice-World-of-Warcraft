/**
 * The sets that leave something, by set, and what. Sizes and distances are measured against the size of the die.
 *
 * - `kind`     "powder" is soft and grainy, "ember" burns out, "slime" is wet, "ring" spreads out, and "icon" is one of `icons`
 * - `colours`  each mark is somewhere between the two
 * - `size`     how wide each mark is, and `every`, how far apart they are
 * - `life`     how many seconds each lasts
 * - `strong`   how solid it is, up to 1
 * - `spread`   how far to the side it can land
 * - `walk`     that they're footprints: left, then right, facing the way it's going
 * - `grow`     how much bigger it gets
 * - `glow`     how much of its light spills out
 * - `dull`     that slime has no spots of wet shine on it
 * - `kinds`    what's different for each of the set's kinds, by number, such as { 1: { colours: [...] } }, or null for none
 * - `also`     something else now and then, with how often
 * - `off`      that it only leaves one if a player turns it on
 */
export const TRAILS = {
  fel: { kind: "ember", colours: ["246c04", "6cb820"], size: 0.7, every: 0.34, life: 3.5, strong: 0.75, spread: 0.2, glow: 0.2 },
  lichking: { kind: "powder", colours: ["70c4e8", "e0f8ff"], size: 1.2, every: 0.28, life: 6, strong: 0.75, spread: 0.12, glow: 0.05,
    also: { kind: "icon", icons: ["snowflake-1"], colours: ["58ccff", "c0f0ff"], size: 0.6, often: 0.12, strong: 1, spread: 0.6, glow: 0.7 } },
  deathwing: { kind: "ember", colours: ["a82404", "f48c20"], size: 0.55, every: 0.36, life: 3.5, strong: 0.8, spread: 0.25, glow: 0.25 }
};
