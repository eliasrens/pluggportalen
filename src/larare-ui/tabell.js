// ============================================================================
// Pluggporten – lärarsidans byggstenar: tabell (#993)
// ----------------------------------------------------------------------------
// Fast rubrikrad och siffror med samma bredd. Första kolumnen är radens rubrik,
// och är den valbar öppnar den detaljytan (data-lu-valj, som i sida.js).
// ============================================================================

import { h, ikon } from "./grund.js";

/**
 * kolumner: [{ namn, varde(rad), cell?(rad), tal?, sortera?, doljSmal? }]
 *   varde = text eller tal (det som sorteras), cell = ett element i stället för texten,
 *   tal = högerställt, doljSmal = visas inte under 800 px.
 * `namn` läses upp av skärmläsaren. radId(rad) behövs när raderna är valbara.
 */
export function tabell({ namn, kolumner, rader, radId, valbar = false }) {
  const kropp = h("tbody");
  let sort = null; // { k, ned }
  const cls = (k, extra = "") => `lu-cell ${k.tal ? "lu-cell-tal" : ""} ${k.doljSmal ? "lu-dolj-smal" : ""} ${extra}`.replace(/\s+/g, " ").trim();
  const innehall = (k, r) => k.cell?.(r) ?? String(k.varde(r) ?? "–");
  const rubriker = kolumner.map((k) => h("th", { scope: "col", class: cls(k, "lu-kolumn") },
    k.sortera ? h("button", { type: "button", class: "lu-sortera", on: { click: () => sortera(k) } }, k.namn, ikon("chev", 14)) : k.namn));
  const tr = (r) => h("tr", {}, kolumner.map((k, i) => (i
    ? h("td", { class: cls(k) }, innehall(k, r))
    : h("th", { scope: "row", class: cls(k) }, valbar
      ? h("button", { type: "button", class: "lu-cellknapp", "data-lu-valj": radId(r) }, h("span", { class: "lu-radnamn" }, innehall(k, r)))
      : innehall(k, r)))));
  const poster = rader.map((r) => ({ r, el: tr(r) }));
  const jamfor = (a, b) => (typeof a === "number" && typeof b === "number" ? a - b : String(a ?? "").localeCompare(String(b ?? ""), "sv", { numeric: true }));
  /** Klick på samma kolumn igen vänder ordningen. Raderna flyttas, så att den valda är kvar. */
  function sortera(k) {
    sort = { k, ned: sort?.k === k && !sort.ned };
    kolumner.forEach((x, i) => (x === k ? rubriker[i].setAttribute("aria-sort", sort.ned ? "descending" : "ascending") : rubriker[i].removeAttribute("aria-sort")));
    kropp.append(...[...poster].sort((a, b) => jamfor(k.varde(a.r), k.varde(b.r)) * (sort.ned ? -1 : 1)).map((x) => x.el));
  }
  kropp.append(...poster.map((x) => x.el));
  return h("table", { class: "lu-tabell", "aria-label": namn }, h("thead", {}, h("tr", {}, rubriker)), kropp);
}
