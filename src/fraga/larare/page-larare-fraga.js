// ============================================================================
// Fråga klassen (#931, spec §5.1–§5.3): lärarfliken "Fråga klassen" (gruppen Live)
// ----------------------------------------------------------------------------
//   #/larare/fraga                       listan: frågestunderna per klass (fkl-lista.js)
//   #/larare/fraga?vy=ny[&mall=<key>]    ny frågestund, ev. med en mall ifylld (fkl-formular.js)
//   #/larare/fraga?vy=ny&id=<fsId>       redigera en förberedd frågestund
//   #/larare/fraga/resultat?id=          resultatvyn (D) – routen i app.js; ett besked tills D finns
//   #/larare/fraga/projektor?id=         projektorvyn (E) – routen i app.js; ett besked tills E finns
// Registreras i TEACHER_TABS (teacher-shared.js) med lazyPage – allt i
// src/fraga/ laddas DYNAMISKT, bootgrafen ändras inte (#271). CSS: .fkl- i
// src/styles/56-larare-fraga.css.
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

/**
 * Resultat- och projektorvyn (§5.4/§5.5) byggs i D och E – de ersätter de
 * här två med sina egna sidor. Tills dess: ett vänligt besked i fliken.
 */
function snartHar(ctx, vad) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const sida = el(`<div class="teacher-page teacher-dark fkl-sida">
    <div class="panel fkl-besked"><p>${vad} är på väg. Så länge ser du hur många som svarat i listan.</p>
      <p><button type="button" class="btn ghost small" data-act="tillbaka">← Tillbaka till listan</button></p></div>
  </div>`);
  sida.prepend(teacherNav(ctx, "fraga"), teacherHead(ctx, "fraga"));
  sida.querySelector('[data-act="tillbaka"]').addEventListener("click", () => ctx.go("#/larare/fraga"));
  ctx.app.replaceChildren(sida);
}
export const pageFragaResultat = (ctx) => snartHar(ctx, "Resultatvyn");
export const pageFragaProjektor = (ctx) => snartHar(ctx, "Projektorvyn");
