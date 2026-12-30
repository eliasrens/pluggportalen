// ============================================================================
// Havshoppet (#968): 3D-scenen. Laddas bara med import() (hopp-spel.js).
//
//   const skapaScen = await laddaScen({ avatarId, avatarItems });
//   const scen = skapaScen({ biomen, lugnt, tillReserv });
//
// GRÄNSSNITTET mot spelet (2D-reserven får samma):
//   el                          lägg den i spelytan
//   storlek({ bredd, hojd, topp })  px. topp = så mycket frågan täcker upptill
//   start({ biom, flagga })     figuren på startplattformen, inga block. flagga = säkert flak
//   nyFraga({ antal, biom, varv })  nya block flyter in
//   markera(i | null)
//   hoppa(i)                    hoppet till block i, det stannar direkt
//   ratt({ flagga })            blocket är den nya plattformen, de andra sjunker
//   fel(rattI)                  blocket sjunker med figuren, det rätta lyser
//   visaO(), hoppaTillO()       efter tio rätt
//   rutor() → [{x, y, w, h}]    blockens rutor i px, för svarsknapparna
//   ruta(dt, nu)                en bildruta. dt i sekunder, nu = rAF-tiden i ms
//   stada()
//
// VÄRLDEN ÄR LITEN: figurens plattform ligger i (0, 0) och raden framför den. När
// figuren har landat flyttas allt tillbaka lika långt som hoppet, kameran också, så
// det syns inte. Reglerna finns inte här, bara rörelserna.
// ============================================================================

import { laddaThree } from "../tre/tre-ladda.js";
import { NIVAER, NIVA_STANDARD, lasSparadNiva, ytfaktor } from "../tre/niva.js";
import { byggFigur } from "../tre/figur.js";
import { laddaFigurBilder } from "../tre/figur-bild.js";
import { slappAllt } from "../tre/geometri.js";
import { lager } from "../tre/val.js";
import { skapaVakt } from "../tre/vakt.js";
import { blockLagen } from "./hopp-rorelse.js";
import { EFTER_RATT, FLYT_IN, HOPP, O_UPP } from "./hopp-tider.js";
import { LYFT, blockPlats } from "./hopp-vy.js";
import { skapaKamera } from "./hopp-kamera.js";
import { byggBlock, byggFlagga, byggFormer, byggO, byggPlask, byggVatten } from "./hopp-varld.js";

export const NIVA_NYCKEL = "pp:havshoppet:niva";
export const LANGSAM_NYCKEL = "pp:havshoppet:langsam";

const HOPP_HOJD = 1.3;
const KOMMER_FRAN = 9; // så långt bort börjar blocken när de flyter in
const VICK = 0.35;     // fel block vickar, sedan sjunker det
const SJUNK = 0.7;     // sekunder
const DJUP = 2.6;
const O_PLATS = { x: 0, z: -5.6 };
const LYSER = [1, 0.82, 0.3];
const BORTAT = -Math.PI / 2; // figurens riktning: bort från kameran

const utAt = (u) => 1 - (1 - Math.min(1, u)) ** 3; // bromsar in mot slutet

/** Laddar three och elevens avatar. Kastar om något saknas. Inget verktyg: elevens egen handsak syns. */
export async function laddaScen({ avatarId, avatarItems } = {}) {
  const [T, bilder] = await Promise.all([laddaThree(), laddaFigurBilder({ avatarId, avatarItems })]);
  return (o) => skapaTreScen({ T, bilder, ...o });
}

/** @param {(canvas:HTMLCanvasElement)=>object} [o.skapaRenderare]  byts ut i testerna */
export function skapaTreScen({ T, bilder, biomen, lugnt = false, tillReserv = () => {}, skapaRenderare }) {
  const canvas = document.createElement("canvas");
  canvas.className = "hopp-duk";
  canvas.setAttribute("aria-hidden", "true");
  let niva = lasSparadNiva(lager("sessionStorage"), NIVA_NYCKEL) ?? NIVA_STANDARD;
  const renderer = skapaRenderare
    ? skapaRenderare(canvas)
    : new T.WebGLRenderer({ canvas, antialias: NIVAER[niva].kontur, powerPreference: "high-performance" });

  const scen = new T.Scene();
  scen.background = new T.Color();
  scen.fog = new T.Fog(0, 10, 60);
  const kam = skapaKamera(T);
  scen.add(new T.HemisphereLight(0xffffff, 0x8fb4cc, 2.2));
  const sol = new T.DirectionalLight(0xfff2d8, 1.4);
  sol.position.set(-5, 9, 6);
  scen.add(sol);

  const former = biomen.map((b) => byggFormer(T, b));
  const block = byggBlock(T);
  const o = byggO(T);
  const flagga = byggFlagga(T);
  const vatten = byggVatten(T);
  const plask = byggPlask(T, { lugnt });
  const dekor = new T.Mesh(former[0].dekor, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  dekor.frustumCulled = false;
  const figur = byggFigur(T, { bilder, lugnt });
  const varld = new T.Group();
  varld.add(block.grupp, o.grupp, flagga, vatten.mesh, plask.grupp, dekor, figur.grupp);
  scen.add(varld);

  let yta = { bredd: 1, hojd: 1, topp: 0 };
  let rorelse = { biom: 0, varv: 1 };
  let rad = [];                           // [{ b: block, i }] från vänster
  let radTid = 0, inTid = FLYT_IN;
  let markerad = null, vand = 0;          // figurens vridning mot det markerade blocket
  let plats = null;                       // blocket figuren står på, null = o
  let vald = null, hopp = null, felTid = null, rattBlock = null;
  let oLage = { x: 0, z: 0, sjunker: null, reser: null };
  let kamForra = { x: 0, z: 0 };
  let flaggaPa = null;                    // block | "o" | null
  const fot = { x: 0, y: 0, z: 0 };

  function satBiom(i) {
    const f = former[i];
    block.satForm(f);
    o.satForm(f);
    dekor.geometry = f.dekor;
    vatten.satBiom(f.biom);
    plask.satBiom(f.biom);
    scen.background.setHex(f.biom.himmel);
    scen.fog.color.setHex(f.biom.himmel);
  }

  function satYta() {
    renderer.setPixelRatio(ytfaktor(niva, window.devicePixelRatio, yta.bredd, yta.hojd));
    renderer.setSize(yta.bredd, yta.hojd, false);
  }
  /** Låg / Mellan / Hög: upplösningen, och på Låg försvinner dekoren. */
  function satNiva(n) {
    niva = n;
    dekor.visible = NIVAER[n].dekor;
    satYta();
  }
  dekor.visible = NIVAER[niva].dekor;
  const vakt = skapaVakt({ canvas, niva, satNiva, tillReserv, nivaNyckel: NIVA_NYCKEL, langsamNyckel: LANGSAM_NYCKEL });

  /** Allt flyttas så att p hamnar i (0, 0). */
  function flyttaTillbaka({ x, z }) {
    for (const b of block.alla) { b.x -= x; b.z -= z; }
    oLage.x -= x;
    oLage.z -= z;
    kam.flytta(-x, -z);
    vatten.flytta(-x, -z);
  }

  function hoppaMot(mal) {
    hopp = { t: 0, fran: { ...fot }, mal };
    figur.hoppa({ tid: HOPP, hojd: HOPP_HOJD });
  }

  const radPlats = (r) => blockPlats(r.i, rad.length, kam.smal);

  function stegaRad(dt) {
    radTid += dt;
    inTid = Math.min(FLYT_IN, inTid + dt);
    const kvar = lugnt ? 0 : (1 - utAt(inTid / FLYT_IN)) * KOMMER_FRAN;
    const lagen = blockLagen(Math.max(0, radTid - FLYT_IN), { ...rorelse, antal: rad.length, stilla: lugnt });
    for (const r of rad) {
      const { b } = r;
      if (b === vald || b.sjunker !== null) continue; // det valda blocket stannar
      const p = radPlats(r);
      b.x = p.x + lagen[r.i].dx;
      b.z = p.z - kvar;
      b.lyft += ((r.i === markerad ? LYFT : 0) - b.lyft) * Math.min(1, dt * 14);
      b.y = lagen[r.i].y + b.lyft;
    }
    if (rattBlock) rattBlock.y += lugnt ? 0 : 0.18 * Math.abs(Math.sin(felTid * 5)) * Math.max(0, 1 - felTid / 1.3);
  }

  /** Blocket eleven landade på: sviktar till, lugnar sig och slutar lysa. */
  function stegaPlats(dt) {
    const h = Math.min(dt, 1 / 30);
    plats.fart += (-110 * plats.y - 13 * plats.fart) * h;
    plats.y += plats.fart * h;
    plats.farg = plats.farg.map((v) => v + (1 - v) * Math.min(1, dt * 2.5));
  }

  function stegaFel(dt) {
    if (felTid === null) return;
    const forra = felTid;
    felTid += dt;
    if (felTid < VICK) vald.lut = lugnt ? 0 : 0.2 * Math.sin((felTid / VICK) * 4 * Math.PI);
    else if (forra < VICK) {
      sank(vald);
      plask.starta(vald.x, vald.z);
    }
  }

  function stegaSjunk(dt) {
    for (const b of block.alla) {
      if (!b.iBruk || b.sjunker === null) continue;
      b.sjunker += dt;
      const u = Math.min(1, b.sjunker / SJUNK);
      b.y = b.franY - DJUP * u * u;
      if (u < 1 || b === vald) continue;
      b.iBruk = false;
      if (flaggaPa === b) flaggaPa = null;
    }
    if (oLage.sjunker !== null) oLage.sjunker += dt;
    if (oLage.reser !== null) oLage.reser += dt;
  }
  const oHojd = () => {
    if (oLage.sjunker !== null) return -DJUP * (oLage.sjunker / SJUNK) ** 2;
    return oLage.reser === null || lugnt ? 0 : -1.6 * (1 - utAt(oLage.reser / O_UPP));
  };
  const sank = (b) => { b.sjunker = 0; b.franY = b.y; };

  function stegaFigur(dt, kamPlats) {
    if (hopp) {
      hopp.t += dt;
      const u = Math.min(1, hopp.t / HOPP), m = hopp.mal;
      fot.x = hopp.fran.x + (m.x - hopp.fran.x) * u;
      fot.y = hopp.fran.y + (m.y - hopp.fran.y) * u;
      fot.z = hopp.fran.z + (m.z - hopp.fran.z) * u;
      if (u >= 1) hopp = null;
    } else {
      const under = felTid !== null ? vald : plats;
      if (under) fot.y = under.y;
      else fot.y = oHojd();
    }
    const mot = hopp ? hopp.mal : markerad === null ? null : rad[markerad]?.b;
    const vill = mot ? Math.atan2(mot.x - fot.x, fot.z - mot.z) : 0;
    vand += (vill - vand) * Math.min(1, dt * 12);
    figur.grupp.position.y = fot.y;
    figur.grupp.visible = fot.y > -2;
    figur.stega(fot, BORTAT, kamPlats, dt);
    // Bilden är platt: den vrids och lutar åt det håll eleven tänker hoppa.
    figur.kropp.rotation.y -= vand * 0.7;
    figur.kropp.rotation.z = -vand * 0.16;
  }

  function rita(dt) {
    const p = kam.stega(dt), k = kam.lage();
    scen.fog.near = p.avstand + 8;
    scen.fog.far = p.avstand + 70;
    vatten.mesh.position.x = dekor.position.x = k.x; // långt bort: följer kameran
    vatten.mesh.position.z = dekor.position.z = k.z;
    vatten.flytta(kamForra.x - k.x, kamForra.z - k.z);
    kamForra = k;
    if (!lugnt) vatten.flytta(dt * 0.25, dt * 0.12);
    stegaFigur(dt, p);
    o.grupp.position.set(oLage.x, oHojd(), oLage.z);
    o.grupp.visible = oHojd() > -DJUP;
    flagga.visible = !!flaggaPa && (flaggaPa === "o" ? o.grupp.visible : flaggaPa.iBruk);
    if (flaggaPa === "o") flagga.position.set(oLage.x - 1.5, oHojd(), oLage.z - 0.2);
    else if (flaggaPa) flagga.position.set(flaggaPa.x - 0.72, flaggaPa.y, flaggaPa.z - 0.1);
    plask.stega(dt);
    block.rita();
    renderer.render(scen, kam.kamera);
  }

  /** Allt ritas en gång före start: då laddas former, bilder och ritprogram upp, och första plasket hackar inte. */
  function varm() {
    if (renderer.initTexture) varld.traverse((m) => { if (m.material?.map) renderer.initTexture(m.material.map); });
    const dolda = [];
    varld.traverse((m) => { if (!m.visible) { m.visible = true; dolda.push(m); } });
    for (let i = former.length - 1; i >= 0; i--) {
      satBiom(i);
      block.rita();
      renderer.render(scen, kam.kamera);
    }
    for (const m of dolda) m.visible = false;
  }
  varm();

  return {
    el: canvas,
    /** Delarna, för tester och mätningar. */
    tre: { scen, kamera: kam.kamera, renderer, figur, block },
    storlek(ny) {
      const direkt = ny.bredd !== yta.bredd || ny.hojd !== yta.hojd;
      if (!direkt && ny.topp === yta.topp) return;
      yta = { ...ny };
      if (direkt) satYta();
      kam.passa(yta, rad.length || 4, direkt);
    },
    start({ biom, flagga: sakert }) {
      satBiom(biom);
      for (const b of block.alla) b.iBruk = false;
      rad = [];
      plats = vald = hopp = felTid = rattBlock = markerad = null;
      vand = 0;
      Object.assign(fot, { x: 0, y: 0, z: 0 });
      oLage = { x: 0, z: 0, sjunker: null, reser: null };
      flaggaPa = sakert ? "o" : null;
      kam.stilla();
      kamForra = { x: 0, z: 0 };
      plask.sluta();
    },
    nyFraga({ antal, biom, varv }) {
      rorelse = { biom, varv };
      vald = markerad = null;
      radTid = inTid = 0;
      rad = Array.from({ length: antal }, (_, i) => ({ i, b: null }));
      kam.passa(yta, antal, false);
      for (const r of rad) {
        const p = radPlats(r);
        r.b = block.ta({ x: p.x, z: p.z - (lugnt ? 0 : KOMMER_FRAN), lyft: 0 });
      }
    },
    markera(i) { markerad = i; },
    hoppa(i) {
      markerad = null;
      vald = rad[i].b;
      hoppaMot(vald);
      // Ett enda mjukt drag: kameran är framme när nästa fråga är det.
      kam.till({ x: vald.x, z: vald.z }, HOPP + EFTER_RATT + FLYT_IN);
    },
    ratt({ flagga: sakert = false } = {}) {
      const { x, z } = vald;
      for (const { b } of rad) if (b !== vald) sank(b);
      if (plats) sank(plats);
      else if (oLage.sjunker === null) oLage = { ...oLage, sjunker: 0, reser: null };
      flyttaTillbaka({ x, z });
      Object.assign(fot, { x: 0, y: vald.y, z: 0 });
      hopp = null;
      plats = vald;
      plats.farg = LYSER;
      plats.fart = lugnt ? 0 : -1.6;
      rad = [];
      if (sakert) flaggaPa = plats;
    },
    fel(rattI) {
      hopp = null;
      felTid = 0;
      rattBlock = rad[rattI].b;
      rattBlock.farg = LYSER;
      kam.till({ x: 0, z: 0 }, 0.8); // hela raden i bild: det rätta svaret ska synas
    },
    visaO() {
      oLage = { ...O_PLATS, sjunker: null, reser: 0 };
      if (flaggaPa === "o") flaggaPa = null;
    },
    hoppaTillO() {
      hoppaMot({ ...O_PLATS, y: 0 });
      plats = null;
      kam.till({ ...O_PLATS }, HOPP + 0.3);
    },
    rutor: () => rad.map(({ b }) => kam.ruta(b)),
    ruta(dt, nu) {
      if (plats && plats.sjunker === null) stegaPlats(dt);
      stegaFel(dt);
      stegaRad(dt);
      stegaSjunk(dt);
      rita(dt);
      if (nu !== undefined) vakt.bildruta(nu, false); // sist: kan stänga scenen
    },
    stada() {
      vakt.stada(); // före forceContextLoss: en vanlig stängning är inget byte
      slappAllt(varld);
      for (const f of former) for (const g of [f.block, f.blockKontur, f.o, f.oKontur, f.dekor]) g.dispose();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
    },
  };
}
