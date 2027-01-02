/**
 * Lets a set's dice notice others on the table, if its look, its bend or what orbits it asks: which way the nearest is and how close,
 * and how close the nearest of its own set is. It only changes how they look.
 *
 * Hidden rolls neither notice nor are noticed, as that would show where they are. Nor do dice that stay still, or any for a player
 * with Foundry's Photosensitive Mode on.
 */

import { LOOKS, notices } from "./animate.mjs";
import { calm, leftOn, ownUniforms, systemId } from "./dice.mjs";
import { FURTHEST } from "./drag.mjs";

// How far apart dice stop noticing each other, against how far each reaches from its middle. At 2 they touch
const FAR = 9;
// How quickly they take notice: after a second they're all but exp(-this) of the way there
const QUICK = 5;
// How long it takes to grab one once everything has landed, and to let go, in seconds
const GRAB = 0.35;
const LET_GO = 0.2;
// How long a die takes to settle once it has stopped, and to be disturbed again, in seconds. It has stopped when it moves or turns less
// than this in a second, against how far it reaches
const SETTLE = 1.6;
const STIR = 0.25;
const STOPPED = 0.05;
// The two points that trail behind a die, as if on springs: how stiff each is, how much it swings, and how far behind it can get
const TRAILING = [{ stiff: 14, damp: 0.45, far: 0.8 }, { stiff: 9, damp: 0.35, far: 1.6 }];
const STEP = 1 / 120;

// Dice So Nice shows a private roll only to those who may see it, so that needn't be left out
const hidden = dice => !!dice.options?.ghost;

/**
 * What a die notices.
 * @param {{at: number[], kin: boolean}} die   Where its middle is. `kin` isn't used for this one.
 * @param {{at: number[], kin: boolean}[]} others   The rest, and whether each is of the same set.
 * @param {number} size   How far a die reaches from its middle.
 * @returns {{way: number[], away: number, close: number, kin: number}}   Which way the nearest is, 1 long, and how
 *   far. How close it and the nearest of the set are, from 0, too far to notice, to 1, touching.
 */
export function noticed({ at }, others, size) {
  const found = { way: [0, 0, 0], away: 0, close: 0, kin: 0 };
  for ( const other of others ) {
    const to = other.at.map((n, i) => n - at[i]), away = Math.hypot(...to);
    const close = Math.min(1, Math.max(0, (FAR - (away / size)) / (FAR - 2)));
    if ( (close > found.close) && (away > 0) ) Object.assign(found, { way: to.map(n => n / away), away, close });
    if ( other.kin ) found.kin = Math.max(found.kin, close);
  }
  return found;
}

/**
 * Have two points trail after a die over the table, the second tied to the first, as a feeler's middle and tip would.
 * @param {{from: number[], points: {at: number[], go: number[]}[]}} tail   Where the die and they were. This moves them.
 * @param {number[]} to      Where the die is now, as x and z.
 * @param {number} passed    How many seconds that took.
 * @param {number} size      How far the die reaches from its middle.
 * @returns {number[]}       How far behind each is, as x and z, against that.
 */
export function trailed(tail, to, passed, size) {
  const steps = Math.max(1, Math.ceil(passed / STEP)), h = passed / steps, { from, points } = tail;
  for ( let i = 1; i <= steps; i++ ) {
    const die = from.map((n, k) => n + ((to[k] - n) * (i / steps)));
    let tied = die;
    points.forEach(({ at, go }, n) => {
      const { stiff, damp, far } = TRAILING[n];
      for ( const k of [0, 1] ) {
        go[k] += ((stiff * stiff * (tied[k] - at[k])) - (2 * damp * stiff * go[k])) * h;
        at[k] += go[k] * h;
      }
      const behind = Math.hypot(at[0] - die[0], at[1] - die[1]) / (far * size);
      if ( behind > 1 ) for ( const k of [0, 1] ) at[k] = die[k] + ((at[k] - die[k]) / behind);
      tied = at;
    });
  }
  tail.from = to;
  return points.flatMap(({ at }) => at.map((n, k) => (n - to[k]) / size));
}

/**
 * Tell those sets' dice what's near them, whenever they're drawn. If Dice So Nice has changed too much for that, they notice nothing.
 * @param {object} dice3d   Dice So Nice's API.
 */
export function useNeighbours(dice3d) {
  const clock = dice3d.uniforms?.time;
  if ( !clock ) return;
  for ( const set of Object.keys(LOOKS).filter(notices) ) {
    const system = dice3d.DiceFactory?.systems?.get(systemId(set));
    if ( (typeof system?.on !== "function") || !system.addUniform ) continue;
    system.addUniform("dndNear", [0, 0, 0]);
    for ( const name of ["dndToward", "dndClose", "dndApart", "dndKin", "dndTogether", "dndGrab"] ) system.addUniform(name, 0);
    system.addUniform("dndLag", [0, 0, 0, 0]);
    system.addUniform("dndLuck", 0);
    system.addUniform("dndStill", 1);
    system.on(0, ({ dice } = {}) => {
      if ( !dice || hidden(dice) || calm() || !leftOn(dice, "animate") ) return;
      const uniforms = ownUniforms(dice, "dndClose");
      if ( !uniforms.length ) return;
      const luck = Math.random();
      for ( const u of uniforms ) {
        u.dndLuck.value = luck;
        u.dndStill.value = 0;
      }
      follow(dice3d, dice, uniforms, clock);
    });
  }
}

/** Keep one die told, from now until it's gone. */
function follow(dice3d, dice, uniforms, clock) {
  const { box } = dice3d, { onBeforeRender } = dice;
  const where = o => [...o.matrixWorld.elements].slice(12, 15);
  const now = { way: [0, 0, 0], away: null, close: 0, kin: 0, together: 0, grab: 0, still: 0 };
  let last = clock.value, tail = null, was = null;
  dice.onBeforeRender = function(...args) {
    onBeforeRender?.apply(this, args);
    // It's drawn more than once in each picture
    const passed = Math.min(clock.value - last, 0.1);
    if ( passed <= 0 ) return;
    last = clock.value;
    const size = box.dicefactory?.baseScale ?? dice3d.DiceFactory.baseScale;
    const all = new Set([box.throwEngine?.diceList, box.throwEngine?.deadDiceList, box.persistentDiceList].flatMap(list => list ?? []));
    const others = [...all].filter(o => (o !== dice) && o.parent && o.matrixWorld && !hidden(o))
      .map(o => ({ at: where(o), kin: o.userData?.system === dice.userData?.system }));
    const found = noticed({ at: where(dice) }, others, size);
    const some = 1 - Math.exp(-passed * QUICK), ease = (from, to) => from + ((to - from) * some);
    // Where the last one was is kept once nothing's near, and it's only the closeness that fades
    if ( found.close > 0 ) {
      now.way = now.way.map((n, i) => ease(n, found.way[i]));
      now.away = ease(now.away ?? found.away, found.away);
    }
    now.close = ease(now.close, found.close);
    now.kin = ease(now.kin, found.kin);
    now.together += passed * now.kin;
    // As with what's dragged, nothing's grabbed until everything has landed
    const grabs = (found.away > 0) && (found.away <= (FURTHEST * size)) && !box.throwEngine?.rolling && !box._preparingThrow;
    now.grab = Math.min(1, Math.max(0, now.grab + (grabs ? passed / GRAB : -passed / LET_GO)));
    const [x, , z] = where(dice);
    tail ??= { from: [x, z], points: TRAILING.map(() => ({ at: [x, z], go: [0, 0] })) };
    const lag = trailed(tail, [x, z], passed, size);
    const e = [...dice.matrixWorld.elements], scale = Math.hypot(e[0], e[1], e[2]) || 1;
    const moved = was ? Math.hypot(...e.map((n, i) => (n - was[i]) / (i < 12 ? scale : size))) / passed : Infinity;
    was = e;
    // It builds up, so that a die that's knocked about while it's settling never jumps from one to the other
    now.still = Math.min(1, Math.max(0, now.still + (moved < STOPPED ? passed / SETTLE : -passed / STIR)));
    // The table's directions, turned into the die's own
    const own = [0, 4, 8].map(i => (now.way[0] * e[i]) + (now.way[1] * e[i + 1]) + (now.way[2] * e[i + 2]));
    const long = Math.hypot(...own) || 1;
    for ( const u of uniforms ) {
      u.dndNear.value = own.map(n => n / long);
      u.dndToward.value = Math.atan2(now.way[2], now.way[0]);
      u.dndClose.value = now.close;
      u.dndApart.value = now.away ?? 0;
      u.dndKin.value = now.kin;
      u.dndTogether.value = now.together;
      u.dndGrab.value = now.grab;
      u.dndLag.value = lag;
      u.dndStill.value = now.still;
    }
  };
}
