// ============================================================================
// Läxor E (#943, §4.2 steg 1): "Lär dig" – vändkort. Ordet på ena sidan, tryck
// för att vända; "Kan" tar bort kortet, "Inte än" lägger det några kort längre
// bak (lekInteAn). Klart när eleven kan alla. Steg-gränssnittet: lxe-glosor-delat.js.
// ============================================================================

import { escHtml } from "../../ui.js";
import { lekInteAn, lekKan, lekKort, nyLek } from "./lxe-glosor-logik.js";
import { STANG_KNAPP, klartRuta, langAttr, langFran, langTill, stapel, talKnapp } from "./lxe-glosor-delat.js";

export function larDig({ yta, g, ritaTal }) {
  let lek = nyLek(g.kort);
  let vand = false;

  function rita() {
    const id = lekKort(lek);
    if (id === null) {
      yta.innerHTML = klartRuta({
        emoji: "🎉",
        rubrik: `Du kan alla ${lek.total} orden!`,
        knappar: `<button type="button" class="lxe-knapp lxe-knapp-stor" data-act="nasta-steg" data-till="para">Para ihop →</button>
          <button type="button" class="lxe-knapp lxe-knapp-stor lxe-knapp-ljus" data-act="lar-igen">Öva igen</button>`,
      });
      yta.querySelector('[data-act="nasta-steg"]').focus();
      return;
    }
    const k = g.kort[id];
    const fran = langFran(g);
    const till = langTill(g);
    vand = false;
    yta.innerHTML = `
      <div class="lxe-glos-lar">
        <p class="lxe-glos-status"><b>${lek.kan}</b> av ${lek.total} kan du · ${lek.ko.length} kvar</p>
        ${stapel(lek.kan / Math.max(1, lek.total))}
        <button type="button" class="lxe-glos-kort" data-act="vand-kort" aria-label="Vänd kortet">
          <span class="lxe-glos-kort-inre">
            <span class="lxe-glos-sida lxe-glos-fram"><small>${escHtml(g.fran)}</small><b ${langAttr(fran)}>${escHtml(k.fram)}</b><em>Tryck för att vända</em></span>
            <span class="lxe-glos-sida lxe-glos-bak"><small>${escHtml(g.till)}</small><b ${langAttr(till)}>${escHtml(k.bak)}</b></span>
          </span>
        </button>
        <div class="lxe-glos-tal-rad">
          ${talKnapp(k.fram, fran, "lxe-glos-tal-fram")}
          ${talKnapp(k.bak, till, "lxe-glos-tal-bak")}
        </div>
        <div class="lxe-glos-knappar">
          <button type="button" class="lxe-knapp lxe-knapp-stor lxe-glos-inte" data-act="inte">↻ Inte än</button>
          <button type="button" class="lxe-knapp lxe-knapp-stor lxe-glos-kan" data-act="kan">✓ Kan</button>
        </div>
        ${STANG_KNAPP}
      </div>`;
    ritaTal();
    visaSida();
  }

  // Kortets sida och 🔊 för den sida som syns.
  function visaSida() {
    yta.querySelector(".lxe-glos-kort")?.classList.toggle("vand", vand);
    yta.querySelector(".lxe-glos-tal-fram")?.classList.toggle("lxe-glos-gomd", vand);
    yta.querySelector(".lxe-glos-tal-bak")?.classList.toggle("lxe-glos-gomd", !vand);
  }

  function klick(e) {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "vand-kort") {
      vand = !vand;
      visaSida();
    } else if (act === "kan" || act === "inte") {
      (act === "kan" ? lekKan : lekInteAn)(lek);
      rita();
      yta.querySelector(".lxe-glos-kort")?.focus();
    } else if (act === "lar-igen") {
      lek = nyLek(g.kort);
      rita();
      yta.querySelector(".lxe-glos-kort")?.focus();
    }
  }

  yta.addEventListener("click", klick);
  rita();
  yta.querySelector(".lxe-glos-kort")?.focus({ preventScroll: true });
  return () => yta.removeEventListener("click", klick);
}
