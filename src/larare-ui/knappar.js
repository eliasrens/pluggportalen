// ============================================================================
// Pluggporten – lärarsidans byggstenar: knapp och reglage (#993)
// ============================================================================

import { errText } from "../teacher-shared.js";
import { h, ikon } from "./grund.js";
import { sparat } from "./spara.js";

/**
 * Knapp med text. typ: "huvud" (ifylld, högst en per vy), "vanlig", "tyst",
 * "lank" eller "tabort" (röd, används bara för att ta bort).
 * `namn` är skärmläsarnamnet när texten inte räcker ("Öppna Alva Berg").
 */
export function knapp({ text, ikon: ik, typ = "vanlig", namn, onClick, cls = "" }) {
  return h("button", { type: "button", class: `lu-knapp lu-knapp-${typ} ${cls}`.trim(), "aria-label": namn, on: onClick && { click: onClick } },
    ik && ikon(ik, 16), h("span", { class: "lu-knapp-text" }, text));
}

/** Knappar bredvid varandra, med samma avstånd överallt. */
export const knapprad = (...knappar) => h("div", { class: "lu-knappar" }, ...knappar);

/**
 * Reglage för av och på. Det slår om direkt och anropar spara(ny). Går det bra
 * syns "Sparat ✓"; går det fel hoppar reglaget tillbaka och felet förklaras.
 * Svarar delarna { knapp, sparat, fel }, som rad() och reglagerad() placerar.
 */
export function reglage({ namn, pa = false, spara }) {
  const kvitto = sparat(), fel = h("p", { class: "lu-fel", role: "alert" });
  let upptagen = false;
  const satt = (v) => { pa = v; el.setAttribute("aria-checked", String(v)); };
  const el = h("button", { type: "button", class: "lu-reglage", role: "switch", "aria-label": namn, on: { click: async () => {
    if (upptagen) return; // sparningen före är inte klar
    upptagen = true;
    el.setAttribute("aria-disabled", "true");
    fel.textContent = "";
    kvitto.rensa();
    satt(!pa);
    try {
      await spara?.(pa);
      kvitto.visa();
    } catch (err) {
      satt(!pa);
      fel.textContent = `Det gick inte att spara. ${errText(err)}`;
    }
    upptagen = false;
    el.removeAttribute("aria-disabled");
  } } }, h("span", { class: "lu-reglage-knopp" }));
  satt(!!pa);
  return { knapp: el, sparat: kvitto.el, fel, satt };
}

/** En inställning på egen rad: namn, en kort förklaring och reglaget till höger. */
export function reglagerad({ namn, hjalp, pa, spara }) {
  const r = reglage({ namn, pa, spara });
  return h("div", { class: "lu-reglagerad" },
    h("span", { class: "lu-vaxer" }, namn, hjalp && h("span", { class: "lu-hjalp" }, hjalp)), r.sparat, r.knapp, r.fel);
}
