/**
 * Manages the Satchel & Steel inventory modal window.
 */

import { esc } from "../utils/math.js";
import { inventorySystem } from "../systems/InventorySystem.js";
import { legacySystem } from "../systems/LegacySystem.js";

export class InventoryView {
  constructor(engine) {
    this.engine = engine;
    this.invOverlay = document.getElementById("invOverlay");
    this.invBody = document.getElementById("invBody");
    this.invClose = document.getElementById("invClose");

    this.setupListeners();
  }

  setupListeners() {
    if (this.invClose) {
      this.invClose.addEventListener("click", () => this.close());
    }
  }

  open() {
    if (!this.invOverlay) return;
    this.render();
    this.invOverlay.classList.add("open");
  }

  close() {
    if (!this.invOverlay) return;
    this.invOverlay.classList.remove("open");
  }

  render() {
    const player = this.engine.player;
    if (!player || !this.invBody) return;

    const w = player.equipment.weapon;
    const a = player.equipment.armor;

    let html = `
      <div class="equip-row">
        <div class="equip-slot">
          <div class="slot-label">Weapon</div>
          <div class="slot-name">${esc(w.name)}</div>
          <div style="color:var(--ink-dim);">+${w.atk} ATK</div>
        </div>
        <div class="equip-slot">
          <div class="slot-label">Armor</div>
          <div class="slot-name">${esc(a.name)}</div>
          <div style="color:var(--ink-dim);">+${a.def} DEF</div>
        </div>
      </div>
      <div class="equip-row" style="margin-top:-6px;">
        <div class="equip-slot" style="text-align:center;">
          <div class="slot-label">Total Attack</div>
          <div class="slot-name">${this.engine.getPlayerAtk()}</div>
        </div>
        <div class="equip-slot" style="text-align:center;">
          <div class="slot-label">Total Defense</div>
          <div class="slot-name">${this.engine.getPlayerDef()}</div>
        </div>
      </div>
    `;

    if (!player.inventory.length) {
      html += `<div class="empty-note">Your satchel is empty.</div>`;
    } else {
      html += player.inventory
        .map((item, idx) => {
          let desc = "";
          let actionsHtml = "";
          if (item.kind === "weapon") {
            desc = `+${item.atk} ATK`;
            actionsHtml = `<button data-idx="${idx}" data-act="equip">Equip</button>`;
          } else if (item.kind === "armor") {
            desc = `+${item.def} DEF`;
            actionsHtml = `<button data-idx="${idx}" data-act="equip">Equip</button>`;
          } else if (item.kind === "potion") {
            desc = item.desc || `Heals ${item.heal} HP`;
            actionsHtml = `<button data-idx="${idx}" data-act="use">Drink</button>`;
          } else if (item.kind === "journal") {
            desc = "A leather-bound journal.";
            actionsHtml = `<button data-idx="${idx}" data-act="read">Read</button>`;
          }
          return `
          <div class="item-row">
            <div class="item-info">
              <div class="item-name">${esc(item.name)}</div>
              <div class="item-desc">${esc(desc)}</div>
            </div>
            <div class="item-actions">${actionsHtml}</div>
          </div>
        `;
        })
        .join("");
    }

    this.invBody.innerHTML = html;

    // Attach click listeners to equip, use, and read actions
    this.invBody.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        const act = btn.getAttribute("data-act");

        if (act === "equip") {
          inventorySystem.equipItem(this.engine, idx);
        } else if (act === "use") {
          inventorySystem.usePotion(this.engine, idx);
        } else if (act === "read") {
          legacySystem.readJournal(this.engine, idx);
        }

        this.render();
      });
    });
  }
}
