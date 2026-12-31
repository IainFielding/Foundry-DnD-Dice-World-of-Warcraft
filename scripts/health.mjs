/**
 * Lets a set's dice show how hurt the character of whoever rolls them is, if its look, its bend or what orbits it asks. Everyone at the
 * table sees it, so it's off until that player turns it on for the set, in Dice So Nice's settings.
 *
 * The GM's dice never show it, and nor do hidden rolls, dice that stay still, or any for a player with Foundry's Photosensitive Mode on.
 */

import { LOOKS, minds } from "./animate.mjs";
import { calm, leftOn, offer, ownUniforms, systemId } from "./dice.mjs";

/** The sets that can show it. */
const minding = () => Object.keys(LOOKS).filter(minds);

/**
 * Add the choice to the options of each set that can show it. They don't until it's turned on.
 * @param {object} factory                    Dice So Nice's `DiceFactory`.
 * @param {(key: string) => string} localize
 */
export const offerHealth = (factory, localize) => offer(factory, minding(), "hurt", localize("SOGROM_DND_DICE.Hurt.Name"), () => false);

/**
 * How hurt a player's character is, from 0, not at all, to 1, down. It's 0 for the GM, someone with no character, or a game that
 * keeps hit points some other way.
 * @param {object} [user]
 */
export function hurtOf(user) {
  const hp = user?.isGM ? null : user?.character?.system?.attributes?.hp;
  const most = Number(hp?.effectiveMax ?? hp?.max), now = Number(hp?.value ?? NaN);
  return (most > 0) && Number.isFinite(now) ? Math.min(1, Math.max(0, 1 - (now / most))) : 0;
}

/**
 * Tell those sets' dice, as they're thrown. If Dice So Nice has changed too much for that, they never show it.
 * @param {object} dice3d   Dice So Nice's API.
 */
export function useHealth(dice3d) {
  for ( const set of minding() ) {
    const system = dice3d.DiceFactory?.systems?.get(systemId(set));
    if ( (typeof system?.on !== "function") || !system.addUniform ) continue;
    system.addUniform("dndHurt", 0);
    system.on(0, ({ dice } = {}) => {
      if ( !dice || dice.options?.ghost || dice.options?.secret || calm() || !leftOn(dice, "hurt", false) || !leftOn(dice, "animate") ) return;
      // Dice that stay on the table keep whose they are somewhere else
      const hurt = hurtOf(globalThis.game?.users?.get(dice.options?.owner ?? dice.userData?.ownerUserId));
      if ( hurt > 0 ) for ( const { dndHurt } of ownUniforms(dice, "dndHurt") ) dndHurt.value = hurt;
    });
  }
}
