// ============================================================================
// Läxor B (#938, spec §6.2, ny design #996): listan – per klass, vecka för vecka
// (efter slutdatum, nyast först; äldre än förra veckan hopfällt). Varje läxa: dag,
// titel, ämne, bilagor och "18 av 24 klara". Klick på raden öppnar detaljytan med
// eleverna. Redigera, Visa på tavlan, Kopiera till annan klass, Arkivera/Återställ
// och Radera (bekräftas i sidan) finns på raden och i detaljerna.
// Siffrorna och elevernas bockar läses av laxl-klara.js (F, #941).
// Klassen väljs i menyn (larare-ram/klassval.js) och står i adressen (?klass=).
// ============================================================================

import { filterClasses, myRole } from "../../teacher-role.js";
import { getClasses } from "../../data-classes.js";
import { gallandeKlass, saveClass } from "../../teacher-classes-store.js";
import { avsnitt, bekrafta, detaljyta, fakta, fallbar, h, knapp, rader, reglagerad, sidhuvud, tomtLage } from "../../larare-ui/index.js";
import { fokusNara, harFokus } from "../../larare-ui/grund.js";
import { besked, enkelYta, felText as felRad } from "../../larare-undervisning/vy.js";
import { detaljknappar, direktknapp, listrad, plats } from "../../larare-undervisning/rad.js";
import { bilagetyp } from "../bilagetyper.js";
import { VECKODAGAR, datumKort, perVecka, tillMs, tillText } from "../veckans-laxor.js";
import { delaVeckor, larareStatus, synligText, veckoIntervall, veckoRelativ } from "./laxl-ops.js";
import { felText, listaLaxor, raderaLaxa, sattArkiverad } from "./laxl-data.js";
import { lamnad } from "../../teacher-shared.js";
import { HASH } from "./page-larare-laxor.js";

const ARKIV_KEY = "pp:larare:laxor:arkiv";
const lasArkiv = () => {
  try {
    return localStorage.getItem(ARKIV_KEY) === "1";
  } catch {
    return false;
  }
};
const sparaArkiv = (pa) => {
  try {
    localStorage.setItem(ARKIV_KEY, pa ? "1" : "0");
  } catch { /* valet gäller ändå tills sidan lämnas */ }
};

/** Radera läxan, efter en fråga i sidan. `efter` körs när den är borta. */
export const fragaRadera = (plats, laxa, efter) => void bekrafta(plats, {
  text: `Radera "${laxa.titel}"? Filerna och elevernas bockar raderas också. Det går inte att ångra.`, knapp: "Radera",
  onJa: async () => {
    await raderaLaxa(laxa).catch((err) => { throw new Error(felText(err, "Läxan kunde inte raderas")); });
    efter();
  },
}).scrollIntoView({ block: "center" });
const bilagorText = (l) => (l.bilagor || []).map((b) => bilagetyp(b.typ)?.namn || b.typ).join(", ");
const dagKort = (v) => {
  const ms = tillMs(v);
  return ms === null ? "" : `${VECKODAGAR[new Date(ms).getDay()].replace(/^./, (c) => c.toUpperCase()).slice(0, 3)} ${datumKort(ms)}`;
};

export async function renderLista(ctx, host, { klass = "", meddelande = null } = {}) {
  // Direkt, före första läsningen: ett sparat formulär ska vara borta när det kollar om något är osparat.
  host.replaceChildren(enkelYta(h("p", { class: "lu-svag", role: "status" }, "Laddar läxorna…")));
  const visaFel = (text) => host.replaceChildren(enkelYta(sidhuvud({ rubrik: "Läxor" }), felRad(text)));
  let mina;
  try {
    const [role, klasser] = await Promise.all([myRole(), getClasses()]);
    mina = filterClasses(klasser, role);
  } catch (err) {
    return visaFel(`Klasserna gick inte att läsa: ${err?.message || err}`);
  }
  if (lamnad(ctx)) return;
  if (!mina.length) {
    return host.replaceChildren(enkelYta(sidhuvud({ rubrik: "Läxor" }), tomtLage({
      ikon: "users", rubrik: "Inga klasser än",
      text: "Läxor läggs upp till en klass. När du har en klass kan du lägga upp läxor här.",
    })));
  }
  const vald = gallandeKlass(mina, klass);
  saveClass(vald.id);
  const go = (q) => ctx.go(`${HASH}?${q}`);
  const k = `klass=${encodeURIComponent(vald.id)}`;
  const namn = vald.name || vald.id;

  const kvitto = besked();
  if (meddelande) kvitto.visa(meddelande.text, meddelande.varningar);
  const veckor = h("div", {}, h("p", { class: "lu-svag", role: "status" }, "Laddar läxorna…"));
  const vy = h("div", {}, kvitto.el, sidhuvud({ rubrik: "Läxor", klass: namn, knappar: [
    knapp({ text: "Läsläxa", ikon: "book", namn: "Ny läxa från mallen Läsläxa", onClick: () => go(`vy=ny&mall=laslaxa&${k}`) }),
    knapp({ text: "Ny läxa", ikon: "plus", typ: "huvud", onClick: () => go(`vy=ny&${k}`) }),
  ] }), veckor);
  const st = { laxor: [], arkiv: lasArkiv(), aldreOppen: null };
  const yta = detaljyta({ lista: vy, sidnamn: "Läxor", visa: (id) => {
    const l = synliga().find((x) => x.id === id);
    return l ? detalj(l) : null;
  }, onByt: () => klara?.slappDetalj() });
  host.replaceChildren(yta.el);

  try {
    st.laxor = await listaLaxor(vald.id);
  } catch (err) {
    veckor.replaceChildren(felRad(felText(err, "Läxorna gick inte att läsa")));
    return;
  }
  // "18 av 24 klara" (F, #941) – räknarna läses lat och sparas medan listan visas.
  const klara = await import("./laxl-klara.js").then((m) => m.klaraRaknare(vald)).catch(() => null);
  const synliga = () => st.laxor.filter((l) => st.arkiv || l.arkiverad !== true);

  // --- Vad knapparna gör ------------------------------------------------------------
  const redigera = (l) => go(`vy=ny&id=${encodeURIComponent(l.id)}`);
  const visaPaTavlan = (l) => ctx.go(`#/larare/laxor/visa?id=${encodeURIComponent(l.id)}`);
  async function arkivera(l, svar) {
    try {
      const ny = l.arkiverad !== true;
      await sattArkiverad(l.id, ny);
      l.arkiverad = ny;
      kvitto.visa(`"${l.titel}" är ${ny ? "arkiverad – eleverna ser den inte längre" : "återställd"}.`);
      rita();
    } catch (err) {
      svar.replaceChildren(felRad(felText(err, "Läxan kunde inte arkiveras")));
    }
  }
  const radera = (l, svar) => fragaRadera(svar, l, () => {
    st.laxor.splice(st.laxor.indexOf(l), 1);
    kvitto.visa(`"${l.titel}" är raderad.`);
    rita();
  });
  const val = (l, svar) => [
    { text: "Kopiera till annan klass", ikon: "copy", onClick: () => go(`vy=ny&kopia=${encodeURIComponent(l.id)}`) },
    { text: l.arkiverad === true ? "Återställ" : "Arkivera", ikon: "inbox", onClick: () => arkivera(l, svar) },
    { text: "Radera", ikon: "trash", tabort: true, onClick: () => radera(l, svar) },
  ];

  // --- Raden och detaljerna ------------------------------------------------------------
  function laxrad(l, nu) {
    const status = larareStatus(l, nu), svar = plats();
    const lage = status === "arkiverad" ? "Arkiverad" : status === "schemalagd" ? synligText(l) : "";
    return listrad({
      id: l.id, namn: l.titel, forst: dagKort(l.klarTill), under: [l.amne, bilagorText(l)].filter(Boolean).join(" · "),
      lage: h("span", { class: "lxl-lage" }, lage, h("span", { class: "lxl-klara" })),
      direkt: [direktknapp("Redigera", l.titel, () => redigera(l)), direktknapp("Visa på tavlan", l.titel, () => visaPaTavlan(l))],
      val: val(l, svar), plats: svar, cls: status === "arkiverad" ? "lxl-arkiv" : "", data: { "data-laxa": l.id },
    });
  }

  function detalj(l) {
    const status = larareStatus(l, Date.now()), svar = plats();
    return {
      rubrik: l.titel,
      under: [l.amne, tillText(l.klarTill)].filter(Boolean).join(" · "),
      innehall: [
        h("div", {}, detaljknappar([
          knapp({ text: "Redigera", ikon: "pencil", onClick: () => redigera(l) }),
          knapp({ text: "Visa på tavlan", ikon: "eye", onClick: () => visaPaTavlan(l) }),
        ], val(l, svar), l.titel), svar),
        fakta([bilagorText(l) && ["Bilagor", bilagorText(l)], status === "schemalagd" && ["Eleverna ser läxan", synligText(l)], status === "arkiverad" && ["Arkiverad", "Eleverna ser den inte"]].filter(Boolean)),
        l.beskrivning && h("p", { class: "lu-brod lxl-beskrivning" }, l.beskrivning),
        klara?.detalj(l),
      ].filter(Boolean),
    };
  }

  // --- Listan ----------------------------------------------------------------------------
  function rita() {
    const nu = Date.now(), visas = synliga(), arkiverade = st.laxor.filter((l) => l.arkiverad === true).length;
    const hade = vy.contains(document.activeElement);
    const vecka = (v, niva) => {
      const rel = veckoRelativ(v.start, nu), info = `${rel ? `${rel} · ` : ""}${veckoIntervall(v.start)}`;
      return h("section", { class: "uv-del", "aria-label": v.rubrik },
        niva === 2 ? avsnitt(v.rubrik, info) : h("h3", { class: "lu-underrubrik" }, v.rubrik, " ", h("span", { class: "lu-svag" }, info)),
        rader(...v.laxor.map((l) => laxrad(l, nu))));
    };
    const { veckor: nya, aldre } = delaVeckor(perVecka(visas), nu);
    const antalAldre = aldre.reduce((s, v) => s + v.laxor.length, 0);
    const aldreDel = h("div", {}, aldre.map((v) => vecka(v, 3)));
    const oppen = st.aldreOppen ?? !nya.length; // finns inget nytt är det gamla framme (val 11)
    veckor.replaceChildren(...[
      !visas.length && tomtLage({ ikon: "clipboard", rubrik: `Inga läxor för ${namn} än`,
        text: `Lägg upp en läxa med en PDF, en länk eller en text – eller börja från mallen Läsläxa.${arkiverade ? ` (${arkiverade} arkiverade är dolda.)` : ""}` }),
      ...nya.map((v) => vecka(v, 2)),
      h("div", { class: "uv-del" },
        antalAldre > 0 && fallbar({ rubrik: "Äldre läxor", info: `${antalAldre} ${antalAldre === 1 ? "läxa" : "läxor"}`, innehall: aldreDel, oppen, niva: 2, onVaxla: (ny) => {
          st.aldreOppen = ny;
          if (ny) klara?.fyll(aldreDel, st.laxor);
        } }),
        reglagerad({ namn: "Visa arkiverade läxor", pa: st.arkiv, spara: (pa) => {
          st.arkiv = pa;
          sparaArkiv(pa);
          rita();
          vy.querySelector(".lu-reglage")?.focus();
        } })),
    ].filter(Boolean));
    klara?.fyll(veckor, st.laxor);
    yta.uppdatera();
    if (hade && !harFokus()) fokusNara([vy]);
  }
  rita();

  // Siffrorna följer elevernas bockar medan listan syns (#945): en gång i minuten
  // och när läraren kommer tillbaka till fliken. Slutar när listan lämnas.
  if (klara?.uppdatera) {
    const vidSynlig = () => {
      if (!vy.isConnected) return sluta();
      klara.uppdatera();
    };
    const timer = setInterval(vidSynlig, 15 * 1000);
    const sluta = () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", vidSynlig);
    };
    document.addEventListener("visibilitychange", vidSynlig);
  }
}
