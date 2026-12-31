// ============================================================================
// Pluggporten – Vad eleverna ser → Spel och delar (#995)
// ----------------------------------------------------------------------------
// En rad per del i elevernas meny (TOGGLABLE_MODULES) med reglage till höger: av och på
// sparas direkt (moduler.js). Klick på raden öppnar delens inställningar för klassen till
// höger: nivåerna i Läsresan och Ekvationsresan, Bråkresans rekommendationer, schackets
// partier och topplista och Matchdagens frågor. Därunder Prov och Mattematchen, som syns
// av sig själva, och Byar (bara admin, hopfällt).
// Rumstid får sin plats efter spelen, före Byar (val 10). Här finns ingen rad för den än.
// ============================================================================

import { TOGGLABLE_MODULES, normalizeElevModuler } from "../gamemode-visibility.js";
import { avsnitt, bekrafta, fallbar, h, knapp, rad, rader, reglage } from "../larare-ui/index.js";
import { klassHash } from "../teacher-mina-val.js";
import { klassPanel } from "./elev-panel.js";
import { klassniva, startniva } from "./klass-niva.js";
import { modulPa, sattModuler } from "./moduler.js";
import { del, hamtaTill } from "./sida.js";

/** Vad delen är, dess flik i Hur går det? och stället där läraren provar den själv. */
const DELAR = {
  plugga: { under: "Områdena med övningar och äventyr", resultat: "amnen" },
  lasresan: { under: "Texter på elevens egen nivå", resultat: "lasresan", prova: "lasresan" },
  shop: { under: "Köp för pluggmynt" },
  hittaratt: { under: "Kartor och platser", prova: "hitta-ratt", provaAdmin: true },
  ekvationsresan: { under: "Ekvationer steg för steg", resultat: "ekvationsresan", prova: "ekvationsresan" },
  brakresan: { under: "50 utmaningar om bråk", resultat: "brakresan", prova: "brakresan" },
  schack: { under: "Lektioner, pussel och partier", resultat: "schack", prova: "schack" },
  matchdagen: { under: "Fotboll med frågor", resultat: "matchdagen" },
};
/** Syns bara när det finns något att göra, och går inte att stänga av här. */
const SJALVA = [
  { id: "prov", ikon: "📝", namn: "Prov", text: "Syns när ett prov är öppet eller tillbakalämnat.", till: "Till Prov", hash: "#/larare/prov" },
  { id: "mattematchen", ikon: "🧮", namn: "Mattematchen", text: "Syns när klassen är med i en tävling.", till: "Till Mattematchen", hash: "#/larare/mattematchen", admin: true },
];

const symbol = (svgEllerEmoji) => {
  const e = h("span");
  e.innerHTML = svgEllerEmoji; // ikonen ur modulregistret: en emoji eller en egen svg
  return e;
};
const lank = (text, hash) => h("a", { class: "lu-knapp lu-knapp-lank", href: hash }, h("span", { class: "lu-knapp-text" }, text));

/**
 * Delens inställningar i detaljytan. Svarar som visa() i detaljyta(), och med
 * andrad() som anropas när reglaget på raden har slagits om.
 */
function panel(vy, m, { synkaRad }) {
  const { ctx, cls, store, admin } = vy, d = DELAR[m.id] || {};
  const elever = new Map(store.state.students.map((s) => [s.id, s]));
  const klassens = (cls.studentIds || []).map((id) => elever.get(id)).filter(Boolean);
  const lage = h("p", { class: "lu-brod", role: "status" });
  const stada = [], andrade = [() => {
    lage.textContent = modulPa(cls, m) ? `På för ${cls.name || cls.id}.` : `Av för ${cls.name || cls.id}. Eleverna ser den inte i menyn.`;
  }];
  let oppen = true;
  stada.push(() => (oppen = false));

  const innehall = {
    plugga: () => [del("Områden och lägen", h("p", { class: "lu-hjalp" }, "Välj vilka områden klassen jobbar med, och vilka lägen de ser i dem, under Områden."),
      h("div", { class: "lu-knappar" }, lank("Till Områden", klassHash(cls.id, "ser", { del: "omraden" }))))],
    lasresan: () => {
      const start = startniva(cls);
      stada.push(start.stada);
      return [start.el, klassniva(cls, elever, "lasresan"), h("p", { class: "lu-hjalp" }, "En elevs egen nivå ändrar du under Elever.")];
    },
    ekvationsresan: () => [klassniva(cls, elever, "ekvationsresan"), h("p", { class: "lu-hjalp" }, "En elevs egen nivå ändrar du under Elever.")],
    brakresan: () => {
      const vard = h("div", { class: "kl-rek" });
      hamtaTill(vard, "rekommendationerna", async () => {
        const [{ ritaRekommendationer }, { API }, { laddaLarareCss }] = await Promise.all(
          [import("../brakresan/larare/rek-vy.js"), import("../brakresan/larare/data-larare.js"), import("../brakresan/larare/vy-delat.js")]);
        await laddaLarareCss();
        const plats = h("div");
        await ritaRekommendationer(plats, { cls, students: klassens, api: API });
        return plats;
      }, () => oppen);
      return [del("Rekommendera utmaningar", vard)];
    },
    schack: () => {
      const vard = h("div", { class: "kl-schack" });
      // Lyssnaren på klassens partier är öppen så länge detaljerna är det.
      import("../schack/larare/schack-larare.js")
        .then((s) => (oppen ? s.renderSchackSektion(ctx, cls, vard, { students: store.state.students, delar: ["partier-block", "topp"] }) : null))
        .then((vakt) => {
          if (!vakt) return;
          if (!oppen) return vakt.stang();
          stada.push(() => vakt.stang());
          andrade.push(() => vakt.ritaOm());
        }, (err) => vard.replaceChildren(h("p", { class: "lu-fel", role: "alert" }, `Kunde inte ladda schacket: ${err.message}`)));
      return [vard, h("p", { class: "lu-hjalp" }, "Eleverna får pluggmynt första gången de vinner mot varje datornivå, för lektionerna och för pusslen, men inte för partier mot kompisar.")];
    },
    matchdagen: () => {
      const md = klassPanel(vy, { andrat: () => { synkaRad(); andrade[0](); } });
      stada.push(md.stada);
      andrade.push(md.synkaPa);
      return [md.innehall];
    },
    shop: () => [h("p", { class: "lu-hjalp" }, "Shoppen har inga andra inställningar. Pluggmynt som eleverna har finns kvar när den är av.")],
    hittaratt: () => [h("p", { class: "lu-hjalp" }, "Hitta rätt! har inga andra inställningar för klassen.")],
  }[m.id]?.() || [];

  const harResultat = d.resultat && (m.id !== "matchdagen" || modulPa(cls, m) || Object.keys(normalizeElevModuler(cls.elevModuler, cls.studentIds)).length > 0);
  const lankar = [
    harResultat && lank("Se resultat", klassHash(cls.id, "hur", { del: d.resultat })),
    d.prova && (admin || !d.provaAdmin) && lank("Prova själv", `#/larare/material/spel?flik=${d.prova}`),
  ].filter(Boolean);
  andrade[0]();
  return {
    rubrik: h("span", {}, h("span", { class: "kl-panelikon", "aria-hidden": "true" }, symbol(m.ikon)), m.label), under: d.under,
    innehall: [h("div", { class: "kl-panelhuvud" }, m.id !== "matchdagen" && lage, lankar.length > 0 && h("div", { class: "lu-knappar" }, lankar)), ...innehall],
    andrad: () => andrade.forEach((f) => f()),
    stada: () => stada.forEach((f) => f()),
  };
}

/**
 * Delens innehåll: { el, panel(id), byar }. panel(id) ger detaljytans innehåll, eller null om
 * delen inte finns. byar = { rad, folj } för adressen, eller null när rollen inte har dem.
 */
export function spelOchDelar(vy) {
  const { cls, store, admin } = vy;
  let oppen = null; // { id, andrad } så länge en dels detaljer är öppna
  const antal = h("span", { class: "lu-svag" });
  const reglagen = new Map();
  const synka = () => {
    const pa = TOGGLABLE_MODULES.filter((m) => modulPa(cls, m)).length;
    antal.textContent = `${pa} av ${TOGGLABLE_MODULES.length} på`;
    visaAlla.disabled = pa === TOGGLABLE_MODULES.length;
    for (const m of TOGGLABLE_MODULES) reglagen.get(m.id).satt(modulPa(cls, m));
  };
  for (const m of TOGGLABLE_MODULES) {
    reglagen.set(m.id, reglage({ namn: `${m.label} för ${cls.name || cls.id}`, pa: modulPa(cls, m), spara: async (pa) => {
      await sattModuler(cls, { [m.id]: pa });
      synka();
      if (oppen?.id === m.id) oppen.andrad();
    } }));
  }
  const fraga = h("div");
  const visaAlla = knapp({ text: "Visa alla", typ: "lank", onClick: () => {
    const av = TOGGLABLE_MODULES.filter((m) => !modulPa(cls, m));
    bekrafta(fraga, {
      text: `${av.map((m) => m.label).join(", ").replace(/, ([^,]*)$/, " och $1")} slås på för ${cls.name || cls.id}.`, knapp: "Ja, visa alla", tabort: false,
      onJa: async () => {
        await sattModuler(cls, Object.fromEntries(av.map((m) => [m.id, true])));
        synka();
        oppen?.andrad();
      },
    });
  } });
  synka();

  const rubrik = avsnitt("Elevernas meny");
  rubrik.append(antal);
  const meny = h("section", {}, h("div", { class: "kl-delhuvud" }, rubrik, visaAlla), fraga,
    rader(...TOGGLABLE_MODULES.map((m) => rad({ id: m.id, namn: m.label, bild: symbol(m.ikon), under: DELAR[m.id]?.under, reglage: reglagen.get(m.id) }))));
  const sjalva = h("section", {}, avsnitt("Syns av sig själva"), rader(...SJALVA.map((s) => h("li", { class: "lu-rad kl-sjalv", "data-del": s.id },
    h("span", { class: "lu-radikon", "aria-hidden": "true" }, s.ikon),
    h("span", { class: "lu-vaxer lu-radtext" }, h("span", { class: "lu-radnamn" }, s.namn), h("span", { class: "lu-svag" }, `${s.text} Går inte att stänga av här.`)),
    (admin || !s.admin) && lank(s.till, s.hash)))));

  const byar = admin ? byarna(vy, store.classes) : null;
  return {
    el: h("div", { class: "lu-spalter kl-spel" }, meny, h("div", {}, sjalva, byar && h("div", { class: "kl-byardel" }, byar.el))),
    byar,
    panel(id) {
      const m = TOGGLABLE_MODULES.find((x) => x.id === id);
      if (!m) return null;
      byar?.slapp(); // adressen visar delen nu
      const p = panel(vy, m, { synkaRad: synka });
      oppen = { id, andrad: p.andrad };
      return { ...p, stada: () => { p.stada(); oppen = null; } };
    },
  };
}

/** Byarna ligger hopfällda, med en egen adress (?oppen=byar) som bakåtknappen stänger. */
function byarna(vy, classes) {
  const vard = h("div");
  let iAdressen = false;
  const ar = () => knappen.getAttribute("aria-expanded") === "true";
  const el = fallbar({ rubrik: "Byar som klassen ser", innehall: vard, onVaxla: (ut) => {
    if (ut && !vard.children.length) {
      hamtaTill(vard, "byarna", async () => (await import("../teacher-class-villages.js")).klassensByar(vy.cls, classes));
    }
    if (ut && !vy.nu.oppen) {
      iAdressen = true;
      vy.oppnad({ oppen: "byar" });
    } else if (!ut && vy.nu.oppen === "byar") {
      iAdressen = false;
      vy.oppnad(null);
    }
  } });
  const knappen = el.querySelector(".lu-fallknapp");
  return {
    el,
    slapp: () => (iAdressen = false),
    /** Öppna eller stäng som adressen säger. */
    folj() {
      const ska = vy.nu.oppen === "byar";
      if (ska ? !ar() : iAdressen && ar()) knappen.click();
      iAdressen = ska;
      if (ska) el.scrollIntoView({ block: "nearest" });
    },
  };
}
