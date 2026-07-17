/**
 * Manages the scrolling message log DOM. Reactive to event bus logging events.
 */

import { eventBus } from "../core/EventBus.js";

export class LogView {
  constructor() {
    this.logEl = document.getElementById("log");
    this.setupListeners();
  }

  setupListeners() {
    eventBus.on("log:added", (entry) => this.appendLog(entry));
    eventBus.on("log:cleared", () => this.clear());
    eventBus.on("log:divider", () => this.appendDivider());
  }

  appendLog(entry) {
    if (!this.logEl) return;

    const div = document.createElement("div");
    div.className = "line " + (entry.cls || "hit");

    if (entry.isHTML) {
      div.innerHTML = entry.html;
    } else {
      div.innerHTML = entry.text; // Original was innerHTML to allow embedded bold tags
    }

    this.logEl.appendChild(div);
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  appendDivider() {
    if (!this.logEl) return;
    const hr = document.createElement("hr");
    hr.className = "divider";
    this.logEl.appendChild(hr);
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  clear() {
    if (this.logEl) {
      this.logEl.innerHTML = "";
    }
  }
}
