# Sogrom's D&D Dice - World of Warcraft

<img src="assets/cover.webp" alt="Some of the dice">

Roll with dice from World of Warcraft in Foundry VTT. There are 12 sets for [Dice So Nice](https://foundryvtt.com/packages/dice-so-nice), from the Alliance and the Horde to Deathwing, the Old Gods and Murlocs. They all move while they're on the table, 6 glow, and 3 leave a trail as they roll.

> **For personal use only.** You're welcome to install the module and roll its dice in your own games. Please don't copy, reuse, share or republish any of it. Only Foundry Gaming, which makes Foundry VTT, may distribute it. This isn't an open source project, and contributions aren't accepted. See the [LICENSE](LICENSE).

[The dice](#the-dice) · [Installing](#installing) · [Choosing your dice](#choosing-your-dice) · [Settings](#settings) · [Coins](#coins) · [Hidden rolls](#hidden-rolls) · [Sogrom's other dice](#sogroms-other-dice)

## The dice

Every set has a d2, d4, d6, d8, d10, d12, d20, d100, a Fate die (`/roll 1df`) and a coin. These are the d20s, as they look in Foundry. Sets marked 🔆 also glow, and sets marked 🐾 can leave a trail.

<table>
  <tr>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/alliance.webp" width="190" alt="The Alliance d20"><br>
      <b>The Alliance</b><br>The lion crest in gold, on rippling royal blue
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/horde.webp" width="190" alt="The Horde d20"><br>
      <b>The Horde</b><br>The Horde's crest in black, on rippling red
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/nightelf.webp" width="190" alt="Night Elves d20"><br>
      <b>Night Elves 🔆</b><br>Moonlight over owls and moons, and falling purple leaves
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/bloodelf.webp" width="190" alt="Blood Elves d20"><br>
      <b>Blood Elves 🔆</b><br>The Sunwell's gold rays, turning on crimson
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/pandaria.webp" width="190" alt="Pandaria d20"><br>
      <b>Pandaria</b><br>Ink-brush mountains, drifting in the mist on jade
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/murloc.webp" width="190" alt="Murlocs d20"><br>
      <b>Murlocs</b><br>Wet scales, orange fins, bubbles and bulging eyes
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/fel.webp" width="190" alt="Fel Fire d20"><br>
      <b>Fel Fire 🔆 🐾</b><br>The Burning Legion's green fire
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/lichking.webp" width="190" alt="The Lich King d20"><br>
      <b>The Lich King 🔆 🐾</b><br>Frostmourne's runes, waking in the snow
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/deathwing.webp" width="190" alt="Deathwing d20"><br>
      <b>Deathwing 🔆 🐾</b><br>Metal plates, heaving apart over the fire inside
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/oldgods.webp" width="190" alt="The Old Gods d20"><br>
      <b>The Old Gods</b><br>Tentacles that creep in from the edges
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/hearthstone.webp" width="190" alt="Hearthstone d20"><br>
      <b>Hearthstone 🔆</b><br>Its blue spiral, winding up as it's cast
    </td>
    <td align="center" valign="top" width="200">
      <img src="docs/moving/epicloot.webp" width="190" alt="Epic Loot d20"><br>
      <b>Epic Loot</b><br>A gem that goes from poor to legendary
    </td>
  </tr>
</table>

## Installing

You need Foundry VTT v14 and Dice So Nice 7.0.0 or later.

1. On Foundry's setup screen, open **Add-on Modules** and choose **Install Module**.
2. Paste this into **Manifest URL**, and choose **Install**:

   ```
   https://github.com/IainFielding/Foundry-DnD-Dice-World-of-Warcraft/releases/latest/download/module.json
   ```

3. Turn on **Sogrom's D&D Dice - World of Warcraft** and **Dice So Nice** in your world.

It's about 22 MB. To update, choose **Update** beside the module on the setup screen.

## Choosing your dice

Open Dice So Nice's settings and pick a set under **D&D: World of Warcraft**. Each player picks their own, for all their dice or for each type.

## Settings

These are in Dice So Nice's settings: choose the cog beside your dice pack. Each set has its own, and everyone sees what you pick. Only **Animated dice** starts turned on, so the rest are yours to turn on if you'd like them.

- **Animated dice:** turn it off to have a set's dice stay still.
- **The highest side:** to have the D&D dragon ampersand in place of the highest number, such as the 20 on a d20, use **Highest side**. The d4 and the coin stay as they are. It's only in D&D worlds, as the ampersand comes from the D&D system.
- **Trails:** sets marked 🐾 can leave a trail as they roll, such as the Lich King's frost. It starts turned off. To turn it on for a set, use **Trail on the table**.
- **Reacting to the roll:** every set can react when a die rolls its highest number, or its lowest. Sets marked 🔆 shine brighter, or dim. On the others a bright gleam crosses the die, or its colour drains away. It starts turned off. To turn it on for a set, use **React to the highest and lowest numbers**. Coins, d2s, d4s and hidden rolls never react, and nor do any dice while **Animated dice** is off.
- **Seeing them for longer:** Dice So Nice clears dice away two seconds after they land. To give them longer, raise **Millisecs Before Hiding** or turn off **Automatically Hide** in its settings.
- **Seeing the glow:** turn on **Realistic lighting** and **Glowing lights** in Dice So Nice's settings.

If dice slow your computer down, turn down the shadows and the other graphics in Dice So Nice's settings.

## Coins

Flip a coin with `/roll 1dc`. It's gold in every set, with the set's own emblem engraved on heads and Foundry's logo on tails. A d2 is a coin with numbers, in the set's own look.

## Hidden rolls

Each set has its own ghost dice, with "?" on every side, so a hidden roll doesn't give its result away. They don't move, glow or leave a trail. Turn on **Show Ghost dice for hidden rolls** in Dice So Nice's settings.

## Sogrom's other dice

They all work together, and none of the sets are the same:

- [Sogrom's D&D Dice](https://github.com/IainFielding/Foundry-DnD-Dice) has 15 sets, for the core rulebooks and the starter set
- [Sogrom's D&D Dice - Forgotten Realms](https://github.com/IainFielding/Foundry-DnD-Dice-Forgotten-Realms) has 39 sets, for Faerûn and its adventures
- [Sogrom's D&D Dice - Eberron](https://github.com/IainFielding/Foundry-DnD-Dice-Eberron) has 9 sets, for Eberron
- [Sogrom's D&D Dice - Other Worlds](https://github.com/IainFielding/Foundry-DnD-Dice-Other-Worlds) has 18 sets, for Ravenloft, Theros, the Feywild and beyond
- [Sogrom's D&D Dice - Classes](https://github.com/IainFielding/Foundry-DnD-Dice-Classes) has 13 sets, for the classes
- [Sogrom's D&D Dice - Dragons](https://github.com/IainFielding/Foundry-DnD-Dice-Dragons) has 15 sets, for chromatic, metallic and gem dragons
- [Sogrom's D&D Dice - Species](https://github.com/IainFielding/Foundry-DnD-Dice-Species) has 31 sets, for the species, from the Aasimar to the Worgen
- [Sogrom's D&D Dice - Monsters](https://github.com/IainFielding/Foundry-DnD-Dice-Monsters) has 17 sets, for monsters, from the Beholder to the Tarrasque
- [Sogrom's D&D Dice - Damage Types](https://github.com/IainFielding/Foundry-DnD-Dice-Damage-Types) has 13 sets, one for each type of damage
- [Sogrom's D&D Dice - Legends & Villains](https://github.com/IainFielding/Foundry-DnD-Dice-Legends-Villains) has 24 sets, for famous heroes and villains

## Credits

Most of the symbols are from [game-icons.net](https://game-icons.net), by its contributors, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). This module isn't affiliated with or endorsed by Wizards of the Coast or Blizzard Entertainment. See [LICENSE](LICENSE).

What's new is on the [releases page](https://github.com/IainFielding/Foundry-DnD-Dice-World-of-Warcraft/releases).
