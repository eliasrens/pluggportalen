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
//   LÅST      efter en sänkning höjs inget av sig självt. Det kan ha varit ett hack, så håller datorn SNABB_FPS i
//             SNABB_MS provas ett steg till efter 5 s, sedan 20 s, 80 s och så vidare. Klaras det är stegen
//             upplåsta (#980). Är det mindre än ett steg kvar får det vara.
//   DIREKT    (#980) stegen tar 14 s. Har datorn ett känt, starkt grafikkort och håller SNABB_FPS i SNABB_MS mäts
//             därför vad spelets egna bilder kostar (kostnad.js), i tre led. Varje led stoppar vid en enda
//             långsam bild, eller när den mellersta av KOLL bilder tar mer än DEL av tiden mellan två bildrutor:
//               1. bilden som den är. Klart för dyr redan där: nej.
//               2. samma bild ritad flera gånger i samma bildruta, så att bildpunkterna blir lika många som i
//                  full skärpa. Duken rörs inte, så inget syns. Ett vilande kort är långsamt i led 1 vare sig
//                  det är starkt eller svagt, och först här skiljer de sig åt.
//               3. full skärpa, också när stegen är låsta. För dyr: tillbaka.
//             Ett nej i led 2 eller 3 gäller i FULL_NEJ_MS: under tiden görs bara led 1.
//             Sedan prövas den som ett steg. Säger mätningen nej gäller stegen ovan, och nästa väntar allt
//             längre. Alla andra kort mäts aldrig: de har bara stegen.
//   KRASCH    försvann fliken eller WebGL mitt i ett försök kan det ha varit minnet: inget höjs mer i fliken.
//             En vanlig omladdning räknas inte dit, vakt.js säger till innan sidan stängs.
//
// Steget minns som antal bildpunkter, inte som faktor: då ritas aldrig mer än datorn har klarat när
// ytan ändrar storlek. Det ligger i sessionStorage. Är den spärrad gäller det bara spelomgången.
// Klockan och bytet av storlek sköter vakt.js. Den vanliga vakten vilar medan bilden är höjd, så
// långsamma sekunder här räknas aldrig på vägen mot Låg och 2D.
// ============================================================================

import { SANK_FPS, SANK_S, ytfaktor } from "./niva.js";
import { lager } from "./val.js";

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
const SNABB_FPS = 54;           // 60 Hz med lite marginal
const SNABB_MS = 600;
const HACK_MS = 50;             // en så lång bildruta börjar om de 600
const DEL = 0.4;
const DEL_NU = 0.27;            // led 1: så mycket får bilden ta som den är
const FLEST = 4;                // led 2: högst så många gånger ritas bilden, sedan räknas resten ut
const MATNING = 8;              // bildrutor i led 1. Den mellersta räknas
const KOLL = 5;                 // i led 2 och 3
const KOLL_HOPPA = 2;           // i led 3, de första: de väntar också på minnet
const FULL_NEJ_MS = 60000;      // full skärpa var för dyr: så länge till nästa led 2, och fyra gånger längre nästa gång
const NEJ_MS = 1500;            // till nästa mätning efter ett nej …
const VANTA_MS = 5000;          // … och till nästa försök efter en sänkning
const VANTA_MER = 4;            // så många gånger längre för varje: 5 s, 20 s, 80 s, 5 min, 21 min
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
    const { punkter, takt, last, krasch, missar } = JSON.parse(lager("sessionStorage").getItem(nyckel));
    if (punkter >= 0 && takt >= 0) return { punkter: Number(punkter), takt: Number(takt), last: last === true, krasch: krasch === true, missar: Number(missar) || 0 };
  } catch {
    /* tomt, trasigt eller spärrat */
  }
  return { punkter: 0, takt: 0, last: false, krasch: false, missar: 0 };
}

/** NaN om någon bild inte gick att mäta. */
function mellersta(tider) {
  return tider.every((ms) => ms > 0) ? [...tider].sort((a, b) => a - b)[tider.length >> 1] : NaN;
}

/**
 * @param {object} o
 * @param {string} o.nyckel  spelets egen nyckel i sessionStorage
 * @param {()=>number} [o.kostar]  ms för bilden som just ritades, alla vill() gånger (kostnad.js). null = okänt kort: bara stegen
 */
export function skapaSkarpa({ nyckel, kostar = null }) {
  let { punkter, takt, last, krasch, missar } = lasMinne(nyckel); // bildpunkter som är klarade (0 = grunden), och takten då
  let prov = null; // höjningen som prövas: { punkter, bra, daliga, omtag, direkt, koll }
  let fran = 0, rutor = 0, snabb = 0; // DIREKT: de senaste 600 ms, och takten i dem (0 = för långsam)
  let nasta = null, nej = 0;          // … när nästa mätning eller försök får göras, och mätningar som sa nej
  let matt = null, ganger = 1;        // … och ms för bilderna i mätningen som pågår, och hur många gånger de ritas
  let har = 0;                        // … och svaret från led 1
  let fullFran = 0, fullNej = 0;      // … och när led 2 får göras, och hur ofta led 2 och 3 har sagt nej
  let yta = null;  // { area, grund, tak, faktor }
  let forra = null, start = 0, lugnTill = 0;
  let tider = [];  // ms mellan bildrutorna i sekunden som pågår
  let flyt = [];   // takten i de senaste sekunderna, så länge de flyter
  let langsamma = 0, avbrutna = 0;

  const ritade = () => yta.area * yta.faktor ** 2;
  const arHojd = () => !!yta && yta.faktor > yta.grund + LIKA;
  function spara(forsok = false) {
    try {
      const minns = { punkter, takt, last: last || forsok };
      if (krasch || forsok) minns.krasch = true; // kraschar fliken nu försöker den inte igen
      if (missar) minns.missar = missar;
      lager("sessionStorage").setItem(nyckel, JSON.stringify(minns));
    } catch {
      /* spärrat eller fullt lager */
    }
  }
  function borjaOm(nu, lugn = LUGN_MS) {
    forra = start = fran = nu;
    rutor = snabb = 0;
    lugnTill = nu + lugn;
    tider = [];
    flyt = [];
    matt = prov?.koll ? [] : null;
    ganger = 1;
    langsamma = 0;
    if (prov) prov.bra = 0;
  }

  /** Nästa mätning väntar, längre för varje gång: en dator på gränsen ska inte pendla. */
  function skjutUpp(nu = forra) {
    nasta = nu + (missar ? VANTA_MS : NEJ_MS) * VANTA_MER ** (missar + nej - 1);
  }

  /** En ny sänkning. Väntan räknas från den: ett nej dessförinnan ska inte göra den längre. */
  function missa() {
    missar++;
    nej = 0;
  }

  /** Tillbaka till det som är klarat, och inga fler steg. */
  function las() {
    prov = null;
    if (!last) missa(); // flera steg ner i rad är samma sänkning
    last = true;
    skjutUpp();
    spara();
  }

  function flyter() {
    const antal = Math.min(...flyt) < SEG_FPS ? FLYT_S_SEG : FLYT_S;
    const s = flyt.slice(-antal), lagst = Math.min(...s);
    if (s.length < antal || lagst < HALLER * Math.min(BRA_FPS, Math.max(...s))) return false;
    return !arHojd() || lagst >= HALLER * Math.min(takt, SENARE_FPS);
  }

  /** koll = { hogst, slut }: ms för en bild i den nya storleken, den mellersta, och när en enda räcker för att avbryta */
  function prova(nu, till, takten, { direkt = false, koll = null } = {}) {
    // Takten får inte sjunka lite för varje steg. Mer än så är det skärmen som har bytt takt.
    takt = arHojd() && takten >= HALLER * takt ? Math.max(takt, takten) : takten;
    prov = { punkter: till, bra: 0, daliga: 0, omtag: false, direkt, koll };
    spara(true);
    borjaOm(nu, EFTER_BYTE_MS);
  }

  function hoj(nu) {
    const nya = ritade() * STEG, topp = yta.tak ** 2 * yta.area;
    prova(nu, nya * SISTA_BIT >= topp ? topp : nya, flyt.slice(-FLYT_S).sort((a, b) => a - b)[1]);
  }

  /** Håller datorn takten just nu? Mäts för sig: sekunderna ovan börjar först efter LUGN_MS. */
  function rakna(nu) {
    if (nu - forra > HACK_MS) {
      fran = nu;
      rutor = snabb = 0;
      return;
    }
    rutor++;
    if (nu - fran < SNABB_MS) return;
    snabb = (rutor * 1000) / (nu - fran);
    if (snabb < SNABB_FPS) snabb = 0;
    fran = nu;
    rutor = 0;
  }

  /** Led 2 eller 3 sa nej: de tyngre proven görs inte om på länge. Led 1 och stegen fortsätter. */
  function fullNekad(nu) {
    fullFran = nu + FULL_NEJ_MS * VANTA_MER ** fullNej++;
  }

  /** Led 2 och 3. @returns {boolean|null} gick det bra? null = vet inte än */
  function ryms(tider, { hogst, slut }) {
    if (tider.at(-1) > slut) return false;
    return tider.length < KOLL ? null : mellersta(tider) <= hogst;
  }

  /** Led 3, de första bilderna efter ett hopp. @returns {boolean} för dyrt: tillbaka */
  function kolla(nu, ms) {
    matt.push(ms);
    const bra = ryms(matt.slice(KOLL_HOPPA), prov.koll);
    if (bra === null) return false;
    matt = null;
    if (bra) {
      prov.koll = null;
      return false;
    }
    prov = null;
    fullNekad(nu);
    spara();
    borjaOm(nu, EFTER_BYTE_MS);
    return true;
  }

  /** Direkt till full skärpa, eller ett steg till när stegen är låsta. @returns {boolean} faktorn är ändrad */
  function direkt(nu, lugnt) {
    if (krasch) return false;
    if (prov) return !!prov.koll && kolla(nu, kostar());
    if (!snabb || !lugnt || nu < nasta || !yta || yta.faktor >= yta.tak - LIKA) {
      matt = null;
      return false;
    }
    const steg = yta.faktor * Math.sqrt(STEG), lossa = last && steg < yta.tak;
    if (!kostar) {
      if (lossa) prova(nu, steg ** 2 * yta.area, snabb, { direkt: true });
      return lossa;
    }
    if (!matt) {
      matt = []; // från och med nästa bildruta
      ganger = 1;
      return false;
    }
    matt.push(kostar());
    const kvar = (yta.tak / yta.faktor) ** 2; // så många gånger fler bildpunkter
    const bildruta = 1000 / Math.min(snabb, BRA_FPS), krav = { hogst: DEL * bildruta, slut: bildruta };
    let hoppa = false;
    if (ganger === 1) {
      if (matt.length < MATNING) return false;
      har = mellersta(matt); // NaN klarar inget
      if (nu >= fullFran && har <= DEL_NU * bildruta) {
        matt = [];
        ganger = Math.min(FLEST, Math.max(2, Math.round(kvar)));
        return false;
      }
    } else {
      hoppa = ryms(matt.map((ms) => (ms * kvar) / ganger), krav);
      if (hoppa === null) return false;
      if (!hoppa) fullNekad(nu);
    }
    matt = null;
    if (hoppa) prova(nu, yta.tak ** 2 * yta.area, snabb, { direkt: true, koll: krav });
    else if (lossa) prova(nu, steg ** 2 * yta.area, snabb, { direkt: true });
    else {
      nej++;
      skjutUpp(nu);
      return false;
    }
    return true;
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
      if (prov.direkt) {
        prov = null;
        missa();
        skjutUpp();
        spara();
      } else las();
      return true;
    }
    if (++prov.bra < 2) return false;
    punkter = Math.max(punkter, Math.min(prov.punkter, ritade())); // ytan kan ha krympt under tiden
    if (prov.direkt) last = false; // det var ett hack, inte datorn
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
    // Över BRA_FPS får takten vandra: en skärm med variabel takt är aldrig jämn (#980).
    flyt = fps >= FLYT_FPS && fps >= HALLER * Math.min(skarm, BRA_FPS) ? [...flyt, fps].slice(-FLYT_S_SEG) : [];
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
    /** Hur många gånger ska nästa bild ritas för mätningen? 0 = den mäts inte. */
    vill: () => (matt ? ganger : 0),
    /** Ritas fler bildpunkter än grunden just nu? */
    arHojd,
    /** Mät från början: efter en paus, och när en ny storlek har lugnat sig. */
    borjaOm,
    /**
     * Efter varje ritad bild. lugnt = det är ett bra ögonblick att höja.
     * @returns {boolean} faktorn är ändrad: ställ om duken
     */
    bildruta(nu, lugnt = true) {
      if (forra === null) {
        borjaOm(nu);
        // En ny omgång i samma flik får mäta direkt efter en enda sänkning: den kan ha varit ett hack.
        if (missar > 1) skjutUpp();
      } else rakna(nu);
      if (direkt(nu, lugnt)) {
        forra = nu;
        return true;
      }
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
      if (prov || last || krasch || avbrutna >= HOGST_AVBRUTNA || !lugnt || !yta || yta.faktor >= yta.tak - LIKA || !flyter()) return false;
      hoj(nu);
      return true;
    },
    /** Ytan byter storlek: ett försök som pågår avbryts. @returns {boolean} faktorn är ändrad */
    avbryt() {
      if (!prov) return false;
      if (prov.direkt) prov = matt = null;
      else {
        if (prov.daliga) las();
        prov = null;
        avbrutna++;
      }
      spara();
      return true;
    },
    /** WebGL tappades. Kan ha varit minnet: dagens upplösning resten av fliken. */
    tappad() {
      if (!prov && !arHojd()) return;
      punkter = 0;
      krasch = true;
      las();
    },
    /** Spelet eller sidan stängs. Ett försök som gick bra så långt får göras om nästa gång. */
    stada() {
      if (!prov) return;
      if (prov.daliga && !prov.direkt) last = true;
      spara();
    },
    /** För förhandsvisningen: är stegen låsta? */
    get last() { return last || krasch; },
  };
}
