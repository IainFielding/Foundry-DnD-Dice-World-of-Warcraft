/** Some sets come in several kinds, such as a Slaad's colours. Whoever rolls picks, in Dice So Nice's settings, and everyone sees the same. */

import { systemId } from "./dice.mjs";
import { KINDS } from "./looks/extras.mjs";

/**
 * Add the choice to the options of each set that has kinds.
 * @param {object} factory                    Dice So Nice's `DiceFactory`.
 * @param {(key: string) => string} localize
 */
export function offerKinds(factory, localize) {
  for ( const [set, count] of Object.entries(KINDS) ) {
    const system = factory?.systems?.get(systemId(set));
    if ( !system?.addSettingSelect ) continue;
    const options = Object.fromEntries(Array.from({ length: count }, (_, i) => [i, localize(`SOGROM_DND_DICE.Kind.${set}.${i}`)]));
    // Dice So Nice gives the look what's picked, as a number
    system.addSettingSelect({ id: "kind", name: localize("SOGROM_DND_DICE.Kind.Name"), defaultValue: "0", options, uniform: "dndKind" });
    // It read what's saved when it was added, before it had this
    system.loadSettings();
  }
}
