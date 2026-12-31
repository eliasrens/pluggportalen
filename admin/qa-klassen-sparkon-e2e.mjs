// ============================================================================
// QA (#995): Klassen på ett långsamt nät. Läraren trycker snabbt, går vidare och kommer
// tillbaka innan allt är sparat, i en riktig webbläsare mot stub-förhandsvisningen
// (preview/preview-mina-klasser.html). Inga beroenden: Node 22 + `chromium` i PATH.
//
//   node admin/qa-klassen-sparkon-e2e.mjs --serve [utmapp]
//   node admin/qa-klassen-sparkon-e2e.mjs http://127.0.0.1:<p> [utmapp]
//
// Kontrollerar: reglaget visar det som är sparat; sidan väntar på kön (högst 5 s, "Sparar…") och
// rättar sig när svaret kommer; en sen miss syns längst ned i fönstret; osparade kryss står kvar;
// områden och byar skrivs lika många gånger som förut; elevtabellen behåller det som är skrivet,
// ikryssat och visat på de andra raderna. Skärmdumpar till utmappen. Kod 1 om något fallerar.
// ============================================================================
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const SERVE = process.argv.includes("--serve");
const argv = process.argv.slice(2).filter((a) => !a.startsWith("--"));
let server = null;
let BASE = SERVE ? null : (argv.shift() || "http://127.0.0.1:8805").replace(/\/$/, "");
const UT = argv[0] || "/tmp/qa-klassen-sparkon";
mkdirSync(UT, { recursive: true });
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const resultat = [];
const kolla = (namn, ok, info = "") => {
  resultat.push({ namn, ok: !!ok });
  console.log(`${ok ? "✓" : "✗"} ${namn}${ok ? "" : `  ${info}`}`);
};

if (SERVE) {
  const port = 20000 + Math.floor(Math.random() * 20000);
  server = spawn("node", ["server.mjs"], { cwd: ROT, env: { ...process.env, PORT: String(port), HOST: "127.0.0.1" }, stdio: "ignore" });
  BASE = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    if (await fetch(`${BASE}/server.mjs`).then((r) => r.ok, () => false)) break;
    await vanta(200);
  }
}

async function webblasare(namn) {
  const dbg = 30000 + Math.floor(Math.random() * 20000);
  const dir = `/tmp/qa-klassen-sparkon-${namn}-${dbg}`;
  const chrome = spawn("chromium", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    `--remote-debugging-port=${dbg}`, `--user-data-dir=${dir}`, "about:blank"], { stdio: "ignore" });
  let ver = null;
  for (let i = 0; i < 80 && !ver; i++) {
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
      if (!/pages-varld\.js:\d+:\d+/.test(t)) fel.push(t); // känt och orelaterat (#697)
    }
    // Webbläsarens egna dialoger får aldrig dyka upp (§3.4: bekräftelse i en ruta på sidan).
    if (m.method === "Page.javascriptDialogOpening") { fel.push(`dialog: ${m.params.type} ${m.params.message}`); cdp("Page.handleJavaScriptDialog", { accept: false }); }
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
  const bild = async (filnamn, hel = true) => {
    const h = hel ? await js(`Math.min(4000, document.documentElement.scrollHeight)`) : null;
    const y = hel ? 0 : await js("scrollY");
    const w = await js("innerWidth");
    const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: hel,
      ...(hel ? { clip: { x: 0, y, width: w, height: h, scale: 1 } } : {}) });
    writeFileSync(`${UT}/${filnamn}.png`, Buffer.from(data, "base64"));
  };
  const ga = async (hash) => { await js(`location.hash = ${JSON.stringify(hash)}`); await vanta(300); };
  const sluta = () => { ws.close(); chrome.kill(); setTimeout(() => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {} }, 1500); };
  return { cdp, js, tills, storlek, bild, ga, sluta, fel };
}

async function oppna(b, roll) {
  await b.storlek(1366, 900);
  await b.cdp("Page.navigate", { url: `${BASE}/preview/preview-mina-klasser.html?roll=${roll}#/larare/hem` });
  return b.tills(`!!document.querySelector("#larare-ram .lm-rad")`, 20000);
}

const klick = (b, sel) => b.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.click(); return !!e; })()`);
const skriv = (b, sel, v) => b.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const tangent = (b, key) => b.js(`document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)}, bubbles: true }))`);

const ingenSidscroll = `document.documentElement.scrollWidth <= document.documentElement.clientWidth`;
const synligaNamn = `[...document.querySelectorAll(".et-elev:not([hidden]) .et-namn-txt")].map((n) => n.textContent).join(",")`;
const radMed = (namn) => `[...document.querySelectorAll(".et-elev")].find((r) => r.querySelector(".et-namn-txt").textContent === ${JSON.stringify(namn)})`;

const b = await webblasare("sparkon");
const nat = (ms) => b.js(`window.__ppStub.fordrojning = ${ms}`);
const las = (path, falt) => b.js(`window.__ppStub.las(${JSON.stringify(path)})?.[${JSON.stringify(falt)}] ?? null`);
const harMd = async (klass, ...uids) => { const m = (await las(`classes/${klass}`, "elevModuler")) || {}; return uids.map((u) => !!m[`stub-${u}`]?.includes("matchdagen")).join(); };
const skrivna = (path) => b.js(`window.__ppStub.rakna.logg.filter((l) => l === ${JSON.stringify(`skriv ${path}`)}).length`);
const tryck = (text) => b.js(`(() => { const k = [...document.querySelectorAll("button")].find((x) => x.checkVisibility() && x.textContent.trim().startsWith(${JSON.stringify(text)})); k?.click(); return !!k; })()`);
const PA = `.lu-detalj [data-reglage="pa"] [role=switch]`;
const laget = (sel = PA) => b.js(`document.querySelector(${JSON.stringify(sel)})?.getAttribute("aria-checked") ?? null`);
const kryssa = (...uids) => b.js(`${JSON.stringify(uids)}.forEach((u) => document.querySelector('input[data-valj="stub-' + u + '"]').click())`);
const elevsida = async (klass, uid) => {
  await b.ga(`#/larare/klassen/elever?klass=${klass}${uid ? `&elev=stub-${uid}` : ""}`);
  return b.tills(uid ? `!!document.querySelector(${JSON.stringify(PA)}) && /elev=stub-${uid}/.test(location.hash)` : `!!document.querySelector(".mk-page .et-tabell")`);
};
const SPARAR = `document.querySelector("#app > .spinner[role=status]")?.textContent === "Sparar…"`;
const MISS = ".kl-missat";
const starta = async () => {
  await b.cdp("Page.navigate", { url: "about:blank" });
  return oppna(b, "admin");
};
/** Nästa skrivning tar `ms`, medan läsningarna och resten går snabbt. */
const klickLangsamt = (sel, ms) => b.js(`(async () => { window.__ppStub.fordrojning = ${ms}; document.querySelector(${JSON.stringify(sel)}).click(); await new Promise((r) => setTimeout(r, 60)); window.__ppStub.fordrojning = 2; })()`);

// ---------------------------------------------------------------- 1. Reglaget
kolla("förhandsvisningen laddar", await starta());
await elevsida("4a", "alva");
for (const [text, vill] of [["Slå på för valda", true], ["Slå av för valda", false]]) {
  await nat(400);
  if (vill) await kryssa("bilal", "cleo");
  await tryck(text);
  await vanta(100);
  await klick(b, PA);
  kolla(`${text}, sedan Alvas reglage: det visar det man valde direkt`, (await laget()) === String(vill), await laget());
  await vanta(1400);
  kolla("… och det som är sparat när allt är klart", (await laget()) === String(vill) && (await harMd("4a", "alva", "bilal", "cleo")) === [vill, vill, vill].join(), `${await laget()} ${await harMd("4a", "alva", "bilal", "cleo")}`);
}
await b.js(`window.__ppStub.vagra = { n: 0, test(p) { return p === "classes/4a" && ++this.n === 2; } }`);
await tryck("Slå på för valda");
await vanta(100);
await klick(b, PA);
await vanta(1400);
kolla("Alvas reglage gick inte att spara: tillbaka till av, med felet bredvid", (await laget()) === "false" && (await harMd("4a", "alva", "bilal")) === "false,true" && await b.js(`/gick inte att spara/.test(document.querySelector('.lu-detalj [data-reglage="pa"]').textContent) && !document.querySelector("${MISS}")`), `${await laget()} ${await harMd("4a", "alva", "bilal")}`);

await b.js(`window.__ppStub.vagra = null`);
await nat(2);
await b.ga("#/larare/klassen/ser?klass=4b&del=spel");
await b.tills(`!!document.querySelector('[role=switch][aria-label^="Shoppen"]')`);
const reglage = (namn) => `[role=switch][aria-label^="${namn}"]`;
await nat(400);
await b.js(`window.__ppStub.vagra = { n: 0, test(p) { return p === "classes/4b" && ++this.n === 2; } }`);
const fore = [await laget(reglage("Shoppen")), await laget(reglage("Läsresan"))];
await b.js(`document.querySelector('${reglage("Shoppen")}').click(); document.querySelector('${reglage("Läsresan")}').click()`);
await vanta(1300);
kolla("Vad eleverna ser, två snabba klick och det andra går fel: båda visar det som är sparat", fore.join() === "true,true" && (await laget(reglage("Shoppen"))) === "false" && (await laget(reglage("Läsresan"))) === "true" && JSON.stringify(await las("classes/4b", "hiddenModules")).includes("shop") && !JSON.stringify(await las("classes/4b", "hiddenModules")).includes("lasresan"), `${fore} → ${await laget(reglage("Shoppen"))},${await laget(reglage("Läsresan"))} ${JSON.stringify(await las("classes/4b", "hiddenModules"))}`);
await b.js(`window.__ppStub.vagra = null`);

// Lästexten i Matchdagen: området som har den kryssas ur medan reglaget sparas.
await nat(2);
await elevsida("4a", "alva");
const lastext = `.lu-detalj [data-reglage="lastext"] [role=switch]`;
await b.js(`document.querySelector('.lu-detalj input[name="folj"][value="0"]').click(); document.querySelector('.lu-detalj input[data-omrade="so/vikingar"]').click()`);
const kanVal = await b.js(`!document.querySelector(${JSON.stringify(lastext)}).disabled`);
await klick(b, lastext); // av, från standard som är på
await vanta(400);
await nat(500);
await klick(b, lastext);
await vanta(100);
await b.js(`document.querySelector('.lu-detalj input[data-omrade="so/vikingar"]').click()`);
await vanta(1200);
kolla("lästexten sparas medan dess område kryssas ur: reglaget är av och låst, valet är sparat", kanVal && await b.js(`document.querySelector(${JSON.stringify(lastext)}).disabled && document.querySelector(${JSON.stringify(lastext)}).getAttribute("aria-checked") === "false" && window.__ppStub.las("matchdagenInst/stub-alva")?.lastext === true`), JSON.stringify([kanVal, await laget(lastext), await b.js(`window.__ppStub.las("matchdagenInst/stub-alva")`)]));
await b.js(`document.querySelector('.lu-detalj input[data-omrade="so/vikingar"]').click()`);
kolla("… och är på igen när området kryssas i", (await laget(lastext)) === "true");

// Två snabba val i samma panel, och vidare direkt: båda är sparade när sidan öppnas igen.
await starta();
await elevsida("4a", "alva");
await nat(500);
await b.js(`document.querySelector(${JSON.stringify(PA)}).click(); document.querySelector('.lu-detalj [data-reglage="lugnt"] [role=switch]').click()`);
await vanta(50);
await b.ga("#/larare/hem");
await b.js(`location.hash = "#/larare/klassen/elever?klass=4a&elev=stub-alva"`);
await b.tills(`!!document.querySelector(${JSON.stringify(PA)})`);
kolla("Matchdagen på och Lugnt läge direkt efter varandra, till Hem och tillbaka: båda är på", (await laget()) === "true" && (await laget(`.lu-detalj [data-reglage="lugnt"] [role=switch]`)) === "true" && (await harMd("4a", "alva")) === "true", `${await laget()} ${await b.js(`JSON.stringify(window.__ppStub.las("matchdagenInst/stub-alva"))`)}`);

// ---------------------------------------------------------------- 2. Sidan väntar på kön
await starta();
await elevsida("4a", "alva");
await kryssa("bilal");
await nat(700);
await klick(b, PA);
await vanta(50);
await tryck("Slå på för valda");
await vanta(750); // Alva är sparad, Bilal är på väg
await b.ga("#/larare/hem");
await b.js(`location.hash = "#/larare/klassen/elever?klass=4a&elev=stub-cleo"`);
kolla("till Hem och tillbaka medan det sparas: Sparar…", await b.tills(SPARAR, 1500), await b.js(`document.querySelector("#app").innerText.slice(0, 80)`));
await b.tills(`!!document.querySelector(${JSON.stringify(PA)})`);
kolla("… och sidan visar det som sparades under tiden", (await b.js(`["alva", "bilal", "cleo"].map((u) => document.querySelector('[data-md-status="stub-' + u + '"]').textContent).join()`)) === "På,På,Av", await b.js(`[...document.querySelectorAll("[data-md-status]")].map((e) => e.textContent).join()`));
await klick(b, PA);
await vanta(1000);
kolla("… och nästa ändring skriver inte över den förra", (await harMd("4a", "alva", "bilal", "cleo")) === "true,true,true", await harMd("4a", "alva", "bilal", "cleo"));
await nat(2);
await b.ga("#/larare/hem");
await b.js(`window.__sparar = 0; new MutationObserver(() => { if (${SPARAR}) window.__sparar++; }).observe(document.querySelector("#app"), { childList: true, subtree: true })`);
await elevsida("4a", "alva");
kolla("inget väntar: sidan öppnas utan Sparar…", (await b.js(`window.__sparar`)) === 0);

// En sparning som går fel avslutar väntan.
await elevsida("4a", "dante");
await nat(900);
await b.js(`window.__ppStub.vagra = /^classes\\/4a$/`);
await klick(b, PA);
await vanta(50);
await b.ga("#/larare/hem");
await nat(2);
const t0 = Date.now();
await b.js(`location.hash = "#/larare/klassen/elever?klass=4a&elev=stub-dante"`);
await b.tills(`!!document.querySelector(${JSON.stringify(PA)})`);
kolla("sparningen går fel: sidan öppnas ändå, med det som gäller", Date.now() - t0 < 3000 && (await laget()) === "false", `${Date.now() - t0} ms, ${await laget()}`);
kolla("… och längst ned står vilket val det var", await b.js(`/Sparades inte för 4A: Matchdagen på för Dante\\./.test(document.querySelector("${MISS} [role=alert]")?.textContent)`), await b.js(`document.querySelector("${MISS}")?.innerText`));
await b.js(`window.__ppStub.vagra = null`);
await b.js(`document.querySelector("${MISS} button").focus()`);
await tangent(b, "Escape");
kolla("… Esc stänger rutan", await b.js(`!document.querySelector("${MISS}")`));

// Tiden tar slut. Svaret kommer sedan: sparat, eller inte.
for (const gick of [true, false]) {
  await elevsida("4a", "ebba");
  const innan = (await laget()) === "true";
  if (!gick) await b.js(`window.__ppStub.vagra = /^classes\\/4a$/`);
  await klickLangsamt(PA, 8500);
  await b.ga("#/larare/hem");
  const t = Date.now();
  await b.js(`location.hash = "#/larare/klassen/elever?klass=4a&elev=stub-ebba"`);
  await b.tills(`!!document.querySelector(${JSON.stringify(PA)})`, 9000);
  const tid = Date.now() - t;
  kolla(`tiden tar slut (${gick ? "sparas sent" : "går fel sent"}): sidan öppnas efter 5 s`, tid > 4000 && tid < 7500, `${tid} ms`);
  kolla("… med det senast sparade, och säger inte att det är sparat", (await laget()) === String(innan) && await b.js(`![...document.querySelectorAll(".mk-page .lu-sparat")].some((e) => /Sparat/.test(e.textContent))`), await laget());
  await vanta(4200);
  kolla(gick ? "… och reglaget och listan rättar sig när svaret kommer" : "… står kvar när svaret kommer, och rutan säger vad som inte sparades",
    (await laget()) === String(gick ? !innan : innan) && (await b.js(`document.querySelector('[data-md-status="stub-ebba"]').textContent`)) === ((gick ? !innan : innan) ? "På" : "Av") && (await b.js(`!!document.querySelector("${MISS}")`)) === !gick, `${await laget()} ${await b.js(`document.querySelector("${MISS}")?.innerText`)}`);
  await b.js(`window.__ppStub.vagra = null; document.querySelector("${MISS} button")?.click()`);
}

// Osparade kryss står kvar när en sen sparning kommer.
await b.ga("#/larare/klassen/ser?klass=4b&del=spel");
await b.tills(`!!document.querySelector('${reglage("Shoppen")}')`);
const shop = await laget(reglage("Shoppen"));
await klickLangsamt(reglage("Shoppen"), 8000);
await b.ga("#/larare/hem");
await b.js(`location.hash = "#/larare/klassen/ser?klass=4b&del=spel&oppen=byar"`);
await b.tills(`!!document.querySelector("[data-village]")`, 9000);
const by = await b.js(`(() => { const r = document.querySelector("[data-village]"); r.click(); return r.checked; })()`);
const shopFore = await laget(reglage("Shoppen"));
await vanta(4000);
kolla("en by är ändrad när en sen sparning kommer: Shoppen rättar sig och bykrysset står kvar som osparat", shopFore === shop && (await laget(reglage("Shoppen"))) !== shop && await b.js(`document.querySelector("[data-village]").checked === ${by} && [...document.querySelectorAll(".lu-osparat")].some((r) => !r.hidden)`), `${shop} ${shopFore} ${await laget(reglage("Shoppen"))}`);

// Byar och områden: en skrivning var, och rutorna är låsta medan de väntar i kön.
await b.js(`window.__ppStub.nollstallRakning()`);
await nat(500);
await b.js(`document.querySelector('${reglage("Shoppen")}').click(); [...document.querySelectorAll(".lu-osparat")].find((r) => !r.hidden).querySelector(".lu-knapp-huvud").click()`);
await vanta(700);
kolla("byar väntar på sin tur: rutorna är låsta", await b.js(`document.querySelector("[data-village]").disabled`));
await vanta(900);
kolla("… och sparas med en skrivning, efter reglaget", (await skrivna("classes/4b")) === 2 && ((await las("classes/4b", "hiddenVillages")) || []).length === 1 && await b.js(`!document.querySelector("[data-village]").disabled`), `${await skrivna("classes/4b")} ${JSON.stringify(await las("classes/4b", "hiddenVillages"))}`);
await nat(2);
await b.ga("#/larare/klassen/ser?klass=4b&del=omraden");
await b.tills(`!!document.querySelector("[data-area]")`);
await b.js(`window.__ppStub.nollstallRakning(); document.querySelector("[data-area]").click(); [...document.querySelectorAll(".lu-osparat")].find((r) => !r.hidden).querySelector(".lu-knapp-huvud").click()`);
await vanta(400);
kolla("områden sparas med en skrivning", (await skrivna("classes/4b")) === 1 && !!(await las("classes/4b", "assignedAreas")), String(await skrivna("classes/4b")));

// 4A → 4B → 4A på ett långsamt nät.
await elevsida("4a", "fadi");
await nat(600);
const fadi = (await laget()) === "true";
await klick(b, PA);
await vanta(50);
const byt = (id) => b.js(`(() => { const r = document.querySelector(".lm-meny .lm-klassrulle"); if (r) { r.value = "${id}"; r.dispatchEvent(new Event("change", { bubbles: true })); } else location.hash = "#/larare/klassen/elever?klass=${id}"; })()`);
await byt("4b");
await vanta(150);
await byt("4a");
await vanta(1500);
await nat(2);
await elevsida("4a", "fadi");
kolla("4A → 4B → 4A medan det sparas: Fadis rad och reglage visar det som är sparat", (await laget()) === String(!fadi) && (await harMd("4a", "fadi")) === String(!fadi) && (await b.js(`document.querySelector('[data-md-status="stub-fadi"]').textContent`)) === (fadi ? "Av" : "På"), `${await laget()} ${await harMd("4a", "fadi")}`);

// Rutan på Hem: två missar, mörkt och ljust, 375 px.
await b.js(`window.__ppStub.vagra = /^classes\\/4a$/`);
await nat(500);
await kryssa("alva", "bilal", "cleo", "gry");
await b.js(`document.querySelector(${JSON.stringify(PA)}).click()`);
await tryck("Slå av för valda");
await b.ga("#/larare/hem");
await b.tills(`document.querySelectorAll("${MISS} p").length === 2`);
await b.js(`window.__ppStub.vagra = null`);
await nat(2);
for (const [w, h] of [[1366, 768], [375, 780]]) for (const tema of ["mork", "ljus"]) {
  await b.storlek(w, h);
  await b.js(`document.querySelectorAll(".larare-ui, #larare-ram").forEach((e) => e.setAttribute("data-tema", "${tema}"))`);
  await vanta(200);
  const r = await b.js(`(() => { const r = document.querySelector("${MISS}").getBoundingClientRect(); return [r.left, innerWidth - r.right, innerHeight - r.bottom].map(Math.round); })()`);
  kolla(`rutan på Hem, ${w} px, ${tema}: ryms i fönstret`, r.every((x) => x >= 8) && await b.js(ingenSidscroll), JSON.stringify(r));
  await b.bild(`missat-${w}-${tema}`, false);
}
await b.storlek(1366, 900);
await klick(b, `${MISS} button`);
kolla("Stäng tar bort rutan", await b.js(`!document.querySelector("${MISS}")`));

// ---------------------------------------------------------------- 3. Elevtabellen
await starta();
await elevsida("4a");
const val = async (n, v) => { await b.js(`${radMed(n)}.querySelector(".et-meny-knapp").click()`); await klick(b, `.et-meny:not([hidden]) [data-val="${v}"]`); };
await b.js(`${radMed("Cleo")}.querySelector(".et-los .et-visa").click(); ${radMed("Bilal")}.querySelector(".et-mynt .et-visa").click()`);
await kryssa("cleo", "dante");
await b.tills(`!!${radMed("Cleo")}.querySelector(".et-los code, .et-los .et-okant") && !!${radMed("Bilal")}.querySelector(".et-mynt .et-visat")`);
const visat = await b.js(`${radMed("Cleo")}.querySelector(".et-los").textContent + ${radMed("Bilal")}.querySelector(".et-mynt").textContent`);
kolla("två ikryssade: 2 valda", await b.js(`document.querySelector(".mda-massa-resultat").textContent === "2 valda"`));
await val("Dante", "ur");
await b.tills(`!!${radMed("Dante")}.querySelector(".et-ja")`);
await nat(900);
await b.js(`${radMed("Dante")}.querySelector(".et-ja").click()`);
await vanta(50);
await val("Alva", "namn");
await b.tills(`!!${radMed("Alva")}.querySelector(".mm-namn")`);
await b.js(`(() => { const f = document.querySelector(".mm-namn"); f.focus(); f.value = "Alva Ny"; f.dispatchEvent(new Event("input", { bubbles: true })); f.setSelectionRange(2, 2); })()`);
kolla("Dante är på väg ut medan namnet skrivs på Alvas rad", await b.js(`!!${radMed("Dante")}`));
await b.tills(`!${radMed("Dante")}`);
await vanta(200);
kolla("Dante borta: Alvas ruta har kvar texten, fokus och markören", await b.js(`(() => { const f = document.querySelector(".mm-namn"); return f?.value === "Alva Ny" && document.activeElement === f && f.selectionStart === 2; })()`), await b.js(`document.activeElement?.outerHTML.slice(0, 120)`));
kolla("… visat lösenord och visade mynt står kvar", (await b.js(`${radMed("Cleo")}.querySelector(".et-los").textContent + ${radMed("Bilal")}.querySelector(".et-mynt").textContent`)) === visat, visat);
kolla("… Cleo är kvar ikryssad, och det står 1 vald", await b.js(`document.querySelector('[data-valj="stub-cleo"]').checked && document.querySelector(".mda-massa-resultat").textContent === "1 vald"`), await b.js(`document.querySelector(".mda-massa-resultat").textContent`));
await nat(2);
await b.js(`(() => { const s = document.querySelector(".et-panel .avatar-sel"); s.value = [...s.options].find((o) => o.value !== s.value).value; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
const avatarFore = await b.js(`${radMed("Alva")}.querySelector(".et-ava").textContent`);
await b.js(`document.querySelector(".mm-save").click()`);
await b.tills(`!!${radMed("Alva Ny")}`);
kolla("nytt namn och ny avatar syns på raden, också i det skärmläsaren läser", await b.js(`(() => { const r = ${radMed("Alva Ny")}; return r.querySelector(".et-ava").textContent !== ${JSON.stringify(avatarFore)} && r.querySelector("[data-valj]").getAttribute("aria-label") === "Välj Alva Ny" && r.querySelector(".et-meny-knapp").getAttribute("aria-label") === "Fler val för Alva Ny"; })()`));

// En öppen fråga på en annan rad.
await val("Gry", "ur");
await b.tills(`!!${radMed("Gry")}.querySelector(".et-ja")`);
await nat(900);
await b.js(`${radMed("Gry")}.querySelector(".et-ja").click()`);
await vanta(50);
await val("Ebba", "bort");
await nat(2);
await b.tills(`!${radMed("Gry")}`);
kolla("en öppen fråga på Ebbas rad står kvar när Gry försvinner", await b.js(`!!${radMed("Ebba")}.querySelector(".et-bekrafta .et-ja") && document.activeElement?.classList.contains("et-avbryt")`));
await b.js(`${radMed("Ebba")}.querySelector(".et-avbryt").click()`);

// Nytt lösenord och användarnamn.
await val("Cleo", "losen");
await b.tills(`!!document.querySelector(".le-modal")`);
await b.js(`window.__ppFunktioner = { updateStudentLogin: async (d) => ({ uid: d.uid, username: d.username, usernameChanged: true, passwordChanged: !!d.password }), adminCreateStudent: async (d) => ({ uid: "ny-" + d.username }) }`);
await b.js(`(() => { const u = document.querySelector(".le-modal .le-user"); u.value = "cleo99"; u.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector(".le-modal .le-save").click(); })()`);
kolla("nytt användarnamn syns på raden, och lösenordet kan visas igen", await b.tills(`${radMed("Cleo")}.querySelector(".et-anv-txt").textContent === "cleo99" && !!${radMed("Cleo")}.querySelector(".et-los .et-visa")`, 4000), await b.js(`document.querySelector(".le-modal")?.innerText.slice(0, 300)`));
await b.js(`document.querySelector(".le-modal .cx-modal-close")?.click()`);

// Tillbaka i klassen, med en sökning igång.
await skriv(b, ".et-sok-falt", "bi");
await klick(b, '.lu-huvud [data-klass="lagg-till"]');
await b.tills(`!!document.querySelector('.et-klasspanel .mm-existing input[value="stub-dante"]')`);
await b.js(`document.querySelectorAll(".et-klasspanel .mm-add")[1].open = true; document.querySelector('.et-klasspanel .mm-existing input[value="stub-dante"]').checked = true; document.querySelector(".et-klasspanel .mm-link").click()`);
await b.tills(`!!${radMed("Dante")}`);
kolla("tillagd medan sökningen är på: finns men visas inte", (await b.js(synligaNamn)) === "Bilal" && await b.js(`${radMed("Dante")}.hidden`), await b.js(synligaNamn));

// Nya konton, också de med en sökning igång.
if (!(await b.js(`!!document.querySelector(".mm-create")`))) await klick(b, '.lu-huvud [data-klass="lagg-till"]');
await b.tills(`!!document.querySelector(".mm-create")`);
await b.js(`document.querySelector(".et-klasspanel .mm-add").open = true; document.querySelector(".mm-count").value = "2"; document.querySelector(".mm-create").click()`);
await b.tills(`document.querySelectorAll(".ae-namn").length === 2`);
await b.js(`["Bibi", "Hanna"].forEach((n, i) => { for (const [sel, v] of [[".ae-namn", n], [".ae-user", n.toLowerCase() + "77"]]) { const f = document.querySelectorAll(sel)[i]; f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); } })`);
await b.js(`document.querySelector(".ae-create").click()`);
await b.tills(`!!${radMed("Hanna")}`);
kolla("två nya konton medan sökningen är på: Bibi visas på sin plats, Hanna döljs", (await b.js(synligaNamn)) === "Bibi,Bilal" && await b.js(`${radMed("Hanna")}.hidden`), await b.js(synligaNamn));
await skriv(b, ".et-sok-falt", "");
const ordning = await b.js(synligaNamn);
kolla("… och utan sökning ligger alla i bokstavsordning", ordning === "Alva Ny,Bibi,Bilal,Cleo,Dante,Ebba,Fadi,Hanna", ordning);

if (b.fel.length) console.log("  JS-fel:", b.fel.slice(0, 5));
kolla("inga JS-fel och inga webbläsardialoger", b.fel.length === 0);
b.sluta();
server?.kill();
const miss = resultat.filter((r) => !r.ok);
console.log(`\n${resultat.length - miss.length}/${resultat.length} kontroller gröna`);
setTimeout(() => process.exit(miss.length ? 1 : 0), 2500);
