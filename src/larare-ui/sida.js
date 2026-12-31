// ============================================================================
// Pluggporten – lärarsidans byggstenar: sidhuvud, rad, fakta och tomt läge (#993)
// ============================================================================

import { h, ikon } from "./grund.js";

/** Sidans rubrik med vald klass i liten text och knapparna till höger (högst en ifylld). */
export function sidhuvud({ rubrik, klass, knappar = [] }) {
  return h("header", { class: "lu-huvud" },
    h("h1", { class: "lu-sidrubrik lu-fokusmal", tabindex: "-1" }, rubrik, klass && " ", klass && h("span", { class: "lu-sidklass" }, `klass ${klass}`)),
    knappar.length > 0 && h("div", { class: "lu-knappar" }, knappar));
}

/** Rubrik för ett avsnitt på sidan. `info` står i liten text efter ("6 av 8 på"). */
export const avsnitt = (rubrik, info) => h("h2", { class: "lu-avsnitt" }, rubrik, info && h("span", { class: "lu-svag" }, info));

export const rader = (...li) => h("ul", { class: "lu-rader" }, ...li);

/**
 * En rad som öppnar detaljytan. `id` är radens nyckel, `bild` spelets eller områdets
 * egen ikon, `info` en kort text till höger. `reglage` kommer från reglage(), och
 * `efter` är andra knappar utanför radens egen knapp, till exempel menyn ⋯.
 */
export function rad({ id, namn, bild, under, info, reglage: r, efter }) {
  return h("li", { class: "lu-rad" },
    h("button", { type: "button", class: "lu-radknapp", "data-lu-valj": id },
      bild && h("span", { class: "lu-radikon", "aria-hidden": "true" }, bild),
      h("span", { class: "lu-vaxer lu-radtext" }, h("span", { class: "lu-radnamn" }, namn), under && h("span", { class: "lu-svag" }, under)),
      info && h("span", { class: "lu-svag lu-tal" }, info), ikon("chev", 18, "lu-pil")),
    efter, r && [r.sparat, r.knapp, r.fel]);
}

/** Namn och värde på rader: [["Mynt", "120"], …]. Ett värde får vara ett element. */
export const fakta = (par) => h("dl", { class: "lu-fakta" }, par.map(([namn, varde]) =>
  h("div", { class: "lu-faktarad" }, h("dt", { class: "lu-faktanamn" }, namn), h("dd", { class: "lu-faktavarde" }, varde))));

/** När det inte finns något att visa: vad som saknas och nästa steg. */
export function tomtLage({ ikon: ik = "inbox", rubrik, text, knapp }) {
  return h("div", { class: "lu-tomt" }, ikon(ik, 32), h("h2", { class: "lu-tomtrubrik" }, rubrik), text && h("p", { class: "lu-svag" }, text), knapp);
}
