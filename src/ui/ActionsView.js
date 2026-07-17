/**
 * Renders action buttons dynamically. Registers callbacks for interactions.
 */

import { esc } from "../utils/math.js";

export class ActionsView {
  constructor() {
    this.actionsEl = document.getElementById("actions");
  }

  /**
   * Renders a list of action buttons.
   * @param {Array<{ label: string, sub?: string, primary?: boolean, disabled?: boolean, onClick: Function }>} list
   * @param {number} cols - Number of grid columns (default is 2, single-column uses 1)
   */
  renderActions(list, cols) {
    if (!this.actionsEl) return;

    this.actionsEl.innerHTML = "";
    this.actionsEl.classList.toggle("single", cols === 1);

    list.forEach((a) => {
      const btn = document.createElement("button");
      btn.className = "action-btn" + (a.primary ? " primary" : "");
      btn.disabled = !!a.disabled;
      btn.innerHTML = `<span class="arrow">&gt;</span>${esc(a.label)}${
        a.sub ? `<small>${esc(a.sub)}</small>` : ""
      }`;
      btn.addEventListener("click", a.onClick);
      this.actionsEl.appendChild(btn);
    });
  }
}
