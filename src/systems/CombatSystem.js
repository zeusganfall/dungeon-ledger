/**
 * Manages combat actions, turn order, damage formulas, and reward payouts.
 */

import { eventBus } from "../core/EventBus.js";
import { SKILL_NAME } from "../data/constants.js";
import { WEAPONS, ARMORS, POTIONS } from "../data/items.js";
import { rand, clamp, esc } from "../utils/math.js";
import { inventorySystem } from "./InventorySystem.js";
import { highScoreSystem } from "./HighScoreSystem.js";
import { legacySystem } from "./LegacySystem.js";

export class CombatSystem {
  constructor() {
    // We will set this dynamically or import dynamically to prevent strict binding issues
    this.explorationSystem = null;
  }

  setExplorationSystem(system) {
    this.explorationSystem = system;
  }

  /**
   * Initializes a new combat screen with a given monster.
   */
  beginCombat(engine, monster) {
    engine.setMonster(monster);
    engine.setScreen("combat");

    engine.logHTML(`
      <div class="enemy-card">
        <div class="enemy-name">
          <span>${esc(monster.name)}</span>
          ${monster.isBoss ? '<span class="boss-tag">BOSS</span>' : ""}
        </div>
      </div>
    `);

    engine.log(
      monster.isBoss
        ? `The chamber shakes as ${esc(monster.name)} rises to meet you.`
        : `${esc(monster.name)} blocks your path, weapon drawn.`,
      "warn"
    );
  }

  /**
   * Basic player strike action.
   */
  doAttack(engine) {
    const monster = engine.monster;
    if (!monster) return;

    const crit = Math.random() < 0.12;
    let dmg = Math.max(1, Math.round((engine.getPlayerAtk() - monster.def) * rand(0.85, 1.15)));
    if (crit) {
      dmg = Math.round(dmg * 1.6);
    }

    monster.hp = clamp(monster.hp - dmg, 0, monster.maxHp);
    engine.log(
      `You strike ${esc(monster.name)} for <b style="color:var(--torch)">${dmg}</b> damage${
        crit ? " — <b>critical!</b>" : ""
      }.`,
      "dmg-monster"
    );

    this.afterPlayerAction(engine);
  }

  /**
   * Performs the Power Strike skill if charge is full.
   */
  doSkill(engine) {
    const player = engine.player;
    const monster = engine.monster;
    if (!player || !monster) return;

    if (player.skillCharge < player.skillMax) return;

    const crit = Math.random() < 0.18;
    let dmg = Math.max(1, Math.round((engine.getPlayerAtk() * 2 - monster.def) * rand(0.9, 1.2)));
    if (crit) {
      dmg = Math.round(dmg * 1.5);
    }

    monster.hp = clamp(monster.hp - dmg, 0, monster.maxHp);
    player.skillCharge = 0;

    const stunChance = 0.35;
    const stunned = Math.random() < stunChance;
    monster.stunned = stunned;

    engine.log(
      `You channel your focus into a <b>${SKILL_NAME}</b>, dealing <b style="color:var(--torch)">${dmg}</b> damage${
        crit ? " — <b>critical!</b>" : ""
      }${stunned ? " and reeling your foe!" : "."}`,
      "dmg-monster"
    );

    this.afterPlayerAction(engine);
  }

  /**
   * Drinks a potion from inventory in combat.
   */
  doPotion(engine) {
    const success = inventorySystem.useFirstPotion(engine);
    if (success) {
      this.afterPlayerAction(engine);
    }
  }

  /**
   * Chance to run from combat.
   */
  doRun(engine) {
    const monster = engine.monster;
    if (!monster) return;

    const chance = monster.isBoss ? 0.15 : 0.6;
    if (Math.random() < chance) {
      engine.log(`You break away and flee the fight.`, "sys");
      engine.setMonster(null);
      engine.setScreen("explore");
    } else {
      engine.log(`You try to flee, but ${esc(monster.name)} cuts you off!`, "warn");
      this.monsterTurn(engine, true);
    }
  }

  /**
   * Handles state check after player's action.
   */
  afterPlayerAction(engine) {
    const monster = engine.monster;
    if (!monster) return;

    if (monster.hp <= 0) {
      this.victory(engine);
    } else {
      this.monsterTurn(engine, false);
    }
  }

  /**
   * Executes the monster's turn actions.
   */
  monsterTurn(engine, forcedAfterFailedRun) {
    const player = engine.player;
    const monster = engine.monster;
    if (!player || !monster) return;

    if (monster.stunned) {
      engine.log(`${esc(monster.name)} is reeling and cannot act!`, "sys");
      monster.stunned = false;
    } else {
      const crit = Math.random() < 0.08;
      let dmg = Math.max(1, Math.round((monster.atk - engine.getPlayerDef()) * rand(0.85, 1.15)));
      if (crit) {
        dmg = Math.round(dmg * 1.5);
      }
      player.hp = clamp(player.hp - dmg, 0, player.maxHp);
      engine.log(
        `${esc(monster.name)} hits you for <b style="color:var(--blood)">${dmg}</b> damage${
          crit ? " — <b>critical!</b>" : ""
        }.`,
        "dmg-player"
      );
    }

    if (player.hp <= 0) {
      this.handleDeath(engine, monster.name);
      return;
    }

    if (!forcedAfterFailedRun && player.skillCharge < player.skillMax) {
      player.skillCharge++;
    }

    // Log the enemy HP status line
    const pct = clamp(Math.round((monster.hp / monster.maxHp) * 100), 0, 100);
    engine.logHTML(`<div class="line sys">${esc(monster.name)}: ${monster.hp}/${monster.maxHp} HP (${pct}%)</div>`);
    engine.emitStateChange();
  }

  /**
   * Process rewards and level up checking on combat victory.
   */
  victory(engine) {
    const player = engine.player;
    const monster = engine.monster;
    if (!player || !monster) return;

    engine.log(`${esc(monster.name)} falls.`, "good");
    player.xp += monster.xp;
    player.gold += monster.gold;
    engine.logHTML(`<div class="line loot">+ ${monster.xp} XP &nbsp; + ${monster.gold} gold</div>`);

    // Loot Drop Chance
    if (Math.random() < (monster.isBoss ? 0.9 : 0.28)) {
      const tier = clamp(Math.floor((player.floor - 1) / 5), 0, WEAPONS.length - 1);
      const r = Math.random();
      let item;
      if (r < 0.35) {
        item = {
          kind: "weapon",
          ...WEAPONS[Math.min(tier + (monster.isBoss ? 1 : 0), WEAPONS.length - 1)],
        };
      } else if (r < 0.65) {
        item = {
          kind: "armor",
          ...ARMORS[Math.min(tier + (monster.isBoss ? 1 : 0), ARMORS.length - 1)],
        };
      } else {
        item = {
          kind: "potion",
          ...POTIONS[clamp(Math.floor(player.floor / 8), 0, POTIONS.length - 2)],
        };
      }
      player.inventory.push(item);
      engine.log(`It dropped: <b style="color:var(--torch)">${esc(item.name)}</b>.`, "loot");
    }

    this.checkLevelUp(engine);

    engine.setMonster(null);

    // End-of-Floor Boss Check
    if (engine.isBossFloor && engine.roomIndex === engine.roomsThisFloor - 1) {
      engine.divider();
      engine.log(`With the guardian slain, Floor ${player.floor} falls silent.`, "sys");
      engine.setScreen("explore");
      engine.setRoomIndex(engine.roomIndex + 1);
      if (this.explorationSystem) {
        this.explorationSystem.finishFloor(engine);
      }
      return;
    }

    engine.setScreen("explore");
    if (this.explorationSystem) {
      this.explorationSystem.advanceRoom(engine);
    }
  }

  /**
   * Check for player level up.
   */
  checkLevelUp(engine) {
    const player = engine.player;
    if (!player) return;

    let leveled = false;
    while (player.xp >= player.xpToNext) {
      player.xp -= player.xpToNext;
      player.level++;
      player.xpToNext = Math.round(25 + (player.level - 1) * 20);
      player.maxHp += 10;
      player.hp = player.maxHp;
      player.baseAtk += 1;
      player.baseDef += 1;
      leveled = true;
    }
    if (leveled) {
      engine.log(`<b style="color:var(--torch)">You feel stronger — Level ${player.level}!</b> Wounds mend fully.`, "good");
    }
    engine.emitStateChange();
  }

  /**
   * Handle player death in combat.
   */
  handleDeath(engine, cause) {
    // Record death to the legacy system before transitioning screen
    legacySystem.recordDeath(engine, cause);

    engine.setScreen("gameover");
    engine.divider();
    engine.logHTML(`<div class="line warn">You collapse. The dungeon claims another hero.</div>`);

    highScoreSystem.saveHighScore({
      floor: engine.player.floor,
      level: engine.player.level,
      gold: engine.player.gold,
      cause: `Slain by ${cause}`,
    });

    engine.logHTML(`
      <div class="lede" style="margin-top:14px;">
        <b style="color:var(--torch)">Final Record</b><br/>
        Reached Floor ${engine.player.floor} as a Level ${engine.player.level} hero.<br/>
        Gold carried: ${engine.player.gold}<br/>
        Cause of death: ${esc(cause)}
      </div>
    `);

    engine.emitStateChange();
  }
}

export const combatSystem = new CombatSystem();
