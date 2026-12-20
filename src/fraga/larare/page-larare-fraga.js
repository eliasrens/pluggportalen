// ============================================================================
// Fråga klassen (#931, spec §5.1–§5.3): lärarfliken "Fråga klassen" (gruppen Live)
// ----------------------------------------------------------------------------
//   #/larare/fraga                       listan: frågestunderna per klass (fkl-lista.js)
//   #/larare/fraga?vy=ny[&mall=<key>]    ny frågestund, ev. med en mall ifylld (fkl-formular.js)
//   #/larare/fraga?vy=ny&id=<fsId>       redigera en förberedd frågestund
//   #/larare/fraga/resultat?id=          resultatvyn (#933, §5.4) – live, Exportera CSV (fkl-resultat.js)
//   #/larare/fraga/projektor?id=         projektorvyn (#934, §5.5) – helskärm, live (fkp-projektor.js)
// Registreras i TEACHER_TABS (teacher-shared.js) med lazyPage – allt i
// src/fraga/ laddas DYNAMISKT, bootgrafen ändras inte (#271). CSS: .fkl- i
// src/styles/56-larare-fraga.css
// (projektorn .fkp-).
// ============================================================================

import { el, isTeacher, renderGate, teacherHead, teacherNav } from "../../teacher-shared.js";
import { getClasses } from "../../data-classes.js";
import { filterClasses, myRole } from "../../teacher-role.js";
import { getParams } from "../../ui.js";

let nastaMeddelande = "";

/** Ett meddelande (HTML) som listan visar överst nästa gång den ritas ("Frågestunden är öppen."). */
export function meddelaLista(html) {
  nastaMeddelande = html;
}

/** Lärarens klasser (årskurslärare: sina, admin: alla; getClasses ordning) + rollen. */
export async function minaKlasser() {
  const [role, klasser] = await Promise.all([myRole(), getClasses()]);
  return { role, klasser: filterClasses(klasser, role) };
}

/** Route-handler (TEACHER_TABS "fraga"). */
export async function pageLarareFraga(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  const sida = el(`<div class="teacher-page teacher-dark fkl-sida"></div>`);
  sida.append(teacherNav(ctx, "fraga"), teacherHead(ctx, "fraga"));
  const host = el(`<div class="fkl-host"><div class="spinner">Laddar…</div></div>`);
  sida.append(host);
  ctx.app.replaceChildren(sida);

  if (p.vy === "ny") {
    const { renderFormular } = await import("./fkl-formular.js");
    return renderFormular(ctx, host, { id: p.id, mall: p.mall });
  }
  const meddelande = nastaMeddelande;
  nastaMeddelande = "";
  const { renderLista } = await import("./fkl-lista.js");
  return renderLista(ctx, host, { meddelande });
}

/** Route-handler: resultatvyn (§5.4) – i fliken, live (fkl-resultat.js). */
export async function pageFragaResultat(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  const route = window.location.hash;
  const sida = el(`<div class="teacher-page teacher-dark fkl-sida"></div>`);
  sida.append(teacherNav(ctx, "fraga"), teacherHead(ctx, "fraga"));
  const host = el(`<div class="fkl-host"><div class="spinner">Laddar…</div></div>`);
  sida.append(host);
  ctx.app.replaceChildren(sida);
  const { renderResultat } = await import("./fkl-resultat.js");
  return renderResultat(ctx, host, { id: p.id, route });
}

/**
 * Route-handler: projektorvyn (§5.5, #934) – helskärmsytan över hela sidan
 * (ingen lärarmeny), live (fkp-projektor.js).
 */
export async function pageFragaProjektor(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  const route = window.location.hash;
  const host = el(`<div class="fkp"><div class="fkp-besked"><p>Laddar…</p></div></div>`);
  ctx.app.replaceChildren(host);
  const { renderProjektor } = await import("./fkp-projektor.js");
  return renderProjektor(ctx, host, { id: p.id, route });
}
