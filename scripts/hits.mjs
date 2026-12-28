/**
 * Lets a set's dice flash when they hit the table, its walls or each other: any whose look uses `dndHit`. Dice So Nice says when
 * they do, and how hard. Hidden rolls never flash, and nor do dice that stay still.
 */

import { LOOKS, flashes } from "./animate.mjs";
import { leftOn, ownUniforms, systemId } from "./dice.mjs";
import { HIT_FADE } from "./glsl.mjs";

// Even a light knock shows this much
const LEAST = 0.4;

/** The sets that flash. */
const FLASHING = Object.keys(LOOKS).filter(flashes);

/**
 * Tell those sets' dice when they hit something. If Dice So Nice has changed too much for that, they just don't flash.
 * @param {object} dice3d   Dice So Nice's API.
 */
export function useHits(dice3d) {
  const clock = dice3d.uniforms?.time;
  if ( !clock ) return;
  for ( const set of FLASHING ) {
    const system = dice3d.DiceFactory?.systems?.get(systemId(set));
    if ( (typeof system?.on !== "function") || !system.addUniform ) continue;
    system.addUniform("dndHitAt", 0);
    system.addUniform("dndHitHard", 0);
    system.on(3, ({ dice, strength = 0 } = {}) => {
      if ( !dice || dice.options?.ghost || dice.options?.secret || !leftOn(dice, "animate") ) return;
      for ( const { dndHitAt, dndHitHard } of ownUniforms(dice, "dndHitHard") ) {
        // A light knock doesn't cut short the flash of a hard one
        const left = dndHitHard.value * Math.exp(-(clock.value - dndHitAt.value) * HIT_FADE);
        dndHitHard.value = Math.max(left, LEAST + ((1 - LEAST) * Math.min(1, strength)));
        dndHitAt.value = clock.value;
      }
    });
  }
}
