/**
 * Throws the dice of a type of damage for that damage, for whoever asked for it: a player for their own rolls, or the GM for everyone's.
 *
 * Nobody has it until they tick a box, and it's worked out for each roll as it's thrown. It never changes anything in Dice So Nice's
 * settings, so unticking the box puts everything back as it was.
 */

import { MODULE_ID, systemId } from "./dice.mjs";
import { DAMAGE } from "./looks/extras.mjs";

/** Where the choice is saved: a flag on a player, and a setting for the world. Foundry's own settings page doesn't show it. */
export const CHOICE = "damage";

const DSN = "dice-so-nice";

// The options of a player's usual dice that these follow, if those are ours too
const SHARED = ["animate", "hurt", "mark", "react", "trail"];

/**
 * What a die is thrown for, once Dice So Nice has noted it. That's from the roll, such as D&D's, or its formula, such as 2d6[fire].
 * @param {object} options   The options of a dice term.
 */
const typeOf = options => [options.dsnRole, options.type, options.dsnRollType, options.flavor, options.dsnRollFlavor].find(type => DAMAGE.includes(type));

/**
 * Whether a roll's damage dice should be ours.
 * @param {object} user    Who rolled.
 * @param {string} type    One of `DAMAGE`.
 */
export function wants(user, type) {
  const own = user.getFlag(MODULE_ID, CHOICE);
  // A player can keep their own dice for every roll, in Dice So Nice's settings. That's for what the GM picked, not what they did
  const everyone = game.settings.get(MODULE_ID, CHOICE) && (user.getFlag(DSN, "settings")?.enableFlavorColorset !== false);
  if ( !own && !everyone ) return false;
  // Someone may have picked other dice for this type there. Those come first
  const picked = scopes => Object.keys(scopes?.[type] ?? {}).length > 0;
  if ( picked(game.settings.get(DSN, "roleScopes")) ) return false;
  return !(game.dice3d?.getRole?.(type)?.customizable && picked(user.getFlag(DSN, "roleAppearance")));
}

/**
 * Dress a roll's damage dice, on this screen. Everyone's works it out the same way.
 * @param {string|null} messageId
 * @param {object} context   Dice So Nice's: the roll it's about to throw, and whose it is.
 */
export function dress(messageId, { roll, dsnRoll, user }) {
  if ( !user ) return;
  for ( const term of (dsnRoll ?? roll)?.dice ?? [] ) {
    const options = term.options ?? {}, type = typeOf(options);
    // Leave dice that something else has already picked a look for
    if ( !type || options.colorset || Object.keys(options.appearance ?? {}).length || !wants(user, type) ) continue;
    const look = user.getFlag(DSN, "appearance") ?? {}, usual = look[`d${term.faces}`] ?? look.global;
    const settings = usual?.system?.startsWith(systemId("")) ? usual.systemSettings ?? {} : {};
    const shared = Object.fromEntries(SHARED.filter(id => id in settings).map(id => [id, settings[id]]));
    const system = systemId(type);
    // Dice So Nice fills in the rest of the options itself only if it's given none
    const systemSettings = { ...game.dice3d?.DiceFactory?.systems?.get(system)?.getDefaultSettings?.(), ...shared };
    term.options.appearance = { system, ...(Object.keys(shared).length && { systemSettings }) };
  }
}

/** A box to tick, as Dice So Nice's settings have them. */
function box(id, words, checked, changed) {
  const group = document.createElement("div");
  group.className = "form-group";
  const label = Object.assign(document.createElement("label"), { textContent: game.i18n.localize(`SOGROM_DND_DICE.Damage.${words}.Name`), htmlFor: id });
  const input = Object.assign(document.createElement("input"), { type: "checkbox", id, checked });
  input.addEventListener("change", () => changed(input.checked));
  const hint = Object.assign(document.createElement("p"), { className: "hint", textContent: game.i18n.localize(`SOGROM_DND_DICE.Damage.${words}.Hint`) });
  group.append(label, input, hint);
  return group;
}

/** Add the choice to Dice So Nice's settings, under Preferences. It's saved when they are. */
function addBoxes(app, element, drafts) {
  const beside = element.querySelector?.("[name='enableFlavorColorset']")?.closest(".form-group");
  if ( !beside || element.querySelector(`#${MODULE_ID}-own`) ) return;
  const now = () => ({ own: !!game.user.getFlag(MODULE_ID, CHOICE), all: game.settings.get(MODULE_ID, CHOICE) });
  // The window may draw itself again before it's saved, so what's ticked is kept here
  const first = !drafts.has(app);
  if ( first ) drafts.set(app, now());
  const draft = drafts.get(app);
  const boxes = [box(`${MODULE_ID}-own`, "Own", draft.own, on => { draft.own = on; })];
  if ( game.user.isGM ) boxes.push(box(`${MODULE_ID}-all`, "All", draft.all, on => { draft.all = on; }));
  beside.after(...boxes);
  if ( first ) element.addEventListener("submit", () => {
    const saved = now();
    if ( draft.own !== saved.own ) game.user.setFlag(MODULE_ID, CHOICE, draft.own);
    if ( game.user.isGM && (draft.all !== saved.all) ) game.settings.set(MODULE_ID, CHOICE, draft.all);
  });
}

/** Offer the choice, if this module has dice for damage. */
export function offerDamage() {
  if ( !DAMAGE.length ) return;
  game.settings.register(MODULE_ID, CHOICE, { scope: "world", config: false, type: Boolean, default: false });
  const drafts = new WeakMap();
  Hooks.on("renderApplicationV2", (app, element) => {
    if ( app.id?.startsWith("dice-config") ) addBoxes(app, element, drafts);
  });
  Hooks.on("diceSoNiceRollStart", dress);
}
