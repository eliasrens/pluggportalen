// ============================================================================
// Havshoppet (#970): 2D-reserven – samma spel platt, för datorer utan WebGL eller som
// är för långsamma för 3D. En himmel, ett hav, blocken som SVG och avataren som hoppar
// med CSS. Gränssnittet är 3D-scenens (hopp-scen-tre.js).
//
// Scenen ritar banan i hopp-bana.js med samma vy som 3D-kameran (projicera i hopp-vy.js).
// Därför ligger allt på samma plats som i 3D, och bytet mitt i en fråga flyttar ingenting.
// Bilderna kommer från biomets fält `platt`, i 3D-världens mått. Vattnet ligger still: medan
// eleven tänker är det bara blocken som rör sig, så att det går fort även utan grafikkrets.
// ============================================================================

import { BREDD, HOJD } from "../tre/figur.js";
import { BILD_BREDD } from "../tre/avatar-bild.js";
import { LUFT } from "../tre/figur-bild.js";
import { ANTAL_BLOCK, ANTAL_DROPPAR, PLASK_TID, droppe, skapaBana } from "./hopp-bana.js";
import { ANTAL_SAKER, SAK } from "./hopp-dekor.js";
import { BLOCK_BOTTEN, BLOCK_TOPP, projicera } from "./hopp-vy.js";
import { platt, svgAv } from "./biom/former.js";

const U = 100;            // px per enhet i bilderna, sedan skalas de efter avståndet
const GRAD = 180 / Math.PI;
const HORISONT_Z = -90;   // så långt bort syns havet: där har diset dolt sakerna
const HIMMEL_Z = -36;     // solens storlek
const HIMMEL = { x: -45, y: -14, b: 90, h: 14.5 }; // rutan som biomets platt.himmel ryms i
const VAGRADER = 8, VAG_AVSTAND = 3, VAG_RUTA = 6, VAG_HALV = 30; // enheter
const TATT = 0.7;         // så mycket dis syns inte i 2D: det som är nära är helt tätt
const VAG_DJUP = VAGRADER * VAG_AVSTAND;
const FLAGGA = [
  { form: [[-0.045, 0.1], [0.045, 0.1], [0.045, 1.5], [-0.045, 1.5]].map(([x, y]) => platt(x, y, 0)), farg: 0x3b3350 },
  { form: [[0, 0.86], [0, 1.46], [-0.8, 1.16]].map(([x, y]) => platt(x, y, 0)), farg: 0xef6f6c },
];

const hex = (farg) => `#${farg.toString(16).padStart(6, "0")}`;
const mod = (a, b) => ((a % b) + b) % b;
const r1 = (v) => Math.round(v * 10) / 10, r3 = (v) => Math.round(v * 1000) / 1000;

function nyDiv(klass) {
  const e = document.createElement("div");
  e.className = klass;
  return e;
}
/** Rutorna [x, y, bredd, höjd] som bilderna ryms i. Små rutor är snabba att rita om. */
const BLOCK_RUTA = [-1.2, -0.7, 2.4, 1.6], O_RUTA = [-3.2, -1.2, 6.4, 2.5], FLAGG_RUTA = [-0.9, -1.4, 1.1, 1.4];
const SAK_RUTA = [-SAK.radie, -SAK.hojd, 2 * SAK.radie, SAK.hojd + 1];
const svgBild = (ruta, kod) => {
  const [x, y, b, h] = ruta.map((v) => v * U);
  return `<svg style="left:${x}px;top:${y}px;width:${b}px;height:${h}px" viewBox="${ruta.join(" ")}" aria-hidden="true">${kod}</svg>`;
};

export function skapa2dScen({ bilder, biomen, lugnt = false, bana = skapaBana({ lugnt }) }) {
  const el = nyDiv("hopp-duk hopp-2d");
  el.setAttribute("aria-hidden", "true");
  const senast = new WeakMap(); // bara det som har ändrats skrivs till sidan. Bilderna byts per biom
  function stil(e, ny) {
    const fore = senast.get(e) || {};
    for (const k of Object.keys(ny)) if (fore[k] !== ny[k]) e.style[k] = ny[k];
    senast.set(e, { ...fore, ...ny });
  }

  const punkt = (p) => projicera(bana.kam.vy, bana.kam.yta, p, bana.kam.lage());

  /**
   * En sak på vattnet. Rutan slutar vid vattenlinjen, så det som sjunker försvinner under den.
   * @param {number} fram  så långt framför mitten vattenlinjen går
   * @param {number} [over]  ritas ovanpå det som står på samma plats
   */
  function sak(fram, over = 0) {
    const yttre = nyDiv("hopp-2d-sak"), inre = nyDiv("hopp-2d-inre");
    yttre.append(inre);
    el.append(yttre);
    const linje = platt(0, BLOCK_BOTTEN, fram)[1];
    return {
      yttre, inre,
      lagg(p, vrid = 0) {
        stil(yttre, { display: p ? "" : "none" });
        if (!p) return;
        const { x, y, skala } = punkt({ x: p.x, y: 0, z: p.z });
        stil(yttre, {
          transform: `translate(${r1(x)}px, ${r1(y + linje * skala)}px) scale(${Math.round((skala / U) * 1000) / 1000})`,
          zIndex: String(1000 + Math.round(p.z * 10) + over),
        });
        stil(inre, { transform: `translateY(${r1((platt(0, p.y, 0)[1] - linje) * U)}px) rotate(${r1(vrid * GRAD)}deg)` });
      },
    };
  }

  const hav = nyDiv("hopp-2d-hav"), himmel = nyDiv("hopp-2d-himmel");
  const vagor = Array.from({ length: VAGRADER }, () => nyDiv("hopp-2d-vag"));
  const saker = Array.from({ length: ANTAL_SAKER }, () => nyDiv("hopp-2d-ting"));
  el.append(himmel, hav, ...vagor, ...saker);
  const block = Array.from({ length: ANTAL_BLOCK }, () => ({ ...sak(0.75), rorlig: null, sken: null }));
  const o = sak(1.6), flagga = sak(0.3, 5);
  flagga.inre.innerHTML = svgBild(FLAGG_RUTA, svgAv(FLAGGA, false));
  const ring = nyDiv("hopp-2d-ring");
  const droppar = Array.from({ length: ANTAL_DROPPAR }, () => nyDiv("hopp-2d-droppe"));
  el.append(ring, ...droppar);

  const figur = sak(0.2, 6);
  const skugga = nyDiv("hopp-2d-skugga"), kropp = nyDiv("hopp-2d-kropp");
  const luft = (2 * LUFT * BREDD) / BILD_BREDD;
  Object.assign(bilder.bak.style, {
    width: `${(BREDD + luft) * U}px`, height: `${(HOJD + luft) * U}px`, left: `${(-(BREDD + luft) / 2) * U}px`, bottom: `${(-luft / 2) * U}px`,
  });
  kropp.append(bilder.bak);
  figur.inre.append(skugga, kropp);

  let ritat = null; // biomet som bilderna hör till
  function satBiom() {
    if (ritat === bana.biom) return;
    ritat = bana.biom;
    const b = biomen[ritat], { platt: bild } = b;
    for (const [namn, farg] of [["--himmel", hex(b.himmel)], ["--vatten", hex(b.vatten)], ["--vag", b.vag], ["--plask", hex(b.plask.farg)]]) el.style.setProperty(namn, farg);
    himmel.innerHTML = bild.himmel ? `<svg viewBox="${HIMMEL.x} ${HIMMEL.y} ${HIMMEL.b} ${HIMMEL.h}" aria-hidden="true">${bild.himmel}</svg>` : "";
    for (const d of saker) d.innerHTML = svgBild(SAK_RUTA, bild.sak);
    o.inre.innerHTML = svgBild(O_RUTA, bild.o);
    for (const d of block) {
      d.inre.innerHTML = svgBild(BLOCK_RUTA, `${bild.block}<g class="hopp-2d-rorlig">${bild.rorlig?.svg ?? ""}</g><ellipse class="hopp-2d-sken" cx="0" cy="-0.05" rx="0.95" ry="0.42"/>`);
      d.rorlig = d.inre.querySelector(".hopp-2d-rorlig");
      d.sken = d.inre.querySelector(".hopp-2d-sken");
    }
  }
  const strack = Array.from({ length: (2 * VAG_HALV) / VAG_RUTA }, (_, i) => i * VAG_RUTA - VAG_HALV)
    .map((x) => `M${x + 0.7} 0q.4-.17.8 0t.8 0M${x + 3.8} .2q.33-.15.66 0t.66 0`).join("");
  for (const v of vagor) v.innerHTML = `<svg viewBox="${-VAG_HALV} -0.3 ${2 * VAG_HALV} 0.7" aria-hidden="true"><path d="${strack}"/></svg>`;

  function ritaHav() {
    const k = bana.kam.lage(), h = bana.hav;
    const topp = r1(punkt({ x: k.x, y: BLOCK_BOTTEN, z: k.z + HORISONT_Z }).y);
    stil(hav, { transform: `translateY(${topp}px)` });
    const d = punkt({ x: k.x, y: BLOCK_BOTTEN, z: k.z + HIMMEL_Z });
    stil(himmel, {
      width: `${r1(HIMMEL.b * d.skala)}px`, height: `${r1(HIMMEL.h * d.skala)}px`,
      transform: `translate(${r1(d.x + HIMMEL.x * d.skala)}px, ${r1(topp + HIMMEL.y * d.skala)}px)`,
    });
    vagor.forEach((v, i) => {
      const z = mod(i * VAG_AVSTAND - h.z, VAG_DJUP) - VAG_DJUP + VAG_AVSTAND;
      const p = punkt({ x: k.x + mod(i * 2.3 - h.x, VAG_RUTA), y: BLOCK_BOTTEN, z: k.z + z });
      const synlig = Math.min(1, (z + VAG_DJUP - VAG_AVSTAND) / 6, (VAG_AVSTAND - z) / 1.5); // raden byter ände osedd
      stil(v, { transform: `translate(${r1(p.x)}px, ${r1(p.y)}px) scale(${Math.round((p.skala / U) * 1000) / 1000})`, opacity: String(Math.round(synlig * 100) / 100) });
    });
  }

  /** Samma saker på samma platser som i 3D. Diset är genomskinlighet, men aldrig så nära att vågorna
   *  skulle synas genom en sak. Det som är utanför bilden ritas inte. */
  function ritaSaker() {
    const { dekor } = bana;
    dekor.visa(true);
    dekor.saker.forEach((s, i) => {
      const d = saker[i], syns = dekor.iBild(s);
      stil(d, { display: syns ? "" : "none" });
      if (!syns) return;
      const { x, z } = dekor.lage(s), p = punkt({ x, y: BLOCK_BOTTEN, z }), skala = (s.s * p.skala) / U;
      const bredd = skala * (Math.cos(s.vrid) < 0 ? -1 : 1); // varannan är spegelvänd
      stil(d, {
        transform: `translate(${r1(p.x)}px, ${r1(p.y)}px) scale(${r3(bredd)}, ${r3(skala * s.hojd)})`,
        opacity: String(Math.round(Math.min(1, (1 - dekor.dis(p.djup)) / TATT) * 50) / 50), zIndex: String(1000 + Math.round(z * 10)),
      });
    });
  }

  function ritaPlask(p) {
    stil(ring, { display: p ? "" : "none" });
    for (const d of droppar) stil(d, { display: p && !lugnt ? "" : "none" });
    if (!p) return;
    const u = p.t / PLASK_TID, m = punkt({ x: p.x, y: BLOCK_BOTTEN, z: p.z });
    stil(ring, { transform: `translate(${r1(m.x)}px, ${r1(m.y)}px) scale(${((0.9 + 1.5 * u) * m.skala) / U})`, opacity: String(0.9 * (1 - u)) });
    if (!lugnt) droppar.forEach((d, i) => {
      const q = droppe(i, p.t), s = punkt({ x: p.x + q.x, y: q.y, z: p.z + q.z });
      stil(d, { transform: `translate(${r1(s.x)}px, ${r1(s.y)}px) scale(${s.skala / U})`, opacity: q.y < BLOCK_BOTTEN ? "0" : "1" });
    });
  }

  function rita() {
    satBiom();
    ritaHav();
    ritaSaker();
    const { dyk = 0, platt: { rorlig } } = biomen[ritat];
    bana.block.forEach((b, i) => {
      const d = block[i];
      d.lagg(b.iBruk ? b : null, -(b.lut + dyk * b.dyk));
      if (!b.iBruk) return;
      stil(d.sken, { opacity: String(Math.round(b.lyser * 65) / 100) });
      if (rorlig) stil(d.rorlig, { transform: `rotate(${r1(rorlig.vinkel * b.titt * GRAD)}deg)`, transformOrigin: rorlig.led.map((v) => `${v}px`).join(" ") });
    });
    const plattform = bana.o;
    o.lagg(plattform.syns ? plattform : null);
    flagga.lagg(bana.flagga);
    ritaPlask(bana.plask);
    const { fot, lyft, vand } = bana;
    figur.lagg(fot.y > -2 ? { ...fot, y: fot.y + BLOCK_TOPP } : null);
    stil(kropp, { transform: `translateY(${r1(platt(0, lyft, 0)[1] * U)}px) rotate(${r1(vand * 0.16 * GRAD)}deg)` });
    stil(skugga, { opacity: String(Math.round((1 - 0.35 * lyft) * 100) / 100) });
  }
  if (bana.kam.vy) rita(); // banan är redan igång: bytet från 3D syns inte som en tom ruta

  const { storlek, start, nyFraga, markera, hoppa, ratt, fel, visaO, hoppaTillO, rutor } = bana;
  return {
    bana, storlek, start, nyFraga, markera, hoppa, ratt, fel, visaO, hoppaTillO, rutor,
    el,
    ruta(dt) {
      bana.stega(dt);
      rita();
    },
    stada() { el.remove(); },
  };
}
