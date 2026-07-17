/**
 * Handles the recording, persistence, and lookup of dead hero data (Death Records).
 * Manage cross-run features such as skeleton discoveries and readable journals.
 */

import { LEGACY_KEY } from "../data/constants.js";

export class LegacySystem {
  getLegacyRecords() {
    try {
      const raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  recordDeath(engine, cause) {
    const player = engine.player;
    if (!player) return;

    // Create deep copies of inventory and equipped gear to avoid mutation issues
    const inventorySnapshot = JSON.parse(JSON.stringify(player.inventory));
    const equippedSnapshot = JSON.parse(JSON.stringify(player.equipment));

    const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString();
    const timestamp = Date.now();

    const record = {
      id,
      name: player.name,
      className: player.className,
      inventory: inventorySnapshot,
      equipped: equippedSnapshot,
      location: { floor: player.floor, roomIndex: engine.roomIndex },
      floorReached: player.floor,
      causeOfDeath: cause,
      timestamp,
      journalEntry: this.generateJournalEntry(player.floor, cause),
    };

    const records = this.getLegacyRecords();
    records.unshift(record); // newest first

    // Cap records at 50, dropping oldest
    if (records.length > 50) {
      records.length = 50;
    }

    localStorage.setItem(LEGACY_KEY, JSON.stringify(records));
  }

  generateJournalEntry(floor, cause) {
    const templates = [
      "The dark corridors of Floor {floor} never sleep. I fear {cause} is tracking my every step...",
      "If anyone finds this, know that I fought bravely. But the darkness on Floor {floor} is absolute, and {cause} is too strong.",
      "My torch grows dim here on Floor {floor}. I hear the scratching sounds of {cause} in the shadows...",
      "Floor {floor} is a maze of old stone. I can hear the heavy breathing of {cause} just beyond the door. This may be my final entry.",
      "I have run out of water. On Floor {floor}, there is only death. If {cause} doesn't get me, the hunger will."
    ];
    const template = templates[Math.floor(Math.random() * templates.length)];
    return template.replace("{floor}", floor).replace("{cause}", cause);
  }

  getRandomRecord(filterFn) {
    const records = this.getLegacyRecords();
    if (!records.length) return null;
    if (filterFn) {
      const filtered = records.filter(filterFn);
      if (filtered.length) {
        return filtered[Math.floor(Math.random() * filtered.length)];
      }
    }
    return records[Math.floor(Math.random() * records.length)];
  }

  readJournal(engine, idx) {
    const player = engine.player;
    if (!player) return;
    const item = player.inventory[idx];
    if (!item || item.kind !== "journal") return;

    engine.divider();
    engine.log(`You read ${item.name}:`, "sys");
    engine.log(`"${item.journalEntry}"`, "good");
    engine.emitStateChange();
  }

  makeLegacyItem(baseItem, heroName) {
    if (!baseItem) return null;
    const newItem = JSON.parse(JSON.stringify(baseItem));

    // Determine the first name for the possessive form
    let cleanName = heroName;
    const titles = ["Sir ", "Dame ", "Lady ", "Lord ", "Brother ", "Sister ", "Seeker ", "Wanderer "];
    for (const title of titles) {
      if (cleanName.startsWith(title)) {
        cleanName = cleanName.substring(title.length);
        break;
      }
    }

    const parts = cleanName.split(" ");
    const firstName = parts[0];
    const possessive = firstName.endsWith("s") ? `${firstName}'` : `${firstName}'s`;

    newItem.name = `${possessive} ${newItem.name}`;
    return newItem;
  }
}

export const legacySystem = new LegacySystem();
