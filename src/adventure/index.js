// ============================================================================
// Pluggporten – äventyrsmotorn: index.js  (pageElevAventyr)
// ----------------------------------------------------------------------------
// Route-ingången för äventyrsläget (#/elev/aventyr?subj=&area=&tema=). Laddar
// områdesinnehållet + elevens avatar (med köpt klädsel), bygger frågeadaptern för
// temats frågekällor och startar den tema-agnostiska motorn (start.js → engine.js). Själva
// spel-logiken finns i engine.js – den här filen är bara "sätt ihop och kör",
// i samma anda som pageElevSpela() i gamemodes.js.
// ============================================================================

import * as data from "./../data.js";
import { app, el, go, loading, renderTopbar, getParams } from "./../ui.js";
import { avatarMarkup, DEFAULT_AVATAR } from "./../avatars.js";
import { gameFrame } from "./../game-shared.js";
import { normalizeGenerator } from "./../exercise-types.js";
import { startaAventyr } from "./start.js";
import { vantaPaHandsak } from "./sen-handsak.js";
import { skapaHelskarmsram } from "../helskarmsram.js";
import { foljSpelyta } from "../spelyta.js";
import { makeQuestionAdapter } from "./question-adapter.js";
import { makeGeneratorAdapter } from "./generator-adapter.js";
import { THEMES } from "./themes/index.js";
import { testTheme } from "./themes/test-tema.js";

/**
 * Elevens äventyrssida. Kräver ?subj=&area=; ?tema= väljer tema (default testbanan).
 */
export async function pageElevAventyr() {
  if (!data.isLoggedIn()) return go("#/elev");
  loading();
  await renderTopbar();

  const { subj, area, tema } = getParams();
  if (!subj || !area) return go("#/elev/plugga");

  const theme = THEMES[tema] || testTheme;

  const hamta = () => Promise.all([data.getArea(subj, area), safeStudentData()]);
  const felruta = (err) =>
    el(`<div class="panel"><div class="msg error">Kunde inte ladda äventyret: ${err.message}</div></div>`);
  let hamtat;
  try {
    hamtat = await hamta();
  } catch (err) {
    app.replaceChildren(felruta(err));
    return;
  }
  if (!hamtat[0]) return go("#/elev/plugga");

  const view = gameFrame({ subj, area, title: theme.namn || "Äventyr", emoji: theme.progressIcon || "🗺️" });
  const body = view.querySelector("#game-body");
  app.replaceChildren(view);
  foljSpelyta(view); // världen fyller hela ytan medan den visas (#974)

  // Finns 3D går spelet att visa i helskärm (#960), även när det startar på vanliga kartan.
  // Omspelet stannar då i samma ram (byggs sidan om lämnar webbläsaren helskärmen), men läser
  // område och elev på nytt precis som när sidan öppnas. Övriga teman öppnar sidan igen.
  const ram = theme.tre ? skapaHelskarmsram(body) : null;
  const mount = ram ? ram.mount : body;
  const runda = {
    theme, subj, area, mount,
    host: ram ? ram.el : document.body,
    onReplay: ram ? spelaIgen : () => pageElevAventyr(),
  };
  async function spelaIgen() {
    if (!data.isLoggedIn()) return go("#/elev");
    mount.replaceChildren(el(`<div class="spinner">Laddar…</div>`));
    await renderTopbar();
    let nytt;
    try {
      nytt = await hamta();
    } catch (err) {
      mount.replaceChildren(felruta(err));
      return;
    }
    if (!mount.isConnected) return; // eleven gick vidare medan det laddades
    if (!nytt[0]) return go("#/elev/plugga");
    await spela(runda, nytt);
  }
  await spela(runda, hamtat);
}

/** Bygg frågorna och starta en runda i `mount`. Frågerutorna läggs i `host`. */
async function spela({ theme, subj, area, mount, host, onReplay }, [areaData, sd]) {
  // Väg frågekällan: ett GENERATOR-område (#279) vars tema stödjer "generator" som
  // frågekälla får sina utmaningar från matte-generator-adaptern (genererade tal +
  // svarsfält) i stället för quiz/par (#296). Ett vanligt (quiz/par-)område kör
  // question-adaptern precis som förr. Generator och quiz/par är åtskilda vägar
  // (exercise-types.js), så ett generator-område har normalt inga quiz/par ändå.
  const generator = normalizeGenerator(areaData.generator);
  const useGenerator = !!generator && (theme.questionKinds || []).includes("generator");
  const questions = useGenerator
    ? makeGeneratorAdapter({
        generator: areaData.generator,
        host,
        studentId: safeStudentId(),
      })
    : makeQuestionAdapter({
        areaData,
        kinds: theme.questionKinds,
        host,
      });
  if (!questions.hasQuestions()) {
    mount.replaceChildren(
      el(`<div class="panel center"><div class="big-emoji">🗺️</div>
        <h2>Äventyret är inte redo än</h2>
        <p class="hint">Det här området saknar frågor/par som äventyret kan använda. Be din lärare lägga till innehåll så öppnas banan!</p></div>`)
    );
    return;
  }

  const vantan = vantaPaHandsak({ theme, avatarItems: sd.avatarItems || [], mount });
  if (vantan && !(await vantan)) return; // eleven gick vidare medan det laddades
  const avatarHtml = avatarMarkup(sd.avatarId || DEFAULT_AVATAR, sd.avatarItems || []);

  await startaAventyr({
    mount,
    theme,
    questions,
    player: { avatarHtml },
    avatarId: sd.avatarId || DEFAULT_AVATAR,
    avatarItems: sd.avatarItems || [],
    subj,
    area,
    onReplay,
  });
}

/** Läs elevens avatar-data men fall aldrig på det (preview/mock kan sakna det). */
async function safeStudentData() {
  try {
    return await data.getStudentData();
  } catch {
    return {};
  }
}

/** Elev-id för generator-fröet (deterministisk seed per elev/session). "anon" i preview. */
function safeStudentId() {
  try {
    return data.currentStudentId() || "anon";
  } catch {
    return "anon";
  }
}
