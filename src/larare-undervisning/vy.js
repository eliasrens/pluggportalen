// ============================================================================
// Pluggporten – ytan runt Hem och sidorna under Undervisning (#996)
// ----------------------------------------------------------------------------
// Sidorna använder byggstenarna i src/larare-ui/. Här ligger det som är lika för
// dem alla: ytan i rätt läge (mörkt eller ljust), stilarna, laddningstexten och
// felet. Laddas med import() från sidorna, aldrig i bootgrafen (#271).
// ============================================================================

import { h, laddaLarareUi, lasTema } from "../larare-ui/index.js";

const laddade = new Map();
/** Hämta en stilfil ur den här mappen en gång. Väntar högst en kort stund: går det fel visas sidan ändå. */
export function laddaStil(fil) {
  if (!laddade.has(fil)) {
    laddade.set(fil, new Promise((klar) => {
      document.head.append(h("link", { rel: "stylesheet", href: new URL(`./${fil}`, import.meta.url).href, on: { load: klar, error: klar } }));
      setTimeout(klar, 1500);
    }));
  }
  return laddade.get(fil);
}

/** Sidans rot: allt ligger i .larare-ui i det valda läget. */
export const larareRot = (cls = "", ...barn) =>
  h("div", { class: `teacher-page larare-ui uv-sida ${cls}`.trim(), "data-tema": lasTema() === "ljus" && "ljus" }, ...barn);

/**
 * Visa en tom yta med laddningstexten direkt, och svara när stilarna finns.
 * `stilar` är sidans egna filer i den här mappen.
 */
export async function oppnaYta(ctx, { cls, laddar = "Laddar…", stilar = [] } = {}) {
  const rot = larareRot(cls, enkelYta(h("p", { class: "lu-svag", role: "status" }, laddar)));
  ctx.app.replaceChildren(rot);
  await Promise.all([laddaLarareUi(), ...["vy.css", ...stilar].map(laddaStil)]);
  return rot;
}

/** En sida utan detaljyta: samma luft och bredd som listorna har. */
export const enkelYta = (...barn) => h("div", { class: "lu-yta" }, h("div", { class: "lu-lista" }, ...barn));

/** Felet när sidan inte kan läsas in. */
export const felText = (text) => h("p", { class: "lu-fel", role: "alert" }, text);

/** Kvittot överst på sidan efter att något har sparats eller tagits bort. visa(text, varningar?) */
export function besked() {
  const el = h("div", { class: "uv-besked", role: "status" });
  return { el, visa: (text, varningar = []) => el.replaceChildren(...[text, varningar.length > 0 && h("ul", {}, varningar.map((v) => h("li", {}, v)))].filter(Boolean)) };
}
