/**
 * Handles inventory item logic such as equipping gear and consuming potions.
 */

import { clamp, esc } from "../utils/math.js";

export class InventorySystem {
  /**
   * Equips weapon or armor from the player's satchel.
   */
  equipItem(engine, idx) {
    const player = engine.player;
    if (!player) return;

    const item = player.inventory[idx];
    if (!item) return;

    if (item.kind === "weapon" || item.kind === "armor") {
      const slot = item.kind;
      const oldEquip = player.equipment[slot];

      // Swap gear
      player.equipment[slot] = {
        name: item.name,
        atk: item.atk,
        def: item.def,
      };

      // Remove equipped item and put old gear back in satchel
      player.inventory.splice(idx, 1);
      player.inventory.push({ kind: slot, ...oldEquip });

      engine.log(`You equip <b style="color:var(--torch)">${esc(item.name)}</b>.`, "good");
      engine.emitStateChange();
    }
  }

  /**
   * Drinks a potion from the player's satchel.
   */
  usePotion(engine, idx) {
    const player = engine.player;
    if (!player) return;

    const item = player.inventory[idx];
    if (!item || item.kind !== "potion") return;

    const before = player.hp;
    player.hp = clamp(player.hp + item.heal, 0, player.maxHp);
    const healed = player.hp - before;

    player.inventory.splice(idx, 1);

    engine.log(`You drink the <b>${esc(item.name)}</b>, recovering <b style="color:var(--good,#8fae6a)">${healed}</b> HP.`, "good");
    engine.emitStateChange();
  }

  /**
   * Drinks the first available potion in combat.
   * Returns true if a potion was drunk, false otherwise.
   */
  useFirstPotion(engine) {
    const player = engine.player;
    if (!player) return false;

    const idx = player.inventory.findIndex((i) => i.kind === "potion");
    if (idx === -1) return false;

    this.usePotion(engine, idx);
    return true;
  }
}

export const inventorySystem = new InventorySystem();
