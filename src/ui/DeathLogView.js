import { legacySystem } from "../systems/LegacySystem.js";
import { esc } from "../utils/math.js";

export class DeathLogView {
  render(engine) {
    engine.clearLog();
    engine.logHTML(`<h1 class="game-title" style="font-size:26px;">DEATH LOG</h1>`);

    const records = legacySystem.getLegacyRecords();
    if (!records.length) {
      engine.logHTML(`<div class="lede">No records yet. Every hero's journey has been forgotten... until now.</div>`);
    } else {
      const rows = records
        .map(
          (r) => `
        <tr>
          <td><b style="color:var(--torch)">${esc(r.name)}</b><br/><small style="color:var(--ink-dim)">${esc(r.className)}</small></td>
          <td>Floor ${r.floorReached}</td>
          <td style="color:var(--blood)">Slain by ${esc(r.causeOfDeath)}</td>
        </tr>`
        )
        .join("");

      engine.logHTML(`
        <table class="hs-table">
          <tr><th>Hero</th><th>Depth</th><th>Fate</th></tr>
          ${rows}
        </table>
      `);
    }
  }
}
