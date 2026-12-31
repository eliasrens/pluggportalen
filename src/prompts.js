// ============================================================================
// Pluggporten – AI-prompter (prompts.js)
// ----------------------------------------------------------------------------
// Läraren bygger en prompt på innehållssidan (#/larare/material/plugga): hen kryssar i
// vilka övningstyper området ska ha och får en prompt som är anpassad efter just
// de valen. Prompten klistras in i valfri AI (ChatGPT, Claude, Gemini ...)
// tillsammans med en PDF/lektionstext eller ett eget önskemål. AI:n svarar med
// en JSON i EXAKT det format som lärarsidans innehållsinmatning validerar
// (se src/validate.js och docs/DATAMODELL.md).
//
// Prompten innehåller schemat + ett komplett exempel, så att den genererade
// JSON:en passerar valideringen direkt. Textfragmenten (schema/regler/exempel)
// bor i src/prompt-parts.js – här komponeras de bara ihop.
//
// Tidigare fanns även en fristående prompt-sida med tre statiska prompter
// (komplett/quiz/par). Den var redundant med den dynamiska byggaren nedan och
// togs bort (issue #62) – buildAreaPrompt täcker alla tre fallen via valen.
// ============================================================================

import { normalizeExerciseTypes, areaExerciseTypes } from "./exercise-types.js";
import { gradeNr, gradeAge, DEFAULT_GRADE_NR } from "./grades.js";
import {
  SCHEMA,
  SCHEMA_TIMELINE,
  EXAMPLE,
  SKALA_QUIZ,
  SKALA_PAR_BAS,
  SKALA_PAR_BILDPAR,
  SKALA_PAR_INGA_BILDPAR,
  SKALA_TEXTER,
  REGLER,
  materialBlock,
  areaExample,
  skalaTimeline,
} from "./prompt-parts.js";
import { areaTimelineSpan, formatYear } from "./validate-timeline.js";
import { EXISTING_MAX_CHARS, existingContentBlock, generatorContext } from "./prompt-existing.js";
import {
  AMNES_TEXTERNA,
  NIVAER_ORD,
  REGLER_AMNES,
  SCHEMA_AREA_HEAD,
  SCHEMA_READING_TEXTS,
  amnesFragorna,
  amnesKrav,
  amnesNivaer,
  amnesSvarsformat,
} from "./prompt-amnes.js";
import { AMNES_LEVELS } from "./lasresan/config.js";
import { normalizeTextsPerLevel, readingTextsOf } from "./amneslasning/content.js";

// Exempel-JSON som innehållssidan visar som mall ("Visa exempel-JSON").
export const EXAMPLE_JSON = EXAMPLE;

/**
 * Bygg en komplett områdes-prompt som speglar de valda övningstyperna.
 *
 * AI:n ombeds bara skapa innehåll för de valda typerna – övriga listor ska vara
 * tomma. Bildpar-instruktionerna tas bara med om "bildpar" valts; annars förbjuds
 * bildpar uttryckligen (och exemplet visar inget bildpar). Ett tomt/ogiltigt val
 * behandlas som "allt utom bildpar" (quiz + text-par), så knappen aldrig ger en
 * innehållslös prompt.
 *
 * Årskursen (om satt) styr språk, svårighetsgrad och exempel – men bara som en
 * styrning läraren kan sätta, inte tvingande (issue #145). Saknas den används
 * dagens standard (årskurs 4), så äldre områden får samma prompt som förut.
 *
 * Tidsjakten (issue #596): är "tidsjakt" vald ber prompten även om "timeline"
 * (historiska händelser med heltalsår) – lärarens antal (opts.timelineCount,
 * 5/10/15/20) eller en skala efter materialet – med kvalitetskraven och ett
 * exempel. Är den inte vald nämns tidslinjen inte alls (prompten som förut).
 *
 * Ämnesläsning (#673): är "amneslasning" vald ber prompten även om ämnestexter
 * i "readingTexts" (bilaga A:s nivåer/texter/frågor, opts.amnesCount per nivå,
 * förval 3). Är den ENSAM vald ber prompten BARA om ämnestexter – texts, quiz
 * och pairs ska vara tomma (spec §6.4).
 *
 * @param {string[]} types – valda typ-id ("quiz", "pairs", "bildpar", "tidsjakt", "amneslasning").
 * @param {string} [onskemal] – valfritt fritext-önskemål (vävs in i materialblocket).
 * @param {string|number|null} [grade] – årskurs ("ak1".."ak9" eller null).
 * @param {{timelineCount?:number, amnesCount?:number}} [opts] – lärarens antal
 *   tidslinjehändelser / ämnestexter per nivå.
 * @returns {string} färdig prompt att kopiera.
 */
export function buildAreaPrompt(types, onskemal, grade, opts = {}) {
  const set = new Set(normalizeExerciseTypes(types));
  // Bara Tidsjakten vald räknas inte som "inget val" – då blir det bara tidslinje
  // (+ faktatexter), inte quiz + par.
  const inget = set.size === 0;
  const wantQuiz = inget || set.has("quiz");
  const wantPairs = inget || set.has("pairs") || set.has("bildpar");
  const wantImages = set.has("bildpar");
  const wantTimeline = set.has("tidsjakt");
  const wantAmnes = set.has("amneslasning");
  // Bara Ämnesläsning: inga faktatexter, quiz eller par – bara ämnestexter.
  const onlyAmnes = wantAmnes && set.size === 1;

  const valda = [
    wantQuiz && "quiz (Quiz, Läsförståelse och Kunskapsjakt)",
    wantPairs &&
      (wantImages
        ? "fakta-par inklusive bildpar (Para ihop och Memory)"
        : "fakta-par som text (Para ihop och Memory)"),
    wantTimeline && "tidslinjefrågor (Tidsjakten – eleven drar en markör till rätt årtal)",
    wantAmnes && `ämnestexter (Ämnesläsning – läsförståelsetexter med frågor på ${NIVAER_ORD})`,
  ]
    .filter(Boolean)
    .join(", ");

  const krav = onlyAmnes
    ? [`- Skapa INGA faktatexter – låt "texts" vara en tom lista [].`]
    : [`- Faktatexter (varje "body" ca 3–6 meningar):`, SKALA_TEXTER];
  if (wantQuiz) {
    krav.push("- Quizfrågor med 4 svarsalternativ vardera:", SKALA_QUIZ);
  } else {
    krav.push(`- Skapa INGA quizfrågor – låt "quiz" vara en tom lista [].`);
  }
  if (wantPairs) {
    krav.push("- Fakta-par (begrepp ↔ kort förklaring):", SKALA_PAR_BAS);
    krav.push(wantImages ? SKALA_PAR_BILDPAR : SKALA_PAR_INGA_BILDPAR);
  } else {
    krav.push(`- Skapa INGA fakta-par – låt "pairs" vara en tom lista [].`);
  }
  if (wantTimeline) {
    krav.push(`- Tidslinjehändelser i "timeline" (heltalsår, inga svarsalternativ):`, skalaTimeline(opts?.timelineCount));
  }
  if (wantAmnes) {
    krav.push(`- Ämnestexter i "readingTexts" (INTE i "texts"): ${amnesKrav(normalizeTextsPerLevel(opts?.amnesCount))}`);
  }

  // Årskurs: sätt av läraren → styr språk/svårighetsgrad. Saknas den används
  // dagens standard (åk 4) så prompten ser likadan ut som förut.
  const nr = gradeNr(grade) ?? DEFAULT_GRADE_NR;
  const age = gradeAge(grade) ?? nr + 6;
  const gradniva = `Materialet riktar sig till elever i årskurs ${nr} (ca ${age} år). Anpassa språk, svårighetsgrad och exempel efter den årskursen – enklare och mer konkret för låga årskurser, mer nyanserat och abstrakt för höga. Detta är en styrning, inte en tvingande regel.`;

  return `Du hjälper en lärare att skapa studiematerial för en studiesajt för årskurs ${nr}.

Utifrån den bifogade PDF:en / texten nedan ska du skapa ETT arbetsområde som JSON i exakt det här formatet.
Läraren har valt vilka övningstyper området ska ha: ${valda}. Skapa BARA innehåll för de valda typerna – låt alla övriga listor vara tomma ([]).

${gradniva}

${onlyAmnes ? SCHEMA_AREA_HEAD : SCHEMA}${wantTimeline ? `\n${SCHEMA_TIMELINE}` : ""}${wantAmnes ? `\n${SCHEMA_READING_TEXTS}` : ""}

${onlyAmnes ? "Innehållskrav:" : "Innehållskrav (mängden ska VÄXA med hur mycket text du fått – ju mer text, desto fler frågor och par):"}
${krav.join("\n")}

${onlyAmnes ? REGLER_AMNES : REGLER}

Exempel på hur svaret ska se ut (följ formatet, byt ut innehållet):
${areaExample({ wantQuiz, wantPairs, wantImages, wantTimeline, wantAmnes, wantTexts: !onlyAmnes })}

${materialBlock(onskemal)}`;
}

// Tak för "BEFINTLIGT INNEHÅLL"-blocket i tecken (#471, ersätter #453:s 40-radstak).
export const MORE_PROMPT_MAX_CHARS = EXISTING_MAX_CHARS;

/**
 * "Lägg till"-panelens prompt (issue #453): MER innehåll till ett BEFINTLIGT
 * område. Bygger på buildAreaPrompt OFÖRÄNDRAD (områdets typer + årskurs) och
 * lägger till ett tillägg som ber AI:n att bara svara med det nya. Issue #471:
 * HELA det befintliga innehållet (texter, quiz med alternativ/svar/kategori/
 * passage, par) skickas med som JSON så AI:n ser allt och inte
 * upprepar det; bara extrema områden kortas (EXISTING_MAX_CHARS, med notering).
 * Har området läsförståelse-frågor (quiz[].passage) ombeds AI:n göra fler av
 * samma slag. Räknegeneratorn är inget AI-innehåll och skickas inte med som typ –
 * men dess räknesätt (#470) nämns som kontext.
 *
 * @param {object} area – områdesdokumentet ({ name, grade, exerciseTypes, quiz, pairs, … }).
 * @param {string} [onskemal] – lärarens valfria önskemål, t.ex. "fler svåra frågor om handel".
 * Tidsjakten (#596): har området tidslinjefrågor skickas även de med, och nya
 * händelser ska ligga inom områdets tidsspann (timelineSpan) om ett sådant finns.
 *
 * @param {number} [maxChars] – tak för befintligt-blocket (för tester).
 * @param {{timelineCount?:number}} [opts] – lärarens antal nya tidslinjehändelser.
 * @returns {string}
 */
export function buildMorePrompt(area, onskemal, maxChars = EXISTING_MAX_CHARS, opts = {}) {
  const name = String(area?.name || "arbetsområdet").trim();
  const types = areaExerciseTypes(area).filter((t) => t !== "generator");
  const extra = String(onskemal || "").trim();
  const bas = buildAreaPrompt(
    types,
    `Mer innehåll till det befintliga arbetsområdet "${name}"${extra ? `. Önskemål: ${extra}` : ""}`,
    area?.grade ?? null,
    opts
  );
  const wantTimeline = types.includes("tidsjakt");

  const befintligt = existingContentBlock(
    area,
    wantTimeline ? ["texts", "quiz", "pairs", "timeline"] : ["texts", "quiz", "pairs"],
    `allt detta finns redan i "${name}" (samma JSON-format som ovan; "answerIndex" pekar ut rätt svar):`,
    maxChars
  );
  const harPassage = (area?.quiz || []).some((q) => q && String(q.passage || "").trim());
  const generator = generatorContext(area);

  const listor = wantTimeline ? `"texts", "quiz", "pairs" och/eller "timeline"` : `"texts", "quiz" och/eller "pairs"`;
  const krav = [
    `- Svara med samma JSON-format som ovan, men ta BARA med det NYA innehållet (nya ${listor}). Behåll "name": "${name}".`,
    befintligt && "- Läs igenom det befintliga innehållet nedan och bygg vidare i samma stil, ton och svårighetsnivå.",
    "- Upprepa INTE det som redan finns i området, och skriv inga nära varianter av det (samma fråga med andra ord, samma begrepp, samma faktapåstående).",
    "- Hitta inte på nya övningstyper – skapa bara innehåll för de typer som anges ovan.",
  ].filter(Boolean);
  if (harPassage) {
    krav.push(
      `- Området används för läsförståelse: varje ny quizfråga MÅSTE ha en egen "passage" (3–5 meningar bakgrundsinformation) precis som de befintliga frågorna. Frågan ska ändå gå att besvara med rätt ämneskunskap UTAN att läsa passagen – "enligt texten", "i texten" och liknande är förbjudet.`
    );
  }
  if (generator) krav.push(`- ${generator}`);
  const titles = types.includes("amneslasning") ? existingTitlesList(area) : "";
  if (titles) krav.push(`- Ämnestexterna nedan finns redan – skriv INTE om samma sak igen:\n${titles}`);
  const span = wantTimeline ? areaTimelineSpan(area) : null;
  if (span) {
    krav.push(
      `- Tidslinjen går från ${formatYear(span.from)} till ${formatYear(span.to)}: alla nya händelser MÅSTE ha ett "year" inom det spannet. Skicka inte med "timelineSpan".`
    );
  }

  return `${bas}

VIKTIGT – detta gäller MER innehåll till ett BEFINTLIGT arbetsområde ("${name}"), inte ett nytt område.
${krav.join("\n")}${befintligt ? `\n\n${befintligt}` : ""}`;
}

/** Områdets befintliga ämnestexter som en punktlista ("- Titel (nivå 2)"), eller "". */
export function existingTitlesList(area) {
  return readingTextsOf(area)
    .filter((t) => t && String(t.title || "").trim())
    .map((t) => `- ${String(t.title).trim()}${AMNES_LEVELS.includes(t.level) ? ` (nivå ${t.level})` : ""}`)
    .join("\n");
}

/**
 * Panelen "📖 Skapa ämnestexter" (#673): AI-prompten enligt bilaga A. Tal,
 * nivåbeskrivningar och kategorier kommer ur src/lasresan/config.js (via
 * prompt-amnes.js) – samma som valideringen använder.
 *
 * @param {object} p
 * @param {object} p.area – områdesdokumentet ({ name, grade, readingTexts? }).
 * @param {string} [p.subjectName] – ämnets namn, t.ex. "SO".
 * @param {number} [p.count] – texter per nivå (1–5, förval 3).
 * @param {string} [p.onskemal] – lärarens önskemål (valfritt).
 * @param {string} [p.material] – lärarens eget material (valfritt).
 * @returns {string}
 */
export function buildAmnesPrompt({ area, subjectName, count, onskemal, material } = {}) {
  const n = normalizeTextsPerLevel(count);
  const name = String(area?.name || "arbetsområdet").trim();
  const subject = String(subjectName || "").trim() || "okänt ämne";
  const nr = gradeNr(area?.grade) ?? DEFAULT_GRADE_NR;
  const wish = String(onskemal || "").trim();
  const mat = String(material || "").trim();
  const titles = existingTitlesList(area);
  const extra = [
    wish && `Lärarens önskemål: ${wish}`,
    mat && `Utgå från det här materialet och håll dig till fakta som stämmer med det:\n${mat}`,
    titles && `Området har redan de här texterna – skriv INTE om samma sak igen:\n${titles}`,
  ].filter(Boolean);

  return `Du skriver läsförståelsetexter till Pluggporten, en lärplattform för elever i
grundskolan. Texterna ska användas i övningen Ämnesläsning i arbetsområdet
"${name}" i ämnet ${subject}, för elever i årskurs ${nr}.

UPPDRAG
Skriv ${n} texter per nivå på ${NIVAER_ORD}, alltså ${n * AMNES_LEVELS.length} texter totalt,
om arbetsområdet. Varje text har egna flervalsfrågor.${extra.length ? `\n${extra.join("\n")}` : ""}

${amnesNivaer()}

${AMNES_TEXTERNA}

${amnesFragorna()}

${amnesSvarsformat(n)}`;
}
