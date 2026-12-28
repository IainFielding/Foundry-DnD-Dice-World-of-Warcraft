/** What moves on the sets for World of Warcraft, by set. index.mjs says how they're written. */
export const WARCRAFT = {
  /* ---- World of Warcraft ---- */
  alliance: /* glsl */`
    // For the Alliance: a royal blue banner, rippling, with their lion on it in gold
    vec2 p = spot + (side.xy * 60.0);
    float wave = sin((p.x * 0.07) + (p.y * 0.035) - (time * 1.3));
    p += vec2(0.0, wave * 1.8);
    paint = mix(#041850, #1c58c8, 0.5 + (wave * 0.5));
    float weave = dndNoise(vec3(p.x * 0.9, p.y * 0.14, 3.0)).x;
    paint *= 0.88 + (0.24 * weave);
    // One on each side, wherever there's room beside the number: above it, in a corner, or in the middle of a d4
    vec3 where = vec3(0.0, 1.12, 0.48);
    if ( dndReach > 80.0 ) where = vec3(-0.69, 0.0, 0.27);
    else if ( dndReach > 55.0 ) where = vec3(0.0, 0.0, 0.48);
    else if ( dndReach > 50.0 ) where = vec3(-0.70, 0.64, 0.32);
    else if ( dndReach > 43.0 ) where = vec3(0.0, 0.88, 0.29);
    dndUnit = where.z * dndReach;
    vec2 at = (q - where.xy) / where.z;
    at.y += wave * 0.03;
    // It's the same on both sides, so only half its outline is here. Points at 9 are where it's lifted to start another shape
    const vec2 LINE[85] = vec2[85](
      vec2(-0.02, 1.02), vec2(0.05, 0.86), vec2(0.20, 0.94), vec2(0.18, 0.82), vec2(0.36, 0.88), vec2(0.33, 0.77), vec2(0.52, 0.74),
      vec2(0.44, 0.66), vec2(0.64, 0.58), vec2(0.60, 0.48), vec2(0.73, 0.40), vec2(0.74, 0.26), vec2(0.66, 0.18), vec2(0.73, 0.02),
      vec2(0.73, -0.12), vec2(0.64, -0.20), vec2(0.74, -0.33), vec2(0.56, -0.31), vec2(0.51, -0.42), vec2(0.56, -0.57), vec2(0.41, -0.52),
      vec2(0.36, -0.67), vec2(0.25, -0.63), vec2(0.22, -0.80), vec2(0.10, -0.86), vec2(-0.02, -1.02), vec2(-0.02, -0.80), vec2(0.20, -0.60),
      vec2(0.35, -0.42), vec2(0.41, -0.26), vec2(0.51, -0.08), vec2(0.54, 0.08), vec2(0.48, 0.20), vec2(0.51, 0.36), vec2(0.46, 0.50),
      vec2(0.34, 0.60), vec2(0.20, 0.66), vec2(0.10, 0.74), vec2(-0.02, 0.68), vec2(-0.02, 1.02), vec2(9.00, 9.00), vec2(0.05, 0.36),
      vec2(0.20, 0.50), vec2(0.31, 0.53), vec2(0.33, 0.40), vec2(0.25, 0.20), vec2(0.29, 0.04), vec2(0.29, -0.10), vec2(0.20, -0.22),
      vec2(0.10, -0.21), vec2(0.03, -0.09), vec2(0.12, 0.06), vec2(0.14, 0.20), vec2(0.23, 0.32), vec2(0.05, 0.36), vec2(9.00, 9.00),
      vec2(-0.02, 0.34), vec2(0.04, 0.30), vec2(0.09, 0.14), vec2(-0.02, 0.14), vec2(-0.02, 0.34), vec2(9.00, 9.00), vec2(-0.02, 0.09),
      vec2(0.10, 0.09), vec2(0.02, -0.07), vec2(-0.02, -0.07), vec2(-0.02, 0.09), vec2(9.00, 9.00), vec2(-0.02, -0.21), vec2(0.04, -0.27),
      vec2(0.13, -0.28), vec2(0.11, -0.42), vec2(0.07, -0.36), vec2(0.03, -0.50), vec2(-0.02, -0.44), vec2(-0.02, -0.21), vec2(9.00, 9.00),
      vec2(-0.02, 0.47), vec2(0.05, 0.48), vec2(0.05, 0.60), vec2(0.10, 0.60), vec2(0.10, 0.46), vec2(0.05, 0.41), vec2(-0.02, 0.41),
      vec2(-0.02, 0.47));
    vec2 half_ = vec2(abs(at.x), at.y);
    float near = 9.0, within = -1.0;
    if ( max(half_.x, abs(half_.y)) < 1.2 ) for ( int i = 1; i < 85; i++ ) {
      vec2 a = LINE[i - 1], b = LINE[i];
      if ( a.x > 8.0 || b.x > 8.0 ) continue;
      vec2 along = b - a, to = half_ - a;
      near = min(near, length(to - (along * clamp(dot(to, along) / dot(along, along), 0.0, 1.0))));
      if ( ((a.y > half_.y) != (b.y > half_.y)) && (((to.x * along.y) < (along.x * to.y)) == (along.y > 0.0)) ) within = -within;
    }
    float away = -within * near, soft = clamp(0.8 * dndPixel / dndUnit, 0.012, 0.12);
    float crest = smoothstep(soft, -soft, away);
    paint = mix(paint, #020c30, smoothstep(0.07 + soft, 0.07 - soft, away) * 0.65);
    vec3 thread = mix(#c88c1c, #ffe088, clamp(0.35 + (at.y * 0.25) + (wave * 0.4), 0.0, 1.0));
    paint = mix(paint, thread, crest);
    shine = #ffc850 * crest * smoothstep(0.4, 1.0, wave) * 0.14;`,
  horde: /* glsl */`
    // For the Horde: a blood red banner, rippling, with their crest on it in black
    vec2 p = spot + (side.xy * 60.0);
    float wave = sin((p.x * 0.07) - (p.y * 0.035) - (time * 1.3));
    p += vec2(0.0, wave * 1.8);
    paint = mix(#4c0404, #c02018, 0.5 + (wave * 0.5));
    float weave = dndNoise(vec3(p.x * 0.9, p.y * 0.14, 3.0)).x;
    paint *= 0.88 + (0.24 * weave);
    // One on each side, wherever there's room beside the number: above it, in a corner, or in the middle of a d4
    vec3 where = vec3(0.0, 1.12, 0.48);
    if ( dndReach > 80.0 ) where = vec3(-0.69, 0.0, 0.27);
    else if ( dndReach > 55.0 ) where = vec3(0.0, 0.0, 0.48);
    else if ( dndReach > 50.0 ) where = vec3(-0.70, 0.64, 0.32);
    else if ( dndReach > 43.0 ) where = vec3(0.0, 0.88, 0.29);
    dndUnit = where.z * dndReach;
    vec2 at = (q - where.xy) / where.z;
    at.y += wave * 0.03;
    // It's the same on both sides, so only half its outline is here. Points at 9 are where it's lifted to start another shape
    const vec2 LINE[34] = vec2[34](
      vec2(-0.10, 1.05), vec2(0.36, 0.76), vec2(0.43, 0.85), vec2(0.42, 0.64), vec2(0.70, 0.33), vec2(0.60, 0.29), vec2(0.56, 0.22),
      vec2(0.60, 0.17), vec2(0.75, 0.14), vec2(0.68, 0.02), vec2(0.55, -0.02), vec2(0.58, -0.22), vec2(0.44, -0.17), vec2(0.33, -0.19),
      vec2(0.25, -0.27), vec2(0.24, -0.36), vec2(0.29, -0.39), vec2(0.37, -0.40), vec2(0.12, -0.88), vec2(0.07, -0.45), vec2(0.10, -0.30),
      vec2(0.23, -0.10), vec2(0.30, 0.10), vec2(0.29, 0.30), vec2(0.20, 0.47), vec2(0.10, 0.55), vec2(-0.10, 0.60), vec2(-0.10, 1.05),
      vec2(9.00, 9.00), vec2(0.00, 0.52), vec2(0.17, 0.30), vec2(0.00, 0.08), vec2(-0.17, 0.30), vec2(0.00, 0.52));
    vec2 half_ = vec2(abs(at.x), at.y);
    float near = 9.0, within = -1.0;
    if ( max(half_.x, abs(half_.y)) < 1.2 ) for ( int i = 1; i < 34; i++ ) {
      vec2 a = LINE[i - 1], b = LINE[i];
      if ( a.x > 8.0 || b.x > 8.0 ) continue;
      vec2 along = b - a, to = half_ - a;
      near = min(near, length(to - (along * clamp(dot(to, along) / dot(along, along), 0.0, 1.0))));
      if ( ((a.y > half_.y) != (b.y > half_.y)) && (((to.x * along.y) < (along.x * to.y)) == (along.y > 0.0)) ) within = -within;
    }
    float away = -within * near, soft = clamp(0.8 * dndPixel / dndUnit, 0.012, 0.12);
    float crest = smoothstep(soft, -soft, away);
    paint = mix(paint, #ff8858, smoothstep(0.06 + soft, 0.06 - soft, away) * 0.55);
    paint = mix(paint, mix(#0c0202, #381010, smoothstep(0.1, 1.0, wave)), crest);
    shine = #ff3018 * (1.0 - crest) * smoothstep(0.5, 1.0, wave) * 0.05;`,
  fel: /* glsl */`
    // The Burning Legion's fel fire, in hard-edged tongues
    float y = (q.y * 0.55) + 0.45;
    vec2 p = vec2(spot.x / 11.0, (spot.y / 20.0) - (time * 1.15)) + (side.xy * 20.0);
    vec3 rough = dndNoise(vec3(p, time * 0.35));
    float lick = (rough.x * 0.75) + (dndNoise(vec3(p * 2.2, 4.0 + (time * 0.5))).x * 0.35);
    float heat = lick + 0.32 - (y * 0.42);
    paint = mix(#0a0c06, #18300a, smoothstep(0.0, 0.5, heat));
    paint = mix(paint, #1c6406, smoothstep(0.44, 0.47, heat));
    paint = mix(paint, #4ca810, smoothstep(0.58, 0.61, heat));
    paint = mix(paint, #b8e860, smoothstep(0.90, 0.93, heat));
    float hot = smoothstep(0.50, 0.80, heat);
    shine = #58e808 * hot * 0.12;
    rim = #408c0c;
    glow = #50e000 * hot * 0.16;`,
  lichking: /* glsl */`
    // Frostmourne: runes waking one after another along the blade, in blowing snow
    vec2 p = dndTurn(spot, 0.6) + (side.xy * 40.0);
    float steel = dndNoise(vec3(p.x * 0.8, p.y / 24.0, 3.0)).x;
    paint = mix(#121c2c, #40586c, steel);
    float row = floor(p.x / 20.0), along = p.y / 11.0;
    vec2 at = vec2((fract(p.x / 20.0) - 0.5) * 20.0, (fract(along) - 0.5) * 11.0);
    vec3 own = dndHash(vec3(row, floor(along), 7.0));
    float rune = dndLine(at.x + 1.6, 0.6) * step(abs(at.y), 4.2);
    float slant = own.x > 0.5 ? 1.0 : -1.0;
    rune = max(rune, dndLine((at.y - ((own.y - 0.5) * 4.0)) - ((at.x + 1.6) * slant * 0.8), 0.6) * step(-1.6, at.x) * step(at.x, 2.4));
    rune = max(rune, dndLine((at.y - 2.4) + ((at.x + 1.6) * 0.8), 0.6) * step(-1.6, at.x) * step(at.x, 2.4) * step(0.4, own.z));
    float wake = pow(0.5 + (0.5 * sin((floor(along) * 0.5) + (row * 1.7) - (time * 1.3))), 3.0);
    paint = mix(paint, mix(#2c6c94, #e0fbff, wake), rune);
    float halo = exp(-length(at) / 3.4) * wake;
    paint = mix(paint, #48c0f0, halo * 0.55);
    float snow = smoothstep(0.66, 0.80, dndNoise(vec3((spot + vec2(time * 26.0, time * 9.0)) / vec2(11.0, 4.0), time * 0.4)).x);
    paint = mix(paint, #d8f0fc, snow * 0.55);
    shine = #38c0ff * ((rune * wake * 0.9) + (halo * 0.35));
    rim = #58ccff;
    glow = #30b4ff * ((rune * wake * 0.7) + (halo * 0.28));`,
  nightelf: /* glsl */`
    // For the Night Elves: Elune's moonlight sweeping over owls and moons, while Teldrassil's purple leaves fall
    vec2 p = spot + (side.xy * 60.0);
    float mist = dndCloud(vec3(p / 24.0, time * 0.07)).x;
    paint = mix(#160a3c, #4a2a92, smoothstep(0.25, 0.75, mist));
    float beam = pow(0.5 + (0.5 * sin((dot(p, vec2(0.8, 0.6)) / 24.0) - (time * 0.8))), 3.0);
    paint = mix(paint, #7c6cd4, beam * 0.45);
    vec3 own;
    vec2 at = dndPlace(p, 36.0, own);
    float emblem = own.z > 0.45 ? dndIcon(@owl, at) : dndIcon(@moon, at);
    paint = mix(paint, mix(#8070cc, #f0f0ff, beam), emblem * (0.65 + (0.35 * beam)));
    at = dndPlace(spot + (side.yz * 60.0) + vec2(sin(time * 0.7) * 4.0, time * 7.0), 19.0, own);
    float leaf = dndIcon(@oak-leaf, dndTurn(at, (own.x * 6.0) + (time * (own.y - 0.5) * 2.0))) * step(0.62, own.z);
    paint = mix(paint, mix(#a03cd0, #e088ff, own.x), leaf);
    shine = #a8a4ff * ((emblem * beam * 0.45) + (beam * 0.05));
    rim = #5c54a8;
    glow = #8078ff * ((emblem * beam * 0.40) + (beam * 0.05));`,
  bloodelf: /* glsl */`
    // For the Blood Elves: the Sunwell's gold rays, turning slowly on crimson lacquer
    float r = length(q), a = atan(q.y, q.x) + (time * 0.16);
    float gleam = pow(0.5 + (0.5 * sin((dot(spot, vec2(0.7, 0.7)) / 17.0) - (time * 1.2) + (side.x * 6.0))), 4.0);
    paint = mix(#50040f, #a81028, dndCloud(vec3(spot / 26.0, side.y * 9.0)).x);
    // Straight rays, with thin curling ones between them
    float turn = a * 8.0 / 6.2832, straight = abs(fract(turn) - 0.5) * r * 0.785;
    float curl = abs(fract(turn + 0.5 + (0.13 * sin((r * 7.0) - (time * 0.9)))) - 0.5) * r * 0.785;
    float soft = max(dndPixel * 1.5 / dndReach, 0.012);
    float gold = 1.0 - smoothstep(-soft, soft, straight - (0.17 * (1.0 - (r / 1.75))));
    gold = max(gold, (1.0 - smoothstep(-soft, soft, curl - 0.025)) * step(r, 1.5));
    gold = max(gold, 1.0 - smoothstep(-soft, soft, abs(r - 0.80) - 0.035));
    vec3 leaf = mix(#b06c14, #ffdc78, clamp((0.35 * dndNoise(vec3(spot / 7.0, 2.0)).x) + (gleam * 0.8) + 0.1, 0.0, 1.0));
    paint = mix(paint, #300208, (1.0 - smoothstep(0.0, 0.11, straight - (0.17 * (1.0 - (r / 1.75))))) * 0.5);
    paint = mix(paint, leaf, gold);
    shine = #ffa020 * gold * (0.06 + (gleam * 0.30));
    glow = #ff9818 * gold * (0.06 + (gleam * 0.34));`,
  pandaria: /* glsl */`
    // For Pandaria: ink-brush mountains drifting by in the mist, on jade
    float x = q.x + (side.x * 40.0);
    paint = mix(#2c8c64, #58b488, smoothstep(-0.6, 1.4, q.y + (dndCloud(vec3(q * 1.3, time * 0.05)).x * 0.6)));
    for ( int i = 0; i < 3; i++ ) {
      float far = float(i), slide = (x * (1.0 + (far * 0.1))) + (time * (0.05 + (far * 0.06))) + (far * 17.0);
      vec3 rough = dndNoise(vec3(slide * 1.9, far * 5.0, side.y * 9.0));
      float top = 1.05 - (far * 0.72) + ((rough.x - 0.5) * 1.35) + ((dndNoise(vec3(slide * 8.0, 3.0, far)).x - 0.5) * 0.16);
      float under = top - q.y;
      // Darkest along the top, as a brush leaves it, then lost in the mist
      vec3 ink = mix(mix(#14543c, #021410, far * 0.5), #68b890, smoothstep(0.10, 1.0, under) * 0.70);
      float grain = dndNoise(vec3(spot.x / 1.6, spot.y / 7.0, far)).x;
      paint = mix(paint, ink * (0.86 + (0.28 * grain)), smoothstep(0.0, 0.05, under));
    }
    float mist = smoothstep(0.55, 0.85, dndCloud(vec3((q.x * 0.8) + (time * 0.10), q.y * 2.6, side.z * 9.0)).x);
    paint = mix(paint, #c4e8d0, mist * 0.6);`,
  murloc: /* glsl */`
    // Murlocs: wet scales and orange fins, bubbles, and eyes that bulge
    vec2 p = spot + (side.xy * 50.0), cell;
    float far = dndScales(p / 5.5, cell);
    vec3 own = dndHash(vec3(cell, side.z * 20.0));
    float wet = pow(0.5 + (0.5 * sin((cell.y * 0.35) + (cell.x * 0.2) - (time * 1.6))), 5.0);
    paint = mix(mix(#0c6c70, #20a498, own.x), #043038, smoothstep(0.45, 1.0, far));
    paint += #40a090 * wet * (1.0 - far) * 0.55;
    // A fin in each corner, with ribs, that ripples
    float r = length(q), a = atan(q.y, q.x);
    float rib = 0.5 + (0.5 * sin(a * 34.0));
    float fin = smoothstep(0.0, 0.04, r - 1.22 - (rib * 0.09) - (0.05 * sin((a * 5.0) + (time * 2.2))));
    paint = mix(paint, mix(#c04408, #ffa030, rib), fin);
    vec2 at = dndPlace(spot + (side.yz * 70.0), 33.0, own);
    float here = step(0.52, own.z), size = length(at);
    float open = 1.0 - smoothstep(0.965, 0.98, sin((time * 0.9) + (own.x * 30.0)));
    float ball = (1.0 - smoothstep(0.72, 0.78, size)) * here;
    vec2 look = 0.28 * vec2(sin((time * 0.8) + (own.y * 9.0)), cos((time * 0.6) + (own.x * 9.0)));
    vec3 eye = mix(#fff0a0, #d89418, smoothstep(0.1, 0.8, size));
    eye = mix(eye, #100804, 1.0 - smoothstep(0.26, 0.32, length(at - look)));
    eye = mix(eye, #ffffff, 1.0 - smoothstep(0.08, 0.13, length(at - look - vec2(-0.10, 0.13))));
    eye = mix(mix(#0c5c5c, #30b0a0, 0.5 - (at.y * 0.5)), eye, open);
    paint = mix(paint, #02282c, (1.0 - smoothstep(0.78, 1.0, size)) * here * 0.8);
    paint = mix(paint, eye, ball);
    at = dndPlace(spot + (side.zx * 50.0) + vec2(sin((time * 1.4) + (spot.y * 0.1)) * 1.5, -time * 9.0), 13.0, own);
    size = length(at) / (0.35 + (own.x * 0.45));
    float bubble = (smoothstep(0.62, 0.85, size) * (1.0 - smoothstep(0.92, 1.05, size))) + (1.0 - smoothstep(0.12, 0.24, length((at / (0.35 + (own.x * 0.45))) - vec2(-0.35, 0.35))));
    paint = mix(paint, #d0fff4, clamp(bubble, 0.0, 1.0) * step(0.55, own.z) * 0.8);`,
  deathwing: /* glsl */`
    // Deathwing: the metal plates that hold him together, heaving apart over the fire inside
    vec3 own;
    float edge = dndTiles((spot + (side.xy * 80.0)) / 29.0, own);
    float heave = pow(0.5 + (0.5 * sin((time * 1.25) + (side.z * 1.5))), 2.0);
    float gap = 0.025 + (heave * 0.080);
    float brushed = dndNoise(vec3(dndTurn(spot, own.x * 6.0) * vec2(0.25, 1.6), own.y * 30.0)).x;
    vec3 plate = mix(#0c0a0c, #3c3638, (brushed * 0.55) + (own.z * 0.35));
    float lip = smoothstep(gap, gap + 0.03, edge) * (1.0 - smoothstep(gap + 0.03, gap + 0.09, edge));
    plate += #6c4830 * lip * 0.6;
    float rivet = 1.0 - smoothstep(0.02, 0.05, abs(edge - gap - 0.13));
    plate *= 1.0 - (rivet * 0.35);
    vec3 flow = dndCloud(vec3((spot / 9.0) + vec2(time * 0.22, time * -0.3), time * 0.3));
    float heat = clamp((flow.x * 1.1) + (heave * 0.35) - (edge * 2.0), 0.0, 1.0);
    vec3 magma = mix(mix(#6c0c00, #f04c04, smoothstep(0.2, 0.6, heat)), #ffd050, smoothstep(0.65, 0.95, heat));
    float open = 1.0 - smoothstep(gap - 0.015, gap + 0.015, edge);
    paint = mix(plate, magma, open);
    // Light from the cracks on the plates beside them
    float near = exp(-max(edge - gap, 0.0) * 14.0) * (1.0 - open);
    shine = (magma * open * 0.35) + (#ff4800 * near * (0.02 + (heave * 0.09)));
    rim = #a02c04;
    glow = #ff4c08 * open * (0.15 + (heat * 0.35));`,
  oldgods: /* glsl */`
    // The Old Gods: tentacles that creep in from the dark towards each number, with a sick light behind them
    float r = length(q), a = atan(q.y, q.x);
    vec3 deep = dndCloud((dndDeep(22.0) / 30.0) + (vec3(0.2, -0.3, 0.3) * time * 0.12));
    paint = mix(#0c0418, #481468, smoothstep(0.25, 0.80, deep.x));
    paint = mix(paint, #a82c90, smoothstep(0.55, 0.85, deep.y) * 0.55);
    float light = smoothstep(0.45, 0.85, deep.y) * (0.7 + (0.3 * sin(time * 0.9)));
    // Four of them, that taper to a tip and curl more towards it
    float curl = a + (sin((r * 3.4) - (time * 0.8) + (side.x * 6.0)) * 0.42) + (side.y * 6.2832), place = curl * 4.0 / 6.2832, which = mod(floor(place), 4.0);
    vec3 own = dndHash(vec3(which, side.xy * 9.0));
    float tip = 0.60 + (own.x * 0.20) + (0.08 * sin((time * 0.7) + (own.y * 20.0)));
    float wide = max(r - tip, 0.0) * 0.26, across = (fract(place) - 0.5) * 6.2832 / 4.0 * r, soft = max(1.2 * dndPixel / dndReach, 0.015);
    wide = min(wide + (0.085 * smoothstep(0.0, 0.20, r - tip)), 0.42);
    float arm = smoothstep(soft, -soft, abs(across) - wide) * step(tip, r), bulge = clamp(across / max(wide, 0.01), -1.0, 1.0);
    paint = mix(paint, #06020c, smoothstep(0.12, 0.0, abs(across) - wide) * step(tip - 0.02, r) * 0.7);
    vec3 skin = mix(#2c1448, #b078c8, pow(max(1.0 - pow(abs(bulge - 0.30), 2.0), 0.0), 2.0));
    // Suckers down one side, that get smaller towards the tip
    float ring = length(vec2(across + (wide * 0.45), (fract((log(max(r - tip, 0.01)) * 3.4)) - 0.5) * max(r - tip, 0.01) * 0.30)) / max(wide * 0.36, 0.01);
    skin = mix(skin, #d08cb8, smoothstep(1.0, 0.8, ring) * step(0.05, wide));
    skin = mix(skin, #3c1444, smoothstep(0.62, 0.45, ring) * step(0.05, wide));
    paint = mix(paint, skin, arm);
    shine = #c030c0 * light * (1.0 - arm) * 0.22;`,
  hearthstone: /* glsl */`
    // The hearthstone: its blue spiral winds up as it's cast, flares and settles, on old stone
    float r = length(q), a = atan(q.y, q.x);
    float spell = fract((time / 10.0) + 0.15), wind = smoothstep(0.0, 0.8, spell);
    float flare = smoothstep(0.70, 0.80, spell) * (1.0 - smoothstep(0.82, 1.0, spell));
    float power = 0.35 + (0.35 * wind * (1.0 - smoothstep(0.82, 1.0, spell))) + (flare * 0.6);
    float stone = dndCloud(vec3(spot / 8.0, side.x * 20.0)).x, grit = dndNoise(vec3(spot / 1.3, side.y * 9.0)).x;
    paint = mix(#38302a, #8c7c68, (stone * 0.75) + (grit * 0.25));
    float crack = 1.0 - smoothstep(0.0, 0.025, abs(dndNoise(vec3(spot / 15.0, side.z * 20.0)).y - 0.5));
    paint = mix(paint, #1c1714, crack * 0.7);
    // Two arms, cut into it. Each cast is a whole number of turns, so they never jump
    float arm = (a * 2.0) + (log(max(r, 0.05)) * 5.5) + (6.2832 * ((time / 10.0) + 0.15 - spell + (3.0 * wind)));
    float swirl = sin(arm), fade = 1.0 - smoothstep(1.45, 1.75, r);
    float carved = smoothstep(0.02, 0.22, swirl) * fade, lit = smoothstep(0.15, 0.85, swirl) * fade;
    float lip = smoothstep(-0.30, 0.0, swirl) * (1.0 - carved) * fade;
    paint = mix(paint, #b8a88c, lip * 0.5);
    paint = mix(paint, #081c3c, carved * 0.9);
    paint = mix(paint, mix(#1460c8, #a8e4ff, clamp((lit * 0.5) + (flare * 0.5), 0.0, 1.0)), lit * min(power + 0.3, 1.0));
    shine = #2888ff * lit * power * 0.55;
    glow = #2078ff * lit * power * 0.50;`,
  epicloot: /* glsl */`
    // Epic loot: a cut gem that goes up through the colours of rarity, from poor to legendary
    vec3 ranks[6] = vec3[6](#8c8c90, #18a008, #0868d8, #9c30e8, #ff7c04, #8c8c90);
    vec3 own;
    float edge = dndTiles((spot + (side.xy * 90.0)) / 17.0, own);
    // It changes along a line that crosses each side
    float line = dot(q, vec2(0.75, 0.66));
    float when = (time / 2.19) + 0.32 - (line * 0.09), rank = mod(floor(when), 5.0), part = fract(when);
    int now = int(rank);
    float turn = smoothstep(0.90, 0.96, part);
    vec3 colour = mix(ranks[now], ranks[now + 1], turn);
    float legend = now == 4 ? 1.0 - turn : (now == 3 ? turn : 0.0);
    vec2 slope = own.xy - 0.5;
    float light = 0.5 + (0.5 * sin((dot(slope, vec2(9.0, 7.0))) + (dot(spot, slope) * 0.10) + (time * 0.9)));
    paint = colour * (0.30 + (0.85 * light * light));
    paint = mix(paint, colour * 0.18, exp(-dot(q, q) * 0.7) * 0.4);
    paint = mix(paint, mix(colour, #ffffff, 0.40), (1.0 - smoothstep(0.012, 0.04, edge)) * 0.6);
    paint = mix(paint, #ffffff, pow(light, 16.0) * 0.25);
    float glint = exp(-abs(part - 0.93) * 34.0);
    paint = mix(paint, #ffffff, glint * 0.75);
    shine = (colour * light * (0.05 + (legend * 0.16))) + (#ffffff * glint * 0.2);`
};
