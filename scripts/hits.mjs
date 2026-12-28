/**
 * Lets a set's dice feel things: hitting the table, its walls or each other, if its look uses `dndHit` or it bends, and being
 * clicked, if either uses `dndPoke` or `poke`. Dice So Nice says when, and how hard. Hidden rolls never feel a thing, and nor do
 * dice that stay still.
 */

import { LOOKS, feels, pokes } from "./animate.mjs";
import { calm, leftOn, ownUniforms, systemId } from "./dice.mjs";
import { HIT_FADE } from "./glsl.mjs";

// Even a light knock shows this much
const LEAST = 0.4;
// When a die was clicked, for one that never has been
const NEVER = -1e6;

const FEELING = Object.keys(LOOKS).filter(set => feels(set) || pokes(set));

/**
 * Tell those sets' dice when they hit something or are clicked. If Dice So Nice has changed too much for that, they just don't feel it.
 * @param {object} dice3d   Dice So Nice's API.
 */
export function useHits(dice3d) {
  const clock = dice3d.uniforms?.time;
  if ( !clock ) return;
  const numb = dice => !dice || dice.options?.ghost || dice.options?.secret || !leftOn(dice, "animate") || calm();
  for ( const set of FEELING ) {
    const system = dice3d.DiceFactory?.systems?.get(systemId(set));
    if ( (typeof system?.on !== "function") || !system.addUniform ) continue;
    if ( feels(set) ) {
      system.addUniform("dndHitAt", 0);
      system.addUniform("dndHitHard", 0);
      system.on(3, ({ dice, strength = 0 } = {}) => {
        if ( numb(dice) ) return;
        for ( const { dndHitAt, dndHitHard } of ownUniforms(dice, "dndHitHard") ) {
          // A light knock doesn't cut short what a hard one did
          const left = dndHitHard.value * Math.exp(-(clock.value - dndHitAt.value) * HIT_FADE);
          dndHitHard.value = Math.max(left, LEAST + ((1 - LEAST) * Math.min(1, strength)));
          dndHitAt.value = clock.value;
        }
      });
    }
    if ( pokes(set) ) {
      system.addUniform("dndPokeAt", NEVER);
      // Only whoever clicked it sees this
      system.on(1, ({ dice } = {}) => {
        if ( numb(dice) ) return;
        for ( const { dndPokeAt } of ownUniforms(dice, "dndPokeAt") ) dndPokeAt.value = clock.value;
      });
    }
  }
}
