/**
 * Controls exploration steps, random events (loot, traps, empty rooms), and stairs generation.
 */

import { makeMonster } from "../data/monsters.js";
import { WEAPONS, ARMORS, POTIONS } from "../data/items.js";
import { rand, randi, pick, clamp, esc } from "../utils/math.js";
import { combatSystem } from "./CombatSystem.js";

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
