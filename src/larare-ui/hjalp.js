// ============================================================================
// Pluggporten – lärarsidans byggstenar: ? som visar en hjälptext (#995, #999)
// ============================================================================

import { wireHashLinks } from "../teacher-shared.js";
import { h, nyttId } from "./grund.js";

/**
 * Ett litet ? som visar och döljer en hjälptext. Svarar { knapp, text }; sidan lägger dem på
 * sina platser. html är sidans egen text, aldrig något någon har skrivit in.
 */
export function hjalp(html, ctx, namn = "Hjälp om sidan") {
  const text = h("p", { class: "lu-svag lu-hjalptext", id: nyttId("hjalp"), role: "note", hidden: true });
  text.innerHTML = html;
  if (ctx) wireHashLinks(ctx, text);
  const knapp = h("button", { type: "button", class: "lu-ikonknapp lu-fraga", "aria-label": namn, title: namn, "aria-expanded": "false", "aria-controls": text.id, on: { click: () => {
    text.hidden = !text.hidden;
    knapp.setAttribute("aria-expanded", String(!text.hidden));
  } } }, "?");
  return { knapp, text };
}
