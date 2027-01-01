// ============================================================================
// Pluggporten – lärarsidan: ett arbetsområde i listan och i detaljytan
// (teacher-content-list.js)
// ----------------------------------------------------------------------------
//   omradesrad()     raden: namn, övningstyper, årskurs och ärlig mängd (#441), med
//                    Använd och Duplicera direkt och resten i ⋯
//   omradesdetalj()  detaljytan: samma val, Lägg till innehåll (#40) och områdets
//                    innehåll i ihopfällbara delar (#454, teacher-area-items.js – laddas
//                    med import() första gången, #271): redigera, lägg till och ta bort
//                    enskilda frågor, par och texter
// #679: "Skapat av …" på raden. Använd och Duplicera finns på allt material; öppna,
// ändra och ta bort bara på det kontot får ändra (canEditArea, teacher-role.js).
// ============================================================================

import { areaExerciseTypes, hasGeneratorContent, EXERCISE_TYPES } from "./exercise-types.js";
import { normalizeGrade, gradeLabel } from "./grades.js";
import { canEditArea, createdByLabel } from "./teacher-role.js";
import { generatorSummary } from "./teacher-generator-labels.js";
import { buildMergeForm } from "./teacher-content-merge.js";
import { h, knapp } from "./larare-ui/index.js";
import { detaljknappar, direktknapp, listrad, plats } from "./larare-undervisning/rad.js";
import { felText } from "./larare-undervisning/vy.js";
import { ettFormular } from "./larare-material/vakt.js";

let itemsMod = null; // teacher-area-items.js efter första import() (#454/#271).

const TYPE_BY_ID = new Map(EXERCISE_TYPES.map((t) => [t.id, t]));
/** Korta namn på övningstyperna, i kanonisk ordning. */
const TYPE_SHORT = {
  quiz: "Quiz",
  pairs: "Para ihop",
  bildpar: "Bildpar",
  generator: "Räkna",
  tidsjakt: "Tidsjakten",
  amneslasning: "Ämnesläsning",
};

/** "Quiz, Para ihop, Lästexter" – vad området FAKTISKT har. */
function typer(a) {
  const namn = areaExerciseTypes(a).map((id) => TYPE_SHORT[id] || TYPE_BY_ID.get(id)?.label || id);
  if (a.texts?.length) namn.push("Lästexter"); // ingen egen övningstyp
  return namn.join(", ");
}

/** Ärlig mängd: generator → oändligt, annars faktiska antal. */
function mangd(a) {
  if (hasGeneratorContent(a)) {
    const g = generatorSummary(a.generator);
    return `${g.topics} · genererat · oändligt (${g.variants} ${g.variants === 1 ? "variant" : "varianter"})`;
  }
  const parts = [];
  if (a.quiz?.length) parts.push(`${a.quiz.length} ${a.quiz.length === 1 ? "fråga" : "frågor"}`);
  if (a.pairs?.length) parts.push(`${a.pairs.length} par`);
  if (a.timeline?.length) parts.push(`${a.timeline.length} ${a.timeline.length === 1 ? "händelse" : "händelser"}`);
  const amnes = (a.readingTexts || []).filter((t) => Array.isArray(t?.questions)).length;
  if (amnes) parts.push(`${amnes} ${amnes === 1 ? "ämnestext" : "ämnestexter"}`);
  if (a.texts?.length) parts.push(`${a.texts.length} ${a.texts.length === 1 ? "text" : "texter"}`);
  return parts.length ? parts.join(" · ") : "Tomt – inget innehåll ännu";
}

const arskurs = (a) => (normalizeGrade(a.grade) ? gradeLabel(normalizeGrade(a.grade)) : "");
const rad = (...delar) => delar.filter(Boolean).join(" · ");

/** Åtgärderna som bara den som får ändra området har, i ⋯. */
const egnaVal = (a, svar, gor) => [
  { text: "Redigera", ikon: "pencil", onClick: () => gor.redigera(a) },
  { text: "Lägg till innehåll", ikon: "plus", onClick: () => gor.oppna(a, "merge") },
  { text: "Skapa ämnestexter", ikon: "book", onClick: () => gor.oppna(a, "amnes") },
  { text: "Ta bort", ikon: "trash", tabort: true, onClick: () => gor.taBort(a, svar) },
];

/**
 * Raden i listan. gor = åtgärderna i teacher-content.js: { anvand, duplicera, redigera, oppna, taBort }.
 * Andras material (#679) går att använda och duplicera, men inte att öppna.
 */
export function omradesrad(a, { role, gor }) {
  const eget = canEditArea(a, role), svar = plats();
  return listrad({
    id: a.id, forst: a.coverEmoji || "📖", namn: a.name, cls: "om-rad ma-bildrad", fast: !eget, plats: svar,
    under: rad(typer(a), `Skapat av ${createdByLabel(a)}${eget ? "" : ", bara använda"}`), lage: rad(arskurs(a), mangd(a)),
    direkt: [direktknapp("Använd", `${a.name} i en klass`, () => gor.anvand(a)), direktknapp("Duplicera", `${a.name} till en egen kopia`, () => gor.duplicera(a, svar))],
    val: eget ? egnaVal(a, svar, gor) : [],
  });
}

/**
 * Detaljerna för ett område som kontot får ändra.
 * @param {object} opts
 * @param {string} opts.subjectId, opts.subjectName  ämnet (sparning och Ämnesläsningens AI-prompt, #673)
 * @param {Set<string>|undefined} opts.oppna  delarna som är öppna; undefined = den första med innehåll
 * @param {(oppna:Set<string>)=>void} opts.onOppna  minns dem när detaljerna ritas om
 * @param {(besked:string)=>void} opts.onSaved  läs om tyst och visa beskedet
 * @returns {{ detalj:object, visaDel:(del:"merge"|"amnes")=>void }}
 */
export function omradesdetalj(a, { subjectId, subjectName, gor, kvitto, oppna, onOppna, onSaved }) {
  const svar = plats(), merge = h("div", { hidden: true }), delar = h("div", {}, h("p", { class: "lu-svag", role: "status" }, "Laddar innehållet…"));
  const yta = h("div", { class: "teacher-dark uv-form om-detalj" }, merge, delar);
  const byt = ettFormular(yta);
  let panel = null, vantar = null; // vantar = delen som ska visas när innehållet har laddats

  function visaMerge() {
    const stang = () => {
      merge.hidden = true;
      merge.replaceChildren();
    };
    if (merge.hidden) {
      if (!byt(stang)) return;
      merge.replaceChildren(buildMergeForm(a, merge, { subjectId, onSaved }));
      merge.hidden = false;
    }
    merge.scrollIntoView({ block: "nearest" });
    merge.querySelector("input, textarea")?.focus({ preventScroll: true });
  }
  function visaDel(del) {
    if (del === "merge") return visaMerge();
    if (!panel) return void (vantar = del);
    panel.visaDel(del)?.querySelector(".amn-section")?.openCreate();
  }
  function byggDelar() {
    panel = itemsMod.buildItemsPanel(a, { subjectId, subjectName, oppna, onOppna, byt, onSaved });
    delar.replaceChildren(panel);
    if (vantar) visaDel(vantar);
  }
  // Redan laddad modul → byggs direkt, så att inget blinkar när detaljerna ritas om.
  if (itemsMod) byggDelar();
  else {
    import("./teacher-area-items.js").then((mod) => {
      itemsMod = mod;
      byggDelar();
    }).catch((err) => {
      console.error("Innehållet kunde inte laddas:", err);
      delar.replaceChildren(felText("Kunde inte ladda innehållet just nu. Prova att ladda om sidan."));
    });
  }

  const val = egnaVal(a, svar, gor);
  return {
    visaDel,
    detalj: {
      bild: a.coverEmoji || "📖", rubrik: a.name, under: rad(arskurs(a), mangd(a), `skapat av ${createdByLabel(a)}`),
      innehall: [
        kvitto,
        h("div", {}, detaljknappar([
          knapp({ text: "Redigera", ikon: "pencil", onClick: val[0].onClick }),
          knapp({ text: "Lägg till innehåll", ikon: "plus", onClick: visaMerge }),
          knapp({ text: "Använd i en klass", ikon: "check", onClick: () => gor.anvand(a) }),
        ], [{ text: "Duplicera", ikon: "copy", onClick: () => gor.duplicera(a, svar) }, ...val.slice(2)], a.name), svar),
        yta,
      ].filter(Boolean),
    },
  };
}
