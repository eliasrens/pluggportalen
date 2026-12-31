// ============================================================================
// Pluggporten – lärarsidans byggstenar: knapp, "Sparat ✓" och reglage (#993)
// ============================================================================

import { errText } from "../teacher-shared.js";
import { h, ikon } from "./grund.js";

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

const SYNS_MS = 2400;

/** Kvittot "Sparat ✓" vid en rad. visa() tänder det en stund, och skärmläsaren läser upp det. */
export function sparat() {
  const el = h("span", { class: "lu-sparat", role: "status" });
  let tid = 0;
  const rensa = () => { clearTimeout(tid); el.replaceChildren(); };
  const visa = (text = "Sparat", ik = "check") => {
    rensa();
    el.append(...[text, ik && ikon(ik, 14)].filter(Boolean));
    tid = setTimeout(rensa, SYNS_MS);
  };
  return { el, visa, rensa };
}

/**
 * Reglage för av och på. Det slår om direkt och anropar spara(ny). Går det bra
 * syns "Sparat ✓"; går det fel hoppar reglaget tillbaka till det som är sparat och felet förklaras.
 * Svarar delarna { knapp, sparat, fel }, som rad() och reglagerad() placerar, och satt(v): det här är
 * sparat nu (ändrat någon annanstans). Medan en egen ändring sparas står den kvar.
 */
export function reglage({ namn, pa = false, spara }) {
  const kvitto = sparat(), fel = h("p", { class: "lu-fel", role: "alert" });
  let upptagen = false, sparatNu = !!pa;
  const visa = (v) => { pa = v; el.setAttribute("aria-checked", String(v)); };
  const el = h("button", { type: "button", class: "lu-reglage", role: "switch", "aria-label": namn, on: { click: async () => {
    if (upptagen) return; // sparningen före är inte klar
    upptagen = true;
    el.setAttribute("aria-disabled", "true");
    fel.textContent = "";
    kvitto.rensa();
    const ny = !pa;
    visa(ny);
    try {
      await spara?.(ny);
      sparatNu = ny;
      kvitto.visa();
    } catch (err) {
      visa(sparatNu);
      fel.textContent = `Det gick inte att spara. ${errText(err)}`;
    }
    upptagen = false;
    el.removeAttribute("aria-disabled");
  } } }, h("span", { class: "lu-reglage-knopp" }));
  visa(sparatNu);
  const satt = (v) => { sparatNu = v; if (!upptagen) visa(v); };
  return { knapp: el, sparat: kvitto.el, fel, satt };
}

/** En inställning på egen rad: namn, en kort förklaring och reglaget till höger. Raden har reglagets satt(). */
export function reglagerad({ namn, hjalp, pa, spara }) {
  const r = reglage({ namn, pa, spara });
  const el = h("div", { class: "lu-reglagerad" },
    h("span", { class: "lu-vaxer" }, namn, hjalp && h("span", { class: "lu-hjalp" }, hjalp)), r.sparat, r.knapp, r.fel);
  return Object.assign(el, { satt: r.satt });
}
