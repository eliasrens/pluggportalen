// ============================================================================
// Pluggporten – game-shared.js
// Gemensamt verktyg för alla gamemodes: metadata, små hjälpare, belöning
// (grind-skydd), övningsram, resultat-/firande-skärm och frågemotorn som
// Quiz och Läsförståelse delar. Själva spelen ligger i games-*.js.
// ============================================================================

import * as data from "./data.js";
import { app, el, go, renderTopbar } from "./ui.js";
import { confetti, sound, isMuted, toggleMuted } from "./fx.js";
import { getXp } from "./data-xp.js";
import { grindMultiplier, xpForExercise, xpIntoLevel } from "./leveling.js";
import { awardProjectionPatch, mirrorStudentProjection, ovatIdag } from "./projection-sync.js";
import { coinIcon } from "./icons.js";
import { MAX_QUESTIONS_PER_SESSION, pickRotatingQuestions } from "./question-rotation.js";

export const enc = encodeURIComponent;

// Gamemode-katalogen och synlighets-hjälparna bor i gamemode-visibility.js
// (browser-fritt → enhetstestbart). Re-exporteras här för de många moduler som
// redan importerar { GAMEMODES } från game-shared.js.
export {
  GAMEMODES,
  ALL_MODES,
  areaContentFlags,
  availableGamemodes,
  visibleGamemodes,
  visibleGamemodesForStudent,
  visibleGamemodesForClassArea,
  normalizeHiddenModes,
  normalizeAreaModes,
  isModeHidden,
  isModeHiddenForClass,
  isModeHiddenForStudent,
  classAreaHiddenModes,
  effectiveHiddenModes,
  isModeHiddenForClassArea,
  areaStarModes,
} from "./gamemode-visibility.js";

// ---------------------------------------------------------------------------
// Små hjälpare
// ---------------------------------------------------------------------------

/** Enkel HTML-escape för att lägga in text säkert i markup. */
export function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Blanda en array (kopia, Fisher–Yates). */
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Max antal frågor per NY quiz-/läsförståelse-session (10). Själva taket + den
// roterande urvalslogiken bor i question-rotation.js (browser-fri → enhetstestbar).
export { MAX_QUESTIONS_PER_SESSION };

/**
 * Välj vilka frågor en NY session ska köra ur områdets pool, MED rotation:
 * varje session serverar osedda frågor tills poolen körts igenom (ett varv),
 * sedan nollställs spårningen och nästa varv slumpas om.
 *
 * @param {Array} pool  hela områdets fråge-pool (för läget)
 * @param {string[]} seen  nycklar som redan serverats i pågående varv (från
 *                          data.getQuestionRotation; saknas → slumpad start)
 * @param {number} [limit]  max frågor (Quiz lämnar plats för tidslinjefrågor, #599)
 * @returns {{questions: Array, seen: string[]}}  frågorna att köra + den
 *          uppdaterade listan sedda nycklar att spara (data.saveQuestionRotation).
 *
 * OBS: Detta gäller BARA när en ny session byggs. Omspel/retry av fel-svarade
 * frågor går inte via den här – de kör exakt sina specifika frågor (repetition
 * inom rundan sköts av runQuestions och rör inte det här urvalet).
 */
export function pickSessionQuestions(pool, seen, limit = MAX_QUESTIONS_PER_SESSION) {
  return pickRotatingQuestions(pool, seen, limit);
}

/** Har frågan en icke-tom källtext ("passage")? En sådan fråga är en
 *  läsförståelse-fråga (visas med sin text ovanför i Läsförståelse-läget). */
export function hasPassage(q) {
  return !!(q && typeof q.passage === "string" && q.passage.trim());
}

/**
 * Pool för de frågelägen som INTE visar någon källtext (Quiz, Kunskapsjakt):
 * bara frågor UTAN passage. Läsförståelse-frågor (med passage) skulle annars
 * läcka in oläsbara ("enligt texten ..." utan synlig text). Läsförståelse gör
 * tvärtom och kör bara frågor MED passage (se startLasforstaelse).
 *
 * Faller tillbaka till hela poolen om ALLA frågor har passage (ett rent
 * läsförståelse-område), så Quiz/Kunskapsjakt aldrig blir tomma.
 * @param {Array} quiz  områdets quiz-lista
 * @returns {Array}
 */
export function plainQuizPool(quiz) {
  const arr = Array.isArray(quiz) ? quiz : [];
  const plain = arr.filter((q) => !hasPassage(q));
  return plain.length > 0 ? plain : arr;
}

/** Stjärnor (1–3) ur en andel rätt (0–1). Den som klarar övningen får minst 1. */
export function starsFromRatio(ratio) {
  if (ratio >= 0.99) return 3;
  if (ratio >= 0.7) return 2;
  return 1;
}

/** Rita stjärnrad, t.ex. ★★☆. */
export function starRow(stars, max = 3) {
  let s = "";
  for (let i = 0; i < max; i++) s += i < stars ? "★" : "☆";
  return s;
}

/**
 * Uppmuntrande slutmening – aldrig skamsen, även vid få rätt. `retried` = fel på
 * något första svar men allt rätt till slut (#467 F3) → inget "kunde allt".
 */
export function cheer(stars, retried = false) {
  if (stars >= 3 && retried) return "Starkt kämpat – du fick alla rätt till slut! 🌟";
  if (stars >= 3) return "Fantastiskt jobbat! Du är en stjärna! 🌟";
  if (stars >= 2) return "Bra kämpat! Du kan det här! 💪";
  return "Bra att du övar – du blir bättre för varje gång! 🚀";
}

/** Yttre ram för en pågående övning: tillbaka-länk + titel + kropp (#game-body). */
export function gameFrame({ subj, area, title, emoji, right = "" }) {
  const view = el(`<div>
    <a class="back-link" id="back">← Till området</a>
    <div class="game-head">
      <div class="game-title"><span class="game-emoji">${emoji}</span> ${title}</div>
      <div class="game-head-right">${right}</div>
    </div>
    <div id="game-body"></div>
  </div>`);
  view.querySelector("#back").addEventListener("click", () =>
    go(`#/elev/omrade?subj=${enc(subj)}&area=${enc(area)}`)
  );
  return view;
}

/** Liten mute-knapp (delas av Kunskapsjakt m.fl.). */
export function muteButton() {
  const b = el(
    `<button class="mute-btn" title="Ljud på/av">${isMuted() ? "🔇" : "🔊"}</button>`
  );
  b.addEventListener("click", () => {
    const muted = toggleMuted();
    b.textContent = muted ? "🔇" : "🔊";
    if (!muted) sound.click();
  });
  return b;
}

// ---------------------------------------------------------------------------
// Belöning + framsteg
// ---------------------------------------------------------------------------

// Lägen som bygger en HELT NY session vid varje omspel: de serverar ett nytt,
// roterande urval på max 10 osedda frågor (se pickSessionQuestions), så ett omspel
// är i praktiken en ny övning – inte samma runda igen. Därför räknas de som full
// övning varje gång och slipper grind-reduktionen (full pott coins + XP alltid).
// Övriga lägen (kunskapsjakt = tidsloop på hela poolen, para/memory = par) kör
// oförändrat grind-skydd. Rör inte de par-baserade lägena.
const FULL_REWARD_MODES = new Set(["quiz", "lasforstaelse"]);

// Grind-trappan för omspel i icke-quiz/läsförståelse-lägen (100 → 80 → 60 →
// 40 → 20 % golv) bor i leveling.js (grindMultiplier, ren → testbar och delad
// med Ämnesläsningen).

/**
 * Dela ut belöning (coins + XP) + spara framsteg för en avklarad övning.
 * Grind-skydd (trappa): första gången ger full pott, därefter skalas coins och
 * XP ned med grindMultiplier() baserat på antalet TIDIGARE körningar av samma
 * övning i samma läge (100 → 80 → 60 → 40 → 20 % golv). Räknaren lagras per
 * (elev, område, läge) i studentData.progress[area][mode].plays (se data.js) och
 * höjs varje gång en övning slutförs. UNDANTAG: FULL_REWARD_MODES (quiz +
 * läsförståelse) ger full pott varje gång eftersom varje omspel är en ny slumpad
 * session. XP-potten (basXP + stjärnor × perStar) definieras i leveling.js.
 * `catStats` (#445, valfri) = sessionens rätt/totalt per frågekategori; sparas
 * additivt i progress (saveProgress) och påverkar INTE coins/XP/stjärnor.
 * @returns {Promise<{coins:number, xp:number, totalXp:number, firstTime:boolean, reduced:boolean, pct:number, prevAreaProgress:(object|null), tak:boolean, takText:string}>}
 */
export async function awardExercise(area, mode, { stars, bestScore, baseCoins, catStats, classResult }) {
  let firstTime = true;
  let prevPlays = 0; // antal tidigare avklarade körningar (n i trappan)
  let prevAreaProgress = null; // progress[area] FÖRE spelet (#447: "du blev bättre på …")
  try {
    const progress = await data.getProgress();
    prevAreaProgress = progress?.[area] || null;
    const node = progress?.[area]?.[mode];
    firstTime = !node?.completed;
    // Bakåtkompatibel räknare: saknas plays → 0. Har en äldre elev redan klarat
    // övningen (completed) men inget plays-fält, räkna det som (minst) en tidigare
    // körning så omspel skalas som förr i stället för att nollställas till full pott.
    prevPlays =
      typeof node?.plays === "number" ? node.plays : node?.completed ? 1 : 0;
  } catch {}
  let coins = Math.max(1, Math.round(baseCoins));
  let xp = xpForExercise(stars);
  const reduced = !firstTime && !FULL_REWARD_MODES.has(mode);
  let mult = 1;
  if (reduced) {
    mult = grindMultiplier(prevPlays);
    // Coins avrundas ALLTID uppåt (Math.ceil) – hellre ett mynt för mycket än
    // för lite, så en udda baspott inte blir orättvist nedåt-avrundad vid
    // grind-nedskalning. Gäller alla grind-lägen. XP avrundas som förr.
    coins = Math.max(1, Math.ceil(baseCoins * mult));
    xp = Math.max(1, Math.round(xp * mult));
  }
  const pct = Math.round(mult * 100); // andel av full pott den här körningen, för hinten
  // Mynt + XP + dagskvittot i EN transaktion (#853, SAKERHET-MYNT §6 B1).
  // Taket kan klippa beloppet → resultatskärmen visar det verkliga + takText.
  // data-mynt.js laddas dynamiskt: game-shared.js ligger i bootgrafen (#271).
  let totalXp = 0;
  let tak = false;
  let takText = "";
  try {
    const mynt = await import("./data-mynt.js");
    const r = await mynt.tjanaMynt("ovning", coins, { xp });
    coins = r.mynt;
    xp = r.xp;
    totalXp = r.xpTotal ?? 0;
    tak = r.tak;
    takText = mynt.MYNT_DAG_TAK_TEXT;
  } catch {
    totalXp = await getXp().catch(() => 0);
  }
  try {
    // Höj räknaren för nästa gång (prevPlays var värdet FÖRE denna körning).
    await data.saveProgress(area, mode, {
      completed: true,
      stars,
      bestScore,
      plays: prevPlays + 1,
      ...(catStats && Object.keys(catStats).length > 0 ? { cat: catStats } : {}),
    });
  } catch {}
  // Håll klass-projektionen färsk (#233): spegla elevens nya totaler in i alla
  // dess klassers projektioner. Läs elevens FÄRSKA studentData EN gång (efter
  // att coins/xp/progress sparats) och härled stars/xp/completed EXAKT som
  // by-översikten (awardProjectionPatch → progressTotals/xpFromStudentData).
  // Aldrig kastande: en misslyckad projektions-skrivning – eller läsning – får
  // inte fälla själva belöningen (self-heal täcker upp).
  try {
    const uid = data.currentStudentId();
    if (uid) {
      const sd = await data.getStudentData(uid);
      await mirrorStudentProjection(
        data.updateStudentProjectionAllClasses,
        uid,
        { ...awardProjectionPatch(sd), ovat: ovatIdag() } // ovat: lärarens Hem (#807)
      );
    }
  } catch {}
  // Gården (#329): varje avklarad övning låter växande grödor i odlingsbädden
  // växa ett steg (tillväxt via plugguppgifter, inte tid). Samma kontrakt som
  // projektions-speglingen ovan: ALDRIG kastande – ett gårds-fel får inte störa
  // belöningsflödet. Dynamisk import så data-farm.js hålls utanför den statiska
  // bootgrafen härifrån (#271); elever utan växande grödor kortsluts inne i
  // growCropsFromExercise utan extra Firestore-trafik.
  try {
    const { growCropsFromExercise } = await import("./data-farm.js");
    await growCropsFromExercise();
  } catch {}
  // Klasscentret (#479): Klass-EXP enligt regelregistret (kc-exp-regler.js).
  // classResult = lägets resultatform (quiz { ratt, totalt }, rakna { ratt });
  // saknas den räknas omgången som "klar". Dynamisk import (#271) och INGEN
  // await – utdelningen väntar ut takt-spärren i bakgrunden och får aldrig
  // störa eller fördröja elevens egen belöning.
  import("./klasscenter/kc-koppling.js")
    .then((m) => m.klassExpEfterOvning({ modul: mode, resultat: classResult, area }))
    .catch(() => {});
  return { coins, xp, totalXp, firstTime, reduced, pct, prevAreaProgress, tak, takText };
}

/**
 * Gemensam resultat-/firande-skärm. Delar ut belöning och visar konfetti.
 * @param {object} opts
 * @param {function} opts.replay  startar om samma övning
 * @param {boolean} [opts.noStars]  turbaserade lägen (t.ex. Memory) har inga
 *   stjärnor: dölj stjärnraden och ersätt med neutral uppmuntran. Övriga lägen
 *   (para-ihop/quiz m.fl.) skickar inte flaggan och är helt oförändrade.
 * @param {object} [opts.catStats]  rätt/totalt per frågekategori (#445), se awardExercise.
 * @param {object} [opts.classResult]  resultat för Klass-EXP-regeln (#479), se awardExercise.
 * @param {string} [opts.scoreHtml]  extra resultat-markup under scoreLine (Tidsjaktens nyckeltal, #599).
 */
export async function showResult({ container, subj, area, mode, stars, scoreLine, scoreHtml = "", baseCoins, bestScore, replay, noStars = false, catStats, classResult }) {
  container.innerHTML = `<div class="spinner">Sparar…</div>`;
  // "Så gick det" per kategori + stjärnhjälpen (#447): NY fil → dynamisk import
  // (#271), hämtas parallellt med sparningen. Saknas den visas kortet som förr.
  const feedbackMod = import("./plugga-framsteg.js").catch(() => null);
  const { coins, xp, totalXp, reduced, pct, prevAreaProgress, tak, takText } = await awardExercise(area, mode, { stars, bestScore, baseCoins, catStats, classResult });
  await renderTopbar(); // uppdatera coins-saldo + nivå i sidhuvudet
  let feedback = "";
  let retried = false;
  try {
    const fb = await feedbackMod;
    feedback = fb?.resultFeedbackHtml({ catStats, prevAreaProgress, noStars, mode, stars }) || "";
    retried = !!fb?.hadFirstTryMisses(catStats, mode);
  } catch {}

  // Levlade eleven upp av den här övningen? (jämför nivå före/efter XP-potten)
  const after = xpIntoLevel(totalXp);
  const before = xpIntoLevel(Math.max(0, totalXp - xp));
  const leveledUp = after.level > before.level;

  const view = el(`<div class="result-card panel center">
    <div class="result-emoji">${noStars || stars >= 2 ? "🎉" : "😀"}</div>
    <h1>Bra jobbat!</h1>
    ${noStars ? "" : `<div class="result-stars">${starRow(stars)}</div>`}
    ${scoreLine ? `<p class="result-score">${scoreLine}</p>` : ""}
    ${scoreHtml}
    <div class="coin-pop">${coinIcon(22)} +${coins} pluggcoins</div>
    <div class="xp-pop">⭐ +${xp} XP</div>
    ${leveledUp ? `<div class="levelup-pop">🎉 Ny nivå – du är nu <b>nivå ${after.level}</b>!</div>` : ""}
    ${tak ? `<p class="hint">${esc(takText)}</p>` : ""}
    ${reduced ? `<p class="hint">Du har spelat den här övningen förut, så du får färre coins och XP den här gången (${pct} % av full pott).</p>` : ""}
    <p class="cheer">${noStars ? "Alla par hittade – vilket minne du har! 🧠" : cheer(stars, retried)}</p>
    ${feedback}
    <div class="result-actions">
      <button class="btn gron" id="again">Spela igen</button>
      <button class="btn ghost" id="more">Till området</button>
    </div>
  </div>`);
  container.replaceChildren(view);
  if (noStars || stars >= 2) {
    const helskarm = document.fullscreenElement; // äventyret (#960): utanför elementet syns inget
    confetti(undefined, helskarm?.contains(container) ? helskarm : undefined);
  }
  sound.finish();

  view.querySelector("#again").addEventListener("click", () => replay());
  view.querySelector("#more").addEventListener("click", () =>
    go(`#/elev/omrade?subj=${enc(subj)}&area=${enc(area)}`)
  );
}

// ---------------------------------------------------------------------------
// Frågemotor (delas av Quiz och Läsförståelse)
// ---------------------------------------------------------------------------
// Själva frågemotorn bor numera i game-questions.js (utbruten för radgränsen +
// för att äventyrsmotorns frågeadapter ska kunna dela den enskilda fråge-
// renderingen). Re-exporteras här så befintliga importvägar är oförändrade.
export { renderQuestionCard, runQuestions } from "./game-questions.js";
