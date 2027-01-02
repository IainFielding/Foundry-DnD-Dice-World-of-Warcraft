/**
 * Lets some sets' tendrils drag the die they've caught closer, once everything has landed. It slides without turning, so what it rolled
 * can't change. It moves other players' dice too. Whoever rolls can turn it on or off for the set, in Dice So Nice's settings.
 *
 * They never drag a hidden roll, dice that stay on the table for players to pick up, or one that's leaning on another. Hidden rolls and
 * dice that stay still don't drag any, and nothing is dragged for a player with Foundry's Photosensitive Mode on.
 */

import { calm, leftOn, offer, systemId } from "./dice.mjs";
import { DRAGS } from "./looks/extras.mjs";

// These are all against how far a die reaches from its middle, so at 2 they touch
const NEAREST = 2.2;            // How close it's dragged
export const FURTHEST = 6.5;    // From how far. Tendrils have reached all the way by here
const SPEED = 1.2;              // How far it goes in a second
const LEANING = 1.15;           // One that's higher than this is on top of another
// How long it's held before it's dragged, in seconds, and how often Dice So Nice is told where it is
const HOLD = 0.8;
const TELL = 0.1;

// Dice So Nice shows a private roll only to those who may see it, so that needn't be left out
const hidden = dice => !!dice.options?.ghost;
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Add the choice to the options of each set that can. They don't until it's turned on.
 * @param {object} factory                    Dice So Nice's `DiceFactory`.
 * @param {(key: string) => string} localize
 */
export const offerDrag = (factory, localize) => offer(factory, Object.keys(DRAGS), "drag", localize("SOGROM_DND_DICE.Drag.Name"));

/**
 * Where a die is dragged to next.
 * @param {{x: number, y: number, z: number}} at     Where it is.
 * @param {{x: number, y: number, z: number}} to     The die that's dragging it.
 * @param {{x: number, y: number, z: number}[]} rest   All the others on the table.
 * @param {number} size   How far a die reaches from its middle.
 * @param {number} step   How far it would go, against that.
 * @returns {{x: number, z: number}|null}   Null if it stays where it is: it's there, too far off, leaning, or something's in the way.
 */
export function dragged(at, to, rest, size, step) {
  const away = apart(at, to) / size, go = Math.min(step, away - NEAREST);
  if ( !(go > 0.0001) || (away > FURTHEST) || (at.y > (LEANING * size)) ) return null;
  const next = { x: at.x + (((to.x - at.x) / away) * go), z: at.z + (((to.z - at.z) / away) * go) };
  for ( const other of rest ) {
    const now = apart(at, other), then = apart(next, other);
    if ( (now < (2 * size)) && (other.y > (LEANING * size)) ) return null;
    if ( (then < (2 * size)) && (then < now) ) return null;
  }
  return next;
}

/**
 * Have those sets' dice drag others. If Dice So Nice has changed too much for that, they don't.
 * @param {object} dice3d   Dice So Nice's API.
 */
export function useDrag(dice3d) {
  const clock = dice3d.uniforms?.time;
  if ( !clock ) return;
  for ( const set of Object.keys(DRAGS) ) dice3d.DiceFactory?.systems?.get(systemId(set))?.on?.(0, ({ dice } = {}) => {
    if ( !dice || hidden(dice) || dice.userData?.persistent || calm() || !leftOn(dice, "drag") || !leftOn(dice, "animate") ) return;
    pull(dice3d, dice, clock);
  });
}

/** Have one die drag whatever's nearest, from now until it's gone. */
function pull(dice3d, dice, clock) {
  const { box } = dice3d, { onBeforeRender } = dice;
  let last = clock.value, prey = null, held = 0, untold = 0;

  // Dice So Nice has a body for each die, to throw others at. If that stayed behind, the die would jump back to it
  const tell = () => {
    const { x, y, z } = prey.parent?.position ?? {};
    if ( untold && prey.parent ) Promise.resolve(box.physicsWorker.exec("setBodyPositions", { updates: [{ id: prey.id, position: { x, y, z } }] })).catch(() => {});
    untold = 0;
  };
  const release = () => {
    if ( prey ) tell();
    prey = null;
    held = 0;
  };

  dice.onBeforeRender = function(...args) {
    onBeforeRender?.apply(this, args);
    // It's drawn more than once in each picture
    const passed = Math.min(clock.value - last, 0.1);
    if ( passed <= 0 ) return;
    last = clock.value;
    const { throwEngine: engine, physicsWorker } = box;
    if ( !physicsWorker?.exec || !dice.parent || engine?.rolling || box._preparingThrow || box.inputHandler?.mouse?.constraintDown ) return release();
    const rest = [...new Set([engine?.diceList, engine?.deadDiceList, box.persistentDiceList].flatMap(list => list ?? []))].filter(o => (o !== dice) && o.parent);
    const size = box.dicefactory?.baseScale ?? dice3d.DiceFactory.baseScale, at = dice.parent.position;
    // The one the tendrils have hold of
    const nearest = rest.filter(o => !hidden(o)).sort((a, b) => apart(a.parent.position, at) - apart(b.parent.position, at))[0];
    if ( nearest !== prey ) release();
    if ( !nearest || nearest.userData?.persistent || (apart(nearest.parent.position, at) > (FURTHEST * size)) ) return release();
    prey = nearest;
    held += passed;
    if ( held < HOLD ) return;
    // It starts and stops gently
    const { position } = prey.parent, left = (apart(position, at) / size) - NEAREST;
    const speed = SPEED * Math.min(1, held - HOLD) * Math.min(1, left + 0.1);
    const next = dragged(position, at, rest.filter(o => o !== prey).map(o => o.parent.position), size, speed * passed);
    if ( !next ) return tell();
    position.x = next.x;
    position.z = next.z;
    untold += passed;
    if ( untold >= TELL ) tell();
  };
}
