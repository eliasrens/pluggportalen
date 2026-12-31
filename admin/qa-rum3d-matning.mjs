// Mäter 3D-rummet på datorns inbyggda Intel-kort (#1013). Ett kommando gör om hela mätningen, ungefär 20 minuter:
//
//   node admin/qa-rum3d-matning.mjs                    allt, i den här mappens kod
//   node admin/qa-rum3d-matning.mjs --fall=40,vakt     bara de fallen (namnen står i FALL)
//   node admin/qa-rum3d-matning.mjs --rot=/annan/mapp  en annan utcheckning, för att jämföra före och efter
//   node admin/qa-rum3d-matning.mjs --json=fil.json    sparar alla tal
//
// Avslutas med 0 när målen är uppfyllda, 1 när något missas och 2 när det inte är Intel-kortet som ritar.
// Målen: docs/UTVECKLINGSUPPDRAG_RUM_3D.md §6. Resultatet: docs/rum-3d/MATNING.md. Kör inget annat tungt samtidigt.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { BREDD, HOJD, ROT, last, oppna } from "./qa-rum3d/spela.mjs";

const MAL = { medel: 40, samst: 25, anrop: 120 };
const val = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const rot = val.rot ?? ROT, kort = val.kort ?? "intel";
const NIVAER = ["Låg", "Mellan", "Hög"];
const rader = [], brister = [], minne = {};
let s;

function avbryt(text) {
  console.error(text);
  return s.stang().then(() => process.exit(2));
}
const kollaKort = async ({ kort: namn }) => {
  if (!/intel/i.test(namn ?? "") || /swiftshader|llvmpipe|softpipe/i.test(namn)) await avbryt(`FEL: det är inte Intel-kortet som ritar, utan: ${namn}`);
};
const tal = (v, d = 0) => (v == null ? "–" : v.toFixed(d).replace(".", ","));

/** Spelar in ett moment och skriver raden. `mal` = räknas mot målen (40 saker, något rör sig). */
async function mat(fall, moment, spel, { mal = false } = {}) {
  const r = { fall, moment, mal, ...(await s.mat(moment, spel)) };
  await kollaKort(r.lage);
  rader.push(r);
  const { lage: l } = r;
  console.log(`| ${fall} | ${moment} | ${tal(r.medel, 1)} | ${tal(r.samst)} | ${tal(r.langst)} | ${tal(r.ritade, 1)} | ${r.anrop} | ${r.totalt} | ${tal(r.kod, 1)} | ${NIVAER[l.niva]} | ${l.duk?.join(" × ") ?? "–"} |`);
  if (l.reserv) brister.push(`${fall}, ${moment}: rutan i stället för rummet visades (${l.reservNu})`);
  if (l.fel.length) brister.push(`${fall}, ${moment}: fel i sidan: ${l.fel.join("; ")}`);
  if (!mal) return r;
  if (r.medel < MAL.medel) brister.push(`${fall}, ${moment}: medel ${tal(r.medel, 1)} bilder/s, målet är minst ${MAL.medel}`);
  if (r.samst < MAL.samst) brister.push(`${fall}, ${moment}: sämsta sekund ${r.samst} bilder/s, målet är minst ${MAL.samst}`);
  if (r.totalt > MAL.anrop) brister.push(`${fall}, ${moment}: ${r.totalt} ritanrop med skuggan, målet är högst ${MAL.anrop}`);
  return r;
}

/** Möblera och gå, dag och kväll. ga = 0: rummet är så fullt att appen inte låter eleven gå in. */
async function runda(fall, o, { mal, ga = 12000 }) {
  await s.rum(o);
  await mat(fall, "öppnar, snurrar", "snurra(16000)", { mal });
  await mat(fall, "snurrar", "snurra(6000)", { mal });
  await mat(fall, "drar en sak", "dra(6000)", { mal });
  const kostar = await s.kostar();
  if (!ga) {
    await s.kvall();
    const kvall = await mat(fall, "snurrar, kväll", "snurra(6000)", { mal });
    return void Object.assign(kvall, { kostarDag: kostar, kostarKvall: await s.kostar() });
  }
  await s.gaIn();
  await mat(fall, "går, dag", `ga(${ga})`, { mal });
  await s.kvall();
  const kvall = await mat(fall, "går, kväll", `ga(${ga})`, { mal });
  if (kvall.lage.ljus !== 3) brister.push(`${fall}: ${kvall.lage.ljus} lampor lyste på kvällen, det skulle vara 3`);
  Object.assign(kvall, { kostarDag: kostar, kostarKvall: await s.kostar() });
}

const FALL = {
  async 40() {
    await runda("40 saker", { rum: 2 }, { mal: true, ga: 60000 });
    const byten = await mat("40 saker", "20 rumsbyten", "dorrar(20)", { mal: true });
    if (byten.svar !== 20) brister.push(`bara ${byten.svar} av 20 rumsbyten gick`);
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
      if (r.lage.niva !== 1) brister.push(`vakten, ${moment}: nivån sänktes till ${NIVAER[r.lage.niva]} fast datorn orkar`);
      return r;
    };
    await prov("drar i små ryck", "dra(25000, 220)");
    await prov("snurrar i små ryck", "ryck(25000, 220)");
    await prov("går i små steg", "trippa(25000)", true);
    await prov("hänger sig 1 s, tre gånger", "hacka(3, 1000)");
    // Webbläsaren tappar grafiken: rummet ska byggas upp igen av sig självt, med eleven kvar i det.
    const tappat = await prov("tappar grafiken en gång", "tappa()", true);
    if (!tappat.svar) brister.push("vakten: rummet kom inte tillbaka när webbläsaren tappade grafiken");
    const byten = await prov("20 rumsbyten, hänger sig 0,7 s i varje", "dorrar(20, 700)", true);
    if (byten.svar !== 20) brister.push(`vakten: bara ${byten.svar} av 20 rumsbyten gick`);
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
    const fran = await s.arbetstid(), r = await mat("40 saker", "stilla", "vila(10000)");
    r.arbete = ((await s.arbetstid()) - fran) / r.sek;
  },
  async minne() {
    await s.rum({});
    const matt = [];
    for (let i = 1; i <= 11; i++) {
      if (i > 1) {
        await s.js(`location.hash = "#/elev/gard"`);
        await s.tills("!document.querySelector('.rum3d')", "rummet stängs");
        await s.js(`__m.scen = null, location.hash = "#/elev/rum"`);
        await s.tills("!!__m.scen && !!document.querySelector('.rum3d-lada')", "rummet öppnas igen");
      }
      await s.vanta(1200);
      const { former, bilder, oppnaKort } = await s.lage();
      matt.push({ former, bilder, oppnaKort, mb: await s.minne() });
    }
    Object.assign(minne, { forsta: matt[0], andra: matt[1], sista: matt[10] });
    for (const n of ["former", "bilder", "oppnaKort"]) if (matt[10][n] > matt[0][n]) brister.push(`minnet: ${n} växte från ${matt[0][n]} till ${matt[10][n]} på tio öppningar`);
  },
};

const valda = val.fall ? val.fall.split(",") : ["40", "vakt", "stilla", "60", "litet", "litet60", "lag", "hog", "seg", "minne"];
const laster = [];
const HOG_LAST = 15; // procent
/** Läses av före varje fall, medan sidan är tom: allt som syns är något annat än mätningen. Är det mycket väntar vi, högst fem minuter. */
async function lasLast(fall) {
  await s.tomSida();
  await s.vanta(1000);
  let l = last();
  for (let i = 0; i < 12 && l.upptaget > HOG_LAST; i++) {
    await s.vanta(22000);
    l = last();
  }
  laster.push({ fall, ...l });
}
const visaLast = (l) => `${tal(l.upptaget, 1)} % av ${l.karnor} kärnor${l.mest.length ? ` (${l.mest.join(", ")})` : ""}${l.upptaget > HOG_LAST ? " HÖG LAST" : ""}`;
let kod = "";
try { kod = execFileSync("git", ["-C", rot, "describe", "--always", "--dirty"], { encoding: "utf8" }).trim(); } catch { /* ingen git */ }
s = await oppna({ rot, kort });
try {
  const l = await s.rum({});
  await kollaKort(l);
  console.log(`Kort: ${l.kort}, kantutjämning ${l.prov} prov\nKod: ${kod || rot}\nYta: ${BREDD} × ${HOJD}, täthet 1\n`);
  await s.forbiStoppet();
  console.log("| Fall | Moment | Medel, bilder/s | Sämsta sekund | Längsta bildruta, ms | Ritade per s | Ritanrop | … med skuggan | Kod per bildruta, ms | Nivå | Duk |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const f of valda) {
    if (!FALL[f]) throw new Error(`okänt fall: ${f}. Finns: ${Object.keys(FALL).join(", ")}`);
    await lasLast(f);
    await FALL[f]();
  }
  if (s.fel().length) brister.push(`fel i konsolen: ${s.fel().join("; ")}`);
} catch (err) {
  brister.push(`mätningen avbröts: ${err.message}`);
} finally {
  await s.stang();
}

console.log("\nDatorns last precis före varje fall, enligt top:");
for (const l of laster) console.log(`- ${l.fall}: ${visaLast(l)}`);
console.log("\nTid att rita en bild, vänta på kortet:");
for (const r of rader) if (r.kostarDag) console.log(`- ${r.fall}: ${tal(r.kostarDag, 1)} ms i möbleringen på dagen, ${tal(r.kostarKvall, 1)} ms på kvällen`);
const stilla = rader.find((r) => r.moment === "stilla");
if (stilla) console.log(`Stilla: ${tal(stilla.ritade, 1)} bilder ritas per sekund, sidan arbetar ${tal(stilla.arbete * 100, 1)} % av tiden`);
if (minne.sista) {
  const m = (x) => `${x.former} former, ${x.bilder} bilder, ${x.oppnaKort} WebGL-ytor, ${tal(x.mb, 1)} MB`;
  console.log(`Minne: första öppningen ${m(minne.forsta)}. Efter en till ${m(minne.andra)}. Efter tio till ${m(minne.sista)}`);
}
const mal = rader.filter((r) => r.mal);
if (mal.length) {
  const minst = (n) => mal.reduce((a, b) => (b[n] < a[n] ? b : a)), mest = (n) => mal.reduce((a, b) => (b[n] > a[n] ? b : a));
  const rad = (text, r, v, ok) => console.log(`- ${ok ? "KLARAT" : "MISSAT"}: ${text}: ${v} (${r.fall}, ${r.moment})`);
  console.log("\nMålen med 40 saker, sämsta värdet av alla moment:");
  rad(`medel minst ${MAL.medel} bilder/s`, minst("medel"), tal(minst("medel").medel, 1), minst("medel").medel >= MAL.medel);
  rad(`aldrig under ${MAL.samst}, sämsta sekund`, minst("samst"), minst("samst").samst, minst("samst").samst >= MAL.samst);
  rad(`högst ${MAL.anrop} ritanrop, med skuggan`, mest("totalt"), mest("totalt").totalt, mest("totalt").totalt <= MAL.anrop);
  console.log(`- Längsta bildruta: ${tal(mest("langst").langst)} ms (${mest("langst").fall}, ${mest("langst").moment})`);
}
console.log(brister.length ? `\nBRISTER:\n- ${brister.join("\n- ")}` : "\nInga brister.");
if (val.json) writeFileSync(val.json, JSON.stringify({ kod, laster, rader, minne, brister }, null, 1));
process.exit(brister.length ? 1 : 0);
