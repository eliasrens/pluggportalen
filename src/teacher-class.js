// ============================================================================
// Pluggporten – lärarsidan: klassens statistik (teacher-class.js)
// ----------------------------------------------------------------------------
// Klassen → Hur går det? (#995): ETT lager val över resultaten ur STATS_TABS. Ämnen
// (teacher-amnen.js), Per område (teacher-plugga.js) och Prov är flikar, och ett spel i
// taget väljs i rullgardinen bredvid. Avstängda spel ligger sist i den, med "Slå på" i
// resultatet (teacher-stats-av.js). Läser bara; det enda som sparas är Slå på.
//
// Progress läses per elev via data.getProgress(studentId) – EN gång per klass, delad
// mellan delarna och översikten (#114, #446). Formen är:
//   progress[areaId][gamemode] = { completed, bestScore, stars, lastPlayed }
// (se data.js). Varje del läses första gången den visas och ligger sedan kvar.
// ============================================================================

import * as data from "./data.js";
import { el, esc } from "./teacher-shared.js";
import { flikar, h } from "./larare-ui/index.js";
import { renderSubjectStats } from "./teacher-amnen.js";
import { avNotis, lastStatsTab, modulAv, sparaStatsTab } from "./teacher-stats-av.js";

const FLIKAR = ["amnen", "omraden", "prov"];

/**
 * Rita klassens statistik i `host`.
 * @param {object} ctx  lärar-context (länkar i tomma lägen)
 * @param {HTMLElement} host
 * @param {{
 *   students: object[],                 // klassens elever (redan sorterade)
 *   subjects: object[],                 // ämneslistan
 *   studentById?: Map,                  // id → elev, även de som lämnat klassen
 *   loadAreas: (subjectId:string) => Promise<object[]>  // områden per ämne (helst cachad)
 *   classId?: string, cls?: object      // klassen: ger Prov, Mattematchen, Live och Schack
 *   tab?: string                        // delen från början (annars den senaste)
 *   onTab?: (key: string) => void       // läraren valde en annan del
 *   onProgress?: (progress: Map) => void  // elevernas progress är läst
 *   slaPa?: (modul: string, vid?: HTMLElement) => Promise<void>  // slå på en avstängd del för klassen
 * }} opts
 * @returns {Promise<{visa: (key: string|null) => Promise<string>, synka: () => void, stada: () => void}>}
 *   visa() väntar tills delen är ritad och svarar med den som visas; stada() stänger lyssnare.
 */
export async function renderClassStats(ctx, host, opts) {
  let progressPromise = null;
  const loadProgress = () => (progressPromise ||= loadClassProgress(opts.students).then((p) => { opts.onProgress?.(p); return p; }));
  const tabOpts = { ...opts, loadProgress };
  const tabs = STATS_TABS.filter((t) => !t.when || t.when(opts));
  const av = (t) => !!(t.modul && opts.cls && modulAv(opts.cls, t.modul));
  const finns = (key) => tabs.find((t) => t.key === key) || tabs[0];
  const start = finns(opts.tab || lastStatsTab()).key;

  const delar = new Map(); // key → { ruta, klar, stada, lamnad }
  function rita(tab) {
    const ruta = el(`<div class="stats-pane" data-pane="${tab.key}"></div>`);
    const d = { ruta, stada: null };
    // Avstängd: beskedet överst, resultaten står kvar under det.
    const mal = av(tab) ? avNotis(ctx, ruta, tab, { ...opts, slaPa: opts.slaPa && (() => slaPa(tab)) }) : ruta;
    if (tab.lazy) mal.replaceChildren(el(`<div class="spinner">Laddar ${esc(tab.what)}…</div>`));
    d.klar = Promise.resolve().then(() => tab.render(ctx, mal, tabOpts)).then((stada) => {
      if (typeof stada !== "function") return;
      if (d.lamnad) stada(); // läraren hann vidare innan delen var klar
      else d.stada = stada;
    }, (err) => {
      if (delar.get(tab.key) === d) delar.delete(tab.key); // ett nytt försök nästa gång delen visas
      mal.replaceChildren(el(`<div class="msg error">Kunde inte ladda ${esc(tab.what || "statistiken")}: ${esc(err.message)}</div>`));
    });
    delar.set(tab.key, d);
    return d;
  }
  const lamna = (d) => { d.lamnad = true; d.stada?.(); };
  const delen = (key) => delar.get(key) || rita(finns(key));

  const namn = (t) => h("span", { class: av(t) && "stats-av" }, t.label, av(t) && " · av");
  const iRaden = tabs.filter((t) => FLIKAR.includes(t.key));
  const f = flikar({
    namn: "Resultat", val: iRaden.map((t) => ({ id: t.key, text: namn(t) })), vald: start,
    rita: (key) => delen(key).ruta,
    onByt: (key) => valt(key),
  });
  const spel = h("select", { class: "lu-inmatning stats-spel", "aria-label": "Resultat för ett spel", on: { change: () => spel.value && f.byt(spel.value) } });
  /** Spelen i rullgardinen: de som är av kommer sist. */
  function ritaSpel(vald) {
    const alla = tabs.filter((t) => !FLIKAR.includes(t.key));
    const val = (t) => h("option", { value: t.key }, t.label);
    const avstangda = alla.filter(av);
    spel.replaceChildren(h("option", { value: "" }, "Välj ett spel"), ...alla.filter((t) => !av(t)).map(val),
      ...(avstangda.length ? [h("optgroup", { label: "Av för klassen" }, avstangda.map(val))] : []));
    spel.value = alla.some((t) => t.key === vald) ? vald : "";
    spel.classList.toggle("vald", !!spel.value);
    spel.classList.toggle("av", avstangda.some((t) => t.key === vald));
  }
  let urAdressen = false; // adressen följer lärarens val, inte tvärtom
  function valt(key) {
    // En del som lyssnar (Schack) slutar när den lämnas, även om den laddas än, och läses igen när den visas nästa gång.
    for (const [k, d] of delar) if (k !== key && finns(k).lyssnar) { lamna(d); delar.delete(k); }
    ritaSpel(key);
    sparaStatsTab(key);
    if (!urAdressen) opts.onTab?.(key);
  }
  /** Slå på delen för klassen: beskedet försvinner, resultaten står kvar. */
  async function slaPa(tab) {
    await opts.slaPa(tab.modul, delar.get(tab.key)?.ruta.querySelector(".stats-av-notis"));
    synka();
  }
  /** Delar som är på nu, här eller från en annan sida: beskedet försvinner, och namnen följer med. */
  function synka() {
    for (const [key, d] of delar) if (!av(finns(key))) d.ruta.querySelector(".stats-av-notis")?.remove();
    f.el.querySelectorAll("[role=tab]").forEach((b, i) => b.replaceChildren(namn(iRaden[i])));
    ritaSpel(spel.value);
  }

  ritaSpel(start);
  sparaStatsTab(start);
  f.el.prepend(h("div", { class: "stats-val" }, f.el.firstElementChild, tabs.length > iRaden.length && spel));
  host.replaceChildren(f.el);
  await delen(start).klar;
  return {
    async visa(key) {
      const tab = finns(key);
      urAdressen = true;
      f.byt(tab.key);
      urAdressen = false;
      await delar.get(tab.key)?.klar;
      return tab.key;
    },
    synka,
    stada: () => delar.forEach(lamna),
  };
}

/** Elev-id → progress för klassens elever (en läsning per elev; fel → {}). */
async function loadClassProgress(students) {
  const list = students || [];
  const results = await Promise.all(list.map((s) => data.getProgress(s.id).catch(() => ({}))));
  return new Map(list.map((s, i) => [s.id, results[i] || {}]));
}

// Statistikens delar. `lazy` = modulen laddas med import() vid första
// klick – aldrig i bootgrafen (#271). En ny vy = en rad här.
export const STATS_TABS = [
  { key: "amnen", label: "Ämnen", modul: "plugga", render: (ctx, pane, o) => renderSubjectStats(ctx, pane, o) },
  {
    key: "omraden", label: "Per område", what: "resultat per område", lazy: true, modul: "plugga",
    // #446: klasstabell per ämne/område + djupdykning per frågekategori.
    render: async (ctx, pane, o) => (await import("./teacher-plugga.js")).renderClassPlugga(ctx, pane, o),
  },
  {
    key: "lasresan", label: "Läsresan", what: "Läsresan", lazy: true, modul: "lasresan",
    render: async (ctx, pane, o) =>
      (await import("./teacher-lasresan.js")).renderClassLasresan(ctx, pane, { students: o.students, cls: o.cls }),
  },
  {
    key: "ekvationsresan", label: "Ekvationsresan", what: "Ekvationsresan", lazy: true, modul: "ekvationsresan",
    // #619: klassöversikt + elevdetalj med räknegång.
    render: async (ctx, pane, o) =>
      (await import("./teacher-ekvationsresan.js")).renderClassEkvationsresan(ctx, pane, { students: o.students }),
  },
  {
    key: "prov", label: "Prov", what: "proven", lazy: true,
    when: (o) => !!o.classId,
    // #742: klassens provtillfällen + varje elevs prov över tid – EN collection group-fråga.
    render: async (ctx, pane, o) =>
      (await import("./prov/prov-klass-statistik.js")).renderClassProv(ctx, pane, { classId: o.classId, students: o.students }),
  },
  {
    key: "brakresan", label: "Bråkresan", what: "Bråkresan", lazy: true, modul: "brakresan",
    // #716: klassöversikt, matris och individvy (src/brakresan/larare/).
    render: async (ctx, pane, o) =>
      (await import("./brakresan/larare/klass.js")).renderClassBrakresan(ctx, pane, { students: o.students, cls: o.cls }),
  },
  {
    key: "mattematchen", label: "Mattematchen", what: "Mattematchen", lazy: true,
    when: (o) => !!o.classId,
    // #459: välj period → klassens tabell.
    render: async (ctx, pane, o) =>
      (await import("./tavling/teacher-mm-stats.js")).renderClassMattematchen(ctx, pane, { classId: o.classId, students: o.students }),
  },
  {
    key: "live", label: "Live", what: "Live", lazy: true,
    when: (o) => !!o.classId,
    // #460: klassens Live-matcher + elevernas summa.
    render: async (ctx, pane, o) =>
      (await import("./live/teacher-live-history.js")).renderClassLiveStats(ctx, pane, { classId: o.classId, students: o.students }),
  },
  {
    key: "schack", label: "Schack", what: "schack", lazy: true, modul: "schack", lyssnar: true,
    when: (o) => !!o.classId,
    // #781: statistiken per elev, som uppdateras av sig själv. Partierna och topplistan finns under
    // Vad eleverna ser (#995). Lyssnaren stängs när sidan eller klassen byts.
    render: async (ctx, pane, o) => {
      const vakt = await (await import("./schack/larare/schack-larare.js")).renderSchackSektion(ctx, o.cls, pane, {
        students: o.studentById ? [...o.studentById.values()] : o.students, delar: ["stat"],
      });
      return () => vakt.stang();
    },
  },
  {
    key: "matchdagen", label: "Matchdagen", what: "Matchdagen", lazy: true,
    // #869 (§6.4): bara när någon elev i klassen har Matchdagen (elevModuler, eller hela klassen
    // via enabledModules, #876) – en läsning per elev.
    when: (o) => (Array.isArray(o.cls?.enabledModules) && o.cls.enabledModules.includes("matchdagen") && (o.students || []).length > 0) ||
      (!!o.cls?.elevModuler && Object.entries(o.cls.elevModuler).some(([uid, l]) =>
        Array.isArray(l) && l.includes("matchdagen") && (o.students || []).some((s) => s.id === uid))),
    render: async (ctx, pane, o) =>
      (await import("./matchdagen/larare/md-larare-stat.js")).renderClassMatchdagen(ctx, pane, { cls: o.cls, students: o.students }),
  },
];
