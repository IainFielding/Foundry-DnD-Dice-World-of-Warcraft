/** What the module adds to Dice So Nice: its sets, each with a model of every die. */

import { GROUPS, MODULE_ID } from "./sets.mjs";

export { GROUPS, MODULE_ID };

/** Every set. */
export const SETS = Object.values(GROUPS).flat();

/** The system the class symbols and the ampersand are read from. They're only for running it, so other worlds do without. */
export const DND = "dnd5e";

/** The classes, which have their own symbols. Only one module has them. */
export const CLASSES = GROUPS.Classes ?? [];

/** The sets a world has: the classes are only for D&D. */
export const setsFor = system => SETS.filter(set => (system === DND) || !CLASSES.includes(set));

/** The dice in every set. "dc" is the coin of a coin flip; the d2 is a coin with numbers. "df" is a Fate die, a d6 with signs. */
export const DICE = ["d2", "dc", "d4", "d6", "df", "d8", "d10", "d100", "d12", "d20"];

/**
 * A set's id in Dice So Nice. It's what players' choices are saved as, so it's the same whichever module the set is in.
 * @param {string} set  One of {@link SETS}.
 */
export function systemId(set) {
  return `sogrom-dnd-dice-${set}`;
}

/** Where a die's model is. A ghost die has "?" on every side. */
export function modelFile(set, type, ghost = false) {
  return `modules/${MODULE_ID}/assets/dice/${set}/${ghost ? "ghost/" : ""}${type}.glb`;
}

/** Where a set's picture is, for Dice So Nice's list of dice. */
export const pictureFile = set => `modules/${MODULE_ID}/assets/dice/${set}/picture.webp`;

/**
 * Add a world's sets to Dice So Nice.
 * @param {object} dice3d                        Dice So Nice's API, from its `diceSoNiceReady` hook.
 * @param {(key: string) => string} localize
 * @param {string} system                        The id of the world's game system.
 */
export function registerDice(dice3d, localize, system) {
  // One heading for the whole module, as the list is long with several of them installed
  // Foundry puts every module's words in one list, so this has the module's id in it, or they'd all have the last one's
  const group = localize(`SOGROM_DND_DICE.Headings.${MODULE_ID}`);
  for ( const set of setsFor(system) ) {
    const id = systemId(set);
    dice3d.addSystem({ id, name: localize(`SOGROM_DND_DICE.Set.${set}`), group }, "default");
    // Without this, the list only shows sets whose models have loaded, which is when they're first rolled
    dice3d.DiceFactory?.systems?.get(id)?.setPicture?.(pictureFile(set));
    for ( const type of DICE ) {
      dice3d.addDicePreset({ type, labels: "", modelFile: modelFile(set, type), system: id });
    }
  }
}
