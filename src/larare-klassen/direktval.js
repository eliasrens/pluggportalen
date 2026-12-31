// ============================================================================
// Pluggporten – sidorna under Klassen: ett val som sparas direkt (#995)
// ----------------------------------------------------------------------------
// För rullgardiner och radioknappar: valet sparas när man har valt, utan Spara-knapp,
// och hoppar tillbaka om det inte går. Med musen sparas det genast. Med tangentbordet
// byter varje piltryck värde, så där väntar sparningen tills man stannat eller lämnat
// fältet: ett val blir en skrivning. (Reglage för av och på: reglage() i larare-ui.)
// ============================================================================

import { h, sparat } from "../larare-ui/index.js";
import { errText } from "../teacher-shared.js";

const VANTA_MS = 700;

/**
 * falt: rullgardinen eller elementet runt radioknapparna. las() ger värdet som visas, satt(v)
 * visar ett värde och spara(v) sparar det. text(v, svar) är kvittot (standard "Sparat").
 * Svarar { kvitto, fel, spola(), satt(v) }. spola() sparar ett val som väntar, när ytan stängs.
 * satt(v): det här är sparat nu. Ett val som läraren just gör står kvar.
 */
export function direktval(falt, { las, satt, spara, text }) {
  const kvitto = sparat(), fel = h("p", { class: "lu-fel", role: "alert" });
  let gallande = las(), tangent = false, tid = 0, pagar = false;
  const vantar = () => tid !== 0;
  function spola() {
    clearTimeout(tid);
    tid = 0;
    return kor();
  }
  async function kor() {
    if (pagar) return;
    pagar = true;
    // Valdes något nytt medan det förra sparades tas det sedan.
    while (las() !== gallande && !vantar()) {
      const v = las();
      fel.textContent = "";
      kvitto.rensa();
      try {
        const svar = await spara(v);
        gallande = v;
        kvitto.visa(text?.(v, svar) || "Sparat");
      } catch (err) {
        satt(gallande);
        fel.textContent = `Det gick inte att spara. ${errText(err)}`;
      }
    }
    pagar = false;
  }
  falt.addEventListener("pointerdown", () => (tangent = false));
  falt.addEventListener("keydown", () => (tangent = true));
  falt.addEventListener("change", () => {
    clearTimeout(tid);
    tid = 0;
    if (tangent) tid = setTimeout(spola, VANTA_MS);
    else kor();
  });
  falt.addEventListener("focusout", (e) => { if (vantar() && !falt.contains(e.relatedTarget)) spola(); });
  return { kvitto: kvitto.el, fel, spola: () => { if (vantar()) spola(); }, satt: (v) => { const orord = las() === gallande; gallande = v; if (orord) satt(v); } };
}
