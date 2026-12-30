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
//   LÅST      efter en enda sänkning höjs inget mer stegvis i den fliken.
//   DIREKT    (#980) stegen tar 14 s, och ett hack på vägen låser dem. Håller datorn SNABB_FPS i SNABB_MS mäts
//             därför vad en bild kostar (kostnad.js). Tar den i full skärpa högst DEL av tiden mellan två
//             bildrutor går det direkt dit, också när stegen är låsta, och prövas som ett steg. Annars, eller
//             om provet inte går bra, gäller stegen ovan, och nästa mätning väntar allt längre. Räcker det bara
//             till ett steg till låses stegen upp igen på samma sätt. En dator som är långsam på grunden mäts
//             aldrig: den går exakt samma väg som utan DIREKT.
//   FINARE    (#980) har skärmen en bildpunkt per CSS-bildpunkt är tunna streck och sneda kanter lite hackiga också
//             i full skärpa. Efter DIREKT mäts därför en gång till, och räcker marginalen ritas upp till dubbelt så
//             tätt som skärmen. Webbläsaren förminskar, och kanterna blir jämna. Bara mätningen leder hit, aldrig
//             stegen. Går det inte bra är det tillbaka till full skärpa, aldrig till grunden.
//   KRASCH    försvann fliken eller WebGL mitt i ett försök kan det ha varit minnet: inget höjs mer i fliken.
//             En vanlig omladdning räknas inte dit, vakt.js säger till innan sidan stängs.
//
// Steget minns som antal bildpunkter, inte som faktor: då ritas aldrig mer än datorn har klarat när
// ytan ändrar storlek. Det ligger i sessionStorage. Är den spärrad gäller det bara spelomgången.
// Klockan och bytet av storlek sköter vakt.js. Den vanliga vakten vilar medan bilden är höjd, så
// långsamma sekunder här räknas aldrig på vägen mot Låg och 2D.
// ============================================================================

import { SANK_FPS, SANK_S, ytfaktor } from "./niva.js";
import { lasMinne, skrivMinne } from "./skarpa-minne.js";
import { FIN_MINST, finast, skarpast } from "./skarpa-tak.js";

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
const DEL_STEG = 0.6;           // ett enda steg, för att låsa upp: lägre krav, för det är litet och prövas som alla andra
const VAXER = 0.45;             // dubbelt så många bildpunkter kostar minst så här stor del av dubbelt så mycket
const VAXER_FIN = 0.7;          // FINARE är ingen nödvändighet: är det tveksamt ritas den stora bilden aldrig
const NEJ_MS = 1500;            // till nästa mätning efter ett nej …
const VANTA_MS = 5000;          // … och efter en sänkning
const VANTA_MER = 4;            // så många gånger längre för varje: 5 s, 20 s, 80 s, 5 min, 21 min
const LUGN_MS = 1000;           // efter start och paus
const EFTER_BYTE_MS = 300;      // de första bildrutorna i en ny storlek säger inget
const LIKA = 1e-6;

/**
 * @param {object} o
 * @param {string} o.nyckel  spelets egen nyckel i sessionStorage
 * @param {(faktor:number)=>number} [o.kostar]  ms per bild med den faktorn (kostnad.js). Utan den finns bara stegen
 */
export function skapaSkarpa({ nyckel, kostar = null }) {
  const minne = lasMinne(nyckel);
  let { punkter, takt, last, krasch, fina } = minne; // bildpunkter som är klarade (0 = grunden), och takten då. fina = FINARE
  let prov = null; // höjningen som prövas: { punkter, bra, daliga, omtag, direkt, fin }
  let fran = 0, rutor = 0, snabb = 0; // DIREKT: de senaste 600 ms, och takten i dem (0 = för långsam)
  // … och för DIREKT och FINARE var för sig: sänkningar, mätningar som sa nej och när nästa mätning får göras
  const full = { missar: minne.missar, nej: 0, nasta: 0 }, finare = { missar: minne.finaMissar, nej: 0, nasta: 0 };
  let yta = null;  // { area, grund, tak, topp, faktor }
  let forra = null, start = 0, lugnTill = 0;
  let tider = [];  // ms mellan bildrutorna i sekunden som pågår
  let flyt = [];   // takten i de senaste sekunderna, så länge de flyter
  let langsamma = 0, avbrutna = 0;

  const ritade = () => yta.area * yta.faktor ** 2;
  const arHojd = () => !!yta && yta.faktor > yta.grund + LIKA;
  const arFin = () => yta.faktor > yta.tak + LIKA;
  function spara(forsok = false) {
    skrivMinne(nyckel, {
      punkter, takt, last: last || forsok, krasch: krasch || forsok, // kraschar fliken nu försöker den inte igen
      missar: full.missar, fina, finaMissar: finare.missar,
    });
  }
  function borjaOm(nu, lugn = LUGN_MS) {
    forra = start = fran = nu;
    rutor = snabb = 0;
    lugnTill = nu + lugn;
    tider = [];
    flyt = [];
    langsamma = 0;
    if (prov) prov.bra = 0;
  }

  /** Nästa mätning väntar, längre för varje gång: en dator på gränsen ska inte pendla. */
  function skjutUpp(vag) {
    vag.nasta = forra + (vag.missar ? VANTA_MS : NEJ_MS) * VANTA_MER ** (vag.missar + vag.nej - 1);
  }

  /** En ny sänkning. Väntan räknas från den: ett nej dessförinnan ska inte göra den längre. */
  function missa(vag) {
    vag.missar++;
    vag.nej = 0;
    skjutUpp(vag);
  }

  /** Tillbaka till det som är klarat, och inga fler steg. */
  function las() {
    prov = null;
    if (last) skjutUpp(full);
    else missa(full); // flera steg ner i rad är samma sänkning
    last = true;
    spara();
  }

  function flyter() {
    const antal = Math.min(...flyt) < SEG_FPS ? FLYT_S_SEG : FLYT_S;
    const s = flyt.slice(-antal), lagst = Math.min(...s);
    if (s.length < antal || lagst < HALLER * Math.min(BRA_FPS, Math.max(...s))) return false;
    return !arHojd() || lagst >= HALLER * Math.min(takt, SENARE_FPS);
  }

  /** FINARE höll inte: full skärpa igen. */
  function slutaFint() {
    fina = 0;
    missa(finare);
  }

  function prova(nu, till, matt, direkt = false, fin = false) {
    // Takten får inte sjunka lite för varje steg. Mer än så är det skärmen som har bytt takt.
    takt = arHojd() && matt >= HALLER * takt ? Math.max(takt, matt) : matt;
    prov = { punkter: till, bra: 0, daliga: 0, omtag: false, direkt, fin };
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

  /** Klarar datorn full skärpa, eller mer, med god marginal? @returns {boolean} duken är omställd, av mätningen eller av höjningen */
  function direkt(nu, lugnt) {
    if (!kostar || krasch || prov || !snabb || !lugnt || !yta) return false;
    const fin = yta.faktor >= yta.tak - LIKA, vag = fin ? finare : full, mal = fin ? yta.topp : yta.tak;
    if (nu < vag.nasta || yta.faktor >= mal - LIKA) return false;
    const ryms = (DEL * 1000) / Math.min(snabb, BRA_FPS), har = kostar(yta.faktor);
    // Dagens storlek säger ungefär vad den stora kostar: är den säkert för dyr behöver den aldrig ritas.
    const klarar = (f, hogst) => har * Math.max(1, (fin ? VAXER_FIN : VAXER) * (f / yta.faktor) ** 2) <= hogst && kostar(f) <= hogst;
    const steg = yta.faktor * Math.sqrt(STEG);
    const till = klarar(mal, ryms) ? mal : !fin && last && steg < mal && klarar(steg, (ryms * DEL_STEG) / DEL) ? steg : 0;
    if (till) prova(nu, till ** 2 * yta.area, snabb, true, fin);
    else {
      vag.nej++;
      skjutUpp(vag);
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
        if (prov.fin) slutaFint();
        else missa(full);
        prov = null;
        spara();
      } else las();
      return true;
    }
    if (++prov.bra < 2) return false;
    const klarat = Math.min(prov.punkter, ritade()); // ytan kan ha krympt under tiden
    if (prov.fin) fina = Math.max(fina, klarat);
    else {
      punkter = Math.max(punkter, klarat);
      if (prov.direkt) last = false; // det var ett hack, inte datorn
    }
    prov = null;
    spara();
    return false;
  }

  /** @returns {boolean} har ett klarat steg blivit för långsamt? */
  function forLangsamt(fps) {
    const fin = arFin(); // mer än full skärpa får inte kosta någon fart alls
    langsamma = fps < Math.max(SANK_FPS, (fin ? HALLER : SENARE) * Math.min(takt, SENARE_FPS)) ? langsamma + 1 : 0;
    if (langsamma < SANK_S) return false;
    if (fin) {
      slutaFint();
      spara();
      return true;
    }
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
      const topp = niva === 0 ? grund : Math.max(tak, finast(devicePixelRatio, area));
      const mal = Math.sqrt((prov && !prov.fin ? prov.punkter : punkter) / area);
      const fin = Math.min(topp, Math.sqrt((prov?.fin ? prov.punkter : fina) / area));
      let faktor = Math.max(grund, mal);
      if (mal > tak - LIKA) faktor = fin >= FIN_MINST * tak ? fin : tak;
      yta = { area, grund, tak, topp, faktor };
      return faktor;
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
      if (forra === null) {
        borjaOm(nu);
        // En ny omgång i samma flik får mäta direkt efter en enda sänkning: den kan ha varit ett hack.
        for (const vag of [full, finare]) if (vag.missar > 1) skjutUpp(vag);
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
      if (prov.direkt) prov = null;
      else {
        if (prov.daliga) las();
        prov = null;
        avbrutna++;
      }
      spara();
      return true;
    },
    /** WebGL tappades. Kan ha varit minnet: dagens upplösning resten av fliken. I FINARE räcker det att sluta med det. */
    tappad() {
      if (!prov && !arHojd()) return;
      if (!arFin()) punkter = 0;
      fina = 0;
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
