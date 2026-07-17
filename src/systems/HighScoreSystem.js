/**
 * Handles saving and loading player scores from LocalStorage.
 */

import { HS_KEY } from "../data/constants.js";

export class HighScoreSystem {
  loadHighScores() {
    try {
      const raw = localStorage.getItem(HS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  saveHighScore(entry) {
    const arr = this.loadHighScores();
    arr.push(entry);
    // Sort descending by: floor depth, then gold count, then hero level
    arr.sort((a, b) => b.floor - a.floor || b.gold - a.gold || b.level - a.level);
    localStorage.setItem(HS_KEY, JSON.stringify(arr.slice(0, 10)));
  }
}

export const highScoreSystem = new HighScoreSystem();
