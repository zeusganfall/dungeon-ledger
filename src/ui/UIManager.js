/**
 * Coordinates all UI View components, listens to the game engine state changes,
 * and compiles actions for the current screen.
 */

import { eventBus } from "../core/EventBus.js";
import { LogView } from "./LogView.js";
import { StatBarView } from "./StatBarView.js";
import { ActionsView } from "./ActionsView.js";
import { InventoryView } from "./InventoryView.js";
import { DeathLogView } from "./DeathLogView.js";
import { highScoreSystem } from "../systems/HighScoreSystem.js";
import { explorationSystem } from "../systems/ExplorationSystem.js";
import { combatSystem } from "../systems/CombatSystem.js";

export class UIManager {
  constructor(engine) {
    this.engine = engine;

    // Sub-views
    this.logView = new LogView();
    this.statBarView = new StatBarView();
    this.actionsView = new ActionsView();
    this.inventoryView = new InventoryView(engine);
    this.deathLogView = new DeathLogView();

    this.currentScreen = null;

    this.setupListeners();
  }

  setupListeners() {
    eventBus.on("state:changed", (engine) => this.handleStateChange(engine));
  }

  handleStateChange(engine) {
    const screen = engine.screen;

    // Detect screen transitions to write static headers/tables only once
    if (screen !== this.currentScreen) {
      this.currentScreen = screen;
      this.handleScreenTransition(engine, screen);
    }

    // Refresh actions dynamically
    this.renderActionsForScreen(engine, screen);
  }

  handleScreenTransition(engine, screen) {
    if (screen === "title") {
      engine.clearLog();
      engine.logHTML(`<h1 class="game-title">THE DUNGEON LEDGER</h1>`);
      engine.logHTML(`<div class="subtitle">— a record kept by those who did not return —</div>`);
      engine.logHTML(
        `<div class="lede">One hero descends. One dungeon awaits. Floors grow deeper,
        foes grow crueler, and there is no return trip — only the ledger, kept faithfully
        for whoever finds it after you.</div>`
      );
      engine.divider();

      const best = highScoreSystem.loadHighScores();
      if (best.length) {
        engine.logHTML(
          `<div class="lede" style="margin-top:10px;">Deepest floor on record: <b style="color:var(--torch)">Floor ${best[0].floor}</b>, by a hero of level ${best[0].level}.</div>`
        );
      }
    } else if (screen === "highscores") {
      engine.clearLog();
      engine.logHTML(`<h1 class="game-title" style="font-size:26px;">THE LEDGER</h1>`);

      const scores = highScoreSystem.loadHighScores();
      if (!scores.length) {
        engine.logHTML(`<div class="lede">No entries yet. The ledger's first page is blank.</div>`);
      } else {
        const rows = scores
          .map(
            (s, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>Floor ${s.floor}</td>
            <td>Lv.${s.level}</td>
            <td>${s.gold}g</td>
            <td style="color:var(--ink-dim)">${s.cause || "—"}</td>
          </tr>`
          )
          .join("");

        engine.logHTML(`
          <table class="hs-table">
            <tr><th>#</th><th>Depth</th><th>Level</th><th>Gold</th><th>Fate</th></tr>
            ${rows}
          </table>
        `);
      }
    } else if (screen === "deathlog") {
      this.deathLogView.render(engine);
    }
  }

  renderActionsForScreen(engine, screen) {
    if (screen === "title") {
      this.actionsView.renderActions(
        [
          {
            label: "Descend into the Dungeon",
            primary: true,
            onClick: () => {
              engine.startNewGame();
              engine.log(`You light a torch and step past the threshold as ${engine.player.name}, the ${engine.player.className}. The door seals behind you.`, "sys");
            },
          },
          {
            label: "View the Ledger (High Scores)",
            onClick: () => engine.setScreen("highscores"),
          },
          {
            label: "View Death Log (Past Runs)",
            onClick: () => engine.setScreen("deathlog"),
          },
        ],
        2
      );
    } else if (screen === "highscores") {
      this.actionsView.renderActions(
        [
          {
            label: "Back",
            primary: true,
            onClick: () => engine.setScreen("title"),
          },
        ],
        1
      );
    } else if (screen === "deathlog") {
      this.actionsView.renderActions(
        [
          {
            label: "Back",
            primary: true,
            onClick: () => engine.setScreen("title"),
          },
        ],
        1
      );
    } else if (screen === "skeleton") {
      if (!engine.skeletonInspected) {
        this.actionsView.renderActions(
          [
            {
              label: "Inspect",
              primary: true,
              onClick: () => {
                explorationSystem.inspectSkeleton(engine);
              },
            },
          ],
          1
        );
      } else {
        this.actionsView.renderActions(
          [
            {
              label: "Continue",
              primary: true,
              onClick: () => {
                engine.setScreen("explore");
                explorationSystem.advanceRoom(engine);
              },
            },
          ],
          1
        );
      }
    } else if (screen === "explore") {
      const player = engine.player;
      const isFloorCleared = engine.roomIndex >= engine.roomsThisFloor;

      if (isFloorCleared) {
        this.actionsView.renderActions(
          [
            {
              label: `Descend to Floor ${player.floor + 1}`,
              primary: true,
              onClick: () => {
                player.floor++;
                engine.setupFloor();
              },
            },
            {
              label: "Open Satchel & Steel",
              onClick: () => this.inventoryView.open(),
            },
          ],
          2
        );
      } else {
        const lastRoom = engine.isBossFloor && engine.roomIndex === engine.roomsThisFloor - 1;
        this.actionsView.renderActions(
          [
            {
              label: lastRoom ? "Face what awaits" : "Explore further",
              primary: true,
              sub: lastRoom ? "The air grows heavy..." : undefined,
              onClick: () => explorationSystem.exploreRoom(engine),
            },
            {
              label: "Open Satchel & Steel",
              onClick: () => this.inventoryView.open(),
            },
          ],
          2
        );
      }
    } else if (screen === "combat") {
      const player = engine.player;
      const monster = engine.monster;

      if (!player || !monster) return;

      const hasPotion = player.inventory.some((i) => i.kind === "potion");
      const skillReady = player.skillCharge >= player.skillMax;

      const approxDmg = Math.max(1, engine.getPlayerAtk() - monster.def);

      this.actionsView.renderActions(
        [
          {
            label: "Attack",
            sub: `+${approxDmg} dmg (approx)`,
            primary: true,
            onClick: () => combatSystem.doAttack(engine),
          },
          {
            label: "Power Strike",
            sub: skillReady ? "Heavy strike, may stun" : "Charging...",
            disabled: !skillReady,
            onClick: () => combatSystem.doSkill(engine),
          },
          {
            label: "Potion",
            sub: hasPotion ? "Drink a healing draught" : "None carried",
            disabled: !hasPotion,
            onClick: () => {
              combatSystem.doPotion(engine);
              this.inventoryView.render(); // Keep satchel popup aligned
            },
          },
          {
            label: "Run",
            sub: "Chance to escape",
            onClick: () => combatSystem.doRun(engine),
          },
        ],
        2
      );
    } else if (screen === "gameover") {
      this.actionsView.renderActions(
        [
          {
            label: "Descend Again (New Hero)",
            primary: true,
            onClick: () => {
              engine.startNewGame();
              engine.log(`You light a torch and step past the threshold as ${engine.player.name}, the ${engine.player.className}. The door seals behind you.`, "sys");
            },
          },
          {
            label: "View the Ledger",
            onClick: () => engine.setScreen("highscores"),
          },
          {
            label: "View Death Log",
            onClick: () => engine.setScreen("deathlog"),
          },
        ],
        2
      );
    }
  }
}
