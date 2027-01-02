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

/** The options that are on until a player turns them off. The rest are all theirs to turn on. */
const STARTS_ON = ["animate"];

/**
 * Whether whoever rolled a die left one of its set's options on. Dice So Nice keeps their choices with what the die's made of.
 * @param {object} dice     A die on the table.
 * @param {string} option   The option's id.
 * @param {*} [starts]     What it is if they never chose.
 */
export function leftOn(dice, option, starts = STARTS_ON.includes(option)) {
  let on = starts;
  dice.traverse?.(({ material }) => { on = material?.userData?.appearance?.systemSettings?.[option] ?? on; });
  return on;
}

/** Whether this player has asked Foundry for no flashing lights. */
export const calm = () => !!globalThis.game?.settings?.get?.("core", "photosensitiveMode");

/**
 * Give a die materials of its own, as dice of a set share them, and find what those pass to its shader.
 * @param {object} dice   A die on the table.
 * @param {string} name   Only those that pass this.
 */
export function ownUniforms(dice, name) {
  if ( !dice.die?.isolateMaterial ) return [];
  const redraws = new Map();
  dice.traverse(o => { if ( o.material ) redraws.set(o, o.material.onBeforeRender); });
  dice.die.isolateMaterial();
  const found = [];
  for ( const [mesh, redraw] of redraws ) {
    // This isn't copied, and it's what keeps the table from being drawn more than it needs to be
    mesh.material.onBeforeRender = redraw;
    const { uniforms } = mesh.material.userData;
    if ( uniforms?.[name] ) found.push(uniforms);
  }
  return found;
}

/**
 * Add something to turn on or off to some sets' options in Dice So Nice's settings. It starts off, unless it's one of {@link STARTS_ON}.
 * @param {object} factory   Dice So Nice's `DiceFactory`.
 * @param {string[]} sets
 * @param {string} id
 * @param {string} name      What players see.
 */
export function offer(factory, sets, id, name) {
  for ( const set of sets ) {
    const system = factory?.systems?.get(systemId(set));
    if ( !system?.addSettingBoolean ) continue;
    system.addSettingBoolean({ id, name, defaultValue: STARTS_ON.includes(id) });
    // It read what's saved when it was added, before it had this
    system.loadSettings();
  }
}

/**
 * Keep dice with different options from sharing a material. Dice So Nice shares one between dice whose options have the same values,
 * whatever they're the values of, so one with only its trail on would pass for one that only reacts to its roll.
 * @param {object} [system]   A set, as Dice So Nice has it.
 */
function tellApart(system) {
  if ( !system?.getCacheString ) return;
  system.getCacheString = settings => system.id + JSON.stringify(Object.entries(settings ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)));
}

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
    const added = dice3d.DiceFactory?.systems?.get(id);
    added?.setPicture?.(pictureFile(set));
    tellApart(added);
    for ( const type of DICE ) {
      dice3d.addDicePreset({ type, labels: "", modelFile: modelFile(set, type), system: id });
    }
  }
}
