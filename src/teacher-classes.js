// ============================================================================
// Pluggporten – lärarsidan: klasser & elevkonton (teacher-classes.js)
// ----------------------------------------------------------------------------
// #/larare/klassen/<sida> (#804, #994): de fem sidorna under Klassen. Den här
// filen är bara route-entryn (topbar + lärarspärr + laddning); själva vyn bor i
// dynamiskt laddade moduler (#271 – inga nya filer i den statiska bootgrafen):
//   * teacher-mina-klasser.js     – vyn, gemensam för sidorna
//   * teacher-mina-val.js         – sidorna, startval och adressen (ren)
//   * teacher-classes-store.js    – vald klass + sid-store (klasser, elever, bibliotek)
//   * teacher-classes-sections.js – sektions-registry (Inloggning, Elever, Områden,
//                                   Lägen, Synlighet, Fokusläge, Klasscentret, Statistik)
//   * teacher-elever-tabell.js    – Elever: kompakt elevtabell med ⋯-meny (#805)
// Skapa/döp om/ta bort klass ligger på sidan Klasser under Admin (teacher-admin.js,
// med skapa-formuläret i teacher-classes-create.js).
// ============================================================================

import { el, esc, isTeacher, renderGate } from "./teacher-shared.js";

let vy = null; // vyns modul, när den har laddats

export async function pageLarareKlassen(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  if (vy?.visaKlassen()) return; // från en sida under Klassen till en annan

  ctx.app.replaceChildren(el(`<div class="spinner">Laddar klasser…</div>`));
  try {
    vy = await import("./teacher-mina-klasser.js");
  } catch (err) {
    ctx.app.replaceChildren(
      el(`<div class="teacher-page teacher-dark"><div class="panel"><div class="msg error">
        Kunde inte ladda klassvyn – ladda om sidan om en stund. (${esc(err.message)})</div></div></div>`)
    );
    return;
  }
  return vy.mountKlassen(ctx);
}
export const pageLarareKlasser = pageLarareKlassen; // bakåtkompatibelt namn (teacher.js)
