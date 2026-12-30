// ============================================================================
// Havshoppet (#968): enkla former som biomen bygger sina block och öar av.
//
// I 3D: listor med { geo, farg, pos?, vrid?, skala? } till slaIhop (tre/geometri.js).
// I 2D-RESERVEN (#970): samma mått ritade som SVG med svgAv, sedda från samma håll som
// 3D-kameran. (0, 0) är blockets mitt i höjd med 0, y växer nedåt, 1 = en enhet i 3D.
// ============================================================================

import { BLOCK_BOTTEN, LUTNING } from "../hopp-vy.js";

const KONTUR = "#3b3350"; // art-style.js
const SIN = Math.sin(LUTNING), COS = Math.cos(LUTNING);

/**
 * En platt skiva med oregelbunden kant.
 * @param {Array<[number, number]>} kant  hörnen [x, z] uppifrån
 */
export function skiva(T, kant, botten, topp) {
  const form = new T.Shape(kant.map(([x, z]) => new T.Vector2(x, -z)));
  return new T.ExtrudeGeometry(form, { depth: topp - botten, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, botten, 0);
}

export const skala = (kant, k, kz = k) => kant.map(([x, z]) => [x * k, z * kz]);

/** Skivor staplade på varandra: [{ kant, botten, topp, farg }]. Samma lista går till svgAv. */
export const skivor = (T, lista) => lista.map(({ kant, botten, topp, farg }) => ({ geo: skiva(T, kant, botten, topp), farg }));

/** En rund skiva på himlen, vänd mot kameran: solen eller månen. */
export const rundel = (T, x, y, z, r, farg) => ({ geo: new T.CircleGeometry(r, 24), farg, pos: [x, y, z] });

/** Skummet runt foten på en sak i vattnet: en ljus fläck med ojämn kant, och en smal ring utanför. */
const SKUM = [1, 0.88, 0.97, 0.9, 1, 0.86, 0.95, 0.9, 0.98, 0.87];
const skumkant = (rx, rz) => SKUM.map((k, i) => {
  const v = (i / SKUM.length) * 2 * Math.PI;
  return [rx * k * Math.cos(v), rz * k * Math.sin(v)];
});
const SKUM_INRE = 0.84;
/** Platt på vattnet (y = 0) och ogenomskinligt, så att det inte kostar mer än ytan. */
export const skum = (T, rx, rz, farg, ring) => [[1, ring, 0.02], [SKUM_INRE, farg, 0.04]].map(([k, f, y]) => (
  { geo: new T.ShapeGeometry(new T.Shape(skumkant(rx * k, rz * k).map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2), farg: f, pos: [0, y, 0] }));
export const skumPlatt = (rx, rz, farg, ring) => [[1, ring], [SKUM_INRE, farg]].map(([k, f]) => ({ form: skumkant(rx * k, rz * k).map(([x, z]) => [x, z * SIN]), farg: f }));

/** Punkten (x, y, z) i 3D → [x, y] i SVG:n. */
export const platt = (x, y, z) => [x, z * SIN - y * COS];

/** Det konvexa höljet runt punkterna, i ordning runt kanten. */
function holje(punkter) {
  const p = [...punkter].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const halva = (lista) => {
    const ut = [];
    for (const q of lista) {
      while (ut.length > 1) {
        const [a, b] = ut.slice(-2);
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        ut.pop();
      }
      ut.push(q);
    }
    return ut.slice(0, -1);
  };
  return [...halva(p), ...halva(p.reverse())];
}

const hex = (farg) => `#${farg.toString(16).padStart(6, "0")}`;
const tal = (v) => String(Math.round(v * 1000) / 1000);
const polygon = (punkter, stil) => `<polygon points="${punkter.map((q) => q.map(tal).join(",")).join(" ")}" ${stil}/>`;

/** En del av bilden → [form] eller [sidan, ovansidan]: { rita(stil), farg, egen? }. egen = har en egen kontur, så att en sak på ön syns. */
function ritdelar(d) {
  if (d.klot) {
    const [x, y] = platt(...d.klot), [rx, ry, rz] = d.radie;
    return [{ rita: (stil) => `<ellipse cx="${tal(x)}" cy="${tal(y)}" rx="${tal(rx)}" ry="${tal(Math.hypot(ry * COS, rz * SIN))}" ${stil}/>`, farg: d.farg, egen: true }];
  }
  if (d.form) return [{ rita: (stil) => polygon(d.form, stil), farg: d.farg }];
  const botten = Math.max(d.botten, BLOCK_BOTTEN - 0.02); // resten är under vattnet
  if (d.topp <= botten) return [];
  const uppe = d.kant.map(([x, z]) => platt(x, d.topp, z));
  const nere = (d.fot || d.kant).map(([x, z]) => platt(x, botten, z));
  return [
    { rita: (stil) => polygon(holje([...uppe, ...nere]), stil), farg: d.sida ?? d.farg },
    { rita: (stil) => polygon(uppe, stil), farg: d.farg },
  ];
}

/**
 * Delarna som SVG-kod, den första längst bak:
 *   { kant, botten, topp, farg, sida?, fot? }  en skiva. sida = sidans färg, fot = kanten nedtill om den är en annan
 *   { klot: [x, y, z], radie: [x, y, z], farg }
 *   { form: [[x, y]], farg }                   hörnen direkt i SVG:n
 * @param {boolean} [kontur]  mörk kant runt om
 */
export function svgAv(delar, kontur = true) {
  const alla = delar.flatMap(ritdelar);
  const kant = kontur ? alla.map((d) => d.rita(`fill="${KONTUR}" stroke="${KONTUR}" stroke-width="0.1" stroke-linejoin="round"`)) : [];
  const fyll = (d) => `fill="${hex(d.farg)}"${kontur && d.egen ? ` stroke="${KONTUR}" stroke-width="0.05"` : ""}`;
  return [...kant, ...alla.map((d) => d.rita(fyll(d)))].join("");
}
