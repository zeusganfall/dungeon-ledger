# AGENTS.md — Developer & AI Contributor Guide

Welcome to the **The Dungeon Ledger** codebase! This document serves as the primary architectural guide for human engineers and AI coding agents. It details our clean, decoupled, reactive ES Modules architecture designed for long-term scalability and ease of feature extension.

---

## 1. Architectural Overview

The project uses a highly modular, event-driven architecture based on **Loose Coupling** and the **Observer Pattern**. It splits game responsibilities into three primary layers:
1. **State & Core:** The single source of truth for the game status (`GameEngine`) and the communications highway (`EventBus`).
2. **Systems:** Specialized, independent engines implementing game mechanics (e.g., `CombatSystem`, `ExplorationSystem`, `InventorySystem`, `HighScoreSystem`).
3. **UI Views:** Reactive renderers (`LogView`, `StatBarView`, `ActionsView`, `InventoryView`) coordinated by a centralized `UIManager`.

```
                  ┌─────────────────┐
                  │    EventBus     │◄────────────────┐
                  └────────┬────────┘                 │ (events: state, log, etc)
                           │ (notifies)               │
                           ▼                          │
 ┌─────────────┐   ┌───────────────┐   ┌──────────────┴┐
 │   Systems   │──►│  GameEngine   │──►│   UIManager   │
 └─────────────┘   └───────────────┘   └───────┬───────┘
  (Combat, etc)      (Central State)           │ (updates)
                                               ▼
                                       ┌───────────────┐
                                       │   UI Views    │
                                       └───────────────┘
```

---

## 2. Folder Structure

```
dungeon-ledger/
├── dist/                     # Production compiled build artifacts (Vite output)
├── src/
│   ├── core/
│   │   ├── EventBus.js       # Global Pub/Sub message broker
│   │   └── GameEngine.js     # Single source of truth & mutations
│   ├── data/
│   │   ├── constants.js      # Global string constants & keys
│   │   ├── items.js          # Weapons, Armors, and Potions pools
│   │   └── monsters.js       # Monster stats pools & makeMonster() generator
│   ├── systems/
│   │   ├── CombatSystem.js   # Handles dice roll math, battle loops, and level-ups
│   │   ├── ExplorationSystem.js # Room progression, random events, traps, and treasure
│   │   ├── HighScoreSystem.js # Read/Write of scores to browser LocalStorage
│   │   ├── InventorySystem.js # Handles Satchel & Steel equip/potion logic
│   │   └── LegacySystem.js    # Records, persists, and retrieves dead hero data
│   ├── ui/
│   │   ├── ActionsView.js    # Standardised and custom action button rendering
│   │   ├── DeathLogView.js   # Renders table of past run records
│   │   ├── InventoryView.js  # Modal popup rendering for equipment/potions satchel
│   │   ├── LogView.js        # Scrolling retro status print log
│   │   ├── StatBarView.js    # Statistics bar showing HP/Focus/Level progress
│   │   └── UIManager.js      # Decoupled coordinator mapping engine state to UI Views
│   ├── utils/
│   │   └── math.js           # Math functions (rand, clamp, esc, pick)
│   ├── main.js               # Application entry & bootstrap point
│   └── style.css             # Unified retro styling guidelines
├── index.html                # Vite HTML Entrypoint
├── package.json              # Compilation & dependencies config
└── vite.config.js            # Bundler config
```

---

## 3. Core Modules & Responsibilities

### Core & Communications
- **`EventBus.js`**
  - **Responsibility:** A lightweight Pub/Sub mediator allowing loose coupling across components.
  - **Interface:**
    - `on(event, callback)`: Subscribes a listener to an event. Returns an unsubscribe function.
    - `off(event, callback)`: Unsubscribes a listener from an event.
    - `emit(event, data)`: Publishes an event, forwarding payload data.

- **`GameEngine.js`**
  - **Responsibility:** Keeps and modifies the active state (`player`, `monster`, `screen`, `roomIndex`, `roomsThisFloor`, `isBossFloor`, `logMessages`). Updates generate `eventBus.emit("state:changed", engine)`.
  - **Properties & Getters:**
    - `player`: Player level, HP, XP, gear, and inventory list.
    - `monster`: Current active battle adversary.
    - `screen`: Current view screen (`"title" | "explore" | "combat" | "gameover" | "highscores" | "deathlog" | "skeleton"`).
    - `roomIndex`, `roomsThisFloor`, `isBossFloor`.
  - **Core Methods:**
    - `startNewGame()`: Resets stats, generates first floor rooms, transitions to exploration.
    - `setupFloor()`: Populates floor dimensions and triggers boss flag logic.
    - `log(text, cls)`, `logHTML(html, cls)`: Appends messages and dispatches `log:added` event.

### Gameplay Systems
- **`CombatSystem.js`**
  - **Responsibility:** Evaluates player attacks, power strike triggers, level up progress, flee probability, monster reactions, and character death.
  - **Key Methods:**
    - `beginCombat(engine, monster)`: Opens a battle encounter card.
    - `doAttack(engine)`: Normal critical-chance player hit formula.
    - `doSkill(engine)`: Power Strike stun and critical modifier logic.
    - `doPotion(engine)`: Consumes first available potion.
    - `doRun(engine)`: Retreat calculation.
    - `victory(engine)`: Distributes Gold/XP/Equipment drops and check level requirements.

- **`ExplorationSystem.js`**
  - **Responsibility:** Resolves room steps, triggers trap health penalties, generates loot, empty room flavor descriptions, and floor descents.
  - **Key Methods:**
    - `exploreRoom(engine)`: Determines random room encounter.
    - `advanceRoom(engine)`: Steps into next room slot or reveals floor stairwell.

- **`InventorySystem.js`**
  - **Responsibility:** Encapsulates the operations for exchanging, equipping, or drinking items.
  - **Key Methods:**
    - `equipItem(engine, idx)`: Swaps inventory armor/weapon with current active gear slot.
    - `usePotion(engine, idx)`: Consumes potion from inventory index and restores health.

- **`HighScoreSystem.js`**
  - **Responsibility:** Saves and reads high scores directly into LocalStorage under `dungeonLedgerHighScores`.

- **`LegacySystem.js`**
  - **Responsibility:** Records, persists, and retrieves dead hero data (Death Records) directly into LocalStorage under `dungeonLedgerLegacy`. Manages cross-run features such as skeleton discoveries and readable journals.
  - **Key Methods:**
    - `recordDeath(engine, cause)`: Builds a Death Record from active engine state and appends it to the stored legacy list.
    - `getLegacyRecords()`: Returns all stored records, capped at 50.
    - `getRandomRecord(filterFn?)`: Returns a random past record, optionally filtered (e.g. by floor proximity), for use by encounters.
    - `readJournal(engine, idx)`: Logs the flavor text of a journal item.
    - `makeLegacyItem(baseItem, heroName)`: Renames a base weapon or armor with the possessive variant of the hero's name.

---

## 4. Data Flow

Data flows reactively and unidirectionally in response to player choices:

```
[Player Action click]
       │
       ▼
[UIManager Callback] ──► [Specialized System Action] (CombatSystem, etc)
                                 │
                                 ▼
                         [GameEngine Mutator] (Changes State)
                                 │
                                 ▼
                         [EventBus Event] ("state:changed")
                                 │
                                 ▼
                         [UIManager / Views] (Redraws DOM components)
```

### Cross-Run Data Flow (Legacy Phase 2)
In Phase 2, character death generates a persistent **Death Record** which is saved to `localStorage`. In future runs, `ExplorationSystem` queries these records to spawn **Skeleton Encounters**, transferring legacy items and journals into the player's active inventory:

```
[Active Hero Death] ──► [LegacySystem.recordDeath] ──► [LocalStorage]
                                                            │
                                                            ▼ (Next Run)
[Active Inventory] ◄── [Inspect Skeleton] ◄── [ExplorationSystem Query]
```

---

## 5. Coding & Style Conventions

- **Pure ES Modules:** Do not use `require` or global variables. Always use standard `import/export` syntax.
- **Strict Decoupling:** Systems must *never* modify the DOM directly. All DOM interaction is isolated inside the `ui/` directory.
- **State Integrity:** All mutations of stats must be made on the `GameEngine` or through system methods that then call `engine.emitStateChange()`.
- **Pure CSS:** Keep utility styles and theme constants inside `src/style.css` to respect the nostalgic design pattern. Do not write inline CSS rules in JS unless dynamically sizing bars.

---

## 6. Extension Guidelines (How to add features)

Here is how future AI-assisted developments can add key systems:

### Adding a New Item Class (e.g. "Scroll of Fire")
1. Open `src/data/items.js` and register the new item under a new kind (e.g., `{ name: "Fire Scroll", kind: "scroll", dmg: 30, desc: "Sears enemies." }`).
2. Update `src/systems/InventorySystem.js` with scroll use logic:
   ```javascript
   useScroll(engine, idx) {
     const player = engine.player;
     const item = player.inventory[idx];
     if (engine.screen === "combat") {
       engine.monster.hp -= item.dmg;
       player.inventory.splice(idx, 1);
       engine.log(`The scroll burns the foe for ${item.dmg} damage!`, "dmg-monster");
       engine.emitStateChange();
     }
   }
   ```
3. Update `src/ui/InventoryView.js` inside the map routine to render a button for `"scroll"` and call `inventorySystem.useScroll(this.engine, idx)`.

### Adding a Save/Load Game State System
1. Create `src/systems/SaveSystem.js` that stringifies and stores the `engine.player` and floor values into localStorage.
2. In `src/ui/UIManager.js` under the `"title"` actions compile logic, add a "Load Adventure" button that populates the engine from localStorage state and transitions to the explore screen.

### Adding a New Game Mode (e.g. "Endless Arena")
1. Open `src/core/GameEngine.js` and expand screen options: `title | explore | combat | gameover | highscores | arena`.
2. Create `src/systems/ArenaSystem.js` to handle wave spawning, and add corresponding renderer controls in `src/ui/UIManager.js`.

### Adding a New Legacy-Aware Encounter (e.g. "Hero's Ghost")
1. In `src/systems/ExplorationSystem.js`, register a new encounter type or branch inside `exploreRoom(engine)`:
   ```javascript
   const records = legacySystem.getLegacyRecords();
   if (records.length > 0 && Math.random() < 0.05) {
     const ghostRecord = legacySystem.getRandomRecord();
     // Set screen and state for Ghost Encounter
     engine.setScreen("ghost");
     engine.activeGhost = ghostRecord;
     engine.log(`A spectral figure rises: the ghost of ${ghostRecord.name}!`, "warn");
     engine.emitStateChange();
   }
   ```
2. In `src/ui/UIManager.js`'s `renderActionsForScreen`, define custom buttons (e.g., "Exorcise", "Commune") and link them to system action callbacks.
3. Handle rewards or state changes by calling `engine.emitStateChange()`.

---

Enjoy coding! Keep the Ledger kept, and make every descent count.
