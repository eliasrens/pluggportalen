// ============================================================================
// Pluggporten – lärarsidans byggstenar: osparade ändringar (#993)
// ============================================================================

import { errText } from "../teacher-shared.js";
import { h } from "./grund.js";
import { knapp, sparat } from "./knappar.js";

/**
 * Raden längst ned i formulär och listor med kryss: "Du har ändringar som inte
 * är sparade · Spara · Ångra". andrat(true) visar den och andrat(false) tar bort den.
 * onSpara får vara asynkron; går det fel ligger raden kvar och felet förklaras.
 * farLamna() svarar true när inget är osparat. Annars flyttas fokus till Spara.
 */
export function osparat({ onSpara, onAngra }) {
  const kvitto = sparat(), fel = h("p", { class: "lu-fel", role: "alert" });
  kvitto.el.setAttribute("tabindex", "-1");
  const klar = (text, ik) => { andrat(false); kvitto.visa(text, ik); kvitto.el.focus(); };
  const spara = knapp({ text: "Spara", typ: "huvud", onClick: async () => {
    spara.disabled = angra.disabled = true;
    fel.textContent = "";
    try {
      await onSpara();
      klar("Sparat", "check");
    } catch (err) {
      fel.textContent = `Det gick inte att spara. ${errText(err)}`;
    }
    spara.disabled = angra.disabled = false;
    if (!rad.hidden) spara.focus();
  } });
  const angra = knapp({ text: "Ångra", typ: "tyst", onClick: () => { onAngra(); klar("Ångrat", ""); } });
  const text = h("span", { class: "lu-osparat-text", role: "status" });
  const rad = h("div", { class: "lu-osparat", hidden: true }, text, spara, angra, fel);
  function andrat(ja) {
    if (rad.hidden === !ja) return;
    rad.hidden = !ja;
    fel.textContent = "";
    if (ja) kvitto.rensa();
    text.textContent = ja ? "Du har ändringar som inte är sparade" : "";
  }
  const farLamna = () => { if (!rad.hidden) spara.focus(); return rad.hidden; };
  return { el: h("div", { class: "lu-spararad" }, rad, kvitto.el), andrat, farLamna };
}
