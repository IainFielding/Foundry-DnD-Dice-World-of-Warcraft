import { animateDice, keepDrawing } from "./animate.mjs";
import { useCoins } from "./coins.mjs";
import { MODULE_ID, registerDice } from "./dice.mjs";
import { useGhosts } from "./ghosts.mjs";
import { marksFor, useMarks } from "./marks.mjs";
import { loadIcons, loadThree } from "./pictures.mjs";
import { HAS_TRAILS, useTrails } from "./trails.mjs";
import { useWarmUp } from "./warm.mjs";

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, "animate", {
    name: "SOGROM_DND_DICE.Settings.Animate.Name",
    hint: "SOGROM_DND_DICE.Settings.Animate.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    requiresReload: true
  });
  if ( HAS_TRAILS ) game.settings.register(MODULE_ID, "trails", {
    name: "SOGROM_DND_DICE.Settings.Trails.Name",
    hint: "SOGROM_DND_DICE.Settings.Trails.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    requiresReload: true
  });
});

Hooks.once("diceSoNiceReady", dice3d => {
  const localize = key => game.i18n.localize(key);
  registerDice(dice3d, localize, game.system.id);
  useGhosts(dice3d.DiceFactory);
  useCoins(dice3d.DiceFactory);
  useMarks(dice3d.DiceFactory, marksFor(game.system.id), localize);
  const redraw = keepDrawing(dice3d);
  const pictures = animateDice(dice3d, game.settings.get(MODULE_ID, "animate"), redraw);
  useWarmUp(dice3d);
  Promise.all([
    loadIcons(pictures.icons),
    HAS_TRAILS && game.settings.get(MODULE_ID, "trails") && loadThree().then(three => useTrails(dice3d, redraw, pictures.icons, three))
  ]).catch(err => console.warn(`${MODULE_ID} | Couldn't set up everything these dice do, so some of it's left out:`, err));
});
