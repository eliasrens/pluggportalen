// ============================================================================
// Figurerna i 3D (#1032): från recept till geometri, material och skugga i three. T = three-modulen.
//
//   byggGeo(T, delar, nummer, golv) → en geometri: alla delar och deras kontur, alltså ett ritanrop
//   raknaGeo(T, delar, nummer, golv) → en bit av den, bara tal        skarvaGeo(T, bitar) → bitarna som en geometri
//   dela(delar)                     → { tata, genom }   de genomskinliga delarna måste ritas för sig
//   byggMaterial(T)                 → { tat, genom, egenljus, slapp() }   ett material var, delat av kropp och kläder
//   byggSkugga(T)                   → den mjuka fläcken under fötterna
//
// Som möblerna i 3D-rummet (rum3d/rum-bygg.js): matt material med hörnfärger, och konturen är formen lite större med
// trianglarna vända så att bara insidan syns. Varje hörn bär `glod`: 0–1 = hur mycket det lyser själv, 2 = bläck,
// som har samma färg i allt ljus.
// ============================================================================

import { ritaSken } from "../tre/sken.js";
import { BLACK, PER_METER } from "./delar.js";
import { normaler } from "./nat.js";

const EGET = 0.5; // så mycket lyser hela figuren själv, så att färgerna håller sig nära bildens platta färger

/** Från bildens mått till meter, med golvet på y = 0. */
export const tillMeter = (golv) => ([x, y, z]) => [(x - 50) / PER_METER, (golv - y) / PER_METER, z / PER_METER];

export const dela = (delar) => ({ tata: delar.filter((d) => d.genom === undefined), genom: delar.filter((d) => d.genom !== undefined) });

/** Talen till en geometri: färg, glod och högst fyra leder per hörn. nummer = ledens nummer i skelettet. */
export function raknaGeo(T, delar, nummer, golv) {
  const pos = [], norm = [], farger = [], glod = [], led = [], vikt = [], index = [];
  const farg = new T.Color(), rum = tillMeter(golv), genom = delar.some((d) => d.genom !== undefined);
  const lagg = (d, n, farghex, lyser, ut, vand) => {
    const start = pos.length / 3, fram = vand ? d.fram ?? 0 : 0;
    farg.set(farghex);
    d.nat.pos.forEach(([x, y, z], i) => {
      const [nx, ny, nz] = n[i], u = vand && d.kanter ? d.kanter[i] : ut;
      pos.push(...rum([x + nx * u, y + ny * u, z + nz * u + fram]));
      norm.push(nx, -ny, nz);
      farger.push(farg.r, farg.g, farg.b);
      if (genom) farger.push(d.genom ?? 1);
      glod.push(Math.max(EGET, lyser));
      const v = typeof d.led === "function" ? d.led(y) : [[d.led, 1]];
      for (let k = 0; k < 4; k++) { led.push(v[k] ? nummer[v[k][0]] : 0); vikt.push(v[k] ? v[k][1] : 0); }
    });
    // y byter håll från bilden till rummet, och då byter trianglarna också håll.
    for (const [a, b, c] of d.nat.tri) index.push(start + a, start + (vand ? b : c), start + (vand ? c : b));
  };
  for (const d of delar) {
    const n = normaler(d.nat);
    lagg(d, n, d.farg, d.glod, 0, false);
    if (d.kant) lagg(d, n, BLACK, 2, d.kant, true);
  }
  return {
    position: new Float32Array(pos), normal: new Float32Array(norm), color: new Float32Array(farger), glod: new Float32Array(glod),
    skinIndex: new Uint16Array(led), skinWeight: new Float32Array(vikt), index, genom,
  };
}

/** Bitarna efter varandra i en geometri. De är alla täta eller alla genomskinliga. */
export function skarvaGeo(T, bitar) {
  const geo = new T.BufferGeometry(), index = [];
  // Genomskinlig färg har fyra tal: three läser det sista som hur mycket färg som är kvar.
  for (const [namn, antal] of Object.entries({ position: 3, normal: 3, color: bitar.some((b) => b.genom) ? 4 : 3, glod: 1, skinIndex: 4, skinWeight: 4 })) {
    const alla = new bitar[0][namn].constructor(bitar.reduce((s, b) => s + b[namn].length, 0));
    let plats = 0;
    for (const b of bitar) { alla.set(b[namn], plats); plats += b[namn].length; }
    geo.setAttribute(namn, new T.BufferAttribute(alla, antal));
  }
  let start = 0;
  for (const b of bitar) {
    for (const i of b.index) index.push(start + i);
    start += b.glod.length;
  }
  geo.setIndex(index);
  return geo;
}

/** Alla delar i en geometri, på en gång. */
export const byggGeo = (T, delar, nummer, golv) => skarvaGeo(T, [raknaGeo(T, delar, nummer, golv)]);

/** egenljus = färgen på det figuren lyser själv. Bläcket har samma färg i allt ljus, som möblernas kontur. */
function mattMaterial(T, egenljus, val = {}) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, ...val });
  mat.onBeforeCompile = (program) => {
    program.uniforms.egenljus = { value: egenljus };
    program.vertexShader = program.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float glod;\nvarying float vGlod;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlod = glod;");
    program.fragmentShader = program.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 egenljus;\nvarying float vGlod;")
      .replace("#include <emissivemap_fragment>", `float lyser = min( vGlod, 1.0 );
        totalEmissiveRadiance += diffuseColor.rgb * lyser * ( vGlod > 1.5 ? vec3( 1.0 ) : egenljus );
        diffuseColor.rgb *= 1.0 - lyser;`);
  };
  return mat;
}

/** genom skriver inget djup, så att det som är bakom ett glas alltid syns. */
export function byggMaterial(T) {
  const egenljus = new T.Color(0xffffff);
  const tat = mattMaterial(T, egenljus), genom = mattMaterial(T, egenljus, { transparent: true, depthWrite: false });
  return { tat, genom, egenljus, slapp() { tat.dispose(); genom.dispose(); } };
}

export function byggSkugga(T) {
  const duk = document.createElement("canvas");
  ritaSken(duk);
  const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(duk), color: 0x3b3350, transparent: true, opacity: 0.4, depthWrite: false });
  const skugga = new T.Mesh(new T.PlaneGeometry(74 / PER_METER, 46 / PER_METER).rotateX(-Math.PI / 2), mat);
  skugga.position.set(0, 0.005, 2 / PER_METER);
  return skugga;
}

/** Samma antal, räknat på delarna: konturen är lika många till. */
export const antalNat = (delar) => delar.reduce((s, d) => s + d.nat.tri.length * (d.kant ? 2 : 1), 0);
export const antalTrianglar = (geo) => (geo ? Math.min(geo.index.count, geo.drawRange.count) / 3 : 0);
