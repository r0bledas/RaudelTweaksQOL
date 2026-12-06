# RaudelTweaksQOL (Minecraft Bedrock Behavior Pack)

Custom Minecraft Bedrock QoL behavior pack (`RaudelTweaksQOL BP` v1.0.7) + companion server patches.

## Features (`RaudelTweaksQOL BP`)
- **Hoe Protection:** Prevents accidentally breaking any tree sapling, propagule, azalea, nether fungus, or torch while holding any hoe in Survival.
- **Time-Sliced Fast Leaf Decay (2–5s):** Non-blocking `system.runJob` scanner that rapidly decays unsupported natural leaves after logs are chopped (preserves player-placed leaves).
- **Auto Sapling Replant:** Automatically replants matching saplings/propagules/fungi from inventory onto valid soil when chopping trees.
- **Max-Tier Librarian Trades:** Keeps rolled enchantments random, guarantees max enchantment levels (e.g. Sharpness V, Efficiency V, Protection IV, Unbreaking III, Mending, Knockback II) at 15 emeralds + 1 book, with reduced bookshelf frequency (~2.5%).
- **Villager QoL:**
  - `Sneak + Interact` with a **Poisonous Potato** converts a villager into a Zombie Villager.
  - `Interact` with **20x Beetroot** on a baby villager grows it into an adult.
- **Recipes:**
  - Smelt/cook **Rotten Flesh -> Leather** in furnaces, smokers, campfires, and soul campfires.
  - Uncraft **Wool -> 4 String**.
- **Auto Coordinates:** Keeps `showcoordinates` enabled on startup.

## Companion Patches (`patches/`)
- `common_sense_dynamic_lightingv3.js`: Uses native `minecraft:light_block_*` instead of full-cube `bv:light_source` so fences/walls don't connect to players.
- `common_sense_hud_screen.json`: Removes off-center `bv_crosshair` and hides the hotbar enchanted-item black background box while keeping the 1-line item name.
