// ============================================================================
// Läxor B (#938, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §6): lärarfliken "Läxor"
// ----------------------------------------------------------------------------
//   #/larare/laxor[?klass=]              listan för en klass, vecka för vecka (laxl-lista.js)
//   #/larare/laxor?vy=ny[&klass=]        ny läxa (laxl-form.js)
//   #/larare/laxor?vy=ny&mall=laslaxa    ny läxa från mallen "Läsläxa"
//   #/larare/laxor?vy=ny&id=<laxaId>     redigera
//   #/larare/laxor?vy=ny&kopia=<laxaId>  kopiera till annan klass → osparat utkast
//   #/larare/laxor/visa?id=<laxaId>      projektorvyn (laxl-visa.js, route i app.js)
// Registreras i TEACHER_TABS (teacher-shared.js, gruppen "Läxor") med lazyPage –
// allt i src/laxor/ laddas DYNAMISKT, bootgrafen ändras inte (#271).
// Stilarna: src/styles/57-laxor-larare.css (prefix .lxl-).
// ============================================================================

import { el, isTeacher, renderGate, teacherHead, teacherNav } from "../../teacher-shared.js";
import { getParams } from "../../ui.js";

export const HASH = "#/larare/laxor";

export async function pageLarareLaxor(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  const sida = el(`<div class="teacher-page teacher-dark lxl-sida"></div>`);
  sida.appendChild(teacherNav(ctx, "laxor"));
  sida.appendChild(teacherHead(ctx, "laxor"));
  const host = el(`<div class="lxl-host"></div>`);
  sida.appendChild(host);
  ctx.app.replaceChildren(sida);

  if (p.vy === "ny" || p.id || p.kopia) {
    const { renderForm } = await import("./laxl-form.js");
    return renderForm(ctx, host, { id: p.id, kopia: p.kopia, mall: p.mall, klass: p.klass });
  }
  const { renderLista } = await import("./laxl-lista.js");
  return renderLista(ctx, host, { klass: p.klass });
}
