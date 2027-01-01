// Mäter 3D-rummet på datorns inbyggda Intel-kort (#1013). Ett kommando gör om hela mätningen, ungefär 25 minuter:
//
//   node admin/qa-rum3d-matning.mjs                    allt, i den här mappens kod
//   node admin/qa-rum3d-matning.mjs --fall=40,vakt     bara de fallen (namnen står i FALL)
//   node admin/qa-rum3d-matning.mjs --rot=/annan/mapp  en annan utcheckning, för att jämföra före och efter
//                                                      har mappen inget eget git: --kod=a0da873f säger vad det är
//   node admin/qa-rum3d-matning.mjs --json=fil.json    sparar alla tal
//
// Avslutas med 0 när allt är mätt och målen är nådda, 1 när något missas, 2 när det inte är Intel-kortet som ritar och 3 när
// mätningen är ofullständig. Ett fall där något annat på datorn tog mer än HOG_LAST procent räknas inte, åt något håll.
// Målen: docs/UTVECKLINGSUPPDRAG_RUM_3D.md §6. Resultatet: docs/rum-3d/MATNING.md. Kör inget annat tungt samtidigt.
import { execFileSync } from "node:child_process";
import { realpathSync, writeFileSync } from "node:fs";
import { BREDD, HOJD, ROT, andrasLast, last, oppna } from "./qa-rum3d/spela.mjs";
import { ALLA, GANG, HOG_LAST, MAL, rapport, tal } from "./qa-rum3d/rapport.mjs";

const RITAR = 3; // bilder/s: mindre än så i ett moment som rör sig är ett rum som har slutat rita (stilla är 2)
const val = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const rot = val.rot ?? ROT, kort = val.kort ?? "intel";
const NIVAER = ["Låg", "Mellan", "Hög"];
const rader = [], brister = [], minne = [], laster = [];
let nu = null; // fallet som mäts
const brist = (text) => brister.push({ nyckel: nu, text });
let s;

function avbryt(text) {
  console.error(text);
  return s.stang().then(() => process.exit(2));
}
const kollaKort = async ({ kort: namn }) => {
  if (!/intel/i.test(namn ?? "") || /swiftshader|llvmpipe|softpipe/i.test(namn)) await avbryt(`FEL: det är inte Intel-kortet som ritar, utan: ${namn}`);
};

/**
 * Spelar in ett moment och skriver raden. `mal` = räknas mot målen (40 saker, något rör sig).
 * niva = den nivå rummet ska ligga på hela tiden. skarp = false: skärpan är på väg upp, så dukens storlek skrivs bara ut. ror = false: rummet ska stå stilla.
 */
async function mat(fall, moment, spel, { mal = false, niva = 1, skarp = true, ror = true, gang = null } = {}) {
  const r = { nyckel: nu, fall, moment, mal, ...(await s.mat(moment, spel)) };
  await kollaKort(r.lage);
  rader.push(r);
  const { lage: l } = r, vad = `${fall}, ${moment}`;
  console.log(`| ${fall} | ${moment} | ${tal(r.medel, 1)} | ${tal(r.samst)} | ${tal(r.langst)} | ${r.over40} | ${r.anrop} | ${r.totalt} | ${tal(r.svar?.meter)} | ${tal(r.kod, 1)} | ${NIVAER[l.niva]} | ${l.duk?.join(" × ") ?? "–"} |`);
  if (l.reserv) brist(`${vad}: rutan i stället för rummet visades (${l.reservNu})`);
  if (l.fel.length) brist(`${vad}: fel i sidan: ${l.fel.join("; ")}`);
  if (ror && r.medel < RITAR) brist(`${vad}: rummet ritade bara ${tal(r.medel, 1)} bilder/s, det har slutat rita`);
  if (r.svar?.meter < gang * r.sek) brist(`${vad}: figuren gick bara ${tal(r.svar.meter, 1)} m, det ska vara minst ${tal(gang * r.sek)}`);
  if (r.svar?.fast) brist(`${vad}: figuren fastnade ${r.svar.fast} gånger`);
  if (!mal) return r;
  if (r.medel < MAL.medel) brist(`${vad}: medel ${tal(r.medel, 1)} bilder/s, målet är minst ${MAL.medel}`);
  if (r.samst < MAL.samst) brist(`${vad}: sämsta sekund ${r.samst} bilder/s, målet är minst ${MAL.samst}`);
  if (r.totalt > MAL.anrop) brist(`${vad}: ${r.totalt} ritanrop med skuggan, målet är högst ${MAL.anrop}`);
  if (l.niva !== niva || l.nivabyten.length) brist(`${vad}: rummet skulle ligga på ${NIVAER[niva]} men är på ${NIVAER[l.niva]}${l.nivabyten.length ? ", och nivån byttes" : ""}`);
  if (skarp && niva > 0 && l.duk?.join() !== `${BREDD},${HOJD}`) brist(`${vad}: duken är ${l.duk?.join(" × ")}, den ska vara ${BREDD} × ${HOJD}`);
  return r;
}

/** Möblera och gå, dag och kväll. ga = 0: rummet är så fullt att appen inte låter eleven gå in. */
async function runda(fall, o, { mal, ga = 12000 }) {
  const niva = o.niva ?? 1, mob = { mal, niva }, gar = { ...mob, gang: o.litet ? GANG.litet : GANG.vanlig };
  await s.rum(o);
  await mat(fall, "öppnar, snurrar", "snurra(16000)", { ...mob, skarp: false });
  const hela = await mat(fall, "snurrar", "snurra(6000)", mob);
  await mat(fall, "drar en sak", "dra(6000)", mob);
  const kostarDag = await s.kostar();
  if (!ga) {
    const kvall = await mat(fall, "blir kväll, snurrar", "kvall('snurra', 7000)", mob);
    return void Object.assign(kvall, { kostarDag, kostarKvall: await s.kostar() });
  }
  await mat(fall, "går in", "gaIn(3000)", mob);
  const dag = await mat(fall, "går, dag", `ga(${ga})`, gar);
  await mat(fall, "blir kväll, går", "kvall('ga', 4000)", mob);
  const kvall = await mat(fall, "går, kväll", `ga(${ga})`, gar);
  for (const r of [dag, kvall]) if (r.anrop < GANG.syns * hela.anrop) brist(`${fall}, ${r.moment}: bara ${r.anrop} ritanrop, figuren såg för lite av rummet`);
  if (kvall.lage.ljus !== 3) brist(`${fall}: ${kvall.lage.ljus} lampor lyste på kvällen, det skulle vara 3`);
  Object.assign(kvall, { kostarDag, kostarKvall: await s.kostar() });
}

const FALL = {
  async 40() {
    await runda("40 saker", { rum: 2 }, { mal: true, ga: 60000 });
    const byten = await mat("40 saker", "20 rumsbyten", "dorrar(20)", { mal: true });
    if (byten.svar !== 20) brist(`bara ${byten.svar} av 20 rumsbyten gick`);
  },
  /** Fram och tillbaka tätt intill en rad möbler, med ballongen i handen: armen dras in, och det räknas i varje bildruta (#1045). */
  async rad() {
    await s.rum({ rad: true });
    await s.js("__m.snurra(17000)"); // de första 16 sekunderna ritas allt
    await s.gaIn();
    await mat("längs möblerna, 40 saker", "går, dag", "ga(20000)", { mal: true, gang: GANG.rad });
    await mat("längs möblerna, 40 saker", "blir kväll, går", "kvall('ga', 4000)", { mal: true });
    await mat("längs möblerna, 40 saker", "går, kväll", "ga(20000)", { mal: true, gang: GANG.rad });
  },
  /** Samma rum som i 40, men det är en kamrats: figuren hälsar på. */
  async besok() {
    await s.rum({ rum: 2, besok: true });
    await mat("besök, 40 saker", "kommer in, går", "ga(16000)", { mal: true, skarp: false });
    await mat("besök, 40 saker", "går, dag", "ga(20000)", { mal: true, gang: GANG.vanlig });
    await mat("besök, 40 saker", "blir kväll, går", "kvall('ga', 4000)", { mal: true });
    await mat("besök, 40 saker", "går, kväll", "ga(20000)", { mal: true, gang: GANG.vanlig });
  },
  /**
   * Tar en kort hackning, eller en elev som rör sig lite i taget, bort rummet eller skärpan? Datorn orkar, så inget
   * får sänkas. Varje moment får ett nytt rum. De första 16 sekunderna ritas allt, så de räknas inte.
   */
  async vakt() {
    const prov = async (moment, spel, inne = false) => {
      await s.rum({ rum: 2 });
      await s.js("__m.snurra(17000)");
      if (inne) await s.gaIn();
      const r = await mat("vakten", moment, spel);
      if (r.lage.niva !== 1) brist(`vakten, ${moment}: nivån sänktes till ${NIVAER[r.lage.niva]} fast datorn orkar`);
      return r;
    };
    await prov("drar i små ryck", "dra(25000, 220)");
    await prov("snurrar i små ryck", "ryck(25000, 220)");
    await prov("går i små steg", "trippa(25000)", true);
    await prov("hänger sig 1 s, tre gånger", "hacka(3, 1000)");
    // Webbläsaren tappar grafiken: rummet ska byggas upp igen av sig självt, med eleven kvar i det.
    const tappat = await prov("tappar grafiken en gång", "tappa()", true);
    if (!tappat.svar) brist("vakten: rummet kom inte tillbaka när webbläsaren tappade grafiken");
    const byten = await prov("20 rumsbyten, hänger sig 0,7 s i varje", "dorrar(20, 700)", true);
    if (byten.svar !== 20) brist(`vakten: bara ${byten.svar} av 20 rumsbyten gick`);
  },
  60: () => runda("60 saker", { antal: 60 }, { mal: false }),
  litet: () => runda("litet rum, 40 saker", { litet: true }, { mal: true }),
  litet60: () => runda("litet rum, 60 saker", { litet: true, antal: 60 }, { mal: false, ga: 0 }),
  lag: () => runda("Låg, 40 saker", { niva: 0 }, { mal: true }),
  hog: () => runda("Hög, 40 saker", { niva: 2 }, { mal: true }),
  /** Bara en fingervisning: en långsammare processor, men samma grafikkort. */
  async seg() {
    await s.seg(4);
    try {
      await runda("40 saker, processorn 4 gånger långsammare", { rum: 2 }, { mal: false });
    } finally {
      await s.seg(1);
    }
  },
  async stilla() {
    await s.rum({});
    await s.vanta(18000); // de första 16 sekunderna ritas allt
    const fran = await s.arbetstid(), r = await mat("40 saker", "stilla", "vila(10000)", { ror: false });
    r.arbete = ((await s.arbetstid()) - fran) / r.sek;
  },
  /**
   * Öppnar rummet elva gånger, och går ut till huset emellan. data-niva byts först när kameran är framme (varld-kamera.js),
   * så ingen resa är kvar på väg när vi vänder. Inte via gården: där kan resan hinna ifatt och stänga rummet (MATNING.md).
   */
  async minne() {
    const niva = (id) => `document.querySelector(".varld-stage").dataset.niva === "${id}"`;
    await s.rum({});
    for (let i = 1; i <= 11; i++) {
      if (i > 1) {
        await s.js(`location.hash = "#/elev/hus"`);
        await s.tills(`${niva("hus")} && !document.querySelector(".rum3d")`, `rummet stängs före öppning ${i}`);
        await s.vanta(1200);
        await s.js(`__m.scen = __m.r = null, location.hash = "#/elev/rum"`);
      }
      const framme = `${niva("rum")} && (() => { const l = __m.lage(); return l.saker === 40 && l.oppnaKort === 1 && l.former > 0; })()`;
      await s.tills(framme, `öppning ${i}: 40 saker och en WebGL-yta`);
      await s.vanta(1200);
      const { saker, former, bilder, oppnaKort } = await s.lage();
      minne.push({ saker, former, bilder, oppnaKort, mb: await s.minne() });
      if (saker !== 40 || oppnaKort !== 1) brist(`minnet, öppning ${i}: ${saker} saker och ${oppnaKort} WebGL-ytor, det ska vara 40 och 1`);
    }
    for (const n of ["former", "bilder"]) if (minne[10][n] > minne[0][n]) brist(`minnet: ${n} växte från ${minne[0][n]} till ${minne[10][n]} på tio öppningar`);
  },
};

const valda = val.fall ? val.fall.split(",") : ALLA;
/** Läses av före varje fall, medan sidan är tom: allt som syns är något annat än mätningen. Är det mycket väntar vi, högst fem minuter. */
async function lasLast() {
  await s.tomSida();
  await s.vanta(1000);
  let l = last();
  for (let i = 0; i < 12 && l.upptaget > HOG_LAST; i++) {
    await s.vanta(22000);
    l = last();
  }
  return l;
}
/** Kör fallet och läser av vad andra program använder under tiden. Går något fel är fallet en brist, och nästa fall körs ändå. */
async function korFall(nyckel) {
  nu = nyckel;
  const rad = { nyckel, upptaget: null, mest: [], under: 0, minuter: 0, klar: false }, felFore = s.fel().length;
  let fran = Date.now(), pagar = true, vakt = null;
  laster.push(rad);
  try {
    Object.assign(rad, await lasLast());
    fran = Date.now();
    vakt = (async () => {
      while (pagar) {
        rad.under = Math.max(rad.under, await andrasLast());
        for (let i = 0; i < 24 && pagar; i++) await s.vanta(500);
      }
    })().catch((err) => brist(`${nyckel}: lasten gick inte att läsa: ${err.message}`));
    await FALL[nyckel]();
    rad.klar = true;
  } catch (err) {
    brist(`${nyckel}: fallet avbröts: ${err.message}`);
  }
  pagar = false;
  await vakt;
  rad.minuter = (Date.now() - fran) / 60000;
  const fel = s.fel().slice(felFore);
  if (fel.length) brist(`${nyckel}: fel i konsolen: ${fel.join("; ")}`);
  if (!rad.klar) await s.js("1"); // svarar inte webbläsaren längre är det ingen idé att gå vidare
}

/** Mappens egen commit. En mapp utan eget git ligger kanske i ett annat, och då är det fel svar. */
function vilkenKod() {
  if (val.kod) return val.kod;
  const git = (...a) => execFileSync("git", ["-C", rot, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  try {
    if (realpathSync(git("rev-parse", "--show-toplevel")) === realpathSync(rot)) return git("describe", "--always", "--dirty");
  } catch { /* ingen git */ }
  return `okänd, ${rot} har inget eget git`;
}

for (const f of valda) if (!FALL[f]) { console.error(`okänt fall: ${f}. Finns: ${ALLA.join(", ")}`); process.exit(1); }
const kod = vilkenKod();
s = await oppna({ rot, kort });
try {
  const l = await s.rum({});
  await kollaKort(l);
  console.log(`Kort: ${l.kort}, kantutjämning ${l.prov} prov\nKod: ${kod}\nYta: ${BREDD} × ${HOJD}, täthet 1\n`);
  await s.forbiStoppet();
  console.log("Bilder/s är bilder som rummet ritade. Webbläsaren visar högst 60.\n\n| Fall | Moment | Medel, bilder/s | Sämsta sekund | Längsta uppehåll, ms | Uppehåll över 40 ms | Ritanrop | … med skuggan | Gick, m | Kod per bildruta, ms | Nivå | Duk |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const f of valda) await korFall(f);
} catch (err) {
  brist(`mätningen avbröts: ${err.message}`);
} finally {
  await s.stang();
}

const { text, kod: slut } = rapport({ laster, rader, minne, brister });
console.log(text);
if (val.json) writeFileSync(val.json, JSON.stringify({ kod, laster, rader, minne, brister }, null, 1));
process.exit(slut);
