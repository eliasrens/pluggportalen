// ============================================================================
// Pluggporten – Vad eleverna ser: klassens nivå i Läsresan och Ekvationsresan (#995)
// ----------------------------------------------------------------------------
// startniva:   Läsresans startnivå för nya elever och elever som inte har börjat. Valet
//              sparas direkt (classes/{id}, #506).
// klassniva:   samma nivå för hela klassen, även elever som är igång. Bekräftas på sidan.
// Texterna och bryggorna är desamma som förut (lasresan/teacher-niva.js,
// ekvationsresan/larare.js). En elevs egen nivå ändras under Elever (nivaer.js).
// ============================================================================

import { bekrafta, h, knapp } from "../larare-ui/index.js";
import {
  LEVELS, NEW_LEVELS_HINT, classConfirmText, classResultText, classStudentIds, startLevelInfo, startSavedText,
} from "../lasresan/teacher-niva.js";
import { classStartLevelFields } from "../lasresan/level-scale.js";
import { NIVAER, klassBekraftelse, klassResultat } from "../ekvationsresan/larare.js";
import { direktval } from "./direktval.js";
import { del } from "./sida.js";
import { egetFormular } from "./vakt.js";

const klassNamn = (cls) => cls.name || cls.id;
const lasresanApi = async () => (await import("../teacher-lasresan-niva.js")).DEFAULT_LEVEL_API;

/** Vad som skiljer spelen åt. */
const SPEL = {
  lasresan: {
    nivaer: LEVELS.map((n) => [n, `Nivå ${n}`]), forst: (cls) => startLevelInfo(cls).level,
    hjalp: "Ändrar även elever som redan är igång. En påbörjad text läses klart först.",
    bekraftelse: classConfirmText, resultat: classResultText,
    spara: async (ids, niva) => (await lasresanApi()).setClassLevel(ids, niva),
  },
  ekvationsresan: {
    nivaer: NIVAER.map((n) => [n.level, `Nivå ${n.level} – ${n.name}`]), forst: () => 1,
    hjalp: "Ändrar även elever som redan är igång. De får en ny uppgift på nivån.",
    bekraftelse: klassBekraftelse, resultat: klassResultat,
    spara: async (ids, niva) => (await import("../teacher-ekvationsresan.js")).DEFAULT_EKV_API.setClassLevel(ids, niva),
  },
};

const lista = (namn, nivaer, vald) => {
  const val = h("select", { class: "lu-inmatning", "aria-label": namn }, nivaer.map(([v, text]) => h("option", { value: v }, text)));
  val.value = String(vald);
  return val;
};

/** Läsresans startnivå. Svarar { el, stada }: stada() sparar ett val som väntar. */
export function startniva(cls) {
  const val = lista(`Startnivå i Läsresan för ${klassNamn(cls)}`, LEVELS.map((n) => [n, `Nivå ${n}`]), startLevelInfo(cls).level);
  const besked = h("p", { class: "lu-hjalp", role: "status" }, "För nya elever och elever som inte har börjat.", startLevelInfo(cls).isDefault && ` Nivå ${startLevelInfo(cls).level} är standard.`);
  const v = direktval(val, {
    cls, vad: (niva) => `startnivå ${niva} i Läsresan`,
    las: () => Number(val.value), satt: (n) => (val.value = String(n)),
    async spara(niva) {
      const sparad = await (await lasresanApi()).setClassStartLevel(cls.id, niva);
      Object.assign(cls, classStartLevelFields(sparad));
      besked.textContent = startSavedText(klassNamn(cls), sparad).replace(/^✓ /, "");
    },
  });
  return {
    el: del("Klassens startnivå", h("div", { class: "kl-valrad" }, h("span", { class: "lu-vaxer" }, "Startnivå"), v.kvitto, val), besked, v.fel, h("p", { class: "lu-hjalp" }, NEW_LEVELS_HINT)),
    stada: v.spola,
  };
}

/** En nivå för hela klassen: välj, tryck på knappen och bekräfta. elever = id → elev. */
export function klassniva(cls, elever, spel) {
  const s = SPEL[spel];
  const val = lista("Ny nivå för hela klassen", s.nivaer, s.forst(cls));
  const plats = h("div"), svar = h("div", { role: "status" });
  const namn = (id) => { const e = elever.get(id); return e?.namn || e?.username || id; };
  const andra = knapp({ text: "Ändra nivå", onClick: () => {
    const level = Number(val.value), ids = classStudentIds(cls, elever), className = klassNamn(cls);
    svar.replaceChildren();
    if (!ids.length) return svar.replaceChildren(h("p", { class: "lu-hjalp" }, `${className} har inga elever.`));
    const fraga = s.bekraftelse({ className, count: ids.length, level });
    bekrafta(plats, { text: fraga.body, knapp: fraga.confirm, tabort: false, onJa: async () => {
      andrad = null; // gick det inte för någon elev är nivån inte ändrad, vilken den än är
      koll();
      const svaret = await s.spara(ids, level), { ok, lines } = s.resultat(svaret, className, namn);
      if (svaret.updated) andrad = String(level);
      koll();
      svar.replaceChildren(...lines.map((rad) => h("p", { class: ok ? "lu-hjalp" : "lu-fel" }, rad)));
    } });
  } });
  const forst = val.value;
  let andrad = forst;
  const angra = knapp({ text: "Ångra", typ: "tyst", onClick: () => { val.value = andrad ??= forst; plats.replaceChildren(); koll(); val.focus(); } });
  const ut = del("Nivå för hela klassen", h("div", { class: "kl-valrad" }, h("span", { class: "lu-vaxer" }, "Ny nivå"), val, andra, angra), h("p", { class: "lu-hjalp" }, s.hjalp), plats, svar);
  const koll = egetFormular(ut, { osparat: () => val.value !== andrad, knapp: andra, rensa: angra, text: "Tryck på Ändra nivå eller Ångra innan du går vidare." });
  return ut;
}
