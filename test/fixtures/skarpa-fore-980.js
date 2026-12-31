// src/tre/skarpa.js som den var före #980 (0d042448), bara med andra sökvägar. Facit för datorer som inte ska märka något.
// ============================================================================
// Skärpan i 3D-spelen: skarpa.js  (#976)
// ----------------------------------------------------------------------------
// Hur många bildpunkter som ritas, skilt från nivåerna Låg, Mellan och Hög. Alla börjar på
// grunden: ytfaktor() i niva.js, högst så många bildpunkter som en yta på 840 × 600. Flyter det
// provas STEG gånger så många, och så vidare upp till skärmens egen täthet.
//
//   HÖJA      hela sekunder i rad med jämn takt, i takt med skärmen: FLYT_S stycken, eller FLYT_S_SEG när
//             takten är under SEG_FPS. Då går det inte att veta om skärmen är på 30 Hz eller om datorn
//             precis hinner med, så där krävs mer. Under FLYT_FPS höjs aldrig något.
//   PRÖVA     skärmen begränsar takten, så vad datorn orkar syns först efter höjningen. Den döms mot
//             takten före: två sekunder i samma takt och steget är klarat. Annars tillbaka. En enda bildruta
//             som fastnar säger inget om datorn: höll resten av sekunden takten görs provet om, en gång.
//   SÄNKA     blir ett klarat steg långsamt senare går det ner ett steg i taget, eller direkt till grunden
//             om det är under gränsen där vakten sänker nivån.
//   LÅST      efter en enda sänkning höjs inget mer i den fliken.
//
// Steget minns som antal bildpunkter, inte som faktor: då ritas aldrig mer än datorn har klarat när
// ytan ändrar storlek. Det ligger i sessionStorage. Är den spärrad gäller det bara spelomgången.
// Klockan och bytet av storlek sköter vakt.js. Den vanliga vakten vilar medan bilden är höjd, så
// långsamma sekunder här räknas aldrig på vägen mot Låg och 2D.
// ============================================================================

import { SANK_FPS, SANK_S, ytfaktor } from "../../src/tre/niva.js";
import { lager } from "../../src/tre/val.js";

export const STEG = 1.4;        // gånger så många bildpunkter
const SISTA_BIT = 1.1;          // är det så här lite kvar till taket tas det i samma steg
export const FLYT_FPS = 28;     // gränsen för att sänka är 24, och en skärm på 30 Hz ger 30
export const FLYT_S = 3;
const SEG_FPS = 45;
export const FLYT_S_SEG = 6;
const HALLER = 0.9;             // så stor del av takten ska vara kvar
const TVARSTOPP = 0.75;         // under det räcker en enda sekund för att gå tillbaka
const FRUSEN = 3;               // så många gånger längre än vanligt är en bildruta som har fastnat
const BRA_FPS = 120;            // snabbare än så syns inte
const SENARE = 0.8;             // ett klarat steg får tappa mer: scenen är olika tung …
const SENARE_FPS = 60;          // … och en skärm kan gå ner från 120 till 60 Hz på batteri
const HOGST_AVBRUTNA = 3;       // byter ytan storlek hela tiden får det räcka för den här omgången
const LUGN_MS = 1000;           // efter start och paus
const EFTER_BYTE_MS = 300;      // de första bildrutorna i en ny storlek säger inget
const TAK_FAKTOR = 2;
const TAK_PUNKTER = 4e6;        // över en bildpunkt per CSS-bildpunkt: minnet
const LIKA = 1e-6;

/** Den skarpaste faktorn som är någon idé: skärmens egen täthet, med ett tak för minnet. */
export function skarpast(devicePixelRatio, area) {
  const skarm = Math.min(TAK_FAKTOR, devicePixelRatio || 1);
  return skarm <= 1 ? skarm : Math.max(1, Math.min(skarm, Math.sqrt(TAK_PUNKTER / area)));
}

function lasMinne(nyckel) {
  try {
    const { punkter, takt, last } = JSON.parse(lager("sessionStorage").getItem(nyckel));
    if (punkter >= 0 && takt >= 0) return { punkter: Number(punkter), takt: Number(takt), last: last === true };
  } catch {
    /* tomt, trasigt eller spärrat */
  }
  return { punkter: 0, takt: 0, last: false };
}

/** @param {{nyckel:string}} o  spelets egen nyckel i sessionStorage */
export function skapaSkarpa({ nyckel }) {
  let { punkter, takt, last } = lasMinne(nyckel); // bildpunkter som är klarade (0 = grunden), och takten då
  let prov = null; // höjningen som prövas: { punkter, bra, daliga, omtag }
  let yta = null;  // { area, grund, tak, faktor }
  let forra = null, start = 0, lugnTill = 0;
  let tider = [];  // ms mellan bildrutorna i sekunden som pågår
  let flyt = [];   // takten i de senaste sekunderna, så länge de flyter
  let langsamma = 0, avbrutna = 0;

  const ritade = () => yta.area * yta.faktor ** 2;
  const arHojd = () => !!yta && yta.faktor > yta.grund + LIKA;
  function spara(laset = last) {
    try {
      lager("sessionStorage").setItem(nyckel, JSON.stringify({ punkter, takt, last: laset }));
    } catch {
      /* spärrat eller fullt lager */
    }
  }
  function borjaOm(nu, lugn = LUGN_MS) {
    forra = start = nu;
    lugnTill = nu + lugn;
    tider = [];
    flyt = [];
    langsamma = 0;
    if (prov) prov.bra = 0;
  }

  /** Tillbaka till det som är klarat, och inga fler försök. */
  function las() {
    prov = null;
    last = true;
    spara();
  }

  function flyter() {
    const antal = Math.min(...flyt) < SEG_FPS ? FLYT_S_SEG : FLYT_S;
    const s = flyt.slice(-antal), lagst = Math.min(...s);
    if (s.length < antal || lagst < HALLER * Math.max(...s)) return false;
    return !arHojd() || lagst >= HALLER * Math.min(takt, SENARE_FPS);
  }

  function hoj(nu) {
    const nya = ritade() * STEG, topp = yta.tak ** 2 * yta.area;
    const matt = flyt.slice(-FLYT_S).sort((a, b) => a - b)[1];
    // Takten får inte sjunka lite för varje steg. Mer än så är det skärmen som har bytt takt.
    takt = arHojd() && matt >= HALLER * takt ? Math.max(takt, matt) : matt;
    prov = { punkter: nya * SISTA_BIT >= topp ? topp : nya, bra: 0, daliga: 0, omtag: false };
    spara(true); // kraschar fliken nu försöker den inte igen
    borjaOm(nu, EFTER_BYTE_MS);
  }

  /** langst = sekundens längsta bildruta i ms, resten = takten utan den. @returns {boolean} gick det inte? */
  function dom(fps, langst, resten) {
    const mot = Math.min(takt, BRA_FPS), grans = Math.max(SANK_FPS, HALLER * mot);
    if (fps < grans) {
      if (!prov.omtag && resten >= grans && langst >= (FRUSEN * 1000) / mot) {
        prov.omtag = true;
        prov.bra = 0;
        return false;
      }
      prov.daliga++;
      if (prov.daliga < 2 && fps >= TVARSTOPP * mot) return false;
      las();
      return true;
    }
    if (++prov.bra < 2) return false;
    punkter = Math.max(punkter, Math.min(prov.punkter, ritade())); // ytan kan ha krympt under tiden
    prov = null;
    spara();
    return false;
  }

  /** @returns {boolean} har ett klarat steg blivit för långsamt? */
  function forLangsamt(fps) {
    langsamma = fps < Math.max(SANK_FPS, SENARE * Math.min(takt, SENARE_FPS)) ? langsamma + 1 : 0;
    if (langsamma < SANK_S) return false;
    const nya = ritade() / STEG;
    punkter = fps < SANK_FPS || nya <= yta.grund ** 2 * yta.area ? 0 : nya;
    las();
    return true;
  }

  /** En hel sekund är mätt. @returns {boolean} ska bilden sänkas? */
  function sekund(nu) {
    const antal = tider.length, tid = nu - start, fps = (antal * 1000) / tid;
    tider.sort((a, b) => a - b);
    const skarm = 1000 / tider[Math.floor(antal / 10)]; // de snabbaste bildrutorna
    const langst = tider[antal - 1];
    start = nu;
    tider = [];
    flyt = fps >= FLYT_FPS && fps >= HALLER * skarm ? [...flyt, fps].slice(-FLYT_S_SEG) : [];
    if (prov) return dom(fps, langst, ((antal - 1) * 1000) / (tid - langst));
    return arHojd() && forLangsamt(fps);
  }

  return {
    /** Pixelfaktorn för en yta på bredd × hojd CSS-pixlar. Låg höjs aldrig. */
    faktor(niva, devicePixelRatio, bredd, hojd) {
      const area = bredd * hojd, grund = ytfaktor(niva, devicePixelRatio, bredd, hojd);
      const tak = niva === 0 ? grund : Math.max(grund, skarpast(devicePixelRatio, area));
      const mal = Math.sqrt((prov ? prov.punkter : punkter) / area);
      yta = { area, grund, tak, faktor: mal > tak - LIKA ? tak : Math.max(grund, mal) };
      return yta.faktor;
    },
    /** Ritas fler bildpunkter än grunden just nu? */
    arHojd,
    /** Mät från början: efter en paus, och när en ny storlek har lugnat sig. */
    borjaOm,
    /**
     * Efter varje ritad bild. lugnt = det är ett bra ögonblick att höja.
     * @returns {boolean} faktorn är ändrad: ställ om duken
     */
    bildruta(nu, lugnt = true) {
      if (forra === null) borjaOm(nu);
      if (nu < lugnTill) {
        forra = start = nu;
        return false;
      }
      tider.push(nu - forra);
      forra = nu;
      if (nu - start >= 1000 && sekund(nu)) {
        borjaOm(nu, EFTER_BYTE_MS);
        return true;
      }
      if (prov || last || avbrutna >= HOGST_AVBRUTNA || !lugnt || !yta || yta.faktor >= yta.tak - LIKA || !flyter()) return false;
      hoj(nu);
      return true;
    },
    /** Ytan byter storlek: ett försök som pågår avbryts. @returns {boolean} faktorn är ändrad */
    avbryt() {
      if (!prov) return false;
      if (prov.daliga) las();
      prov = null;
      avbrutna++;
      spara();
      return true;
    },
    /** WebGL tappades. Kan ha varit minnet: dagens upplösning resten av fliken. */
    tappad() {
      if (!prov && !arHojd()) return;
      punkter = 0;
      las();
    },
    /** Spelet stängs. Ett försök som gick bra så långt får göras om nästa gång. */
    stada() {
      if (prov && !prov.daliga) spara();
    },
  };
}
