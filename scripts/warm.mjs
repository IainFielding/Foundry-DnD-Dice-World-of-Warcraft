/**
 * Gets sets ready to be drawn while they load, so the first roll of each doesn't freeze the table.
 *
 * Every set has a shader of its own. Left alone, the browser compiles it as the die's first drawn, and nothing else can happen
 * until it's done, which is a tenth of a second or more. It can do it in the background instead, if it's asked before then.
 *
 * Dice So Nice also draws a die plain the first time, and only then with its set's look. It has a way to get past both, which it
 * uses for most throws but not for one that starts as another ends, so this asks for it as each die loads.
 */

import { DICE, MODULE_ID, SETS, modelFile, systemId } from "./dice.mjs";

// The longest to hold up a die for this, in milliseconds. If it takes longer, the die's drawn as it would have been
const PATIENCE = 1000;

/**
 * The options players have picked for a set in Dice So Nice's settings. Each needs a material of its own.
 * @param {object} system   The set, as Dice So Nice has it.
 * @returns {object[]}      The set's usual options, if nobody has picked it.
 */
export function chosen(system) {
  const usual = system.getDefaultSettings?.() ?? {};
  const found = new Map();
  for ( const user of globalThis.game?.users ?? [] ) {
    const looks = [user.getFlag("dice-so-nice", "appearance"), ...Object.values(user.getFlag("dice-so-nice", "roleAppearance") ?? {})];
    for ( const look of looks.flatMap(dice => Object.values(dice ?? {})) ) {
      if ( look?.system !== system.id ) continue;
      const settings = { ...usual, ...look.systemSettings };
      found.set(JSON.stringify(settings), settings);
    }
  }
  return found.size ? [...found.values()] : [usual];
}

/**
 * Get a die ready to be drawn on the table.
 * @param {object} dice3d
 * @param {string} type       The die, whose model has loaded.
 * @param {string} id         Its set, as Dice So Nice knows it.
 * @returns {Promise<void>}
 */
async function prepare({ DiceFactory: factory, box: { diceScene } }, type, id) {
  // Made as one that's rolled would be, as then Dice So Nice keeps its material for those, but without a body to throw
  const dice = await Promise.all(chosen(factory.systems.get(id)).map(systemSettings =>
    factory.create(diceScene.renderer.scopedTextureCache, type, { system: id, systemSettings }, null, null, null, false)));
  const made = dice.filter(Boolean);
  if ( !made.length ) return;
  for ( const die of made ) die.receiveShadow = factory.shadows;
  await diceScene.prepare(made);
}

/**
 * Get each die ready as it loads. The dice of a set share a shader, so only the first takes any time. If that can't be done, they're
 * drawn as they would have been.
 * @param {object} dice3d   Dice So Nice's API, once our dice are added.
 */
export function useWarmUp(dice3d) {
  const warm = async (set, type) => {
    const { renderer, camera, prepare: canPrepare } = dice3d.box?.diceScene ?? {};
    if ( !camera || !renderer || !canPrepare ) return;
    let timer;
    const enough = new Promise(resolve => { timer = setTimeout(resolve, PATIENCE); });
    try {
      await Promise.race([prepare(dice3d, type, systemId(set)), enough]);
    } catch (err) {
      console.warn(`${MODULE_ID} | Couldn't get ${set}'s ${type} ready early, so their first roll may stutter:`, err);
    } finally {
      clearTimeout(timer);
    }
  };

  for ( const set of SETS ) for ( const type of DICE ) {
    const preset = dice3d.DiceFactory?.systems?.get(systemId(set))?.dice?.get(type);
    if ( (typeof preset?.loadModel !== "function") || (preset.modelFile !== modelFile(set, type)) ) continue;
    const { loadModel } = preset;
    // Not enumerable, so ghosts.mjs doesn't copy it to the ghost dice, which share one shader
    Object.defineProperty(preset, "loadModel", { configurable: true, writable: true, async value(...args) {
      const model = await loadModel.apply(this, args);
      await warm(set, type);
      return model;
    } });
  }
}
