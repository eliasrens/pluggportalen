// ============================================================================
// Pluggporten – lärarsidans byggstenar: ihopfällbar del (#993)
// ----------------------------------------------------------------------------
// Varje del öppnas och stängs för sig: att öppna en stänger aldrig en annan
// (Elias val 2026-12-30). Därför känner delarna inte till varandra.
// ============================================================================

import { h, ikon, nyttId } from "./grund.js";

/** `info` är en kort text till höger ("3 av 5 på"). niva = rubriknivån (2–4). */
export function fallbar({ rubrik, info, innehall, oppen = false, niva = 3, onVaxla }) {
  const id = nyttId("del"), knappId = nyttId("delknapp");
  const yta = h("div", { id, class: "lu-fallinnehall", role: "region", "aria-labelledby": knappId, hidden: !oppen }, innehall);
  const knapp = h("button", { type: "button", id: knappId, class: "lu-fallknapp", "aria-expanded": String(!!oppen), "aria-controls": id, on: { click: () => {
    yta.hidden = !yta.hidden;
    knapp.setAttribute("aria-expanded", String(!yta.hidden));
    onVaxla?.(!yta.hidden);
  } } }, h("span", { class: "lu-falltext" }, h("span", { class: "lu-fallnamn" }, rubrik), info && [" ", h("span", { class: "lu-svag" }, info)]), ikon("chev"));
  return h("div", { class: "lu-fallbar" }, h(`h${niva}`, { class: "lu-fallrubrik" }, knapp), yta);
}
