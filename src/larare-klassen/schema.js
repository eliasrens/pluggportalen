// ============================================================================
// Pluggporten – Klassen → Schema och fokus (#995)
// ----------------------------------------------------------------------------
// Fokusläget överst, med läget just nu (teacher-class-lock.js), och veckoschemat under
// (teacher-class-schema.js). En lektion och "Lägg till lektion" öppnas i detaljytan.
// Klockorna i båda delarna stannar när sidan eller klassen byts.
// ============================================================================

import { h } from "../larare-ui/index.js";
import { hamtaTill, huvud, medDetaljer } from "./sida.js";

export async function sidan(vy) {
  const { cls, store, nu } = vy;
  const stada = [];
  let borta = false, schema = null;
  /** Delen när den är klar. Har läraren hunnit vidare stängs den direkt. */
  const klar = (del) => {
    if (borta) { del.stada(); return undefined; }
    stada.push(del.stada);
    return del.el;
  };
  const onChange = () => store.notify();
  const fokusvard = h("div"), schemavard = h("div", { class: "kl-schemadel" });
  const d = medDetaljer(vy, {
    lista: [huvud(vy, { rubrik: "Schema och fokus" }), fokusvard, schemavard], sidnamn: "Schema och fokus",
    iAdressen: (id) => ({ oppen: id }), visa: (id) => schema?.panel(id) || null,
  });
  const folj = () => {
    if (!schema) return;
    d.folj(nu.oppen === "amnen" ? null : nu.oppen);
    schema.folj();
  };
  const galler = () => !borta;
  hamtaTill(fokusvard, "fokusläge", async () =>
    klar(await (await import("../teacher-class-lock.js")).klassensFokuslage(cls, await store.loadLibrary(), { onChange: () => { onChange(); schema?.ritaLage(); } })), galler);
  hamtaTill(schemavard, "veckoschemat", async () => {
    schema = await (await import("../teacher-class-schema.js")).klassensVeckoschema(vy, await store.loadLibrary(), { stang: () => d.yta.stang(), onChange });
    return klar(schema);
  }, galler).then(folj);

  return {
    el: d.el,
    visa: folj,
    synka: () => schema?.synka(),
    stada() {
      borta = true;
      d.stada();
      stada.forEach((f) => f());
    },
  };
}
