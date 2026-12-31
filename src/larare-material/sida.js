// ============================================================================
// Pluggporten – Material och Admin: det gemensamma för sidorna (#997, epic #985)
// ----------------------------------------------------------------------------
// Sidorna byggs av larare-ui/ och ytan i larare-undervisning/ (vy.js, rad.js,
// former.css), i samma stil som Hem och Undervisning. Här ligger det som är eget:
//   oppnaSida()  ytan med vakten för osparade ändringar, som städar när man går
//   huvud()      sidhuvudet, med ? för hjälptexten
//   bytbarVy()   städningen när en vy ritas om medan sidan kan lämnas
//   html()       sidans egna meddelanden, som är skrivna som HTML
// Laddas med import() (#271).
// ============================================================================

import { h, sidhuvud } from "../larare-ui/index.js";
import { oppnaYta } from "../larare-undervisning/vy.js";
import { isTeacher, wireHashLinks } from "../teacher-shared.js";
import { vaktaSidan } from "./vakt.js";

/** Kör gor() en gång, när `sidan` inte längre ligger i `app` – vart läraren än gick, och hur. */
export function narBorta(sidan, app, gor) {
  const vakt = new MutationObserver(() => {
    if (sidan.isConnected) return;
    vakt.disconnect();
    gor();
  });
  vakt.observe(app, { childList: true });
}

/** Sidans tomma yta med stilarna inlästa, eller null när läraren hann gå vidare. `stada` körs när sidan lämnas. */
export async function oppnaSida(ctx, { cls, laddar, stilar = [], stada }) {
  const rot = await oppnaYta(ctx, { cls: `ma-sida ${cls}`, laddar, stilar: ["former.css", "../larare-material/material.css", ...stilar.map((s) => `../larare-material/${s}`)] });
  if (!rot.isConnected) return stada?.(), null;
  const slapp = vaktaSidan(rot, isTeacher);
  narBorta(rot, ctx.app, () => {
    slapp();
    stada?.();
  });
  return rot;
}

/**
 * En vy som kan ritas om av sig själv, till exempel efter Spara. stada() städar den som visas. byt(rita) städar den
 * och ritar nästa, som svarar { destroy }. Har sidan lämnats under tiden städas nästa direkt.
 */
export function bytbarVy(stada) {
  let lamnad = false, nasta = null;
  return {
    async byt(rita) {
      stada();
      nasta = await rita();
      if (lamnad) nasta?.destroy?.();
    },
    destroy() {
      lamnad = true;
      stada();
      nasta?.destroy?.();
    },
  };
}

let nr = 0;
/** Sidans rubrik, ? som visar hjälptexten, och knapparna (högst en ifylld). hjalp är sidans egen HTML. */
export function huvud(ctx, { rubrik, hjalp, knappar = [] }) {
  const topp = sidhuvud({ rubrik, knappar });
  if (!hjalp) return topp;
  const text = h("p", { class: "lu-svag ma-hjalptext", id: `ma-hjalp-${++nr}`, role: "note", hidden: true });
  text.innerHTML = hjalp;
  wireHashLinks(ctx, text);
  const knapp = h("button", { type: "button", class: "lu-ikonknapp ma-fraga", "aria-label": `Hjälp om ${rubrik}`, "aria-expanded": "false", "aria-controls": text.id, on: { click: () => {
    text.hidden = !text.hidden;
    knapp.setAttribute("aria-expanded", String(!text.hidden));
  } } }, "?");
  topp.querySelector(".lu-sidrubrik").after(h("span", { class: "lu-vaxer" }, knapp));
  return h("div", {}, topp, text);
}

/** Ett element ur sidans egen HTML. Text som någon har skrivit ska vara escapad. */
export function html(tag, attr, inre) {
  const e = h(tag, attr);
  e.innerHTML = inre;
  return e;
}
