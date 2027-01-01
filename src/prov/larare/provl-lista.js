// ============================================================================
// Prov (#739, spec §5.1, ny design #996): listan "Mina prov" (src/prov/larare/provl-lista.js)
// ----------------------------------------------------------------------------
// "Att rätta" överst, sedan mina prov och kollegors prov (hopfällda, framme när egna
// saknas). Klick på raden öppnar detaljytan med provets frågor – ur det som redan är
// läst. Redigera och Kör i klass finns direkt på raden; Förhandsvisa, Skriv ut (#747),
// Kopiera och Radera i menyn ⋯ och i detaljerna. Kollegors prov går inte att ändra
// (samma regler som områdena, #680). Radera frågar i sidan (inte confirm()).
// "Kör i klass" (§5.2) öppnar provtillfällets ruta (#740, korIKlass i
// src/prov/prov-tillfallen-sida.js) – laddas först vid klick.
// ============================================================================

import { myRole } from "../../teacher-role.js";
import { gradeLabel } from "../../grades.js";
import { avsnitt, bekrafta, detaljyta, fakta, fallbar, h, knapp, rader, sidhuvud, tomtLage } from "../../larare-ui/index.js";
import { besked, enkelYta, felText as felRad } from "../../larare-undervisning/vy.js";
import { detaljknappar, direktknapp, listrad, plats } from "../../larare-undervisning/rad.js";
import { arAvsnitt, arFraga, fragetyp } from "../prov-fragetyper.js";
import { poangP } from "../prov-poang.js";
import { provSumma } from "../prov-redigera-ops.js";
import { datumText, delaProvlista } from "../prov-lista-ops.js";
import { felText, hamtaProv, listaProv, raderaProv } from "./provl-data.js";
import { HASH } from "./page-larare-prov.js";

/**
 * "Kör i klass" (§5.2): rutan ägs av provtillfället (#740). Laddas först vid
 * klick; går det inte visas ett vänligt besked i `msg`.
 */
export async function korIKlass(ctx, provId, msg) {
  try {
    const { korIKlass: kor } = await import("../prov-tillfallen-sida.js");
    // Efteråt: öppnat → översikten under provet, sparat → listan Provtillfällen.
    return await kor(ctx, provId, {
      onKlar: (t, oppnat) => ctx.go(oppnat ? `#/larare/prov/tillfalle?t=${encodeURIComponent(t)}` : "#/larare/prov/tillfallen"),
    });
  } catch (err) {
    console.warn("Kör i klass", err);
    msg?.replaceChildren(felRad("Det går inte att köra provet i en klass just nu. Ladda om sidan och försök igen."));
  }
}

/** Radera provet, efter en fråga i sidan (spec §3: ingen confirm()). `efter` körs när det är borta. */
export const fragaRadera = (plats, { id, namn }, efter) => void bekrafta(plats, {
  text: `Radera provet "${namn}"? Det går inte att ångra. Provtillfällen som redan körts finns kvar.`, knapp: "Radera",
  onJa: async () => {
    await raderaProv(id).catch((err) => { throw new Error(felText(err, "Provet kunde inte raderas")); });
    efter();
  },
}).scrollIntoView({ block: "center" });

const antalText = (r) => `${r.antal} ${r.antal === 1 ? "fråga" : "frågor"}${r.textblock ? ` + ${r.textblock} text` : ""}`;

/** Provets frågor i ordning, så att man känner igen provet utan att öppna det. */
function fragelista(dok) {
  const poang = dok.installningar?.poang !== false;
  let nr = 0;
  return h("ol", { class: "provl-innehall" }, (dok.fragor || []).map((f) => {
    if (arAvsnitt(f)) return h("li", { class: "provl-innehall-avsnitt" }, f.titel || "Avsnitt");
    if (!arFraga(f)) return h("li", { class: "lu-svag" }, `Text: ${f.titel || "utan rubrik"}`);
    nr += 1;
    return h("li", { class: "provl-innehall-fraga" }, h("span", { class: "lu-svag lu-tal" }, nr),
      h("span", {}, f.fraga, h("span", { class: "lu-svag provl-innehall-typ" }, fragetyp(f.typ)?.namn || f.typ)),
      poang && h("span", { class: "lu-svag lu-tal" }, poangP(f.poang ?? 1)));
  }));
}

export async function renderLista(ctx, host, { flikar, meddelande } = {}) {
  // Direkt, före första läsningen: ett sparat formulär ska vara borta när det kollar om något är osparat.
  host.replaceChildren(enkelYta(h("p", { class: "lu-svag", role: "status" }, "Laddar proven…")));
  const go = (q) => ctx.go(`${HASH}?${q}`);
  const huvud = () => [sidhuvud({ rubrik: "Prov", knappar: [knapp({ text: "Nytt prov", ikon: "plus", typ: "huvud", onClick: () => go("vy=ny") })] }), flikar].filter(Boolean);
  let doks, role;
  try {
    [doks, role] = await Promise.all([listaProv(), myRole()]);
  } catch (err) {
    host.replaceChildren(enkelYta(...huvud(), felRad(`Proven gick inte att läsa: ${err?.message || err}`)));
    return;
  }

  const kvitto = besked(), msg = h("div", {}), proven = h("div", {}), attRatta = h("div", {});
  if (meddelande) kvitto.visa(meddelande);
  const hitta = (id) => doks.find((d) => d.id === id);
  const st = { kollegorOppen: null };
  const alla = () => { const { mina, andras } = delaProvlista(doks, role); return [...mina, ...andras]; };

  // --- Vad knapparna gör ------------------------------------------------------------
  const dokFor = async (id) => hitta(id) || (await hamtaProv(id));
  const gor = {
    redigera: (id) => go(`vy=ny&id=${encodeURIComponent(id)}`),
    kopia: (id) => go(`vy=ny&kopia=${encodeURIComponent(id)}`),
    kor: (id) => korIKlass(ctx, id, msg),
    async forhand(id) {
      const { visaForhandsvisning } = await import("./provl-forhandsvisa.js");
      visaForhandsvisning(await dokFor(id));
    },
    async skrivut(id) {
      const { skrivUtProvDok } = await import("../prov-utskrift.js");
      skrivUtProvDok(await dokFor(id));
    },
    radera: (r, svar) => fragaRadera(svar, r, () => {
      doks = doks.filter((d) => d.id !== r.id);
      kvitto.visa(`"${r.namn}" är raderat.`);
      rita();
    }),
  };
  const val = (r, svar) => [
    { text: "Förhandsvisa som elev", ikon: "eye", onClick: () => gor.forhand(r.id) },
    { text: "Skriv ut", ikon: "printer", onClick: () => gor.skrivut(r.id) },
    { text: "Kopiera", ikon: "copy", onClick: () => gor.kopia(r.id) },
    r.kanAndra && { text: "Radera", ikon: "trash", tabort: true, onClick: () => gor.radera(r, svar) },
  ].filter(Boolean);

  // --- Raden och detaljerna ------------------------------------------------------------
  function provrad(r, kollega) {
    const svar = plats();
    return listrad({
      id: r.id, namn: r.namn, under: [r.amne, antalText(r), kollega && r.agare].filter(Boolean).join(" · "),
      lage: `Ändrat ${datumText(r.andrad)}`, val: val(r, svar), plats: svar, data: { "data-prov": r.id },
      direkt: [r.kanAndra && direktknapp("Redigera", r.namn, () => gor.redigera(r.id)), direktknapp("Kör i klass", r.namn, () => gor.kor(r.id))].filter(Boolean),
    });
  }
  function detalj(r) {
    const dok = hitta(r.id), svar = plats(), ins = dok.installningar || {};
    return {
      rubrik: r.namn,
      under: [r.amne, dok.arskurs && gradeLabel(dok.arskurs).toLowerCase(), provSumma(dok.fragor || [], ins.poang !== false)].filter(Boolean).join(" · "),
      innehall: [
        h("div", {}, detaljknappar([
          r.kanAndra && knapp({ text: "Redigera", ikon: "pencil", onClick: () => gor.redigera(r.id) }),
          knapp({ text: "Kör i klass", ikon: "users", onClick: () => gor.kor(r.id) }),
        ].filter(Boolean), val(r, svar), r.namn), svar),
        fakta([["Tidsgräns", ins.tidsgransMin ? `${ins.tidsgransMin} minuter` : "Ingen"], ["Senast ändrat", datumText(r.andrad)], ["Skapat av", r.agare]].filter(([, v]) => v)),
        dok.beskrivning && h("p", { class: "lu-brod" }, dok.beskrivning),
        h("div", {}, avsnitt("Frågor"), (dok.fragor || []).length ? fragelista(dok) : h("p", { class: "lu-svag" }, "Inga frågor än.")),
      ].filter(Boolean),
    };
  }

  const vy = h("div", {}, kvitto.el, huvud(), msg, attRatta, proven);
  const yta = detaljyta({ lista: vy, sidnamn: "Prov", visa: (id) => {
    const r = alla().find((x) => x.id === id);
    return r ? detalj(r) : null;
  } });

  function rita() {
    const { mina, andras } = delaProvlista(doks, role);
    proven.replaceChildren(...[
      h("section", { class: "uv-del" }, mina.length ? [avsnitt("Mina prov", String(mina.length)), rader(...mina.map((r) => provrad(r)))]
        : tomtLage({ ikon: "clipboard", rubrik: "Inga prov än", text: "Skapa ett nytt prov – skriv frågorna själv eller låt en AI föreslå dem." })),
      andras.length > 0 && h("div", { class: "uv-del" }, fallbar({
        rubrik: "Kollegors prov", info: `${andras.length} prov – kör i klass, förhandsvisa eller kopiera`, niva: 2,
        oppen: st.kollegorOppen ?? !mina.length, onVaxla: (ny) => { st.kollegorOppen = ny; },
        innehall: rader(...andras.map((r) => provrad(r, true))),
      })),
    ].filter(Boolean));
    yta.uppdatera();
  }
  rita();
  host.replaceChildren(yta.el);
  // "Att rätta" (#807, epic #802 DEL 5) – ur tillfällenas räknare, väntar inte in listan.
  import("../prov-att-ratta.js").then((m) => m.renderAttRatta(ctx, attRatta), () => {});
}
