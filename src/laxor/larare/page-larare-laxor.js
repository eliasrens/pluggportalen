// ============================================================================
// Läxor B (#938, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §6): lärarsidan "Läxor"
// ----------------------------------------------------------------------------
//   #/larare/laxor[?klass=]              listan för en klass, vecka för vecka (laxl-lista.js)
//   #/larare/laxor?vy=ny[&klass=]        ny läxa (laxl-form.js)
//   #/larare/laxor?vy=ny&mall=laslaxa    ny läxa från mallen "Läsläxa"
//   #/larare/laxor?vy=ny&id=<laxaId>     redigera
//   #/larare/laxor?vy=ny&kopia=<laxaId>  kopiera till annan klass → osparat utkast
//   #/larare/laxor/visa?id=<laxaId>      projektorvyn (laxl-visa.js, route i app.js)
// Registreras i TEACHER_TABS (teacher-shared.js, gruppen Undervisning) med lazyPage –
// allt i src/laxor/ laddas DYNAMISKT, bootgrafen ändras inte (#271).
// Utseendet (#996): larare-ui och larare-undervisning/. Formulärets egna delar och
// projektorvyn: src/styles/59-laxor-larare.css (prefix .lxl-).
// ============================================================================

import { isTeacher, renderGate, teacherNav } from "../../teacher-shared.js";
import { getParams } from "../../ui.js";
import { h } from "../../larare-ui/index.js";
import { oppnaYta } from "../../larare-undervisning/vy.js";

export const HASH = "#/larare/laxor";

export async function pageLarareLaxor(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  const form = p.vy === "ny" || p.id || p.kopia;
  const nav = teacherNav(ctx, "laxor");
  const host = h("div", { class: "uv-plats" });
  const rot = await oppnaYta(ctx, { cls: "lxl-sida", laddar: form ? "Laddar läxan…" : "Laddar läxorna…", stilar: ["former.css", "laxor.css"] });
  if (!rot.isConnected) return; // läraren gick vidare medan stilarna laddades
  rot.replaceChildren(nav, host);

  if (form) {
    const { renderForm } = await import("./laxl-form.js");
    return renderForm(ctx, host, { id: p.id, kopia: p.kopia, mall: p.mall, klass: p.klass });
  }
  const { renderLista } = await import("./laxl-lista.js");
  return renderLista(ctx, host, { klass: p.klass });
}
