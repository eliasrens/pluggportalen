// ============================================================================
// Rummet i 3D (#1012): eleven går i rummet med sin egen figur.
//
//   const inne = skapaInne({ scen, utseende, lugnt, yta, rum, plats, vid })
//     utseende  laddaUtseende(…) i rum-figur.js: elevens figur i 3D, eller bilderna på den
//     plats   inne.plats från förra gången, eller null: då börjar eleven innanför dörren
//     vid     { tips(text | null), sag(text), gaTill(rum), ut(), arTand(nyckel), tand(nyckel, pa), spar, visa(), slappt(), losa() }
//             losa() → det på golvet som inte är möbler eller djur (maten), som `sak` i rum-anvand.js
//   inne.styr                       rum-ga-styr.js. Samma hela tiden, också när rummet byts
//   inne.satRum(rum, { fran })      ett annat rum: in genom dörren mot rummet `fran`. Samma rum: möblerna är ändrade
//   inne.anvand(), inne.hoppa()     som E och mellanslag
//   inne.byt(utseende)              eleven bytte kläder. Figuren står, sitter eller sover vidare
//   inne.plats                      { rum, x, z, riktning }
//   inne.stada()
//   harPlats(rum)                   finns det någonstans att stå?
//
// Sidan äger rummet: den här filen flyttar figuren, kameran och det som skymmer, och säger till när eleven går genom
// en dörr eller använder något. Riktningar i radianer, 0 = höger (x), växer medurs sett uppifrån, som i 3D-Gruvan.
// ============================================================================

import { skapaFoljKamera } from "../adventure/tre/kamera.js";
import { skapaStyrning } from "../adventure/tre/styrning.js";
import { HOJD } from "../tre/figur.js";
import { narmastAnvandbar } from "./rum-anvand.js";
import { dorrGolv, rumDorrar } from "./rum-dorrar.js";
import { byggRumsfigur } from "./rum-figur.js";
import { skapaGaStyr } from "./rum-ga-styr.js";
import { skapaGolv } from "./rum-golv.js";
import { foljDjuren, lasSaker } from "./rum-nara.js";
import { skapaSkymt } from "./rum-skymt.js";
import { skapaTacke } from "./rum-tacke.js";
import { GANG } from "./rum-tal.js";
import { skapaUndan } from "./rum-undan.js";
import { mattHojd, sittplats, sovplats } from "./rum-vila.js";

const KAMERA = { bakom: 2.9, upp: 1.95, blick: 0.85, fram: 1.2, svang: 7 }; // skissens tal
const SYNFALT = 55, SMALAST = 38, STORST = 74; // grader: på höjden, minst på bredden, och mest på höjden
const SYNS_FRAN = 0.3; // vilar figuren börjar den så här långt under sitsen, för det som skymmer
// Den som sover ses snett uppifrån och lite från sidan, så att ansiktet, täcket och z:na syns: så långt runt, bort och upp
// från figuren är kameran, och så fort glider den dit.
const SANG = { runt: 0.6, bort: 1.75, upp: 1.95, blick: 0.2, mot: 0.15, takt: 5 }; // blicken: så högt, och så långt mot huvudet
const SOVER = { lagger: 0.7, takt: 1 / 12 }; // när figuren har lagt sig räcker tolv bilder i sekunden till andetagen
const INNANFOR = 0.7; // så långt in från dörren börjar eleven
const STILLA = { nagot: false, gar: false, fart: 0 };
const DORR = { fram: 0.35, bredd: 0.45, na: 0.9 };
const TEXT = {
  trangt: "Det är trångt här. Tryck på Möblera och flytta en möbel om du inte kommer fram.",
  res: "res dig",
  vakna: "vakna",
};

export const harPlats = (rum) => !!skapaGolv(rum).narmast({ x: 0, z: 0 });

export function skapaInne({ scen, utseende, lugnt, yta, rum: forstaRum, plats = null, vid }) {
  const { T, kamera } = scen.tre;
  let figur, tacke = null;
  const skymt = skapaSkymt(), undan = skapaUndan({ lugnt }), blick = new T.Vector3();

  let rum = null, golv, saker, lador, dorrar;
  let p, styrning, foljare; // p = där figuren står på golvet, också när den sitter eller sover
  let vilar = null, slappt = false; // platsen den sitter eller sover på (rum-vila.js), och har eleven släppt pilen sedan dess?
  let vilat = 0, vantar = 0; // sekunder i sängen, och sekunder sedan andetaget ritades
  let ovan = 0, over = null; // hur långt kameran har kommit till sin plats över sängen (0–1), och den platsen
  let nara = null, tips, armerad = null, forra = "", kvall = null;

  function klaPa(nytt) {
    figur?.slapp();
    figur = byggRumsfigur(T, nytt, { lugnt });
    kvall = null;
    scen.varld.add(figur.grupp);
    if (vilar) (vilar.sort === "sova" ? lagg : satt)(saker.find((s) => s.nyckel === vilar.nyckel)); // den nya figuren har egna mått
    scen.andrat({ skugga: false });
  }

  /** Figuren reser sig, på golvet där den stod. */
  function res() {
    vilar = null;
    tacke?.slapp();
    tacke = null;
  }
  function vila(plats) {
    res();
    vilar = plats;
    slappt = false;
    vilat = vantar = 0;
  }
  const satt = (sak) => vila(sittplats(sak, p, figur.utanpa()));
  function lagg(sak) {
    const matt = figur.matt();
    vila(sovplats(sak, matt));
    tacke = skapaTacke(T, { material: scen.tre.saker.objekt(sak.nyckel).kropp.material, vila: vilar, matt, lugnt });
    scen.varld.add(tacke.grupp);
  }

  function las(nytt) {
    rum = nytt;
    golv = skapaGolv(rum);
    dorrar = rumDorrar(rum).map((d) => ({ ...d, golv: dorrGolv(rum.matt, d.plats) }));
    ({ saker, lador } = lasSaker(rum, dorrar));
  }

  /** Figuren ställs på plats, och kameran rakt bakom. Tangenterna rörs inte. */
  function stallIn(dit) {
    p = golv.narmast(dit) ?? { x: 0, z: 0 };
    foljare = skapaFoljKamera({ ...KAMERA, lugnt });
    const f = foljare;
    styrning = skapaStyrning({ yaw: () => f.yaw, riktning: dit.riktning });
    f.folj(p, dit.riktning, 0);
    res();
    [ovan, over] = [0, null];
    figur.flytta();
    undan.flytta();
    armerad = { ...p };
    scen.lysVid(p);
    if (golv.trangt(p, dorrar.filter((d) => d.till !== null).map((d) => d.golv))) vid.sag(TEXT.trangt);
  }
  function innanfor(dorr) {
    const { x, z, in: inat, riktning } = dorr.golv;
    return { x: x + inat.x * INNANFOR, z: z + inat.z * INNANFOR, riktning };
  }

  const v = {
    get rum() { return rum; },
    get p() { return p; },
    get spar() { return vid.spar; },
    arTand: vid.arTand, tand: vid.tand, sag: vid.sag, gaTill: vid.gaTill, visa: vid.visa,
    sitt: satt,
    sov: lagg,
  };

  function anvand() {
    if (vilar) res();
    else if (nara) nara.gor();
    else return false;
    scen.vakna(300);
    return true;
  }
  function hoppa() {
    if (vilar) res();
    else figur.hoppa();
    scen.vakna(300);
  }

  /** Går figuren framåt in i en dörr? Baklänges räknas inte, då skulle den gå fram och tillbaka mellan rummen. */
  function genomDorr(hall) {
    if (armerad && Math.hypot(p.x - armerad.x, p.z - armerad.z) > DORR.na) armerad = null;
    if (armerad || hall.backar) return null;
    return dorrar.find(({ till, golv: { x, z, in: inat } }) => till !== null
      && (p.x - x) * inat.x + (p.z - z) * inat.z < DORR.fram
      && Math.abs((p.x - x) * inat.z + (p.z - z) * inat.x) < DORR.bredd
      && hall.x * inat.x + hall.y * inat.z < -0.5);
  }

  /** I sängen väcker varje pil. I soffan ser sig eleven omkring med höger och vänster. */
  const vacker = (dir, pekar) => !!dir.y || pekar || (vilar.sort === "sova" && !!dir.x);

  function ga(dt) {
    const dir = styr.dir(), pekar = styr.pekar(), nagot = !!(dir.x || dir.y);
    if (!nagot) armerad = null; // släppte eleven tangenten menar hen det nästa gång
    if (vilar) {
      if (vacker(dir, pekar)) {
        if (slappt) res();
      } else slappt = true;
      if (vilar && (pekar || vilar.sort === "sova")) return STILLA;
    }
    const hall = styrning.styr(dir, dt, { pekar }), gar = !vilar && !!(hall.x || hall.y), fart = GANG.fart * (hall.fart ?? 1);
    if (gar) {
      const langd = fart * dt, fran = p;
      p = golv.ga(p, hall.x * langd, hall.y * langd);
      if (p.x !== fran.x || p.z !== fran.z) scen.lysVid(p);
      const dorr = genomDorr(hall);
      if (dorr) {
        armerad = { ...p };
        vid.gaTill(dorr.till);
      }
    }
    return { nagot, gar, fart: hall.backar ? -fart : fart };
  }

  function visaTips() {
    nara = vilar ? null : narmastAnvandbar(vid.losa ? [...saker, ...vid.losa()] : saker, v, styrning.riktning);
    const nytt = vilar ? (vilar.sort === "sova" ? TEXT.vakna : TEXT.res) : nara?.text ?? null;
    if (nytt !== tips) vid.tips((tips = nytt));
  }

  function satKvall() {
    if (kvall === scen.tre.kvall) return;
    kvall = scen.tre.kvall;
    figur.satKvall(kvall);
  }

  /** Figuren och täcket ett steg. Den som sover ritas sällan: då vilar datorn nästan som när figuren står still. */
  function stegaFigur(kam, dt, { gar, fart }) {
    const sover = vilar?.sort === "sova";
    if (sover && (vilat += dt) > SOVER.lagger) {
      vantar += dt;
      if (lugnt || vantar < SOVER.takt - 0.001) return false;
      [dt, vantar] = [vantar, 0];
    }
    const plats = undan.stega({ p, rot: Math.PI / 2 - styrning.riktning, sak: vilar ? null : figur.sak, lador, golv, dt });
    const ror = figur.stega({ p: plats, golv: mattHojd(saker, p), riktning: styrning.riktning, kam: kam.position, dt, gar, fart, vila: vilar });
    tacke?.stega(dt, kam);
    return ror || plats.ror || sover;
  }

  /** Kamerans plats när figuren sover: vid fötterna (dit pekar riktningen), på den sida av sängen där rummet är störst. */
  function overSangen({ x, z, hojd, riktning }) {
    const plats = (sida) => {
      const v = riktning + sida * SANG.runt;
      return new T.Vector3(x + Math.cos(v) * SANG.bort, hojd + SANG.upp, z + Math.sin(v) * SANG.bort);
    };
    const [a, b] = [plats(1), plats(-1)];
    return { oga: Math.hypot(a.x, a.z) <= Math.hypot(b.x, b.z) ? a : b, blick: new T.Vector3(x - Math.cos(riktning) * SANG.mot, hojd + SANG.blick, z - Math.sin(riktning) * SANG.mot) };
  }

  function stega(kam, dt) {
    const gang = ga(dt), har = vilar ?? p;
    satKvall();
    const k = foljare.folj(har, styrning.riktning, dt, styr.pekar());
    const sover = vilar?.sort === "sova";
    ovan += ((sover ? 1 : 0) - ovan) * (lugnt ? 1 : 1 - Math.exp(-SANG.takt * dt));
    if (sover) over = overSangen(vilar);
    // En smal skärm behöver ett högre synfält, annars syns bara figuren.
    kam.fov = Math.min(STORST, Math.max(SYNFALT, (2 * 180 / Math.PI) * Math.atan(Math.tan((SMALAST * Math.PI) / 360) / kam.aspect)));
    kam.updateProjectionMatrix();
    kam.position.set(k.x, k.y, k.z);
    blick.set(k.mal.x, k.mal.y, k.mal.z);
    if (over) {
      kam.position.lerp(over.oga, ovan);
      blick.lerp(over.blick, ovan);
    }
    kam.lookAt(blick);
    const ror = stegaFigur(kam, dt, gang);
    foljDjuren(saker, lador, scen.tre.saker.objekt);
    skymt.uppdatera(lador, kam.position, { x: har.x, y: vilar ? vilar.hojd - SYNS_FRAN : 0, z: har.z });
    visaTips();
    const nu = [k.x, k.z, k.mal.x, k.mal.z, ovan, p.x, p.z].map((t) => t.toFixed(4)).join();
    const flyttat = gang.nagot || ror || nu !== forra;
    forra = nu;
    return flyttat;
  }

  /** Göms saken, göms också det som står på den. Det figuren sitter eller sover i syns alltid. */
  function dold(nyckel) {
    const under = rum.saker[nyckel]?.pa ?? nyckel;
    return under !== vilar?.nyckel && skymt.dold(under);
  }

  const styr = skapaGaStyr({
    yta,
    sikte() {
      const r = yta.getBoundingClientRect(), m = new T.Vector3(p.x, HOJD / 2, p.z).project(kamera);
      return { x: r.left + ((m.x + 1) / 2) * r.width, y: r.top + ((1 - m.y) / 2) * r.height };
    },
    vid: { anvand, hoppa, ut: vid.ut, slappt: vid.slappt },
  });
  las(forstaRum);
  klaPa(utseende);
  stallIn(plats?.rum === rum.index ? plats : innanfor(dorrar[0]));
  scen.satKamera(stega, dold);
  scen.vakna(500);

  return {
    styr, anvand, hoppa,
    byt: klaPa,
    get figur() { return figur; },
    get plats() { return { rum: rum.index, ...p, riktning: styrning.riktning }; },
    /** Nyckeln på det figuren sitter eller sover i, och vilket: "sitta" | "sova" | null. */
    get sitter() { return vilar?.nyckel ?? null; },
    get vila() { return vilar?.sort ?? null; },
    satRum(nytt, { fran = null } = {}) {
      if (nytt === rum) return;
      const annat = nytt.index !== rum.index, fore = vilar && JSON.stringify(rum.saker[vilar.nyckel]);
      las(nytt);
      if (annat) stallIn(innanfor(dorrar.find((d) => d.till === fran) ?? dorrar[0]));
      else {
        p = golv.narmast(p) ?? p;
        if (vilar && JSON.stringify(rum.saker[vilar.nyckel]) !== fore) res(); // borta, eller flyttad
      }
    },
    stada() {
      styr.stada();
      scen.satKamera(null);
      scen.lysVid(null);
      res();
      figur.slapp();
      vid.tips(null);
    },
  };
}
