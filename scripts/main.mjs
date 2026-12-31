import { animateDice, keepDrawing, offerMovement } from "./animate.mjs";
import { useCoins } from "./coins.mjs";
import { offerDamage } from "./damage.mjs";
import { MODULE_ID, registerDice } from "./dice.mjs";
import { offerDrag, useDrag } from "./drag.mjs";
import { useGhosts } from "./ghosts.mjs";
import { offerHealth, useHealth } from "./health.mjs";
import { useHits } from "./hits.mjs";
import { offerKinds } from "./kinds.mjs";
import { marksFor, useMarks } from "./marks.mjs";
import { offerMoods, useMoods } from "./moods.mjs";
import { useNeighbours } from "./near.mjs";
import { loadIcons, loadThree } from "./pictures.mjs";
import { HAS_TRAILS, offerTrails, useTrails } from "./trails.mjs";
import { useWarmUp } from "./warm.mjs";

Hooks.once("init", offerDamage);

Hooks.once("diceSoNiceReady", dice3d => {
  const localize = key => game.i18n.localize(key);
  registerDice(dice3d, localize, game.system.id);
  useGhosts(dice3d.DiceFactory);
  useCoins(dice3d.DiceFactory);
  useMarks(dice3d.DiceFactory, marksFor(game.system.id), localize);
  offerKinds(dice3d.DiceFactory, localize);
  offerMovement(dice3d.DiceFactory, localize);
  offerTrails(dice3d.DiceFactory, localize);
  offerMoods(dice3d.DiceFactory, localize);
  offerHealth(dice3d.DiceFactory, localize);
  offerDrag(dice3d.DiceFactory, localize);
  const redraw = keepDrawing(dice3d);
  const pictures = animateDice(dice3d, redraw);
  useMoods(dice3d);
  useHits(dice3d);
  useNeighbours(dice3d);
  useHealth(dice3d);
  useDrag(dice3d);
  useWarmUp(dice3d);
  Promise.all([
    loadIcons(pictures.icons),
    HAS_TRAILS && loadThree().then(three => useTrails(dice3d, redraw, pictures.icons, three))
  ]).catch(err => console.warn(`${MODULE_ID} | Couldn't set up everything these dice do, so some of it's left out:`, err));
});
