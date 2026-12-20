// ============================================================================
// Pluggporten – app.js
// Hash-router och de gemensamma sidorna (start + lärare). Elevsidorna ligger i
// pages-elev.js, lärarsidorna i teacher.js och delade UI-hjälpare i ui.js.
// Avatarer i avatars.js.
//
// Sidor / routes:
//   #/                porten: elev-inloggningen (sidans framdörr, issue #338)
//   #/elev            samma port (gamla länkar/bokmärken fortsätter fungera)
//   #/elev/avatar     välj grundavatar (första gången + byta senare)
//   #/elev/hem        (borttagen sida – omdirigerar till #/elev/hus)
//   #/elev/plugga     välj arbetsområde att öva på
//   #/elev/omrade     översikt för ett område: välj gamemode (?subj=&area=)
//   #/elev/spela      spela en gamemode (?subj=&area=&mode=)
//   #/elev/lasresan   Läsresan: adaptiv läsförståelse på en spelkarta (#398) – laddas DYNAMISKT
//   #/elev/mattematchen  Mattematchen: multiplikationstävling (#458) – bara under aktiv period, DYNAMISK
//   #/elev/live       Live: lobby → 3-2-1 → realtidsmatch (#460) – laddas DYNAMISKT
//   #/elev/hitta-ratt Hitta rätt!: geografi på karta (#605) – opt-in per klass, DYNAMISK
//   #/elev/ekvationsresan  Ekvationsresan: adaptiva ekvationer (#618) – opt-in per klass, DYNAMISK
//   #/elev/prov       Prov (#740): pågående/tillbakalämnade prov, /skriv?t= själva provet – DYNAMISK
//   #/elev/brakresan       Bråkresan (#705): 50 bråkutmaningar, ?u=NN = utmaningsvyn – DYNAMISK
//   #/elev/schack          Schack (#776): mot datorn, ?vy=dator = partiet – opt-in per klass, DYNAMISK
//   #/elev/laxor      Läxor (#939): veckans läxor, ?id= en läxa med PDF-visaren – DYNAMISK
//   #/elev/shop       shoppen (köp saker för pluggcoins) – pages-shop.js
//   #/elev/by         husvärlden, by-nivån (klassbyn: alla elevers hus) – pages-varld.js
//   #/elev/hus        husvärlden, ute-nivån (huset utifrån) – pages-varld.js
//   #/elev/rum        husvärlden, inne-nivån (rummet; husdjuren bor här) – pages-varld.js
//   #/elev/gard       husvärlden, baksidan/gården bakom huset (#328) – pages-varld.js
//   #/elev/laggard    husvärlden, inne i laggården på gården (#328) – pages-varld.js
//   #/elev/husdjur    (borttagen sida – omdirigerar till #/elev/rum)
//   #/elev/profil     profil: avatar, namn, coins, statistik
//   #/elev/klassfoto  (borttagen sida – omdirigerar till #/elev/by, klassbyn)
//   #/elev/klasskamrat  en klasskamrats rum i läsläge (?id=<studentId>)
//   #/larare/…        lärarsidan: routes ur TEACHER_TABS, gamla adresser (#/larare,
//                     #/larare/oversikt, /klass, /elever, /prompter …) omdirigeras via
//                     TEACHER_REDIRECTS (teacher-shared.js, #803)
//
// Hash-routing används medvetet så att GitHub Pages inte behöver någon
// server-omskrivning (alla "sidor" ligger i index.html).
// ============================================================================

import {
  app, el, go, renderTopbar, loading, flash, getHiddenModules, getLockGate, onLockChange, escHtml,
} from "./ui.js";
import { moduleForRoute, SCHACK_IKON, MATCHDAGEN_IKON } from "./gamemode-visibility.js";
import { whenAuthReady, onSessionLost, takeSessionLostNotice } from "./auth.js";
import {
  pageElevLogin,
  pageElevAvatar,
  pageElevPlugga,
  pageElevProfil,
} from "./pages-elev.js";
// Lärarsidans flikar (#440): routes registreras ur flik-registryn TEACHER_TABS;
// sidmodulerna laddas med import() (utanför den statiska bootgrafen, #271).
import { TEACHER_TABS, teacherRedirect } from "./teacher-shared.js";
// Klasskamratens rum (#/elev/klasskamrat) – läs-endast vy av en annan elevs rum.
import { pageElevKlasskamrat } from "./pages-klasskamrat.js";
import { pageElevShop } from "./pages-shop.js";
// Husvärlden (#/elev/hus + #/elev/rum) – EN stateful spelscen med kamerazoom
// mellan ute (huset) och inne (rummet), utan sidladdning – pages-varld.js.
import { pageElevVarld } from "./pages-varld.js";
import { pageElevOmrade, pageElevSpela } from "./gamemodes.js";
// Äventyrsläget (#/elev/aventyr) importeras INTE statiskt här. Se pageElevAventyr()
// längre ner: modulen laddas DYNAMISKT först när eleven faktiskt navigerar till ett
// äventyr (issue #267). Så hamnar den tunga äventyrs-modulgrafen (motor, teman,
// kompass, scener) ALDRIG i app-bootens importkedja – ett runtime-fel där kan då
// aldrig fälla login/hem till en vit sida igen (incidenten 2026-09-10, PR #265).

// Avatar-API:t exporteras vidare härifrån för bakåtkompatibilitet (importeras
// av seed/verktyg). Källan är numera avatars.js.
export { AVATARS, avatarEmoji } from "./avatars.js";

// --- Gemensamma sidor -------------------------------------------------------
// Den gamla startsidan ("Jag är elev"/"Jag är lärare") är borttagen (issue
// #338): porten (elev-inloggningen) ÄR sidans framdörr och #/ ritar den
// direkt. Lärare når sin egen inloggning via direktlänken #/larare (eller den
// diskreta "Lärare →"-länken på porten) – lärarspärren renderGate är kvar
// oförändrad på #/larare/klasser.

// Delad kontext som lärarsidorna (teacher.js) får: app-ytan, navigering och
// topbar-renderaren. Håller lärarmodulen fri från globala beroenden.
const teacherCtx = { app, go, renderTopbar };

function pageNotFound() {
  renderTopbar();
  app.replaceChildren(
    el(`<div class="panel center">
      <h1>Hoppsan! 🙈</h1>
      <p>Den här sidan finns inte.</p>
      <button class="btn" id="home">Till startsidan</button>
    </div>`)
  );
  app.querySelector("#home").addEventListener("click", () => go("#/"));
}

// Äventyrsläget (#/elev/aventyr): ladda den tunga äventyrs-modulen DYNAMISKT
// (issue #267) först vid navigering hit. Ett fel i äventyrsgrafen fångas här och
// visas som ett snällt fel INNE i äventyrsvyn – aldrig som vit sida i hela appen.
async function pageElevAventyr() {
  loading();
  try {
    const mod = await import("./adventure/index.js");
    return await mod.pageElevAventyr();
  } catch (err) {
    console.error("Äventyrsläget kunde inte laddas:", err);
    renderTopbar();
    app.replaceChildren(
      el(`<div class="panel center">
        <div class="big-emoji">🗺️</div>
        <h2>Äventyret kunde inte laddas</h2>
        <p class="hint">Något gick fel när äventyret skulle startas. Prova igen om en stund, eller välj ett annat sätt att öva så länge.</p>
        <button class="btn" id="adv-tillbaka">Tillbaka till att plugga</button>
      </div>`)
    );
    const back = app.querySelector("#adv-tillbaka");
    if (back) back.addEventListener("click", () => go("#/elev/plugga"));
  }
}

// Läsresan (#/elev/lasresan): samma mönster som äventyret – dynamisk import och
// ett snällt fel INNE i vyn om modulgrafen inte går att ladda.
async function pageElevLasresan() {
  loading();
  try {
    const mod = await import("./lasresan/page-lasresan.js");
    return await mod.pageLasresan();
  } catch (err) {
    console.error("Läsresan kunde inte laddas:", err);
    renderTopbar();
    app.replaceChildren(
      el(`<div class="panel center">
        <div class="big-emoji">📖</div>
        <h2>Läsresan kunde inte laddas</h2>
        <p class="hint">Något gick fel. Prova igen om en stund.</p>
        <button class="btn" id="lr-tillbaka">Tillbaka till att plugga</button>
      </div>`)
    );
    const back = app.querySelector("#lr-tillbaka");
    if (back) back.addEventListener("click", () => go("#/elev/plugga"));
  }
}

// Mattematchen (#/elev/mattematchen, #458): samma mönster – dynamisk import, och
// sidan själv skickar hem eleven om ingen aktiv period finns för klassen.
async function pageElevMattematchen() {
  loading();
  try {
    const mod = await import("./tavling/page-mattematchen.js");
    return await mod.pageMattematchen();
  } catch (err) {
    console.error("Mattematchen kunde inte laddas:", err);
    renderTopbar();
    app.replaceChildren(
      el(`<div class="panel center">
        <div class="big-emoji">🧮</div>
        <h2>Mattematchen kunde inte laddas</h2>
        <p class="hint">Något gick fel. Prova igen om en stund.</p>
        <button class="btn" id="mm-tillbaka">Till Hem</button>
      </div>`)
    );
    app.querySelector("#mm-tillbaka")?.addEventListener("click", () => go("#/elev/hus"));
  }
}

// Live (#/elev/live, #460): samma mönster – dynamisk import, snällt fel i vyn.
async function pageElevLive() {
  loading();
  try {
    const mod = await import("./live/page-elev-live.js");
    return await mod.pageElevLive();
  } catch (err) {
    console.error("Live kunde inte laddas:", err);
    renderTopbar();
    app.replaceChildren(
      el(`<div class="panel center">
        <div class="big-emoji">⚡</div>
        <h2>Live kunde inte laddas</h2>
        <p class="hint">Något gick fel. Prova att ladda om sidan.</p>
      </div>`)
    );
  }
}

// Versionsglapp (#878): precis efter en deploy kan en ny modul hamna bredvid en GAMMAL
// cachad (Pages max-age=600, modulkartan i en flik som varit öppen) – ett saknat export ger
// SyntaxError vid länkningen, en saknad funktion "is not a function". Det läker av sig självt.
function versionsGlapp(err) {
  return err instanceof SyntaxError ||
    /does not provide an export|is not a function|dynamically imported module|importing a module script failed/i
      .test(String(err?.message || ""));
}

// Opt-in-moduler (#605 Hitta rätt!, #618 Ekvationsresan): dynamisk import, snällt fel.
const dynSida = (ladda, ikon, namn) => async () => {
  loading();
  try { return await ladda(); } catch (err) {
    console.error(`${namn} kunde inte laddas:`, err);
    renderTopbar();
    const nyss = versionsGlapp(err);
    app.replaceChildren(el(`<div class="panel center"><div class="big-emoji">${ikon}</div>
      <h2>${namn} kunde inte laddas</h2><p class="hint">${nyss ? "Pluggporten uppdaterades nyss. Vänta någon minut och ladda om sidan."
        : "Något gick fel. Prova igen om en stund."}</p>${nyss ? `<button type="button" class="btn" data-ladda-om>Ladda om</button>` : ""}</div>`));
    app.querySelector("[data-ladda-om]")?.addEventListener("click", () => location.reload());
  }
};
const pageElevHittaRatt = dynSida(async () => (await import("./hitta-ratt/page-hitta-ratt.js")).pageHittaRatt(), "🗺️", "Hitta rätt!");
const pageElevEkvationsresan = dynSida(async () => (await import("./ekvationsresan/page-ekvationsresan.js")).pageEkvationsresan(), "⚖️", "Ekvationsresan");
// Prov (#740): elevens provsidor – dynamisk import (#271), länken syns bara när ett prov pågår.
const provSida = (fn) => dynSida(async () => (await import("./prov/prov-elev-sida.js"))[fn](), "📝", "Provet");
// Läxor (#939, docs/LAXOR.md): listan och en läxa (?id=) – src/laxor/ laddas bara med import().
const pageElevLaxor = dynSida(async () => (await import("./laxor/elev/laxor-elev-sida.js")).pageLaxor(), "🎒", "Läxor");

// --- Router -----------------------------------------------------------------

const routes = {
  // Porten (elev-inloggningen) är framdörren – både #/ och gamla #/elev.
  "/": pageElevLogin,
  "/elev": pageElevLogin,
  "/elev/avatar": pageElevAvatar,
  // Hem-hjälten är slopad: eleven landar direkt i hus-scenen. Gamla länkar/
  // bokmärken till #/elev/hem omdirigeras snällt till huset.
  "/elev/hem": () => go("#/elev/hus"),
  "/elev/plugga": pageElevPlugga,
  "/elev/omrade": pageElevOmrade,
  "/elev/spela": pageElevSpela,
  // Äventyrsläget: gemensam spelmotor, tema väljs via ?tema= (default testbanan).
  "/elev/aventyr": pageElevAventyr,
  "/elev/shop": pageElevShop,
  // Läsresan (#398/#401): egen huvudmodul bredvid Plugga. DYNAMISK import (som
  // äventyret, #267/#271) så att Läsresans moduler aldrig hamnar i bootgrafen.
  "/elev/lasresan": pageElevLasresan,
  // Mattematchen (#458): syns i menyn bara under en aktiv period (ui.getMattematch).
  "/elev/mattematchen": pageElevMattematchen,
  // Live (#460): realtidsmatch klass mot klass – syns bara när klassen är inbjuden.
  "/elev/live": pageElevLive,
  // Hitta rätt! (#605): opt-in per klass (enabledModules) – grinden nedan.
  "/elev/hitta-ratt": pageElevHittaRatt,
  "/elev/ekvationsresan": pageElevEkvationsresan, // #618, opt-in som Hitta rätt!
  // Prov (#740): lista, själva provet (?t=<tillfälle>) och resultatet (D, #741).
  "/elev/prov": provSida("pageProvLista"),
  "/elev/prov/skriv": provSida("pageProvSkriv"),
  "/elev/prov/resultat": provSida("pageProvResultat"),
  "/elev/laxor": pageElevLaxor, // #939
  "/elev/brakresan": dynSida(async () => (await import("./brakresan/page-brakresan.js")).pageBrakresan(), "🐉", "Bråkresan"), // #709
  // Schack (#776): opt-in per klass (enabledModules), hela modulen i src/schack/ laddas lazy.
  "/elev/schack": dynSida(async () => (await import("./schack/page-schack.js")).pageSchack(), SCHACK_IKON, "Schack"),
  // Matchdagen (#867/#876): för klassen (enabledModules) eller enskilda elever (elevModuler), src/matchdagen/ lazy.
  "/elev/matchdagen": dynSida(async () => (await import("./matchdagen/page-matchdagen.js")).pageMatchdagen(), MATCHDAGEN_IKON, "Matchdagen"),
  // Husvärlden – samma scen för alla tre routes: "by" startar i klassbyn,
  // "hus" ute och "rum" inne. Är scenen redan uppe byter route-bytet bara
  // zoomnivå (sömlöst, ingen omrendering) – se pages-varld.js.
  "/elev/by": () => pageElevVarld("by"),
  "/elev/hus": () => pageElevVarld("hus"),
  "/elev/rum": () => pageElevVarld("rum"),
  // Gårds-grenen (#328): baksidan/gården bakom huset + laggårdens interiör –
  // samma scen, nya zoomnivåer (själva gren-modulen laddas dynamiskt först
  // vid besök, så bootgrafen växer inte – se pages-varld.js/varld-gard.js).
  "/elev/gard": () => pageElevVarld("gard"),
  "/elev/laggard": () => pageElevVarld("laggard"),
  // Kompis-hus-nivån (#/elev/kompis?id=…): zooma in till en kamrats hus-
  // exteriör (läs-vy) innan man går in i deras rum – samma scen, ny zoomnivå.
  "/elev/kompis": () => pageElevVarld("kompis"),
  // Skol-nivån (#/elev/skolan): zooma UT från byn och se andra klassers byar.
  "/elev/skolan": () => pageElevVarld("skola"),
  // Grannby-nivån (#/elev/grannby?id=…): zooma in till en annan klass by-
  // översikt (läs-vy med deras riktiga hus + stjärnor) – samma scen, ny zoomnivå.
  "/elev/grannby": () => pageElevVarld("grannby"),
  // Grannby-HUS-nivån (#/elev/grannhus?id=…&klass=…): gå in i en annan klass elevs
  // hus-exteriör (läs-vy) innan man går in i deras rum (#114) – samma scen, ny nivå.
  "/elev/grannhus": () => pageElevVarld("grannhus"),
  // Husdjuren bor numera i Mitt rum – gamla länkar skickas dit.
  "/elev/husdjur": () => go("#/elev/rum"),
  "/elev/profil": pageElevProfil,
  // "Min klass"/klassfotot är ersatt av klassbyn i spelvärlden (skylten vid
  // gården) – gamla länkar/bokmärken skickas dit.
  "/elev/klassfoto": () => go("#/elev/by"),
  // Klasskamratens rum (#/elev/klasskamrat?id=…) – läs-endast vy av annans rum.
  "/elev/klasskamrat": pageElevKlasskamrat,
  // Lärarflikarna registreras ur TEACHER_TABS nedanför (#440); gamla lärar-
  // adresser omdirigeras i router() via TEACHER_REDIRECTS (#803).
  // Prov (#740): lärarens översikt över ett provtillfälle (?t=<tillfälle>).
  "/larare/prov/tillfalle": async () =>
    (await import("./prov/prov-tillfallen-sida.js")).pageProvTillfalle(teacherCtx),
  // Prov (#741): rättningen av ett tillfälle (?t=, per fråga / per elev).
  "/larare/prov/ratta": async () =>
    (await import("./prov/prov-ratta-sida.js")).pageProvRatta(teacherCtx),
  // Läxor (#938, §0.1): projektorvyn av en läxa (?id=) – fast adress för Klassrumsverktyget.
  "/larare/laxor/visa": async () =>
    (await import("./laxor/larare/laxl-visa.js")).pageLaxaVisa(teacherCtx),
};
// Lärarflikarna ur registryn (#440): en ny lärarmodul = en rad i TEACHER_TABS.
for (const tab of TEACHER_TABS) routes[tab.hash.slice(1)] = () => tab.page(teacherCtx);

// Löpnummer per navigering: grinden (#412/#436) väntar asynkront på klasslistan
// och får inte rita en gammal route om eleven hunnit navigera vidare.
let routeSeq = 0;

/** Aktuell route ur hashen: { path, query } (query = URLSearchParams). */
function aktuellRutt() {
  const raw = (window.location.hash || "#/").slice(1) || "/";
  const [path, q] = raw.split("?");
  return { path: path || "/", query: new URLSearchParams(q || "") };
}

/**
 * Elev-grinden: vart ska eleven skickas i stället för `path`? null = får öppnas.
 *  - Fokusläget (#436, lärarens klass-lås) styr när det är aktivt: målet nås
 *    alltid (även om modulen är dold), resten bara om låset OCH modul-valet
 *    tillåter – annars till låsets mål (som alltid är öppet → ingen loop).
 *  - Veckoschemat (#902) under en lektion: det som inte hör till lektionens ämne
 *    → Plugga-listan (grindens home); dolda moduler → hem som vanligt.
 *  - Annars modul-grinden (#412): dold modul (classes/{id}.hiddenModules) → hem.
 *  - Läxor (#939) är ingen modul och spärras bara av ett provlås.
 */
function sparrMal(path, query, las, dolda) {
  // Läxor (#939) nås alltid – även under fokusläge och veckoschema – utom när
  // klassen är låst till ett prov (test/laxor-grind.test.js).
  if (path === "/elev/laxor" && las?.lock?.mal?.typ !== "prov") return null;
  const modul = moduleForRoute(path);
  const modulOk = !modul || !dolda.includes(modul);
  // Veckoschemat (#902): dold modul → hem som vanligt (schemat visar aldrig något dolt);
  // annars spärrat under lektionen → Plugga-listan.
  if (las?.schema) return !modulOk ? "#/elev/hus" : las.allows(path, query) ? null : las.home;
  if (las) {
    return las.allows(path, query) && (las.isTarget(path, query) || modulOk) ? null : las.home;
  }
  return modulOk ? null : "#/elev/hus";
}

/** Schemats klockslag "09:00" → "9.00" (svensk skrivning, som lärarens vecka). */
const svKlocka = (hhmm) => String(hhmm || "").replace(/^0(?=\d)/, "").replace(":", ".");

// Veckoschemat (#902): en lektion börjar, byter ämne eller slutar. "Lektionen är
// slut" visas bara EN gång per lektion (och bara för den som är inloggad då).
const schemaSlutVisat = new Set();
function schemaFlash(prev, lage) {
  if (lage && JSON.stringify(lage.amnen) !== JSON.stringify(prev?.amnen)) {
    flash(`📅 Nu är det <b>${escHtml(lage.label)}</b> till ${svKlocka(lage.klockslag)}.`);
  } else if (!lage && prev) {
    // Läraren bockade ur schemat (eller ändrade lektionen) före sluttiden: ingen "slut"-text.
    if (!prev.avslutad) return void flash("Nu syns allt igen.");
    const nyckel = prev.lektioner.map((l) => `${l.classId}/${l.id}/${l.till}`).join(",");
    if (schemaSlutVisat.has(nyckel)) return;
    schemaSlutVisat.add(nyckel);
    flash("Lektionen är slut – nu syns allt igen. 🎉");
  }
}

// Lärarens lås/upplåsning eller ett passerat klockslag (#436): rita om menyn och
// grinda om den route eleven står på – UTAN att ladda om sidan. Ett pågående
// spel i målområdet lämnas orört; bara Plugga-listan (vars innehåll beror på
// låset) ritas om, och en route som nu är spärrad byts mot låsets mål.
onLockChange(async (las, prev, next, prevSchema, schema) => {
  const { path, query } = aktuellRutt();
  if (!path.startsWith("/elev/") || path === "/elev/avatar") return;
  if (JSON.stringify(prev) !== JSON.stringify(next)) {
    // Eleven lämnade in provet (#788): lugn text, inget firande (andra skriver än).
    if (next?.fri && !prev?.fri) flash(next.fri === "klass" ? "Provet är inlämnat. Nu kan du jobba som vanligt."
      : next.fri === "ovning" ? "Provet är inlämnat. Nu kan du öva." : "Provet är inlämnat.");
    else if (las?.lock && !prev) flash(`🎯 Fokusläge: din klass jobbar med ${escHtml(las.label)} till ${las.klockslag}.`);
    else if (las?.lock) flash(`🎯 Fokusläget ändrades: ${escHtml(las.label)} till ${las.klockslag}.`);
    else if (!next && las?.schema) flash(`Fokusläget är slut – nu är det ${escHtml(las.label)} till ${svKlocka(las.klockslag)}.`);
    else if (!next && prev?.fri !== "klass") flash("Fokusläget är slut – nu är allt öppet igen! 🎉");
  } else schemaFlash(prevSchema, schema);
  renderTopbar();
  const dit = sparrMal(path, query, las, await getHiddenModules());
  // Veckoschemat (#903, E.4): en pågående Matchdagen-match spelas klart, även om lektionen spärrar
  // Matchdagen – sidan visar beskedet efter slutsignalen (page-matchdagen.js).
  if (dit && las?.schema && path === "/elev/matchdagen" && window.__ppMatchdagenPagar?.()) return;
  if (dit) window.location.replace(dit);
  else if (path === "/elev/plugga") router();
});

// Tappad session (#464): Auth blev null medan en elev- eller lärarsida var
// öppen (utan att man tryckte Logga ut). Byt till inloggningen – sidornas
// onLeaveRoute-städning stänger lyssnarna – och spärrsidan visar "Du har
// loggats ut" i stället för en tyst trasig sida med permission-denied.
onSessionLost(() => {
  const { path } = aktuellRutt();
  const larare = path === "/larare" || path.startsWith("/larare/");
  if (!larare && !path.startsWith("/elev/")) return void takeSessionLostNotice();
  const dit = larare ? "#/larare/hem" : "#/";
  if ((window.location.hash || "#/") === dit) router();
  else window.location.replace(dit);
});

function router(e) {
  // Lämna-vakt (#605, hitta-ratt/hr-lamna-vakt.js): en sida mitt i en omgång kan
  // stoppa ett hash-byte (vakten har då redan återställt hashen).
  if (e?.oldURL && window.__ppLamnaVakt?.(e)) return;
  // Signalera till bootvakten i index.html att modulgrafen laddats och routern
  // kör – annars visar den sitt "Sajten uppdateras just nu"-läge efter 8 s
  // (rotorsak #271: icke-atomär Pages-utrullning kan fälla modulgrafen).
  window.__PLUGG_BOOTED = true;
  // Skala bort ev. query-del (?area=…&mode=…) innan route-uppslag.
  const raw = (window.location.hash || "#/").slice(1) || "/";
  const path = raw.split("?")[0] || "/";
  // Gamla lärar-adresser (DEL 7, #803) → ny plats; replace() så bakåt inte studsar.
  const ny = path.startsWith("/larare") && teacherRedirect(path, raw.split("?")[1]);
  if (ny) return void window.location.replace(ny);
  // Husvärlden får en bredare innehållsyta (större spelcanvas) – sidomenyn
  // påverkas inte (den ligger utanför .container). Porten (#/ och #/elev)
  // behöver INTE klassen: dess scen är position:fixed och fyller hela
  // viewporten kant till kant (lead-beslut i #338).
  document.body.classList.toggle(
    "varld-lage",
    path === "/elev/by" || path === "/elev/hus" || path === "/elev/rum" ||
    path === "/elev/kompis" || path === "/elev/skolan" || path === "/elev/grannby" ||
    path === "/elev/grannhus" || path === "/elev/gard" || path === "/elev/laggard"
  );
  // Läsresan får en bredare innehållsyta (text och frågor sida vid sida).
  document.body.classList.toggle("lasresan-lage", path === "/elev/lasresan");
  document.body.classList.toggle("ekv-lage", path === "/elev/ekvationsresan"); // utan scroll, #618
  // Mattematchen: en skärm utan scroll (fråga, svar, knappar) – se mattematchen.css.
  document.body.classList.toggle("mm-lage", path === "/elev/mattematchen");
  // Live: samma krav (ingen scroll) – live.css låter .container fylla viewporten.
  document.body.classList.toggle("live-lage", path === "/elev/live");
  // Lärar-routes: håll body-bakgrunden mörk under HELA vistelsen – även i glappet
  // mellan flik-byten, då den gamla .teacher-dark-vyn tas bort en kort stund och
  // body:has(.teacher-dark) slutar matcha (→ annars blänker elevsidans ljusa
  // gradient till vitt). Elevsidan saknar klassen och behåller sin ljusa bakgrund.
  document.body.classList.toggle(
    "larare-lage",
    path === "/larare" || path.startsWith("/larare/")
  );
  const handler = routes[path] || pageNotFound;
  // Elev-grinden (sparrMal): dolda moduler (#412) och fokusläget (#436) nås inte
  // ens via direktlänk. replace() så bakåtknappen inte studsar in i grinden.
  // Låset svarar ur minnet efter första anropet, så husvärldens zoom väntar inte.
  const seq = ++routeSeq;
  if (!path.startsWith("/elev/") || path === "/elev/avatar") return handler();
  const modul = moduleForRoute(path);
  Promise.all([getLockGate(), modul ? getHiddenModules() : []]).then(([las, dolda]) => {
    if (seq !== routeSeq) return; // eleven hann navigera vidare
    const dit = sparrMal(path, aktuellRutt().query, las, dolda);
    if (!dit) return handler();
    flash(las?.schema && !(modul && dolda.includes(modul))
      ? `Just nu är det ${escHtml(las.label)}-lektion. Det här öppnas igen klockan ${svKlocka(las.klockslag)}.`
      : las?.lock
      ? `🎯 Fokusläge: din klass jobbar med ${escHtml(las.label)} just nu.`
      : "Den delen är stängd för din klass just nu.");
    window.location.replace(dit);
  });
}

document.getElementById("brand").addEventListener("click", () => go("#/"));
window.addEventListener("hashchange", router);

// Boot: vänta in att Firebase Auth återställt (eller bekräftat frånvaron av) en
// session INNAN första sidan ritas – annars skulle en "kom-ihåg-mig"-elev
// kastas ut till inloggningen vid en omladdning (auth.currentUser är null en
// kort stund medan SDK:t initierar). Efterföljande hashchange kör router direkt.
async function boot() {
  loading();
  try {
    await whenAuthReady();
  } catch {}
  router();
}
if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
