// ============================================================================
// QA (#804, #994): sidorna under Klassen i en riktig webbläsare mot emulator-förhandsvisningen
// (admin/qa-mina-klasser-preview.sh). Inga beroenden: Node 22 (global
// WebSocket) + `chromium` i PATH.
//
//   APP_PORT=… FS_PORT=… AUTH_PORT=… bash admin/qa-mina-klasser-preview.sh &
//   node admin/qa-mina-klasser-e2e.mjs http://127.0.0.1:<APP_PORT> [utmapp] [--bara-bilder]
// eller utan emulator, mot stub-förhandsvisningen (preview/preview-mina-klasser.html):
//   PORT=<p> node server.mjs &   node admin/qa-mina-klasser-e2e.mjs http://127.0.0.1:<p> [utmapp] --stub
//
// Kontrollerar (spec TESTER, del B): vald klass + statistikens underflik kommer
// ihåg efter sidbyte och omladdning; avstängda moduler nedtonade med länk till
// Vad eleverna ser; hela områdesnamn; Sparat ✓ per steg; årskurslärare ser inga
// admin-kontroller; admin: sökbar rullgardin (10 klasser) och gamla länkar;
// mobil 320/375 px utan horisontell scroll. Skärmdumpar till utmappen.
// Avslutar med kod 1 om någon kontroll fallerar.
// ============================================================================
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";

const BASE = (process.argv[2] || "http://127.0.0.1:8804").replace(/\/$/, "");
const UT = process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : "/tmp/qa-mina-klasser";
const BARA_BILDER = process.argv.includes("--bara-bilder");
const STUB = process.argv.includes("--stub");
mkdirSync(UT, { recursive: true });
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const resultat = [];
const kolla = (namn, ok, info = "") => {
  resultat.push({ namn, ok: !!ok });
  console.log(`${ok ? "✓" : "✗"} ${namn}${ok ? "" : `  ${info}`}`);
};

async function webblasare(namn) {
  const dbg = 9400 + Math.floor(Math.random() * 500);
  const dir = `/tmp/qa-mina-klasser-${namn}-${dbg}`;
  const chrome = spawn("chromium", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    `--remote-debugging-port=${dbg}`, `--user-data-dir=${dir}`, "about:blank"], { stdio: "ignore" });
  let ver = null;
  for (let i = 0; i < 60 && !ver; i++) {
    await vanta(200);
    ver = await fetch(`http://127.0.0.1:${dbg}/json/version`).then((r) => r.json()).catch(() => null);
  }
  if (!ver) throw new Error("chromium startade inte");
  const sidor = await fetch(`http://127.0.0.1:${dbg}/json/list`).then((r) => r.json());
  const ws = new WebSocket(sidor.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let nr = 0;
  const svar = new Map();
  const fel = [];
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && svar.has(m.id)) { svar.get(m.id)(m.result ?? m.error); svar.delete(m.id); return; }
    if (m.method === "Runtime.exceptionThrown") {
      const t = m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text;
      // Känt och orelaterat (pages-varld.js, #697): new URL(e.oldURL) när headless-sidan byter hash via CDP – filen är orörd av #804.
      if (!/pages-varld\.js:\d+:\d+/.test(t)) fel.push(t);
    }
  });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++nr; svar.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (u) => (await cdp("Runtime.evaluate", { expression: u, awaitPromise: true, returnByValue: true })).result?.value;
  const tills = async (u, ms = 12000) => {
    for (let t = 0; t < ms; t += 150) { if (await js(u)) return true; await vanta(150); }
    return false;
  };
  await cdp("Runtime.enable");
  await cdp("Page.enable");
  const storlek = (w, h) => cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  const bild = async (filnamn) => {
    const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    writeFileSync(`${UT}/${filnamn}.png`, Buffer.from(data, "base64"));
  };
  const ga = async (hash) => { await js(`location.hash = ${JSON.stringify(hash)}`); await vanta(300); };
  const sluta = () => { ws.close(); chrome.kill(); setTimeout(() => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {} }, 1500); };
  return { cdp, js, tills, storlek, bild, ga, sluta, fel };
}

async function loggaIn(b, anvandare) {
  await b.storlek(1366, 900);
  if (STUB) {
    const roll = anvandare === "qaarskurs4" ? "arskurs" : "admin";
    await b.cdp("Page.navigate", { url: `${BASE}/preview/preview-mina-klasser.html?roll=${roll}#/larare/hem` });
    return b.tills(`!!document.querySelector("#larare-ram .lm-rad")`, 20000);
  }
  await b.cdp("Page.navigate", { url: `${BASE}/#/larare` });
  await b.tills(`!!document.querySelector("#username")`, 20000);
  await b.js(`(() => { const f = (s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
    f("#username", ${JSON.stringify(anvandare)}); f("#p", "lilla123"); document.querySelector("#form").requestSubmit(); })()`);
  return b.tills(`!!document.querySelector("#larare-ram .lm-rad")`, 20000);
}

const ladda = (b) => b.tills(`!!document.querySelector(".mk-page .lu-sidrubrik") && !document.querySelector(".mk-page .spinner")`, 15000);
/** Hur går det? (#995): Ämnen, Per område och Prov är flikar, spelen står i rullgardinen. */
const VALT = `(document.querySelector('.stats-val [role=tab][aria-selected="true"]')?.textContent || document.querySelector(".stats-val select")?.value)`;
const valj = (b, del) => b.js(`(() => { const s = document.querySelector(".stats-val select"); s.value = ${JSON.stringify(del)}; s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; })()`);
const KLASS = `document.querySelector(".lu-sidklass")?.textContent.replace("klass ", "")`;
const ingenSidscroll = `document.documentElement.scrollWidth <= document.documentElement.clientWidth`;
/** Sidan man står på, ur menyn. */
const SIDA = `document.querySelector("#larare-ram .lm-rad[aria-current]")?.getAttribute("href").split("/").pop()`;
const tillSida = (b, key) => klick(b, `.lm-rad[href="#/larare/klassen/${key}"]`);
const klick = (b, sel) => b.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.click(); return !!e; })()`);

// ---------------------------------------------------------------- Årskurslärare
{
  const b = await webblasare("arskurs");
  kolla("årskurs: inloggning", await loggaIn(b, "qaarskurs4"));
  await b.ga("#/larare/klassen/hur");
  await ladda(b);
  if (!BARA_BILDER) {
    kolla("årskurs: menyn utan Admin", await b.js(`![...document.querySelectorAll("#larare-ram .lm-gruppknapp, #larare-ram .lm-rad")].some((a) => /Admin/.test(a.textContent))`));
    kolla("årskurs: klassknappar 4A + 4B", (await b.js(`[...document.querySelectorAll(".lm-klassnamn")].map((k) => k.textContent.trim()).join(",")`)) === "4A,4B");
    kolla("årskurs: fyra sidor under Klassen", (await b.js(`[...document.querySelectorAll("#lm-sidor-klassen .lm-namn")].map((n) => n.textContent).join("|")`)) === "Hur går det?|Elever|Vad eleverna ser|Schema och fokus");
  }
  await klick(b, '.lm-klassknapp[data-klass="4b"]');
  await ladda(b);
  await b.tills(`!!document.querySelector(".stats-val")`);
  if (!BARA_BILDER) {
    kolla("4B vald → adressen har klassen/hur?klass=4b", await b.js(`/klassen\\/hur\\?klass=4b/.test(location.hash)`));
    const av = await b.js(`Object.fromEntries([...document.querySelectorAll(".stats-val select option")].map((t) => [t.value, !!t.closest("optgroup")]))`);
    kolla("avstängda spel sist, i gruppen Av för klassen (4B: Bråkresan dold, Ekvationsresan av; Schack på)",
      av.brakresan && av.ekvationsresan && !av.schack && !av.lasresan, JSON.stringify(av));
    await valj(b, "ekvationsresan");
    await b.tills(`!!document.querySelector('.stats-av-notis')`);
    const text = await b.js(`document.querySelector('.stats-av-notis')?.textContent.replace(/\\s+/g, " ").trim()`);
    kolla("klick på avstängd: texten med länk", text === "Ekvationsresan är avstängd för 4B. Eleverna ser den inte. Slå på den under Vad eleverna ser. Slå på", text);
    await b.tills(`!document.querySelector('.spinner')`);
    await b.bild("efter-arskurs-desktop-hur-gar-det-av");
    await klick(b, '.stats-av-lank');
    await ladda(b);
    kolla("länken öppnar Vad eleverna ser", await b.js(`${SIDA} === "ser" && /klassen\\/ser/.test(location.hash)`));

    // Kommer ihåg: underfliken Läsresan → sidbyte → Hur går det? i menyn → omladdning.
    await tillSida(b, "hur");
    await ladda(b);
    await valj(b, "lasresan");
    await vanta(800);
    await b.ga("#/larare/innehall");
    await b.tills(`!document.querySelector(".mk-page")`);
    await vanta(800);
    await tillSida(b, "hur");
    await ladda(b);
    const minns = () => b.js(`({ klass: document.querySelector('.lm-klassknapp[aria-pressed="true"]')?.dataset.klass,
      flik: ${SIDA}, del: ${VALT}, hash: location.hash })`);
    let m = await minns();
    kolla("sidbyte: samma klass och underflik", m.klass === "4b" && m.flik === "hur" && m.del === "lasresan", JSON.stringify(m));
    await b.cdp("Page.reload");
    await ladda(b);
    await b.tills(`!!${VALT}`);
    m = await minns();
    kolla("omladdning: samma klass och underflik", m.klass === "4b" && m.del === "lasresan" && /del=lasresan/.test(m.hash), JSON.stringify(m));
  }

  // Vad eleverna ser (#995) – Områden först, hela namn, raden om osparat, spelen med reglage.
  await tillSida(b, "ser");
  await ladda(b);
  await b.tills(`!!document.querySelector(".mk-page .lu-kryss")`);
  if (!BARA_BILDER) {
    kolla("öppnas på Områden, övningslägena ihopfällda", await b.js(`document.querySelector('[role=tab][aria-selected="true"]').textContent === "Områden" && document.querySelector(".mk-page .lu-fallknapp")?.getAttribute("aria-expanded") === "false"`));
    kolla("långt namn syns helt", await b.js(`[...document.querySelectorAll(".mk-page label")].some((n) => n.textContent.includes("Svensk historia under stormaktstiden") && n.scrollWidth <= n.clientWidth + 1)`));
    await b.js(`document.querySelector(".mk-page input[type=checkbox]").click()`);
    kolla("ändring → raden om osparat", await b.tills(`!!document.querySelector(".mk-page .lu-osparat:not([hidden])")`, 3000));
    await b.js(`[...document.querySelectorAll("[role=tab]")].find((t) => t.textContent === "Spel och delar").click()`);
    kolla("osparat stoppar flikbytet", await b.js(`document.querySelector('[role=tab][aria-selected="true"]').textContent === "Områden"`));
    await b.js(`[...document.querySelectorAll(".mk-page .lu-osparat button")].find((k) => /^Spara/.test(k.textContent.trim())).click()`);
    kolla("Spara → raden försvinner", await b.tills(`!document.querySelector(".mk-page .lu-osparat:not([hidden])")`));
    await klick(b, ".mk-page .lu-fallknapp");
    kolla("övningslägena ritas när de fälls ut, med egen adress", await b.tills(`/oppen=lagen/.test(location.hash) && document.querySelector(".mk-page .lu-fallknapp").getAttribute("aria-expanded") === "true"`));
  }
  await b.bild("efter-arskurs-desktop-vad-eleverna-ser");

  // Elever: inga admin-kontroller.
  await tillSida(b, "elever");
  await ladda(b);
  await b.tills(`!!document.querySelector(".et-tabell")`);
  if (!BARA_BILDER) {
    // #805: kompakt elevtabell – adminvalen (mynt, ⋯-adminval, Lägg till elev) ritas inte alls.
    const admin = await b.js(`(() => { const t = document.querySelector(".mk-page").innerText;
      return { knappar: document.querySelectorAll(".mk-page .give-coins, .mk-page .et-mynt, .mk-page .et-knappar [data-klass], .mk-page .et-menyval:not([data-val=losen]), .mk-page .mm-add, .mk-page .cls-new").length,
        text: /Ta bort konto|Ge mynt|Skapa en ny klass|Ta bort klassen|Ta ur klassen/.test(t) }; })()`);
    kolla("årskurs ser inga admin-kontroller (Elever)", admin.knappar === 0 && !admin.text, JSON.stringify(admin));
  }
  await b.bild("efter-arskurs-desktop-elever");

  // Mobil.
  for (const w of [320, 375]) {
    await b.storlek(w, 780);
    for (const f of ["hur", "ser", "schema", "elever"]) {
      await tillSida(b, f);
      await ladda(b);
      await vanta(400);
      if (!BARA_BILDER) kolla(`mobil ${w} px, ${f}: ingen horisontell scroll`, await b.js(ingenSidscroll), String(await b.js("document.documentElement.scrollWidth")));
      if (w === 375 && (f === "hur" || f === "ser")) await b.bild(`efter-arskurs-mobil-${f}`);
    }
    if (BARA_BILDER) continue;
    // Varje underflik i Hur går det? (tabellerna scrollar i sin egen ruta, aldrig sidan).
    await tillSida(b, "hur");
    await ladda(b);
    for (const del of await b.js(`[...document.querySelectorAll(".stats-val select option")].map((t) => t.value).filter(Boolean)`)) {
      await valj(b, del);
      await ladda(b);
      await vanta(500);
      kolla(`mobil ${w} px, Hur går det? → ${del}: ingen horisontell scroll`, await b.js(ingenSidscroll), String(await b.js("document.documentElement.scrollWidth")));
    }
  }
  if (!BARA_BILDER && STUB) {
    // #994: Klasscentret är bara för admin. Beskedet står kvar även när en annan sida under Klassen laddade.
    for (const paus of [0, 200]) { // 0 = modulerna laddas än, 200 = klasserna läses
      await b.cdp("Page.navigate", { url: "about:blank" });
      await loggaIn(b, "qaarskurs4");
      await b.js(`import("/src/data-classes.js").then((m) => { m.clearClassCache(); window.__ppStub.fordrojning = 600; location.hash = "#/larare/klassen/hur"; })`);
      await vanta(paus);
      await b.js(`location.hash = "#/larare/klassen/klasscentret"`);
      await vanta(2500);
      kolla(`årskurs: Klasscentret ${paus} ms in i en laddning → adminbeskedet står kvar`, await b.js(`/bara admin/.test(document.querySelector("#app").innerText) && !document.querySelector(".mk-page, #app .spinner")`), await b.js(`document.querySelector("#app").innerText.slice(0, 120)`));
    }
  }
  if (b.fel.length) console.log("  JS-fel (årskurs):", b.fel.slice(0, 5));
  if (!BARA_BILDER) kolla("årskurs: inga JS-fel", b.fel.length === 0);
  b.sluta();
}

// ---------------------------------------------------------------- Admin
{
  const b = await webblasare("admin");
  kolla("admin: inloggning", await loggaIn(b, "qaadmin"));
  await b.ga("#/larare/klassen/hur");
  await ladda(b);
  if (!BARA_BILDER) {
    kolla("admin: 10 klasser → sök + rullgardin", await b.js(`!document.querySelector(".lm-klassfilter").hidden && !document.querySelector(".lm-klassknapp") && document.querySelectorAll(".lm-meny .lm-klassrulle option").length === 10`));
    await b.js(`(() => { const i = document.querySelector(".lm-klassfilter"); i.value = "stud"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    kolla("sökningen filtrerar rullgardinen", await b.js(`[...document.querySelectorAll(".lm-meny .lm-klassrulle option:not([disabled])")].map((o) => o.value).join() === "studion"`));
    await b.js(`document.querySelector(".lm-klassfilter").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))`);
    await ladda(b);
    kolla("Enter väljer träffen", await b.js(`/klass=studion/.test(location.hash) && ${KLASS} === "Studion"`));
    await b.ga("#/larare/klasser?klass=4b&sektion=fokus");
    await ladda(b);
    kolla("gammal länk ?sektion=fokus → Schema och fokus för 4B", await b.js(`location.hash.startsWith("#/larare/klassen/schema") && ${SIDA} === "schema" && ${KLASS} === "4B"`));
    await b.ga("#/larare/statistik?klass=4a");
    await ladda(b);
    kolla("gammal länk Statistik → Hur går det? för 4A", await b.js(`${SIDA} === "hur" && ${KLASS} === "4A"`));
  }
  if (!BARA_BILDER && STUB) {
    // #994: klassen byts i menyn medan sidan laddar (långsamt nät, tom cache) → sidan visas, en gång, med den nya klassen.
    await b.cdp("Page.navigate", { url: "about:blank" });
    await loggaIn(b, "qaadmin");
    await b.tills(`document.querySelectorAll(".lm-meny .lm-klassrulle option").length === 10`);
    await b.js(`import("/src/data-classes.js").then((m) => { m.clearClassCache(); window.__ppStub.fordrojning = 600; location.hash = "#/larare/klassen/hur?klass=4b"; })`);
    await vanta(250);
    kolla("långsam laddning: sidan laddar än", await b.js(`!!document.querySelector("#app .spinner") && !document.querySelector(".mk-page")`));
    await b.js(`(() => { const r = document.querySelector(".lm-meny .lm-klassrulle"); r.value = "5d"; r.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    kolla("byt klass under laddningen → sidan visas med 5D", await b.tills(`document.querySelectorAll(".mk-page").length === 1 && ${KLASS} === "5D" && /klass=5d/.test(location.hash)`), await b.js(`location.hash + " " + document.querySelector("#app").innerText.slice(0, 80)`));
    await b.js(`window.__ppStub.fordrojning = 2`);
    // En länk till en del som klassen inte har, när Hur går det? redan är öppen: samma som direkt.
    await b.ga("#/larare/klassen/hur?klass=4b&del=schack");
    await ladda(b);
    await b.tills(`${VALT} === "schack"`);
    await b.ga("#/larare/klassen/hur?klass=4b&del=matchdagen");
    kolla("del=matchdagen utan Matchdagen → Ämnen, och adressen säger samma sak", await b.tills(`${VALT} === "Ämnen" && /del=amnen/.test(location.hash)`, 3000), await b.js("location.hash"));
  }
  if (!BARA_BILDER && STUB) {
    // #995: lyssnarna stängs när läraren lämnar Klassen, och bakåt som stoppas lämnar historiken orörd.
    const oppna = `window.__ppStub.lyssnare.filter((x) => /^(classCenters|schackKlass)/.test(x))`; // Hem har en egen lyssnare
    const skriv = (sel, v) => b.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    const kc = "#/larare/klassen/klasscentret?klass=4a";
    await b.ga("#/larare/hem");
    await b.ga(kc);
    await b.tills(`${oppna}.length > 0`);
    await b.ga(`${kc}&del=kassa`);
    kolla("Klasscentret lyssnar på pokaler, saldo, historik och insamling", await b.tills(`new Set(${oppna}).size === 4`), JSON.stringify(await b.js(oppna)));
    await b.ga("#/larare/hem");
    kolla("till Hem → inget under Klassen lyssnar", await b.tills(`!${oppna}.length`, 3000), JSON.stringify(await b.js(oppna)));
    await b.ga("#/larare/klassen/ser?klass=4b&del=spel&oppen=schack");
    await b.tills(`${oppna}.length > 0`);
    await b.ga("#/larare/hem");
    kolla("schackets partier: också stängda på Hem", await b.tills(`!${oppna}.length`, 3000), JSON.stringify(await b.js(oppna)));

    await b.ga("#/larare/klassen/hur?klass=4a");
    await ladda(b);
    await b.ga(kc);
    await b.tills(`!!document.querySelector(".kclp-form")`);
    await skriv(".kclp-form [name=titel]", "Bästa klassen");
    await b.js(`history.back()`);
    await vanta(600);
    kolla("bakåt med en ifylld pokal: stannar, och titeln är kvar", await b.js(`/klasscentret/.test(location.hash) && document.querySelector(".kclp-form [name=titel]")?.value === "Bästa klassen"`), await b.js("location.hash"));
    await b.js(`document.querySelector(".kclp-form [type=reset]").click()`);
    await vanta(200);
    await b.js(`history.back()`);
    kolla("efter Rensa går bakåt till Hur går det?, inte förbi den", await b.tills(`/klassen\\/hur/.test(location.hash)`, 3000), await b.js("location.hash"));

    await b.ga(`${kc}&del=kassa`);
    await b.tills(`!!document.querySelector(".kl-belopp")`);
    await skriv(".kl-belopp", "25");
    await b.ga("#/larare/hem");
    kolla("ett ifyllt belopp stoppar, och sidan säger varför", await b.js(`/klasscentret/.test(location.hash) && /rensa beloppet/.test(document.querySelector(".mk-page").innerText)`));
    await skriv(".kl-belopp", "");

    // Två sparningar av elevernas Matchdagen samtidigt, på ett långsamt nät: ingen skriver över den andra.
    const tryck = (text) => b.js(`[...document.querySelectorAll("button")].find((k) => k.checkVisibility() && k.textContent.trim().startsWith(${JSON.stringify(text)}))?.click()`);
    await b.ga("#/larare/klassen/elever?klass=4a&elev=stub-gry");
    await b.tills(`!!document.querySelector('.lu-detalj [data-reglage="pa"] [role=switch]')`);
    await b.js(`window.__ppStub.fordrojning = 400; document.querySelector('.lu-detalj [data-reglage="pa"] [role=switch]').click(); document.querySelectorAll('input[data-valj="stub-alva"], input[data-valj="stub-bilal"]').forEach((r) => r.click())`);
    await vanta(150);
    await tryck("Slå på för valda");
    await vanta(1300);
    kolla("Matchdagen för en elev och för valda samtidigt: alla tre är på", await b.js(`["stub-gry", "stub-alva", "stub-bilal"].every((u) => window.__ppStub.las("classes/4a").elevModuler?.[u]?.includes("matchdagen"))`), JSON.stringify(await b.js(`window.__ppStub.las("classes/4a").elevModuler`)));
    await b.js(`window.__ppStub.fordrojning = 2`);

    // Går mynten inte fram till någon är de inte givna: sidan stoppar.
    await b.ga("#/larare/klassen/elever?klass=4a");
    await tryck("Ge hela klassen mynt");
    await b.js(`window.__ppStub.vagra = /^studentData/; document.querySelector(".et-klasspanel .gc-give").click()`);
    await tryck("Ja, ge mynt");
    await b.tills(`/Ingen elev fick/.test(document.querySelector(".et-klasspanel .gc-flash")?.textContent)`);
    await b.js(`window.__ppStub.vagra = null`);
    await b.ga("#/larare/hem");
    kolla("mynt till klassen gick inte alls: stoppar, också med det föreslagna antalet", await b.js(`/klassen\\/elever/.test(location.hash) && /Ge mynten eller stäng rutan/.test(document.querySelector(".et-klasspanel").innerText)`), await b.js("location.hash"));
    await b.js(`document.querySelector('.et-klasspanel [aria-label^="Stäng"]').click()`);

    // Under 1 100 px ligger listan bakom detaljerna: beskedet står i dem, och knappen leder till ändringen.
    await b.storlek(820, 900);
    await b.ga("#/larare/klassen/ser?klass=4b&del=spel&oppen=byar");
    await b.tills(`!!document.querySelector("[data-village]")`);
    await b.js(`document.querySelector("[data-village]").click(); [...document.querySelectorAll("[data-lu-valj]")].find((r) => /Shoppen/.test(r.textContent)).click()`);
    await b.ga("#/larare/hem");
    kolla("820 px, en by ändrad bakom Shoppen: beskedet syns i detaljerna", await b.js(`/ser\\?/.test(location.hash) && document.querySelector(".lu-detalj .kl-skymd")?.checkVisibility() && document.activeElement.textContent.trim() === "Visa ändringarna"`), await b.js("location.hash"));
    await b.bild("efter-admin-820-osparat-bakom-detaljerna");
    await tryck("Visa ändringarna");
    await vanta(300);
    kolla("… Visa ändringarna: tillbaka till listan, med fokus på Spara", await b.js(`!document.querySelector(".lu-delad") && document.activeElement.checkVisibility() && document.activeElement.textContent.trim() === "Spara"`), await b.js("document.activeElement.outerHTML.slice(0, 120)"));
    await tryck("Ångra");
    await b.storlek(1366, 900);

    // Schack lämnas medan det laddar: det läses igen när läraren kommer tillbaka, och lyssnar då.
    await b.ga("#/larare/klassen/hur?klass=4b&del=amnen");
    await ladda(b);
    const schack = (lamna) => b.js(`(() => { const s = document.querySelector(".stats-spel"); s.value = "schack"; s.dispatchEvent(new Event("change", { bubbles: true })); if (${lamna}) document.querySelector(".kl-resultat [role=tab]").click(); })()`);
    await schack(true);
    await vanta(3500);
    kolla("Schack lämnat medan det laddade: ingen lyssnare kvar", await b.js(`!${oppna}.length`), JSON.stringify(await b.js(oppna)));
    await schack(false);
    kolla("… och tillbaka: det lyssnar igen", await b.tills(`${oppna}.length > 0`, 5000));
  }
  await b.ga("#/larare/klassen/hur?klass=4a&del=amnen");
  await ladda(b);
  await b.tills(`!!document.querySelector(".class-tbl, .empty-state")`);
  await b.bild("efter-admin-desktop-hur-gar-det");
  await b.ga("#/larare/klassen/elever?klass=4a");
  await ladda(b);
  await b.tills(`!!document.querySelector(".et-tabell")`);
  await vanta(800);
  if (!BARA_BILDER) {
    kolla("admin: Elever har elevkonton (mynt m.m.), och Klasscentret är en egen sida i menyn", await b.js(`!!document.querySelector(".mk-page .et-mynt") && !!document.querySelector('.lm-rad[href="#/larare/klassen/klasscentret"]')`));
    // Allt från Inloggning finns kvar för admin: inloggningskort + Byt lösenord (användarnamn + lösenord) per elev (#805: i ⋯).
    const inl = await b.js(`({ rader: document.querySelectorAll(".mk-page .et-elev").length,
      login: document.querySelectorAll('.mk-page .et-elev [data-val="losen"]').length, utskrift: !!document.querySelector(".mk-page .et-skriv-ut") })`);
    kolla("admin: Elever har Inloggningens funktioner (Skriv ut inloggningskort, Redigera inloggning per elev)",
      inl.rader > 0 && inl.login === inl.rader && inl.utskrift, JSON.stringify(inl));
    await klick(b, ".mk-page .et-elev .et-meny-knapp");
    await klick(b, '.mk-page .et-elev [data-val="losen"]');
    kolla("admin: Redigera inloggning öppnar användarnamn + nytt lösenord", await b.tills(`!!document.querySelector(".le-modal .le-user") && !!document.querySelector(".le-modal .le-pass-row")`));
    await b.js(`document.querySelector(".le-modal .cx-modal-close")?.click()`);
    await klick(b, ".mk-page .et-skriv-ut");
    kolla("admin: Skriv ut inloggningskort öppnar utskriftsvalet", await b.tills(`document.querySelectorAll(".lp-modal .lp-row").length > 0`));
    await b.js(`document.querySelector(".lp-modal .cx-modal-close")?.click()`);
  }
  await b.bild("efter-admin-desktop-elever");
  await b.storlek(375, 780);
  await b.ga("#/larare/klassen/ser?klass=4b");
  await ladda(b);
  await vanta(800);
  if (!BARA_BILDER) kolla("admin mobil 375 px (ser): ingen horisontell scroll", await b.js(ingenSidscroll));
  await b.bild("efter-admin-mobil-vad-eleverna-ser");
  if (!BARA_BILDER) {
    // Spelen sparas var för sig, och byarna (admin) är en egen lista med Spara.
    await b.ga("#/larare/klassen/ser?klass=4b&del=spel&oppen=byar");
    await ladda(b);
    const reglage = `[...document.querySelectorAll('.mk-page [role=switch]')].find((r) => /Läsresan/.test(r.closest("li")?.textContent || ""))`;
    await b.tills(`!!${reglage}`);
    const fore = await b.js(`${reglage}.getAttribute("aria-checked") ?? String(${reglage}.checked)`);
    await b.js(`${reglage}.click()`);
    kolla("spel: reglaget sparar direkt", await b.tills(`(window.__ppStub.las("classes/4b").hiddenModules || []).includes("lasresan") === ${fore === "true"}`));
    kolla("byar: adressen fäller ut dem", await b.js(`/Byar/.test(document.querySelector('.mk-page .lu-fallknapp[aria-expanded="true"]')?.textContent || "")`));
    kolla("admin mobil 375 px (Spel och delar): ingen horisontell scroll", await b.js(ingenSidscroll));
  }
  await b.ga("#/larare/klassen/hur?klass=4b&del=schack");
  await ladda(b);
  await vanta(1200);
  if (!BARA_BILDER) kolla("admin mobil 375 px (Schack): ingen horisontell scroll", await b.js(ingenSidscroll));
  await b.bild("efter-admin-mobil-hur-gar-det-schack");
  if (b.fel.length) console.log("  JS-fel (admin):", b.fel.slice(0, 5));
  if (!BARA_BILDER) kolla("admin: inga JS-fel", b.fel.length === 0);
  b.sluta();
}

const fel = resultat.filter((r) => !r.ok);
console.log(`\n${resultat.length - fel.length}/${resultat.length} kontroller gröna. Skärmdumpar i ${UT}`);
process.exit(fel.length ? 1 : 0);
