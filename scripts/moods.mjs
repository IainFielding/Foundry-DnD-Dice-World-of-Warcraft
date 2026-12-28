/**
 * Lets a set's dice react to what they roll: all those that glow, and any whose look uses `dndBest`, `dndWorst` or `dndSince`.
 * Whoever rolls picks whether theirs do, in Dice So Nice's settings, and everyone sees the same.
 *
 * Dice of a set share a material, so each that reacts is given a copy of its own to keep its mood in. They all use the same shader.
 */

import { LOOKS, reacts } from "./animate.mjs";
import { calm, leftOn, offer, ownUniforms, systemId } from "./dice.mjs";

// When a die landed, for one that never has, and for one that's still rolling
const NEVER = -1e6;
const ROLLING = 1e6;

/** The sets that react. */
const REACTING = Object.keys(LOOKS).filter(reacts);

/**
 * Add the choice to the options of each set that reacts, in Dice So Nice's settings. They don't until it's turned on.
 * @param {object} factory                    Dice So Nice's `DiceFactory`.
 * @param {(key: string) => string} localize
 */
export const offerMoods = (factory, localize) => offer(factory, REACTING, "react", localize("SOGROM_DND_DICE.React.Name"), () => false);

/**
 * What a d100 rolled, from either of its two dice. Dice So Nice throws the tens and then the ones, and each only knows its own
 * digit, where two noughts are 100.
 * @param {object} dice      One of the dice on the table.
 * @param {object[]} thrown  All those in the throw, in order.
 * @returns {number|null}    Null if it isn't part of a d100.
 */
function hundred(dice, thrown) {
  const at = thrown.indexOf(dice);
  const typeAt = i => thrown[i]?.notation?.type;
  const tens = typeAt(at) === "d100" ? at : at - 1;
  if ( (at < 0) || (typeAt(tens) !== "d100") || (typeAt(tens + 1) !== "d10") ) return null;
  const digit = i => thrown[i].forcedResult % 10;
  return ((digit(tens) * 10) + digit(tens + 1)) || 100;
}

/**
 * How a die did: 1 for its highest number, -1 for its lowest, and 0 for any other, or a die without numbers. Coins, d2s and
 * d4s would react too often, so they never do. Both dice of a d100 go by the whole of it.
 * @param {object} [event]     What Dice So Nice says as it lands.
 * @param {object[]} [thrown]  All the dice in the throw, in order.
 */
export function moodOf({ dice, type = "", result } = {}, thrown = []) {
  // Dice that stay on the table are told
  const { compositeType, compositeResult } = dice?.notation ?? {};
  const whole = compositeType ? compositeResult : hundred(dice, thrown);
  const most = whole === null ? Number(type.slice(1)) : Number((compositeType ?? "d100").slice(1));
  const value = whole ?? result;
  if ( !(most > 4) ) return 0;
  return value === most ? 1 : value === 1 ? -1 : 0;
}

/**
 * Tell those sets' dice how they did, as they land. If Dice So Nice has changed too much for that, they just don't react.
 * @param {object} dice3d   Dice So Nice's API.
 */
export function useMoods(dice3d) {
  const clock = dice3d.uniforms?.time;
  if ( !clock ) return;
  for ( const set of REACTING ) {
    const system = dice3d.DiceFactory?.systems?.get(systemId(set));
    if ( (typeof system?.on !== "function") || !system.addUniform ) continue;
    system.addUniform("dndMood", 0);
    system.addUniform("dndMoodAt", NEVER);
    system.addUniform("dndSeed", 0.4);
    const tell = (dice, mood, at) => {
      // A hidden roll gives nothing away, and dice that stay still don't react. Nor do any for a player who wants no flashing lights
      if ( !dice || calm() || dice.options?.ghost || dice.options?.secret || !leftOn(dice, "react", false) || !leftOn(dice, "animate") ) return;
      for ( const uniforms of ownUniforms(dice, "dndMood") ) {
        uniforms.dndMood.value = mood;
        uniforms.dndMoodAt.value = at;
        if ( at === ROLLING ) uniforms.dndSeed.value = Math.random();
      }
    };
    system.on(0, ({ dice } = {}) => tell(dice, 0, ROLLING));
    system.on(2, event => tell(event?.dice, moodOf(event, dice3d.box?.throwEngine?.diceList), clock.value));
  }
}
