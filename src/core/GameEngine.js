/**
 * Central state coordinator and manager. Keeps the single source of truth for game state
 * and dispatches state update events.
 */

import { eventBus } from "./EventBus.js";
import { WEAPONS, ARMORS, POTIONS } from "../data/items.js";
import { randi } from "../utils/math.js";
import { generateHeroName, generateHeroClass } from "../data/names.js";

export class GameEngine {
  constructor() {
    this._player = null;
    this._monster = null;
    this._screen = "title"; // title | explore | combat | gameover | highscores | deathlog | skeleton
    this._roomIndex = 0;
    this._roomsThisFloor = 0;
    this._isBossFloor = false;
    this._logMessages = [];
    this.activeSkeleton = null;
    this.skeletonInspected = false;
  }

  // --- Getters ---
  get player() { return this._player; }
  get monster() { return this._monster; }
  get screen() { return this._screen; }
  get roomIndex() { return this._roomIndex; }
  get roomsThisFloor() { return this._roomsThisFloor; }
  get isBossFloor() { return this._isBossFloor; }
  get logMessages() { return this._logMessages; }

  // --- Actions & Mutations ---
  startNewGame() {
    this._player = {
      name: generateHeroName(),
      className: generateHeroClass(),
      level: 1,
      xp: 0,
      xpToNext: 25,
      maxHp: 30,
      hp: 30,
      baseAtk: 5,
      baseDef: 2,
      gold: 15,
      floor: 1,
      skillCharge: 0,
      skillMax: 3,
      equipment: { weapon: { ...WEAPONS[0] }, armor: { ...ARMORS[0] } },
      inventory: [
        { kind: "potion", ...POTIONS[0] },
        { kind: "potion", ...POTIONS[0] },
      ],
    };
    this._monster = null;
    this._screen = "explore";
    this.activeSkeleton = null;
    this.skeletonInspected = false;
    this.clearLog();
    this.setupFloor();
    this.emitStateChange();
  }

  setupFloor() {
    this._roomIndex = 0;
    this._roomsThisFloor = randi(3, 6);
    this._isBossFloor = this._player.floor % 5 === 0;
    this.emitStateChange();
  }

  setScreen(newScreen) {
    this._screen = newScreen;
    this.emitStateChange();
  }

  setMonster(newMonster) {
    this._monster = newMonster;
    this.emitStateChange();
  }

  setPlayerHp(hp) {
    if (this._player) {
      this._player.hp = hp;
      this.emitStateChange();
    }
  }

  setPlayerGold(gold) {
    if (this._player) {
      this._player.gold = gold;
      this.emitStateChange();
    }
  }

  setPlayerSkillCharge(charge) {
    if (this._player) {
      this._player.skillCharge = charge;
      this.emitStateChange();
    }
  }

  setRoomIndex(index) {
    this._roomIndex = index;
    this.emitStateChange();
  }

  emitStateChange() {
    eventBus.emit("state:changed", this);
  }

  // --- Logging Functions ---
  log(text, cls = "hit") {
    const entry = { text, cls };
    this._logMessages.push(entry);
    if (this._logMessages.length > 200) {
      this._logMessages.shift();
    }
    eventBus.emit("log:added", entry);
  }

  logHTML(html, cls = "") {
    const entry = { html, cls, isHTML: true };
    this._logMessages.push(entry);
    if (this._logMessages.length > 200) {
      this._logMessages.shift();
    }
    eventBus.emit("log:added", entry);
  }

  clearLog() {
    this._logMessages = [];
    eventBus.emit("log:cleared");
  }

  divider() {
    eventBus.emit("log:divider");
  }

  // --- Derived Values ---
  getPlayerAtk() {
    if (!this._player) return 0;
    return this._player.baseAtk + this._player.equipment.weapon.atk;
  }

  getPlayerDef() {
    if (!this._player) return 0;
    return this._player.baseDef + this._player.equipment.armor.def;
  }
}

// Export a single default engine instance for convenience, or instantiate in main
export const gameEngine = new GameEngine();
