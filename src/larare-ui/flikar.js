// ============================================================================
// Pluggporten – lärarsidans byggstenar: flikar (#993)
// ----------------------------------------------------------------------------
// Högst ett lager per sida, aldrig flikar i flikar. Vänster- och högerpil byter
// flik, och Tab går vidare in i innehållet.
// ============================================================================

import { h, nyttId, pilfokus } from "./grund.js";

/**
 * val: [{ id, text }]. rita(id) svarar med flikens innehåll. farByta() kan svara
 * false för att stanna kvar, till exempel osparat().farLamna. vald och byt() får också vara ett id
 * som inte är en flik, till exempel ett val i en rullgardin bredvid: då är ingen flik vald.
 */
export function flikar({ namn, val, vald = val[0].id, rita, farByta, onByt }) {
  const panelId = nyttId("panel");
  const panel = h("div", { id: panelId, class: "lu-panel", role: "tabpanel" });
  const knappar = val.map((v) => h("button", { type: "button", role: "tab", id: nyttId("flik"), class: "lu-flik", "aria-controls": panelId, on: { click: () => byt(v.id) } }, v.text));
  const rad = h("div", { class: "lu-flikar", role: "tablist", "aria-label": namn, on: { keydown: (e) => {
    const till = pilfokus(e, knappar, { fram: "ArrowRight", bak: "ArrowLeft" });
    if (till) byt(val[knappar.indexOf(till)].id);
  } } }, knappar);
  function visa(id) {
    vald = id;
    const iRaden = val.some((v) => v.id === id);
    if (!iRaden) panel.removeAttribute("aria-labelledby");
    val.forEach((v, i) => {
      knappar[i].setAttribute("aria-selected", String(v.id === id));
      knappar[i].setAttribute("tabindex", v.id === id || (!iRaden && i === 0) ? "0" : "-1");
      if (v.id === id) panel.setAttribute("aria-labelledby", knappar[i].getAttribute("id"));
    });
    panel.replaceChildren(...[rita(id)].flat());
  }
  function byt(id) {
    if (id === vald || farByta?.() === false) return;
    visa(id);
    onByt?.(id);
  }
  visa(vald);
  return { el: h("div", {}, rad, panel), byt, panel };
}
