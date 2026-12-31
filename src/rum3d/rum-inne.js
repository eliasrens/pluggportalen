// ============================================================================
// Rummet i 3D (#1012): eleven går i rummet med sin egen figur.
//
//   const inne = skapaInne({ scen, bilder, lugnt, yta, rum, plats, vid })
//     bilder  laddaFigurBilder(…) i tre/figur-bild.js
//     plats   inne.plats från förra gången, eller null: då börjar eleven innanför dörren
//     vid     { tips(text | null), sag(text), gaTill(rum), ut(), arTand(nyckel), tand(nyckel, pa), spar, visa(), slappt(), losa() }
//             losa() → det på golvet som inte är möbler eller djur (maten), som `sak` i rum-anvand.js
//   inne.styr                       rum-ga-styr.js. Samma hela tiden, också när rummet byts
//   inne.satRum(rum, { fran })      ett annat rum: in genom dörren mot rummet `fran`. Samma rum: möblerna är ändrade
//   inne.anvand(), inne.hoppa()     som E och mellanslag
//   inne.byt(bilder)                eleven bytte kläder
//   inne.plats                      { rum, x, z, riktning }
//   inne.stada()
//   harPlats(rum)                   finns det någonstans att stå?
//
// Sidan äger rummet: den här filen flyttar figuren, kameran och det som skymmer, och säger till när eleven går genom
// en dörr eller använder något. Riktningar i radianer, 0 = höger (x), växer medurs sett uppifrån, som i 3D-Gruvan.
// ============================================================================

import { skapaFoljKamera } from "../adventure/tre/kamera.js";
import { skapaStyrning } from "../adventure/tre/styrning.js";
import { itemIdFromKey } from "../shop-items.js";
import { HOJD, HOPP_TID, byggFigur } from "../tre/figur.js";
import { slappAllt } from "../tre/geometri.js";
import { narmastAnvandbar } from "./rum-anvand.js";
import { dorrGolv, rumDorrar } from "./rum-dorrar.js";
import { skapaGaStyr } from "./rum-ga-styr.js";
import { skapaGolv } from "./rum-golv.js";
import { arDjur, djurNyckel, receptAv } from "./rum-ledigt.js";
import { platsIRum } from "./rum-plats.js";
import { skapaSkymt } from "./rum-skymt.js";
import { GANG } from "./rum-tal.js";

const KAMERA = { bakom: 2.9, upp: 1.95, blick: 0.85, fram: 1.2, svang: 7 }; // skissens tal
const SYNFALT = 55, SMALAST = 38, STORST = 74; // grader: på höjden, minst på bredden, och mest på höjden
const LUTNING = 0.05; // kameran sitter lågt, så bilden behöver knappt luta
const NER = -0.08; // figur.js ställer figuren en bit över marken, för Gruvans räls
const SKUGGA = 0.65;
const SJUNK = 0.3; // sittande: benen är nere i sitsen
const INNANFOR = 0.7; // så långt in från dörren börjar eleven
const DORR = { fram: 0.35, bredd: 0.45, na: 0.9 };
const HOPP = { hojd: 0.55 };
const BILD_KVALL = 0xa9a4d2; // som de platta bilderna i rum-ljus.js
const TEXT = {
  trangt: "Det är trångt här. Tryck på Möblera och flytta en möbel om du inte kommer fram.",
  res: "res dig",
};

export const harPlats = (rum) => !!skapaGolv(rum).narmast({ x: 0, z: 0 });

/** Allt i rummet som går att stå vid, och lådorna runt det som kan skymma. */
function lasSaker(rum) {
  const saker = [], lador = [];
  const lagg = (nyckel, id, plats, pa) => {
    const recept = receptAv(nyckel), [b, d] = plats.r % 2 ? [...recept.yta].reverse() : recept.yta;
    const ruta = [plats.x - b / 2, plats.z - d / 2, plats.x + b / 2, plats.z + d / 2];
    saker.push({ nyckel, id, recept, plats, ruta, pa });
    if (!pa && recept.sort !== "matta") lador.push({ nyckel, x0: ruta[0], z0: ruta[1], x1: ruta[2], z1: ruta[3], y1: recept.hojd });
  };
  for (const [nyckel, p] of Object.entries(rum.saker)) {
    if (!("vagg" in p)) lagg(nyckel, itemIdFromKey(nyckel), platsIRum(rum.saker, nyckel), p.pa);
    else {
      const { x, z, in: inat } = dorrGolv(rum.matt, p), halv = receptAv(nyckel).yta[0] / 2;
      const [hx, hz] = [Math.abs(inat.z) * halv, Math.abs(inat.x) * halv];
      saker.push({ nyckel, id: itemIdFromKey(nyckel), recept: receptAv(nyckel), plats: { x, z, r: 0 }, ruta: [x - hx, z - hz, x + hx, z + hz] });
    }
  }
  for (const [id, p] of Object.entries(rum.djur)) lagg(djurNyckel(id), djurNyckel(id), { ...p, r: 0 });
  return { saker, lador };
}

export function skapaInne({ scen, bilder, lugnt, yta, rum: forstaRum, plats = null, vid }) {
  const { T, kamera } = scen.tre;
  let figur, skyltar;
  const skymt = skapaSkymt();

  let rum = null, golv, saker, lador, dorrar;
  let p, styrning, foljare; // p = där figuren står, också när den sitter
  let sitter = null; // { nyckel, x, y, z, riktning, slappt }
  let nara = null, tips, armerad = null, luft = 0, forra = "", kvall = null;

  function klaPa(nya) {
    if (figur) slappAllt(figur.grupp);
    figur = byggFigur(T, { bilder: nya, lugnt, lutning: LUTNING });
    skyltar = [figur.sidor, figur.handsak].filter(Boolean).flatMap(Object.values);
    kvall = null;
    scen.varld.add(figur.grupp);
    scen.andrat({ skugga: false });
  }

  function las(nytt) {
    rum = nytt;
    golv = skapaGolv(rum);
    ({ saker, lador } = lasSaker(rum));
    dorrar = rumDorrar(rum).map((d) => ({ ...d, golv: dorrGolv(rum.matt, d.plats) }));
    for (const { nyckel, till, golv: { x, z, in: inat } } of dorrar) {
      const ruta = [x - Math.abs(inat.z) / 2, z - Math.abs(inat.x) / 2, x + Math.abs(inat.z) / 2, z + Math.abs(inat.x) / 2];
      saker.push({ nyckel, id: "dorr", recept: receptAv("dorr"), plats: { x, z, r: 0 }, ruta, till });
    }
  }

  /** Figuren ställs på plats, och kameran rakt bakom. Tangenterna rörs inte. */
  function stallIn(dit) {
    p = golv.narmast(dit) ?? { x: 0, z: 0 };
    foljare = skapaFoljKamera({ ...KAMERA, lugnt });
    const f = foljare;
    styrning = skapaStyrning({ yaw: () => f.yaw, riktning: dit.riktning });
    f.folj(p, dit.riktning, 0);
    sitter = null;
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
    sitt({ nyckel, plats: { x, z, r }, recept: { sitt: [hojd, fram], yta: [bredd] } }) {
      // I en bred soffa sitter figuren på den sida den kom ifrån.
      const [s, c] = [Math.sin((r * Math.PI) / 2), Math.cos((r * Math.PI) / 2)], halv = Math.max(0, bredd / 2 - 0.75);
      const sida = Math.max(-halv, Math.min(halv, (p.x - x) * c - (p.z - z) * s));
      sitter = { nyckel, x: x + s * fram + c * sida, y: hojd - SJUNK, z: z + c * fram - s * sida, riktning: Math.atan2(c, s), slappt: false };
    },
  };

  function anvand() {
    if (sitter) sitter = null;
    else if (nara) nara.gor();
    else return false;
    scen.vakna(300);
    return true;
  }
  function hoppa() {
    if (sitter) sitter = null;
    else {
      figur.hoppa(HOPP);
      luft = HOPP_TID;
    }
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

  function ga(dt) {
    const dir = styr.dir(), pekar = styr.pekar(), nagot = !!(dir.x || dir.y);
    if (!nagot) armerad = null; // släppte eleven tangenten menar hen det nästa gång
    if (sitter) {
      if (!dir.y && !pekar) sitter.slappt = true;
      else if (sitter.slappt) sitter = null;
      if (sitter && pekar) return false;
    }
    const hall = styrning.styr(dir, dt, { pekar }), gar = !sitter && !!(hall.x || hall.y);
    figur.satGar(gar);
    if (gar) {
      const langd = GANG.fart * (hall.fart ?? 1) * dt, fran = p;
      p = golv.ga(p, hall.x * langd, hall.y * langd);
      if (p.x !== fran.x || p.z !== fran.z) scen.lysVid(p);
      const dorr = genomDorr(hall);
      if (dorr) {
        armerad = { ...p };
        vid.gaTill(dorr.till);
      }
    }
    return nagot;
  }

  /** Djuren går omkring: det eleven når och det som skymmer är där de är nu. */
  function foljDjuren() {
    for (const s of saker) {
      const o = arDjur(s.nyckel) && scen.tre.saker.objekt(s.nyckel);
      if (!o) continue;
      const { x, z } = o.grupp.position, [b, d] = s.recept.yta;
      s.plats = { x, z, r: 0 };
      s.ruta = [x - b / 2, z - d / 2, x + b / 2, z + d / 2];
      const l = lador.find((r) => r.nyckel === s.nyckel);
      if (l) Object.assign(l, { x0: s.ruta[0], z0: s.ruta[1], x1: s.ruta[2], z1: s.ruta[3] });
    }
  }

  function visaTips() {
    nara = sitter ? null : narmastAnvandbar(vid.losa ? [...saker, ...vid.losa()] : saker, v, styrning.riktning);
    const nytt = sitter ? TEXT.res : nara?.text ?? null;
    if (nytt !== tips) vid.tips((tips = nytt));
  }

  function satKvall() {
    if (kvall === scen.tre.kvall) return;
    kvall = scen.tre.kvall;
    for (const s of skyltar) s.material.color.setHex(kvall ? BILD_KVALL : 0xffffff);
  }

  function stega(kam, dt) {
    const rorde = ga(dt), har = sitter ?? p;
    satKvall();
    const k = foljare.folj(har, styrning.riktning, dt, styr.pekar());
    // En smal skärm behöver ett högre synfält, annars syns bara figuren.
    kam.fov = Math.min(STORST, Math.max(SYNFALT, (2 * 180 / Math.PI) * Math.atan(Math.tan((SMALAST * Math.PI) / 360) / kam.aspect)));
    kam.updateProjectionMatrix();
    kam.position.set(k.x, k.y, k.z);
    kam.lookAt(k.mal.x, k.mal.y, k.mal.z);
    figur.grupp.position.y = NER + (sitter ? sitter.y : 0);
    figur.stega(har, sitter ? sitter.riktning : styrning.riktning, k, dt);
    figur.skugga.visible = !sitter;
    figur.skugga.scale.multiplyScalar(SKUGGA); // ljust rum: mindre och ljusare än i gruvan
    figur.skugga.material.opacity *= SKUGGA;
    // Det som skymmer är dolt, så figuren ritas ovanpå resten: annars skär möbeln intill av armen. I soffan döljer sitsen benen.
    for (const s of skyltar) s.material.depthTest = !!sitter;
    foljDjuren();
    skymt.uppdatera(lador, k, { x: har.x, y: sitter ? sitter.y : 0, z: har.z });
    visaTips();
    luft = Math.max(0, luft - dt);
    const nu = [k.x, k.z, k.mal.x, k.mal.z, har.x, har.z].map((t) => t.toFixed(4)).join();
    const ror = rorde || luft > 0 || nu !== forra;
    forra = nu;
    return ror;
  }

  /** Göms saken, göms också det som står på den. Det figuren sitter i syns alltid. */
  function dold(nyckel) {
    const under = rum.saker[nyckel]?.pa ?? nyckel;
    return under !== sitter?.nyckel && skymt.dold(under);
  }

  const styr = skapaGaStyr({
    yta,
    sikte() {
      const r = yta.getBoundingClientRect(), m = new T.Vector3(p.x, HOJD / 2, p.z).project(kamera);
      return { x: r.left + ((m.x + 1) / 2) * r.width, y: r.top + ((1 - m.y) / 2) * r.height };
    },
    vid: { anvand, hoppa, ut: vid.ut, slappt: vid.slappt },
  });
  klaPa(bilder);
  las(forstaRum);
  stallIn(plats?.rum === rum.index ? plats : innanfor(dorrar[0]));
  scen.satKamera(stega, dold);
  scen.vakna(500);

  return {
    styr, anvand, hoppa,
    byt: klaPa,
    get figur() { return figur; },
    get plats() { return { rum: rum.index, ...p, riktning: styrning.riktning }; },
    get sitter() { return sitter?.nyckel ?? null; },
    satRum(nytt, { fran = null } = {}) {
      if (nytt === rum) return;
      const annat = nytt.index !== rum.index;
      las(nytt);
      if (annat) stallIn(innanfor(dorrar.find((d) => d.till === fran) ?? dorrar[0]));
      else {
        p = golv.narmast(p) ?? p;
        if (sitter && !rum.saker[sitter.nyckel]) sitter = null;
      }
    },
    stada() {
      styr.stada();
      scen.satKamera(null);
      scen.lysVid(null);
      slappAllt(figur.grupp);
      vid.tips(null);
    },
  };
}
