import { world, system, GameMode, EquipmentSlot, BlockPermutation } from "@minecraft/server";

// ==========================================
// 1. Hoe Sapling Protection
// ==========================================
const PROTECTED_SAPLINGS = new Set([
  "minecraft:sapling",
  "minecraft:oak_sapling",
  "minecraft:spruce_sapling",
  "minecraft:birch_sapling",
  "minecraft:jungle_sapling",
  "minecraft:acacia_sapling",
  "minecraft:dark_oak_sapling",
  "minecraft:cherry_sapling",
  "minecraft:mangrove_propagule",
  "minecraft:pale_oak_sapling",
  "minecraft:azalea",
  "minecraft:flowering_azalea",
  "minecraft:crimson_fungus",
  "minecraft:warped_fungus"
]);

function isProtectedSapling(typeId) {
  if (!typeId) return false;
  if (PROTECTED_SAPLINGS.has(typeId)) return true;
  if (typeId.endsWith("_sapling") || typeId.endsWith("_propagule")) return true;
  return false;
}

function isProtectedTorch(typeId) {
  if (!typeId) return false;
  return typeId === "minecraft:torch" || typeId.endsWith("_torch");
}

function isHoe(item) {
  if (!item || !item.typeId) return false;
  return item.typeId.endsWith("_hoe");
}

function getHeldItem(player, eventItem) {
  if (eventItem) return eventItem;
  try {
    const equippable = player.getComponent("minecraft:equippable");
    if (equippable) {
      return equippable.getEquipment(EquipmentSlot.Mainhand);
    }
  } catch (err) {}
  return undefined;
}

world.beforeEvents.playerBreakBlock.subscribe((event) => {
  const { player, block, itemStack } = event;
  if (!player || !block) return;

  try {
    const gameMode = player.getGameMode();
    if (gameMode === GameMode.creative || gameMode === "creative" || gameMode === "spectator") {
      return;
    }

    const heldItem = getHeldItem(player, itemStack);
    if (isHoe(heldItem) && (isProtectedSapling(block.typeId) || isProtectedTorch(block.typeId))) {
      event.cancel = true;
    }
  } catch (err) {}
});

// ==========================================
// 2. Fast Leaf Decay (Time-Sliced, Zero-Lag) & Auto Sapling Replant
// ==========================================
const LOG_TO_SAPLING = {
  "minecraft:oak_log": "minecraft:oak_sapling",
  "minecraft:oak_wood": "minecraft:oak_sapling",
  "minecraft:stripped_oak_log": "minecraft:oak_sapling",
  "minecraft:stripped_oak_wood": "minecraft:oak_sapling",
  "minecraft:spruce_log": "minecraft:spruce_sapling",
  "minecraft:spruce_wood": "minecraft:spruce_sapling",
  "minecraft:stripped_spruce_log": "minecraft:spruce_sapling",
  "minecraft:stripped_spruce_wood": "minecraft:spruce_sapling",
  "minecraft:birch_log": "minecraft:birch_sapling",
  "minecraft:birch_wood": "minecraft:birch_sapling",
  "minecraft:stripped_birch_log": "minecraft:birch_sapling",
  "minecraft:stripped_birch_wood": "minecraft:birch_sapling",
  "minecraft:jungle_log": "minecraft:jungle_sapling",
  "minecraft:jungle_wood": "minecraft:jungle_sapling",
  "minecraft:stripped_jungle_log": "minecraft:jungle_sapling",
  "minecraft:stripped_jungle_wood": "minecraft:jungle_sapling",
  "minecraft:acacia_log": "minecraft:acacia_sapling",
  "minecraft:acacia_wood": "minecraft:acacia_sapling",
  "minecraft:stripped_acacia_log": "minecraft:acacia_sapling",
  "minecraft:stripped_acacia_wood": "minecraft:acacia_sapling",
  "minecraft:dark_oak_log": "minecraft:dark_oak_sapling",
  "minecraft:dark_oak_wood": "minecraft:dark_oak_sapling",
  "minecraft:stripped_dark_oak_log": "minecraft:dark_oak_sapling",
  "minecraft:stripped_dark_oak_wood": "minecraft:dark_oak_sapling",
  "minecraft:cherry_log": "minecraft:cherry_sapling",
  "minecraft:cherry_wood": "minecraft:cherry_sapling",
  "minecraft:stripped_cherry_log": "minecraft:cherry_sapling",
  "minecraft:stripped_cherry_wood": "minecraft:cherry_sapling",
  "minecraft:pale_oak_log": "minecraft:pale_oak_sapling",
  "minecraft:pale_oak_wood": "minecraft:pale_oak_sapling",
  "minecraft:stripped_pale_oak_log": "minecraft:pale_oak_sapling",
  "minecraft:stripped_pale_oak_wood": "minecraft:pale_oak_sapling",
  "minecraft:mangrove_log": "minecraft:mangrove_propagule",
  "minecraft:mangrove_wood": "minecraft:mangrove_propagule",
  "minecraft:stripped_mangrove_log": "minecraft:mangrove_propagule",
  "minecraft:stripped_mangrove_wood": "minecraft:mangrove_propagule",
  "minecraft:crimson_stem": "minecraft:crimson_fungus",
  "minecraft:crimson_hyphae": "minecraft:crimson_fungus",
  "minecraft:stripped_crimson_stem": "minecraft:crimson_fungus",
  "minecraft:stripped_crimson_hyphae": "minecraft:crimson_fungus",
  "minecraft:warped_stem": "minecraft:warped_fungus",
  "minecraft:warped_hyphae": "minecraft:warped_fungus",
  "minecraft:stripped_warped_stem": "minecraft:warped_fungus",
  "minecraft:stripped_warped_hyphae": "minecraft:warped_fungus"
};

const OVERWORLD_SAPLING_SOILS = new Set([
  "minecraft:dirt",
  "minecraft:grass_block",
  "minecraft:podzol",
  "minecraft:coarse_dirt",
  "minecraft:dirt_with_roots",
  "minecraft:moss_block",
  "minecraft:pale_moss_block",
  "minecraft:mud",
  "minecraft:muddy_mangrove_roots",
  "minecraft:farmland"
]);

const FUNGUS_SOILS = new Set([
  "minecraft:crimson_nylium",
  "minecraft:warped_nylium",
  "minecraft:soul_soil",
  "minecraft:dirt",
  "minecraft:grass_block",
  "minecraft:podzol",
  "minecraft:coarse_dirt",
  "minecraft:dirt_with_roots",
  "minecraft:moss_block",
  "minecraft:pale_moss_block",
  "minecraft:mud",
  "minecraft:mycelium"
]);

function isLog(typeId) {
  if (!typeId) return false;
  return typeId.endsWith("_log") || typeId.endsWith("_wood") || typeId.endsWith("_stem") || typeId.endsWith("_hyphae");
}

function isLeaves(typeId) {
  if (!typeId) return false;
  return typeId.includes("leaves");
}

function isValidSoilForSapling(soilId, saplingId) {
  if (!soilId) return false;
  if (saplingId === "minecraft:crimson_fungus" || saplingId === "minecraft:warped_fungus") {
    return FUNGUS_SOILS.has(soilId);
  }
  if (saplingId === "minecraft:mangrove_propagule") {
    return OVERWORLD_SAPLING_SOILS.has(soilId) || soilId === "minecraft:clay";
  }
  return OVERWORLD_SAPLING_SOILS.has(soilId);
}

function consumeOneSilent(player, itemId) {
  try {
    const gm = player.getGameMode();
    if (gm === GameMode.creative || gm === "creative") return true;
    const inv = player.getComponent("minecraft:inventory");
    if (!inv || !inv.container) return false;
    const container = inv.container;
    for (let i = 0; i < container.size; i++) {
      const it = container.getItem(i);
      if (it && it.typeId === itemId) {
        if (it.amount <= 1) {
          container.setItem(i, undefined);
        } else {
          it.amount -= 1;
          container.setItem(i, it);
        }
        return true;
      }
    }
  } catch (e) {}
  return false;
}

function findTreeBaseAndReplantSpots(brokenId, pos, dimension) {
  const saplingId = LOG_TO_SAPLING[brokenId];
  if (!saplingId) return [];

  // Walk down through matching logs (in case player chopped at eye level) to find the ground soil
  let baseY = pos.y;
  for (let i = 1; i <= 8; i++) {
    try {
      const below = dimension.getBlock({ x: pos.x, y: baseY - 1, z: pos.z });
      if (!below) break;
      if (below.typeId === brokenId || isLog(below.typeId)) {
        baseY -= 1;
      } else {
        break;
      }
    } catch (e) {
      break;
    }
  }

  try {
    const soil = dimension.getBlock({ x: pos.x, y: baseY - 1, z: pos.z });
    if (!soil || !isValidSoilForSapling(soil.typeId, saplingId)) return [];
  } catch (e) {
    return [];
  }

  // Check if this log is part of a 2x2 trunk (e.g. giant spruce / jungle / dark oak / pale oak)
  const candidates2x2 = [
    [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[-1, 0], [0, 0], [-1, 1], [0, 1]],
    [[0, -1], [1, -1], [0, 0], [1, 0]],
    [[-1, -1], [0, -1], [-1, 0], [0, 0]]
  ];

  for (const square of candidates2x2) {
    let valid2x2 = true;
    const spots = [];
    for (const [dx, dz] of square) {
      const sx = pos.x + dx;
      const sz = pos.z + dz;
      spots.push({ x: sx, y: baseY, z: sz });
      if (dx === 0 && dz === 0 && baseY === pos.y) continue; // just broken by player
      try {
        const b = dimension.getBlock({ x: sx, y: baseY, z: sz });
        const sb = dimension.getBlock({ x: sx, y: baseY - 1, z: sz });
        if (!b || !isLog(b.typeId) || !sb || !isValidSoilForSapling(sb.typeId, saplingId)) {
          valid2x2 = false;
          break;
        }
      } catch (e) {
        valid2x2 = false;
        break;
      }
    }
    if (valid2x2) return spots;
  }

  return [{ x: pos.x, y: baseY, z: pos.z }];
}

function scheduleAutoReplant(player, brokenId, pos, dimension) {
  const saplingId = LOG_TO_SAPLING[brokenId];
  if (!saplingId) return;

  const spots = findTreeBaseAndReplantSpots(brokenId, pos, dimension);
  if (spots.length === 0) return;

  // Delay so Essentials Tree Breaker finishes removing all trunk logs (longer for tall 2x2 trees)
  const delay = spots.length > 1 ? 20 : 10;
  system.runTimeout(() => {
    try {
      if (!player || !player.isValid()) return;
      for (const spot of spots) {
        const targetBlock = dimension.getBlock(spot);
        if (!targetBlock || targetBlock.typeId !== "minecraft:air") continue;

        const belowBlock = dimension.getBlock({ x: spot.x, y: spot.y - 1, z: spot.z });
        if (!belowBlock || !isValidSoilForSapling(belowBlock.typeId, saplingId)) continue;

        if (!consumeOneSilent(player, saplingId)) break;
        try {
          targetBlock.setPermutation(BlockPermutation.resolve(saplingId));
        } catch (err) {
          dimension.runCommand(`setblock ${spot.x} ${spot.y} ${spot.z} ${saplingId.replace("minecraft:", "")}`);
        }
      }
    } catch (e) {}
  }, delay);
}

const pendingDecay = new Set();
const activeScanCells = new Set();

function hasAnyLogNearSpot(dimension, leafPos, radius = 4) {
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dz = -radius; dz <= radius; dz++) {
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 6) continue;
        try {
          const b = dimension.getBlock({ x: leafPos.x + dx, y: leafPos.y + dy, z: leafPos.z + dz });
          if (b && isLog(b.typeId)) return true;
        } catch (e) {}
      }
    }
  }
  return false;
}

function* leafDecayScanJob(originPos, dimension, cellKey) {
  try {
    const leafMinX = originPos.x - 5;
    const leafMaxX = originPos.x + 5;
    const leafMinY = Math.max(originPos.y - 2, -64);
    const leafMaxY = Math.min(originPos.y + 12, 320);
    const leafMinZ = originPos.z - 5;
    const leafMaxZ = originPos.z + 5;

    const scanMinX = leafMinX - 4;
    const scanMaxX = leafMaxX + 4;
    const scanMinY = Math.max(leafMinY - 4, -64);
    const scanMaxY = Math.min(leafMaxY + 4, 320);
    const scanMinZ = leafMinZ - 4;
    const scanMaxZ = leafMaxZ + 4;

    const logs = [];
    const candidateLeaves = [];
    let ops = 0;

    // Single time-sliced pass to gather logs and natural leaves (no O(N*M) nested getBlock!)
    for (let x = scanMinX; x <= scanMaxX; x++) {
      for (let y = scanMinY; y <= scanMaxY; y++) {
        for (let z = scanMinZ; z <= scanMaxZ; z++) {
          ops++;
          if (ops >= 80) {
            ops = 0;
            yield;
          }
          try {
            const b = dimension.getBlock({ x, y, z });
            if (!b) continue;
            const tid = b.typeId;
            if (tid === "minecraft:air") continue;

            if (isLog(tid)) {
              logs.push({ x, y, z });
            } else if (
              x >= leafMinX && x <= leafMaxX &&
              y >= leafMinY && y <= leafMaxY &&
              z >= leafMinZ && z <= leafMaxZ &&
              isLeaves(tid)
            ) {
              const p = b.permutation.getState("persistent_bit");
              if (p !== true && p !== 1) {
                candidateLeaves.push({ x, y, z });
              }
            }
          } catch (e) {}
        }
      }
    }

    // Pure JS distance check against collected logs
    for (let i = 0; i < candidateLeaves.length; i++) {
      if ((i & 31) === 31) yield;
      const lf = candidateLeaves[i];
      const key = `${lf.x},${lf.y},${lf.z},${dimension.id}`;
      if (pendingDecay.has(key)) continue;

      let supported = false;
      for (let j = 0; j < logs.length; j++) {
        const lg = logs[j];
        const dx = Math.abs(lf.x - lg.x);
        if (dx > 4) continue;
        const dy = Math.abs(lf.y - lg.y);
        if (dy > 4) continue;
        const dz = Math.abs(lf.z - lg.z);
        if (dz > 4) continue;
        if (dx + dy + dz <= 6) {
          supported = true;
          break;
        }
      }

      if (!supported) {
        pendingDecay.add(key);
        const delayTicks = Math.floor(Math.random() * 60) + 40; // 2 to 5 seconds
        system.runTimeout(() => {
          pendingDecay.delete(key);
          try {
            const cur = dimension.getBlock(lf);
            if (cur && isLeaves(cur.typeId)) {
              const p = cur.permutation.getState("persistent_bit");
              if (p !== true && p !== 1 && !hasAnyLogNearSpot(dimension, lf, 4)) {
                dimension.runCommand(`destroyblock ${lf.x} ${lf.y} ${lf.z} true`);
              }
            }
          } catch (e) {}
        }, delayTicks);
      }
    }
  } finally {
    activeScanCells.delete(cellKey);
  }
}

function scheduleLeafDecay(originPos, dimension) {
  // Deduplicate scans per 6x8x6 cell so chopping multiple connected logs only runs one scan
  const cx = Math.floor(originPos.x / 6);
  const cy = Math.floor(originPos.y / 8);
  const cz = Math.floor(originPos.z / 6);
  const cellKey = `${dimension.id}:${cx}:${cy}:${cz}`;
  if (activeScanCells.has(cellKey)) return;
  activeScanCells.add(cellKey);

  // Wait 15 ticks so Essentials Tree Breaker finishes removing trunk logs before scanning leaves
  system.runTimeout(() => {
    try {
      system.runJob(leafDecayScanJob(originPos, dimension, cellKey));
    } catch (e) {
      activeScanCells.delete(cellKey);
    }
  }, 15);
}

world.afterEvents.playerBreakBlock.subscribe((event) => {
  try {
    const brokenId = event.brokenBlockPermutation?.type?.id;
    if (isLog(brokenId)) {
      const loc = { x: event.block.location.x, y: event.block.location.y, z: event.block.location.z };
      scheduleAutoReplant(event.player, brokenId, loc, event.dimension);
      scheduleLeafDecay(loc, event.dimension);
    }
  } catch (err) {}
});

// ==========================================
// 3. World Settings & Gamerules
// ==========================================
system.run(() => {
  try {
    world.gameRules.showCoordinates = true;
  } catch (err) {
    try {
      world.getDimension("overworld").runCommand("gamerule showcoordinates true");
    } catch (e) {}
  }
});

// ==========================================
// 4. Villager QoL (Poisonous Potato & Beetroot)
// ==========================================
function consumeInventoryItem(player, itemId, amount) {
  try {
    const gm = player.getGameMode();
    if (gm === GameMode.creative || gm === "creative") return true;
    const inv = player.getComponent("minecraft:inventory");
    if (!inv || !inv.container) return false;
    const container = inv.container;

    let total = 0;
    for (let i = 0; i < container.size; i++) {
      const it = container.getItem(i);
      if (it && it.typeId === itemId) total += it.amount;
    }
    if (total < amount) {
      player.onScreenDisplay.setActionBar(`§cNeed ${amount}x ${itemId.replace("minecraft:", "").replace("_", " ")} (have ${total})`);
      player.playSound("note.bass");
      return false;
    }

    let remaining = amount;
    for (let i = 0; i < container.size && remaining > 0; i++) {
      const it = container.getItem(i);
      if (!it || it.typeId !== itemId) continue;
      if (it.amount <= remaining) {
        remaining -= it.amount;
        container.setItem(i, undefined);
      } else {
        it.amount -= remaining;
        container.setItem(i, it);
        remaining = 0;
      }
    }
    return true;
  } catch (err) {
    return false;
  }
}

world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
  const { player, target, itemStack } = event;
  if (!player || !target || !itemStack) return;
  if (target.typeId !== "minecraft:villager_v2") return;

  // Sneak + Poisonous Potato -> Convert villager to Zombie Villager
  if (player.isSneaking && itemStack.typeId === "minecraft:poisonous_potato") {
    event.cancel = true;
    system.run(() => {
      try {
        if (!target.isValid()) return;
        if (consumeInventoryItem(player, "minecraft:poisonous_potato", 1)) {
          target.triggerEvent("become_zombie");
          player.playSound("mob.zombie.infect");
        }
      } catch (e) {}
    });
    return;
  }

  // Beetroot (20x) on Baby Villager -> Instantly grow into adult
  if (!player.isSneaking && itemStack.typeId === "minecraft:beetroot") {
    const isBaby = target.getComponent("minecraft:is_baby");
    if (!isBaby) return;
    event.cancel = true;
    system.run(() => {
      try {
        if (!target.isValid()) return;
        if (consumeInventoryItem(player, "minecraft:beetroot", 20)) {
          target.triggerEvent("minecraft:ageable_grow_up");
          player.onScreenDisplay.setActionBar("§aVillager is now an adult!");
          player.playSound("random.orb");
        }
      } catch (e) {}
    });
  }
});

console.warn("[RaudelTweaksQOL] QoL Script loaded: Sapling Protection, Fast Leaf Decay, Coordinates & Villager QoL active.");

