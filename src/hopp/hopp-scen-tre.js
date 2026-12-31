// ============================================================================
// Havshoppet (#968): 3D-scenen. Laddas bara med import() (hopp-ladda.js). Den ritar banan
// i hopp-bana.js, där alla rörelser finns.
//
//   const scen = skapaTreScen({ T, bilder, biomen, lugnt, tillReserv });
//
// GRÄNSSNITTET mot spelet (2D-reserven i hopp-scen-2d.js har samma):
//   bana                        ge den till nästa scen, så fortsätter den där den förra slutade
//   el                          lägg den i spelytan
//   storlek({ bredd, hojd, topp })  px. topp = så mycket frågan täcker upptill
//   start({ biom, flagga })     figuren på startplattformen, inga block. flagga = säkert flak
//   nyFraga({ antal, flest, biom, varv })  nya block flyter in. flest = så många kan det bli i omgången
//   markera(i | null)
//   hoppa(i)                    hoppet till block i, det stannar direkt
//   ratt({ flagga })            blocket är den nya plattformen, de andra sjunker
//   fel(rattI)                  blocket sjunker med figuren, det rätta lyser
//   visaO(), hoppaTillO()       efter tio rätt
//   rutor() → [{x, y, w, h}]    blockens rutor i px, för svarsknapparna
//   ruta(dt, nu)                en bildruta. dt i sekunder, nu = rAF-tiden i ms
//   stada()
//
// tillReserv() anropas när datorn är för långsam eller WebGL tappas: städa scenen och byt.
// ============================================================================

import { NIVAER, NIVA_STANDARD, lasSparadNiva } from "../tre/niva.js";
import { byggFigur } from "../tre/figur.js";
import { slappAllt } from "../tre/geometri.js";
import { lager } from "../tre/val.js";
import { satDuk } from "../tre/duk.js";
import { skapaKostnad } from "../tre/kostnad.js";
import { skapaSkarpa } from "../tre/skarpa.js";
import { skapaVakt } from "../tre/vakt.js";
import { HOPPETS_HOJD, skapaBana } from "./hopp-bana.js";
import { DIS } from "./hopp-dekor.js";
import { LANGSAM_NYCKEL, NIVA_NYCKEL, SKARP_NYCKEL } from "./hopp-ladda.js";
import { HOPP } from "./hopp-tider.js";
import { SYNFALT } from "./hopp-vy.js";
import { byggBlock, byggDekor, byggFlagga, byggFormer, byggLjus, byggO, byggPlask, byggVatten } from "./hopp-varld.js";

const BORTAT = -Math.PI / 2; // figurens riktning: bort från kameran

/** @param {(canvas:HTMLCanvasElement)=>object} [o.skapaRenderare]  byts ut i testerna */
export function skapaTreScen({ T, bilder, biomen, lugnt = false, bana = skapaBana({ lugnt }), tillReserv = () => {}, skapaRenderare }) {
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
  const kamera = new T.PerspectiveCamera(SYNFALT, 1, 0.5, 220);
  const ljus = byggLjus(T);
  scen.add(...ljus.delar);

  const former = biomen.map((b) => byggFormer(T, b));
  const block = byggBlock(T);
  const o = byggO(T);
  const flagga = byggFlagga(T);
  const vatten = byggVatten(T);
  const plask = byggPlask(T, { lugnt });
  const saker = byggDekor(T), dekor = saker.grupp;
  const figur = byggFigur(T, { bilder, lugnt });
  const varld = new T.Group();
  varld.add(block.grupp, o.grupp, flagga, vatten.mesh, plask.grupp, dekor, figur.grupp);
  scen.add(varld);

  function satBiom(i) {
    const f = former[i];
    block.satForm(f);
    o.satForm(f);
    saker.satForm(f);
    for (const del of [vatten, plask, ljus]) del.satBiom(f.biom);
    scen.background.setHex(f.biom.himmel);
    scen.fog.color.setHex(f.biom.himmel);
  }

  const skarpa = skapaSkarpa({
    nyckel: SKARP_NYCKEL,
    kostar: skapaKostnad({
      gl: () => renderer.getContext(),
      faktor: () => renderer.getPixelRatio(),
      stall: (faktor) => satDuk(renderer, canvas, bana.kam.yta.bredd, bana.kam.yta.hojd, faktor),
      rita: () => renderer.render(scen, kamera),
    }),
  });
  let visad = false; // har spelet ritat en bild?
  function satYta() {
    const { bredd, hojd } = bana.kam.yta;
    satDuk(renderer, canvas, bredd, hojd, skarpa.faktor(niva, window.devicePixelRatio, bredd, hojd));
    if (!visad) return;
    riktaKamera();
    renderer.render(scen, kamera); // duken blev tom: rita om i samma bildruta, så syns det aldrig
  }
  /** Låg / Mellan / Hög: upplösningen, och på Låg försvinner dekoren. */
  function satNiva(n) {
    niva = n;
    dekor.visible = NIVAER[n].dekor;
    satYta();
  }
  dekor.visible = NIVAER[niva].dekor;
  const vakt = skapaVakt({ canvas, niva, satNiva, skarpa, satSkarpa: satYta, tillReserv, nivaNyckel: NIVA_NYCKEL, langsamNyckel: LANGSAM_NYCKEL });

  function riktaKamera() {
    const { vy, yta, plats: p } = bana.kam, k = bana.kam.lage();
    kamera.position.set(p.x, p.y, p.z);
    kamera.lookAt(k.x, 0, k.z + vy.malZ);
    // Blocken ryms i ytan under frågan. Bakom frågan fortsätter bilden uppåt.
    kamera.setViewOffset(yta.bredd, yta.hojd - vy.topp, 0, -vy.topp, yta.bredd, yta.hojd);
    scen.fog.near = vy.avstand + DIS.fran;
    scen.fog.far = vy.avstand + DIS.till;
    vatten.mesh.position.x = k.x; // ytan följer kameran, mönstret ligger still (dra)
    vatten.mesh.position.z = k.z;
    vatten.dra(bana.hav);
    bana.dekor.visa(dekor.visible);
    saker.rita(bana.dekor, k);
  }

  function ritaFigur(dt) {
    const { fot, vand } = bana;
    figur.grupp.position.y = fot.y;
    figur.grupp.visible = fot.y > -2;
    figur.stega(fot, BORTAT, bana.kam.plats, dt);
    // Bilden är platt: den vrids och lutar åt det håll eleven tänker hoppa.
    figur.kropp.rotation.y -= vand * 0.7;
    figur.kropp.rotation.z = -vand * 0.16;
  }

  function rita(dt) {
    riktaKamera();
    ritaFigur(dt);
    const plattform = bana.o;
    o.grupp.position.set(plattform.x, plattform.y, plattform.z);
    o.grupp.visible = plattform.syns;
    const f = bana.flagga;
    flagga.visible = !!f;
    if (f) flagga.position.set(f.x, f.y, f.z);
    plask.rita(bana.plask);
    block.rita(bana.block);
    renderer.render(scen, kamera);
  }

  /** Allt ritas en gång före start: då laddas former, bilder och ritprogram upp, och första plasket hackar inte. */
  function varm() {
    if (renderer.initTexture) varld.traverse((m) => { if (m.material?.map) renderer.initTexture(m.material.map); });
    const dolda = [];
    varld.traverse((m) => { if (!m.visible) { m.visible = true; dolda.push(m); } });
    for (let i = former.length - 1; i >= 0; i--) {
      satBiom(i);
      block.rita(bana.block);
      renderer.render(scen, kamera);
    }
    for (const m of dolda) m.visible = false;
  }
  varm();

  const hoppa = () => figur.hoppa({ tid: HOPP, hojd: HOPPETS_HOJD });
  const { nyFraga, markera, ratt, fel, visaO, rutor } = bana;

  return {
    bana, nyFraga, markera, ratt, fel, visaO, rutor,
    el: canvas,
    /** Delarna, för tester och mätningar. */
    tre: { scen, kamera, renderer, figur, skarpa, get niva() { return niva; } },
    storlek(ny) { if (bana.storlek(ny)) satYta(); },
    start(o) {
      satBiom(o.biom);
      bana.start(o);
    },
    hoppa(i) {
      bana.hoppa(i);
      hoppa();
    },
    hoppaTillO() {
      bana.hoppaTillO();
      hoppa();
    },
    ruta(dt, nu) {
      bana.stega(dt);
      rita(dt);
      visad = true;
      // Skärpan höjs inte mitt i ett hopp eller plask. Sist: kan stänga scenen.
      if (nu !== undefined) vakt.bildruta(nu, false, !bana.lyft && !bana.plask);
    },
    stada() {
      vakt.stada(); // före forceContextLoss: en vanlig stängning är inget byte
      slappAllt(varld);
      for (const f of former) for (const g of Object.values(f)) if (g?.isBufferGeometry) g.dispose();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
    },
  };
}
