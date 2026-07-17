/**
 * Manages the vitality/focus statistics header bar. Reactive to state changes.
 */

import { eventBus } from "../core/EventBus.js";
import { clamp } from "../utils/math.js";

export class StatBarView {
  constructor() {
    this.statbarEl = document.getElementById("statbar");
    this.setupListeners();
  }

  setupListeners() {
    eventBus.on("state:changed", (engine) => this.render(engine));
  }

  render(engine) {
    if (!this.statbarEl) return;

    const player = engine.player;
    const screen = engine.screen;

    if (!player || screen === "title" || screen === "gameover" || screen === "highscores") {
      this.statbarEl.classList.add("hidden");
      return;
    }

    this.statbarEl.classList.remove("hidden");

    const hpPct = clamp((player.hp / player.maxHp) * 100, 0, 100);
    const spPct = clamp((player.skillCharge / player.skillMax) * 100, 0, 100);

    let tally = "";
    for (let i = 0; i < engine.roomsThisFloor; i++) {
      const done = i < engine.roomIndex;
      const isBossSlot = engine.isBossFloor && i === engine.roomsThisFloor - 1;
      tally += `<div class="tally-mark ${done ? "done" : ""} ${isBossSlot ? "boss" : ""}"></div>`;
    }

    this.statbarEl.innerHTML = `
      <div class="stat-block" style="min-width:130px;">
        <span class="stat-label">Vitality</span>
        <div class="bar-track"><div class="bar-fill hp" style="width:${hpPct}%"></div></div>
        <span class="bar-text">${player.hp} / ${player.maxHp} HP</span>
      </div>
      <div class="stat-block" style="min-width:110px;">
        <span class="stat-label">Focus</span>
        <div class="bar-track"><div class="bar-fill sp" style="width:${spPct}%"></div></div>
        <span class="bar-text">${player.skillCharge} / ${player.skillMax} SP</span>
      </div>
      <div class="stat-block">
        <span class="stat-label">Floor</span>
        <span class="stat-value">${player.floor}</span>
      </div>
      <div class="stat-block">
        <span class="stat-label">Level</span>
        <span class="stat-value">${player.level}</span>
      </div>
      <div class="stat-block">
        <span class="stat-label">Gold</span>
        <span class="stat-value">${player.gold}</span>
      </div>
      <div class="stat-block" style="min-width:100%;">
        <span class="stat-label">Rooms Cleared</span>
        <div class="room-tally">${tally}</div>
      </div>
    `;
  }
}
