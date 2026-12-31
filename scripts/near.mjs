/**
 * Lets a set's dice notice others on the table, if its look, its bend or what orbits it asks: which way the nearest is and how close,
 * and how close the nearest of its own set is. It only changes how they look.
 *
 * Hidden rolls neither notice nor are noticed, as that would show where they are. Nor do dice that stay still, or any for a player
 * with Foundry's Photosensitive Mode on.
 */

import { LOOKS, notices } from "./animate.mjs";
import { calm, leftOn, ownUniforms, systemId } from "./dice.mjs";

// How far apart dice stop noticing each other, against how far each reaches from its middle. At 2 they touch
const FAR = 9;
// How quickly they take notice: after a second they're all but exp(-this) of the way there
const QUICK = 5;

const hidden = dice => !!(dice.options?.ghost || dice.options?.secret);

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
    for ( const name of ["dndToward", "dndClose", "dndApart", "dndKin", "dndTogether"] ) system.addUniform(name, 0);
    system.on(0, ({ dice } = {}) => {
      if ( !dice || hidden(dice) || calm() || !leftOn(dice, "animate") ) return;
      const uniforms = ownUniforms(dice, "dndClose");
      if ( uniforms.length ) follow(dice3d, dice, uniforms, clock);
    });
  }
}

/** Keep one die told, from now until it's gone. */
function follow(dice3d, dice, uniforms, clock) {
  const { box } = dice3d, { onBeforeRender } = dice;
  const where = o => [...o.matrixWorld.elements].slice(12, 15);
  const now = { way: [0, 0, 0], away: null, close: 0, kin: 0, together: 0 };
  let last = clock.value;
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
    // The table's directions, turned into the die's own
    const e = dice.matrixWorld.elements;
    const own = [0, 4, 8].map(i => (now.way[0] * e[i]) + (now.way[1] * e[i + 1]) + (now.way[2] * e[i + 2]));
    const long = Math.hypot(...own) || 1;
    for ( const u of uniforms ) {
      u.dndNear.value = own.map(n => n / long);
      u.dndToward.value = Math.atan2(now.way[2], now.way[0]);
      u.dndClose.value = now.close;
      u.dndApart.value = now.away ?? 0;
      u.dndKin.value = now.kin;
      u.dndTogether.value = now.together;
    }
  };
}
