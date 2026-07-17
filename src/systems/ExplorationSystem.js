/**
 * Controls exploration steps, random events (loot, traps, empty rooms), and stairs generation.
 */

import { makeMonster } from "../data/monsters.js";
import { WEAPONS, ARMORS, POTIONS } from "../data/items.js";
import { rand, randi, pick, clamp, esc } from "../utils/math.js";
import { combatSystem } from "./CombatSystem.js";
import { legacySystem } from "./LegacySystem.js";

export class ExplorationSystem {
  constructor() {
    // Register ourselves on CombatSystem to allow callbacks
    combatSystem.setExplorationSystem(this);
  }

  /**
   * Explores the current room, choosing an encounter, monster fight, or final boss challenge.
   */
  exploreRoom(engine) {
    engine.divider();
    engine.logHTML(`<div class="room-heading">Floor ${engine.player.floor} — Room ${engine.roomIndex + 1} of ${engine.roomsThisFloor}</div>`);

    const lastRoom = engine.isBossFloor && engine.roomIndex === engine.roomsThisFloor - 1;

    // Check for a Skeleton encounter if legacy records exist and it's not the final boss room
    const records = legacySystem.getLegacyRecords();
    const SKELETON_CHANCE = 0.12; // Tunable constant, 12% chance per room
    if (records.length > 0 && !lastRoom && Math.random() < SKELETON_CHANCE) {
      const currentFloor = engine.player.floor;
      const matchingRecord = legacySystem.getRandomRecord((r) => Math.abs(r.floorReached - currentFloor) <= 2);
      if (matchingRecord) {
        engine.activeSkeleton = matchingRecord;
        engine.skeletonInspected = false;
        engine.setScreen("skeleton");
        engine.log(`You discover a Skeleton. It lies slumped against the stone wall.`, "sys");
        return;
      }
    }

    if (lastRoom) {
      const boss = makeMonster(engine.player.floor, true);
      combatSystem.beginCombat(engine, boss);
      return;
    }

    const roll = Math.random();
    if (roll < 0.55) {
      const normalMonster = makeMonster(engine.player.floor, false);
      combatSystem.beginCombat(engine, normalMonster);
    } else if (roll < 0.7) {
      this.eventTreasure(engine);
    } else if (roll < 0.85) {
      this.eventItem(engine);
    } else if (roll < 0.95) {
      this.eventTrap(engine);
    } else {
      this.eventEmpty(engine);
    }
  }

  inspectSkeleton(engine) {
    const record = engine.activeSkeleton;
    if (!record) return;

    engine.skeletonInspected = true;

    // Log the skeleton's details
    engine.logHTML(`
      <div style="border-left: 2px solid var(--torch); padding-left: 10px; margin: 8px 0; font-family:var(--font-display);">
        <b style="color:var(--torch)">${esc(record.name)}</b><br/>
        Reached Floor ${record.floorReached}<br/>
        Killed by ${esc(record.causeOfDeath)}
      </div>
    `);

    // Let's generate the loot!
    // 1-2 items from the record's inventory/equipped snapshot plus always a Journal.
    const candidates = [];

    // Add equipped weapon
    if (record.equipped && record.equipped.weapon) {
      candidates.push({ kind: "weapon", ...record.equipped.weapon });
    }
    // Add equipped armor
    if (record.equipped && record.equipped.armor) {
      candidates.push({ kind: "armor", ...record.equipped.armor });
    }
    // Add inventory items
    if (Array.isArray(record.inventory)) {
      record.inventory.forEach((item) => {
        if (item.kind === "weapon" || item.atk !== undefined) {
          candidates.push({ kind: "weapon", ...item });
        } else if (item.kind === "armor" || item.def !== undefined) {
          candidates.push({ kind: "armor", ...item });
        } else if (item.kind === "potion" || item.heal !== undefined) {
          candidates.push({ kind: "potion", ...item });
        }
      });
    }

    // Determine number of items to recover (1 or 2)
    // If no candidates exist, we'll just recover the Journal.
    const numToRecover = candidates.length > 0 ? (Math.random() < 0.5 ? 1 : 2) : 0;
    const actualNum = Math.min(numToRecover, candidates.length);

    // Pick unique indices from candidates
    const pickedItems = [];
    const availableIndices = Array.from({ length: candidates.length }, (_, i) => i);
    for (let i = 0; i < actualNum; i++) {
      const idxOfIndex = Math.floor(Math.random() * availableIndices.length);
      const pickedIndex = availableIndices.splice(idxOfIndex, 1)[0];
      pickedItems.push(candidates[pickedIndex]);
    }

    // Add the picked items to the player's inventory
    pickedItems.forEach((item) => {
      let lootedItem;
      if (item.kind === "weapon" || item.kind === "armor") {
        lootedItem = legacySystem.makeLegacyItem(item, record.name);
      } else {
        lootedItem = JSON.parse(JSON.stringify(item));
      }
      engine.player.inventory.push(lootedItem);
      engine.log(`You recover: ${esc(lootedItem.name)}`, "loot");
    });

    // Plus, always, a Journal item
    const journalItem = {
      kind: "journal",
      name: `${record.name}'s Journal`,
      journalEntry: record.journalEntry,
    };
    engine.player.inventory.push(journalItem);
    engine.log(`You find: ${esc(journalItem.name)}`, "loot");

    engine.emitStateChange();
  }

  eventTreasure(engine) {
    const player = engine.player;
    const g = randi(4, 10) + player.floor * 3;
    player.gold += g;
    engine.log(`A glint in the rubble — you pry loose <b style="color:var(--gold)">${g} gold</b>.`, "loot");
    this.advanceRoom(engine);
  }

  eventItem(engine) {
    const player = engine.player;
    const tier = clamp(Math.floor((player.floor - 1) / 5), 0, WEAPONS.length - 1);
    const roll = Math.random();
    let item;
    if (roll < 0.4) {
      item = { kind: "weapon", ...WEAPONS[tier] };
    } else if (roll < 0.75) {
      item = { kind: "armor", ...ARMORS[tier] };
    } else {
      const potTier = clamp(Math.floor(player.floor / 8), 0, POTIONS.length - 2);
      item = { kind: "potion", ...POTIONS[potTier] };
    }
    player.inventory.push(item);
    engine.log(`You find <b style="color:var(--torch)">${esc(item.name)}</b> tucked in an alcove.`, "loot");
    this.advanceRoom(engine);
  }

  eventTrap(engine) {
    const player = engine.player;
    const dmg = Math.max(1, Math.round(player.maxHp * rand(0.06, 0.14)));
    player.hp = clamp(player.hp - dmg, 0, player.maxHp);
    engine.log(`A pressure plate gives way — spikes lash out. You take <b style="color:var(--blood)">${dmg}</b> damage.`, "dmg-player");

    if (player.hp <= 0) {
      combatSystem.handleDeath(engine, "a forgotten trap");
      return;
    }
    this.advanceRoom(engine);
  }

  eventEmpty(engine) {
    const flavor = pick([
      "The room is silent save for dripping water.",
      "Old bones litter the floor. Nothing stirs.",
      "A cold draft passes through. You press on.",
      "Faded murals cover the walls — a warning, perhaps.",
    ]);
    engine.log(flavor, "sys");
    this.advanceRoom(engine);
  }

  /**
   * Advances the room counter. If we exceed rooms on the floor, we finish the floor.
   */
  advanceRoom(engine) {
    const nextIdx = engine.roomIndex + 1;
    engine.setRoomIndex(nextIdx);

    if (nextIdx >= engine.roomsThisFloor) {
      this.finishFloor(engine);
    } else {
      engine.setScreen("explore");
    }
  }

  /**
   * Prompts the player to descend to the next floor level.
   */
  finishFloor(engine) {
    engine.divider();
    engine.log(`The stairwell down reveals itself, cut into old stone.`, "sys");
    // Handled by UI rendering of actions in explore mode when roomIndex >= roomsThisFloor
    engine.emitStateChange();
  }
}

export const explorationSystem = new ExplorationSystem();
