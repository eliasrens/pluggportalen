// ============================================================================
// Pluggporten – lärarsidan: Klasscentret per klass (teacher-class-klasscenter.js)
// ----------------------------------------------------------------------------
// Issue #491 (epic #475, spec-klasscentret §4–5). Två av delarna på sidan Klasscentret:
//   • Insamling: varje föremål med insamlat/mål/Köpt + vem som donerat hur
//     mycket (BARA här – för eleverna är donationerna anonyma). Mätarna följer
//     subscribeFunds i realtid; donationslistan hämtas om när en mätare rör sig.
//   • Rummet: kryssruta "Får inreda" per elev (förifylld = alla). Urbockade
//     sparas i classCenters/{id}.inredningSparr (setInredningSparr) – de kan
//     fortfarande titta och donera, men reglerna nekar deras Spara. Och
//     historiken: de senaste ~10 sparningarna (vem/när) + Återställ
//     (bekräftelse; blir en NY version, så den kan ångras härifrån).
// Klasskassan (#526) ligger i teacher-class-kassa.js och pokalerna (#528) i
// teacher-class-pokaler.js.
//
// Laddas med import() från larare-klassen/klasscentret.js – aldrig i den statiska
// bootgrafen (#271). Rena delar: klasscenter/kc-larare.js.
// ============================================================================

import { errText } from "./teacher-shared.js";
import { elevNamn, sparrUrBockning, inredningHtml, insamlingHtml, historikHtml } from "./klasscenter/kc-larare.js";
import { listDonations, subscribeFunds } from "./klasscenter/kc-fund-data.js";
import { getInredningSparr, getLayout, listHistory, restoreLayout, setInredningSparr } from "./klasscenter/kc-layout-data.js";
import { avsnitt, bekrafta, h, knapp, sparat } from "./larare-ui/index.js";
import { kryssform } from "./larare-klassen/kryss.js";
import { hamtaTill } from "./larare-klassen/sida.js";

/** Insamlingen i realtid: { el, stada }. onFunds(funds) får mätarna varje gång de rör sig. */
export function klassensInsamling(cls, namnFor, { onFunds } = {}) {
  const vard = h("div", {}, h("p", { class: "lu-svag", role: "status" }, "Laddar insamlingen…"));
  const visaFel = (vad, err) => vard.replaceChildren(h("p", { class: "lu-fel", role: "alert" }, `Kunde inte läsa ${vad}: ${errText(err)}`));
  let senaste = "", borta = false;
  const sluta = subscribeFunds(cls.id, async (funds) => {
    onFunds?.(funds);
    // Samma summor → ingen ny donation, ingen ny läsning (kvot-regeln #114).
    const nyckel = Object.values(funds).map((f) => `${f.itemId}:${f.fundedAmount}`).join(",");
    if (borta || (nyckel === senaste && vard.querySelector("ul"))) return;
    senaste = nyckel;
    try {
      const donationer = await listDonations(cls.id);
      if (!borta && nyckel === senaste) vard.innerHTML = insamlingHtml(funds, donationer, namnFor);
    } catch (err) {
      if (!borta) visaFel("donationerna", err);
    }
  }, (err) => visaFel("insamlingen", err));
  return {
    el: h("section", {}, avsnitt("Insamling"), h("p", { class: "lu-svag" }, "Eleverna ser bara summorna. Vem som har gett syns bara här."), vard),
    stada: () => { borta = true; sluta(); },
  };
}

/** Vem som får inreda, och rummets historik: { el, stada }. */
export function klassensRum(cls, elever, namnFor) {
  let borta = false;
  const galler = () => !borta;

  const inreda = h("div");
  hamtaTill(inreda, "eleverna", async () => {
    const lista = h("div"), lage = h("p", { class: "lu-brod", role: "status" });
    const rita = (sparr) => {
      const namn = elever.filter((s) => sparr.includes(s.id)).map(elevNamn);
      lage.textContent = namn.length ? `Får inte inreda: ${namn.join(", ")}.` : "Alla får inreda.";
    };
    const nu = await getInredningSparr(cls.id);
    lista.innerHTML = inredningHtml(elever, nu);
    rita(nu);
    const form = kryssform(lista, { spara: async () => {
      const ikryssade = [...lista.querySelectorAll("input[data-kc-inreda]")].filter((c) => c.checked).map((c) => c.dataset.kcInreda);
      rita(await setInredningSparr(cls.id, sparrUrBockning(elever, ikryssade)));
    } });
    return [h("div", { class: "kl-lagesrad" }, lage, knapp({ text: "Alla får inreda", typ: "lank", onClick: () => form.satt(true) })), lista, form.el];
  }, galler);

  const kvitto = sparat();
  const historik = h("div", { on: { click: (e) => {
    const knappen = e.target.closest("[data-kc-aterstall]");
    if (!knappen) return;
    const rad = knappen.closest("li"), plats = h("div", { class: "kl-kcfraga" }), nar = rad.querySelector(".kc-nar").textContent;
    historik.querySelectorAll(".kl-kcfraga").forEach((p) => p.remove()); // en fråga i taget
    rad.append(plats);
    bekrafta(plats, { text: `Återställ rummet till sparningen från ${nar}? Rummet som det är nu finns kvar i historiken.`, knapp: "Ja, återställ", tabort: false, onJa: async () => {
      const r = await restoreLayout(cls.id, Number(knappen.dataset.kcAterstall), { historikVersion: Number(knappen.dataset.kcVersion) });
      if (!r.ok) throw new Error(r.error || "Försök igen om en stund.");
      kvitto.visa("Återställt");
      await ritaHistorik();
    } });
  } } });
  const ritaHistorik = () => hamtaTill(historik, "historiken", async () => {
    const [poster, layout] = await Promise.all([listHistory(cls.id), getLayout(cls.id)]);
    const lista = h("div");
    lista.innerHTML = historikHtml(poster, { aktuellVersion: layout.version, namnFor });
    return lista;
  }, galler);
  ritaHistorik();

  const rubrik = avsnitt("Rummets historik");
  rubrik.append(kvitto.el);
  return {
    el: h("div", { class: "lu-spalter" },
      h("section", {}, avsnitt("Vem får inreda?"), h("p", { class: "lu-svag" }, "Den du bockar ur kan fortfarande titta i rummet och ge mynt."), inreda),
      h("section", {}, rubrik, h("p", { class: "lu-svag" }, "De senaste sparningarna. Har något blivit fel kan du gå tillbaka."), historik)),
    stada: () => (borta = true),
  };
}
