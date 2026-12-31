// ============================================================================
// Elevens avatar i 3D: figur.js  (#958, utbruten ur Gruvan i #966)
// ----------------------------------------------------------------------------
// En platt bild som alltid vänds mot kameran, med en framsida och en baksida, ett
// verktyg i handen (Gruvans pickhacka) och en mjuk mörk fläck under fötterna. Bär eleven
// en sak i handen syns den i stället för verktyget, utom vid en kristall eller målet och
// i svingen (#963). Utan verktyg syns elevens sak hela tiden. Bilderna görs i figur-bild.js.
// ============================================================================

import { vinkelDiff } from "./vinkel.js";
import { ritaSken } from "./sken.js";
import { BILD_BREDD } from "./avatar-bild.js";
import { LUFT } from "./figur-bild.js";
import { skapaHandregel } from "./handregel.js";

export const BREDD = 1.25;
export const HOJD = 1.5;
// Bilden lutar lite bakåt, så att den inte ser hoptryckt ut snett uppifrån. Mer än så
// här och huvudet hamnar inne i väggen eller kristallen framför figuren.
const LUTNING = (15 * Math.PI) / 180;
/** Så långt bakom fötterna bildens överkant hamnar. */
export const LUTNING_UT = HOJD * Math.sin(LUTNING);
const FOT_HOJD = 0.1; // ovanför rälsen

// Grafikkortet väljer själv en mindre version av bilden och blandar den med nästa, så att figuren
// blir mjuk hur stor bilden än är (#978). −0,75 är en lagom mycket större version: skarp i alla
// storlekar. Vid −1 blir kanterna lite hackiga, och utan mindre versioner flimrar figuren i rörelse.
const SKARP_BIAS = -0.75;
const LAS_BILD = "texture2D( map, vMapUv )";

/** Läser materialets bild skarpare. Hittas inte raden i three ritas figuren som vanligt, bara mjukare. */
function skarpBild(T, mat) {
  const del = T.ShaderChunk.map_fragment.replace(LAS_BILD, LAS_BILD.replace(" )", `, ${SKARP_BIAS} )`));
  mat.onBeforeCompile = (program) => {
    program.fragmentShader = program.fragmentShader.replace("#include <map_fragment>", del);
  };
}

const SKUGGA = 0.55;
const VY_MARGINAL = 0.2; // rad (drygt 11°) åt båda håll om 90°
const STUDS = 0.07;
const STUDS_TAKT = 10;

// Hoppet (#962): bara i höjdled på bilden. Platsen, kollisionen och kameran vet inget om det.
export const HOPP_TID = 0.5;
export const HOPP_HOJD = HOJD / 2;
/** prefers-reduced-motion: samma tid men en tredjedel så högt, alltså också långsammare. */
const LUGN_DEL = 3;
export const HOPP_HOJD_LUGN = HOPP_HOJD / LUGN_DEL;

// Verktygets ruta och grepp, samma mått som .adv-hand-tool i games.css (figuren är 1 × 1,2 em).
const VERKTYG_STORLEK = 0.58 * BREDD;
const VERKTYG_LUFT = 1.2; // bilden har luft runt om, se figur-bild.js
const GREPP = [0.232 * BREDD, 0.463 * BREDD];
const MITT_FRAN_GREPP = [0.058 * BREDD, 0.269 * BREDD];

const SVING_TID = 0.5;
// [andel av tiden, grader medurs] – hackrörelsen adv-hack-tool i games.css. Slaget
// träffar när kristallen spricker (HACK_TID i kristaller.js).
const SVING = [[0, 0], [0.3, -46], [0.55, 30], [0.72, 16], [1, 0]];

/**
 * Vilken sida som syns. Byter vid ungefär 90° mellan figurens riktning och hållet bort
 * från kameran, med marginal åt båda håll så att bilden aldrig flimrar på gränsen.
 * @param {"fram"|"bak"} vy  sidan som syns nu
 * @param {number} vinkel    0 = figuren går rakt bort från kameran, ±π = rakt mot den
 */
export function valjVy(vy, vinkel) {
  const grans = Math.PI / 2 + (vy === "bak" ? VY_MARGINAL : -VY_MARGINAL);
  return Math.abs(vinkelDiff(vinkel, 0)) > grans ? "fram" : "bak";
}

/** Hoppets båge: 0 → 1 → 0. `t` = sekunder sedan avstampet, `tid` = hela hoppet. */
export function hoppBage(t, tid = HOPP_TID) {
  const u = t / tid;
  return u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u);
}

/** Pickhackans vinkel (radianer medurs) `t` sekunder in i svingen, 0 när den är klar. */
export function svingVinkel(t) {
  const u = t / SVING_TID;
  const i = SVING.findIndex(([v]) => v > u);
  if (i < 1) return 0;
  const [u0, g0] = SVING[i - 1], [u1, g1] = SVING[i];
  const k = (u - u0) / (u1 - u0);
  return ((g0 + (g1 - g0) * k * k * (3 - 2 * k)) * Math.PI) / 180;
}

/**
 * @param {object} T  three
 * @param {object} o
 * @param {{fram:HTMLCanvasElement, bak:HTMLCanvasElement, verktyg:HTMLCanvasElement|null,
 *   handsak?:{fram:HTMLCanvasElement, bak:HTMLCanvasElement}|null}} o.bilder  se laddaFigurBilder
 * @param {boolean} o.lugnt  prefers-reduced-motion: ingen studs, ingen sving, lågt hopp
 * @param {number} [o.lutning]  radianer bakåt. Mindre när kameran sitter lågt
 */
export function byggFigur(T, { bilder, lugnt, lutning = LUTNING }) {
  const grupp = new T.Group();
  const kropp = new T.Group(); // vänds mot kameran
  kropp.rotation.order = "YXZ";
  grupp.add(kropp);

  // Ritas efter det genomskinliga berget (renderOrder 2), så att figuren aldrig dämpas.
  const skylt = (bild, geo, ordning) => {
    const map = new T.CanvasTexture(bild);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    // Canvasens egna format: ovänd och med alfan inräknad i färgen. Då kopieras den rakt av, vilket
    // halverar tiden, och kanten blandas aldrig med svart från det tomma runt om (#978).
    map.flipY = false;
    map.repeat.y = -1;
    map.offset.y = 1;
    map.premultiplyAlpha = true;
    const mat = new T.MeshBasicMaterial({
      map, transparent: true, alphaTest: 0.02, depthWrite: false, side: T.DoubleSide, fog: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
    skarpBild(T, mat);
    const mesh = new T.Mesh(geo, mat);
    mesh.renderOrder = ordning;
    return mesh;
  };
  const luft = (2 * LUFT * BREDD) / BILD_BREDD;
  const geo = new T.PlaneGeometry(BREDD + luft, HOJD + luft).translate(0, HOJD / 2, 0);
  const sidor = { fram: skylt(bilder.fram, geo, 4), bak: skylt(bilder.bak, geo, 4) };
  const handsak = bilder.handsak ? { fram: skylt(bilder.handsak.fram, geo, 4), bak: skylt(bilder.handsak.bak, geo, 4) } : null;
  const hand = new T.Group(); // spegelvänds bakifrån: då är handen på andra sidan
  kropp.add(sidor.fram, sidor.bak, hand);
  if (handsak) kropp.add(handsak.fram, handsak.bak);
  let verktyg = null;
  if (bilder.verktyg) {
    const s = VERKTYG_STORLEK * VERKTYG_LUFT;
    verktyg = skylt(bilder.verktyg, new T.PlaneGeometry(s, s).translate(...MITT_FRAN_GREPP, 0), 5);
    verktyg.position.set(...GREPP, 0.02);
    hand.add(verktyg);
  }

  const duk = document.createElement("canvas");
  ritaSken(duk);
  const skugga = new T.Mesh(
    new T.PlaneGeometry(1.3, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(duk), color: 0x000000, transparent: true, opacity: SKUGGA, depthWrite: false }),
  );
  skugga.renderOrder = 3;
  grupp.add(skugga);

  let vy = "bak", gar = false, gangTid = 0, svingTid = null, hoppTid = null;
  let hopp = { tid: HOPP_TID, hojd: HOPP_HOJD };
  const regel = skapaHandregel();
  return {
    grupp,
    kropp,
    sidor,
    handsak,
    verktyg,
    skugga,
    get vy() { return vy; },
    /**
     * Hoppa. Är figuren redan i luften händer inget. Standardvärdena är Gruvans.
     * @param {{tid?:number, hojd?:number}} [o]  sekunder, och 3D-enheter i hoppets topp (en tredjedel
     *   så högt vid prefers-reduced-motion)
     */
    hoppa({ tid = HOPP_TID, hojd = HOPP_HOJD } = {}) {
      if (hoppTid !== null) return;
      hopp = { tid, hojd: lugnt ? hojd / LUGN_DEL : hojd };
      hoppTid = 0;
    },
    satGar(v) { gar = v; },
    satNara: regel.satNara,
    svinga() {
      if (!lugnt) svingTid = 0;
    },
    /** p = platsen i 3D, riktning = figurens riktning i världen, kam = kamerans plats. */
    stega(p, riktning, kam, dt) {
      gangTid = gar ? gangTid + dt : 0;
      const studs = lugnt ? 0 : Math.abs(Math.sin(gangTid * STUDS_TAKT)) * STUDS;
      if (hoppTid !== null) hoppTid = hoppTid + dt < hopp.tid ? hoppTid + dt : null;
      const bage = hoppTid === null ? 0 : hoppBage(hoppTid, hopp.tid);
      const lyft = bage * hopp.hojd;
      // Det högsta av de två, inte summan: då går studsen mjukt över i hoppet och tillbaka.
      kropp.position.set(p.x, FOT_HOJD + Math.max(studs, lyft), p.z);
      kropp.rotation.set(-lutning, Math.atan2(kam.x - p.x, kam.z - p.z), 0);
      skugga.position.set(p.x, 0.135, p.z); // kvar på marken, mindre och ljusare under hoppet
      skugga.scale.setScalar(1 - 0.35 * bage);
      skugga.material.opacity = SKUGGA * (1 - 0.45 * bage);

      vy = valjVy(vy, riktning - Math.atan2(p.z - kam.z, p.x - kam.x));
      hand.scale.x = vy === "bak" ? -1 : 1;

      if (svingTid !== null) svingTid = svingTid + dt < SVING_TID ? svingTid + dt : null;
      if (verktyg) verktyg.rotation.z = svingTid === null ? 0 : -svingVinkel(svingTid);

      const hackan = regel.stega(dt, svingTid !== null) || !handsak;
      for (const sida of ["fram", "bak"]) {
        sidor[sida].visible = hackan && vy === sida;
        if (handsak) handsak[sida].visible = !hackan && vy === sida;
      }
      hand.visible = hackan;
    },
  };
}
