// ============================================================================
// Rummet i 3D (#1011): var det finns plats. Ren geometri, ingen DOM och inget three.
//
// `rum` är ett rum ur lasRum3d. En `punkt` är sakens mitt i rummet: { x, z, r } på golvet,
// { vagg, u, y } på en vägg. `utan` är nyckeln som flyttas just nu och därför inte räknas.
//
//   prova(rum, id, punkt, utan)   → { ok, plats, punkt }  fäst i rutnätet. En småsak hamnar på bordet under punkten
//   ledigPlats(rum, id, { nara, utan, r }) → plats | null   närmast `nara`, annars där saken brukar stå
//   vriden(rum, nyckel)           → plats | null   ett kvartsvarv. Finns det inte plats flyttas saken lite
//   punktFor(rum, nyckel)         → punkt för en sak som redan står framme
//   vagFri(rum)                   → går det att gå från dörren till mitten, och till dörren till nästa rum?
//   golvHinder(rum)               → [{ nyckel, yta: [x0, z0, x1, z1] }]  det figuren inte kan gå igenom
//   krockar(rum)                  → [[nyckel, nyckel]]  allt som står i vägen för något annat
//
// Reglerna: mattor krockar bara med mattor. Möbler och småsaker på golvet krockar med varandra. Ett djur får inte ställas
// i en möbel eller i ett annat djur, men det är aldrig i vägen för en möbel: det går undan (djur-gang.js).
// En småsak på en möbel ska få plats på den. Hörnen på en rund skiva räknas inte, men det som redan står där står kvar.
// Väggsaker krockar med varandra, fönstret och dörren.
// Djur har nyckeln `djur:<id>` här och i scenen, och fönstret `fonster`.
// ============================================================================

import { itemIdFromKey } from "../shop-items.js";
import { receptFor } from "./recept.js";
import { dorrGolv, rumDorrar } from "./rum-dorrar.js";
import { fonsterPlats, platsIRum, platsPaMobel, vaggLangd } from "./rum-plats.js";
import { GANG, RUTA, VAGG_STEG } from "./rum-tal.js";

const EPS = 1e-6;
const VAGG_HOJD = 1.6; // hit hängs en väggsak när eleven inte pekat
const CELL = 0.25;
const NARA_MITTEN = 1.25;

export const FONSTER = "fonster";
// Djurens id kan ha ett #, som i en saks nyckel betyder löpnummer. Därför ~ här.
export const djurNyckel = (id) => `djur:${id.replaceAll("#", "~")}`;
export const arDjur = (nyckel) => nyckel.startsWith("djur:");
export const djurId = (nyckel) => nyckel.slice(5).replaceAll("~", "#");

export const receptAv = (nyckel) => receptFor(itemIdFromKey(nyckel));
export const arVaggsak = (nyckel) => receptAv(nyckel).sort === "vagg";

const klamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fast = (v, steg, minst, storst) => klamp(minst + Math.round((v - minst) / steg) * steg, minst, storst);
const matten = ([b, d], r = 0) => (r % 2 ? [d, b] : [b, d]);
const yta = (id, { x, z, r }) => {
  const [b, d] = matten(receptAv(id).yta, r);
  return [x - b / 2, z - d / 2, x + b / 2, z + d / 2];
};
const vaggYta = (id, { u, y }) => {
  const { yta: [b], hojd } = receptAv(id);
  return [u - b / 2, y - hojd / 2, u + b / 2, y + hojd / 2];
};
const over = (a, b) => a[0] < b[2] - EPS && b[0] < a[2] - EPS && a[1] < b[3] - EPS && b[1] < a[3] - EPS;
const inuti = (a, b) => a[0] >= b[0] - EPS && a[1] >= b[1] - EPS && a[2] <= b[2] + EPS && a[3] <= b[3] + EPS;
const golvet = ({ b, d }) => [-b / 2, -d / 2, b / 2, d / 2];

/** Lagret saken ligger i: bara saker i samma lager kan stå i vägen för varandra. */
function lager(nyckel, plats) {
  if ("vagg" in plats) return `vagg${plats.vagg}`;
  if (plats.pa) return `pa:${plats.pa}`;
  return receptAv(nyckel).sort === "matta" ? "matta" : "golv";
}

/** Allt i rummet som tar plats: [{ nyckel, lager, yta }]. Dörrarna är med på sina väggar. */
function allt(rum, utan) {
  const ut = [];
  const lagg = (nyckel, plats, ytan) => { if (nyckel !== utan) ut.push({ nyckel, lager: lager(nyckel, plats), yta: ytan }); };
  for (const [n, p] of Object.entries(rum.saker)) lagg(n, p, "vagg" in p ? vaggYta(n, p) : yta(n, platsIRum(rum.saker, n)));
  for (const [id, p] of Object.entries(rum.djur)) lagg(djurNyckel(id), p, yta(djurNyckel(id), p));
  const fonster = fonsterPlats(rum);
  if (fonster) lagg(FONSTER, fonster, vaggYta(FONSTER, fonster));
  for (const { nyckel, plats } of rumDorrar(rum)) lagg(nyckel, plats, vaggYta("dorr", plats));
  return ut;
}

const barYta = (rum, plats) => {
  if ("vagg" in plats) return [-vaggLangd(rum.matt, plats.vagg) / 2, 0, vaggLangd(rum.matt, plats.vagg) / 2, rum.matt.h];
  return plats.pa ? yta(plats.pa, rum.saker[plats.pa]) : golvet(rum.matt);
};

function ledigt(rum, id, plats, ytan, utan) {
  const mitt = lager(id, plats);
  return inuti(ytan, barYta(rum, plats)) && !allt(rum, utan).some((s) => s.lager === mitt && over(s.yta, ytan) && (arDjur(id) || !arDjur(s.nyckel)));
}

/** Möbeln med skiva under punkten. */
function bordUnder(rum, { x, z }, utan) {
  return Object.keys(rum.saker).find((n) => {
    const p = rum.saker[n];
    if (n === utan || p.pa || "vagg" in p || receptAv(n).bord == null) return false;
    const [x0, z0, x1, z1] = yta(n, p);
    return x >= x0 && x <= x1 && z >= z0 && z <= z1;
  });
}

/** På en rund skiva är hörnen luft. Varje ruta som saken [b, d] täcker ska ha sin mitt en bit innanför kanten. */
const RUND_KANT = 0.9;
function paSkivan(rum, bord, { x, z }, [b, d]) {
  const { yta: [bb, bd], rundSkiva } = receptAv(bord);
  if (!rundSkiva) return true;
  for (let i = RUTA / 2; i < b; i += RUTA) for (let j = RUTA / 2; j < d; j += RUTA) {
    const p = platsPaMobel(rum.saker[bord], { x: x - b / 2 + i, z: z - d / 2 + j });
    if (Math.hypot(p.x / bb, p.z / bd) * 2 > RUND_KANT) return false;
  }
  return true;
}

export function prova(rum, id, punkt, utan = null) {
  const { yta: matt, sort, hojd } = receptAv(id);
  if (sort === "vagg") {
    const halv = vaggLangd(rum.matt, punkt.vagg) / 2, b = matt[0];
    const plats = {
      vagg: punkt.vagg,
      u: fast(punkt.u - b / 2, VAGG_STEG, -halv, halv - b) + b / 2,
      y: fast(punkt.y - hojd / 2, VAGG_STEG, 0, rum.matt.h - hojd) + hojd / 2,
    };
    return { ok: ledigt(rum, id, plats, vaggYta(id, plats), utan), plats, punkt: plats };
  }
  const r = arDjur(id) ? 0 : punkt.r || 0, [b, d] = matten(matt, r);
  const bord = sort === "smasak" ? bordUnder(rum, punkt, utan) : null;
  const [x0, z0, x1, z1] = bord ? yta(bord, rum.saker[bord]) : golvet(rum.matt);
  const mitt = {
    x: fast(punkt.x - b / 2, RUTA, x0, Math.max(x0, x1 - b)) + b / 2,
    z: fast(punkt.z - d / 2, RUTA, z0, Math.max(z0, z1 - d)) + d / 2,
    r,
  };
  const plats = bord ? { pa: bord, ...platsPaMobel(rum.saker[bord], mitt) } : arDjur(id) ? { x: mitt.x, z: mitt.z } : mitt;
  const ok = (!bord || paSkivan(rum, bord, mitt, [b, d])) && ledigt(rum, id, plats, yta(id, mitt), utan);
  return { ok, plats, punkt: mitt };
}

export function punktFor(rum, nyckel) {
  if (nyckel === FONSTER) return fonsterPlats(rum);
  if (arDjur(nyckel)) return rum.djur[djurId(nyckel)] ? { ...rum.djur[djurId(nyckel)], r: 0 } : null;
  const p = rum.saker[nyckel];
  return p && ("vagg" in p ? p : platsIRum(rum.saker, nyckel));
}

/** Alla mittpunkter i rutnätet inom ytan, närmast först enligt `kostar`. */
function punkter([x0, z0, x1, z1], [b, d], r, kostar) {
  const ut = [];
  for (let x = x0 + b / 2; x <= x1 - b / 2 + EPS; x += RUTA) {
    for (let z = z0 + d / 2; z <= z1 - d / 2 + EPS; z += RUTA) ut.push({ x, z, r });
  }
  return ut.map((p) => [kostar(p), p]).sort((p, q) => p[0] - q[0]).map(([, p]) => p);
}

const avstandTill = (nara) => (p) => Math.hypot(p.x - nara.x, p.z - nara.z);

function ledigVagg(rum, id, nara, utan) {
  const { yta: [b], hojd } = receptAv(id);
  const start = nara ?? { vagg: 0, u: 0, y: VAGG_HOJD };
  for (const vagg of [start.vagg, ...[0, 1, 3, 2].filter((v) => v !== start.vagg)]) {
    const halv = vaggLangd(rum.matt, vagg) / 2, ut = [];
    for (let u = -halv + b / 2; u <= halv - b / 2 + EPS; u += VAGG_STEG) {
      for (let y = hojd / 2; y <= rum.matt.h - hojd / 2 + EPS; y += VAGG_STEG) {
        ut.push([Math.abs(u - (vagg === start.vagg ? start.u : 0)) + 2 * Math.abs(y - start.y), { vagg, u, y }]);
      }
    }
    const ledig = ut.sort((p, q) => p[0] - q[0]).find(([, p]) => prova(rum, id, p, utan).ok);
    if (ledig) return ledig[1];
  }
  return null;
}

/** Med saken på plats: hur rummet ser ut. */
const med = (rum, id, plats, utan) => {
  const saker = { ...rum.saker };
  if (utan) delete saker[utan];
  return { ...rum, saker: { ...saker, [`${id}#prov`]: plats } };
};

export function ledigPlats(rum, id, { nara = null, utan = null, r = 0 } = {}) {
  const { yta: matt, sort } = receptAv(id);
  if (sort === "vagg") return ledigVagg(rum, id, nara, utan);
  const mitten = nara ?? { x: 0, z: 0 };
  // Småsaker ställs helst på en möbel.
  if (sort === "smasak" && !nara) {
    const bord = Object.keys(rum.saker).filter((n) => n !== utan && !rum.saker[n].pa && !("vagg" in rum.saker[n]) && receptAv(n).bord != null);
    for (const n of bord.sort((a, b) => avstandTill(mitten)(rum.saker[a]) - avstandTill(mitten)(rum.saker[b]))) {
      for (const varv of [rum.saker[n].r, rum.saker[n].r + 1]) {
        const ledig = punkter(yta(n, rum.saker[n]), matten(matt, varv), varv % 4, avstandTill(rum.saker[n]))
          .map((p) => prova(rum, id, p, utan)).find((p) => p.ok && p.plats.pa === n);
        if (ledig) return ledig.plats;
      }
    }
  }
  // En möbel ställs helst längs den bakre väggen, mattor och djur mitt i rummet.
  const langsVaggen = !nara && sort !== "matta" && !arDjur(id);
  const kostar = langsVaggen ? (p) => p.z * 2 + Math.abs(p.x) : avstandTill(mitten);
  const halla = langsVaggen && vagFri(rum);
  let reserv = null;
  for (const varv of arDjur(id) ? [0] : [r, (r + 1) % 4]) {
    for (const punkt of punkter(golvet(rum.matt), matten(matt, varv), varv, kostar)) {
      const p = prova(rum, id, punkt, utan);
      if (!p.ok || p.plats.pa) continue;
      if (!halla || vagFri(med(rum, id, p.plats, utan))) return p.plats;
      reserv ??= p.plats;
    }
  }
  return reserv;
}

export function vriden(rum, nyckel) {
  const nu = punktFor(rum, nyckel);
  if (!nu || "vagg" in nu || arDjur(nyckel)) return null;
  const r = (nu.r + 1) % 4, [b, d] = matten(receptAv(nyckel).yta, r);
  // En möbel med udda skillnad mellan sidorna hamnar en halv ruta fel. Den går åt ena hållet
  // vartannat varv och tillbaka nästa, så att fyra kvartsvarv slutar där de började.
  const halvt = r % 2 ? Math.floor : Math.ceil;
  const kant = (v, s) => halvt((v - s / 2) / RUTA + (r % 2 ? EPS : -EPS)) * RUTA + s / 2;
  const mal = { x: kant(nu.x, b), z: kant(nu.z, d), r };
  const under = rum.saker[nyckel].pa ?? null;
  const omraden = under ? yta(under, rum.saker[under]) : golvet(rum.matt);
  const narmast = punkter(omraden, [b, d], r, avstandTill(mal)).filter((p) => avstandTill(mal)(p) <= 1.5);
  const ledig = [mal, ...narmast].map((p) => prova(rum, nyckel, p, nyckel)).find((p) => p.ok && (p.plats.pa ?? null) === under);
  return ledig?.plats ?? null;
}

/** Djuren räknas inte: de stänger aldrig in eleven. */
export const golvHinder = (rum) => allt(rum).filter((s) => s.lager === "golv" && !arDjur(s.nyckel));

export function vagFri(rum) {
  const { b, d } = rum.matt, { luft } = GANG;
  const hinder = golvHinder(rum).map(({ yta: [x0, z0, x1, z1] }) => [x0 - luft, z0 - luft, x1 + luft, z1 + luft]);
  const nx = Math.round(b / CELL), nz = Math.round(d / CELL);
  const mitt = (i, j) => [(i + 0.5) * CELL - b / 2, (j + 0.5) * CELL - d / 2];
  const fri = (i, j) => {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return false;
    const [x, z] = mitt(i, j);
    return !hinder.some((h) => x > h[0] + EPS && x < h[2] - EPS && z > h[1] + EPS && z < h[3] - EPS);
  };
  const [dorr, ...andra] = rumDorrar(rum).map(({ plats }) => dorrGolv(rum.matt, plats));
  const ko = [], sedda = new Set();
  const lagg = (i, j) => {
    const n = i * nz + j;
    if (sedda.has(n) || !fri(i, j)) return;
    sedda.add(n);
    ko.push([i, j]);
  };
  const vidDorr = (i, j, p) => i === (p.x < 0 ? 0 : nx - 1) && Math.abs(mitt(i, j)[1] - p.z) < receptFor("dorr").yta[0] / 2;
  for (let j = 0; j < nz; j++) if (vidDorr(0, j, dorr)) lagg(0, j);
  const mal = [(i, j) => Math.hypot(...mitt(i, j)) <= NARA_MITTEN, ...andra.map((p) => (i, j) => vidDorr(i, j, p))];
  for (const [i, j] of ko) {
    for (let k = mal.length; k--;) if (mal[k](i, j)) mal.splice(k, 1);
    if (!mal.length) return true;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lagg(i + di, j + dj);
  }
  return false;
}

export function krockar(rum) {
  const saker = allt(rum), ut = [];
  saker.forEach((a, i) => {
    for (const b of saker.slice(i + 1)) if (a.lager === b.lager && arDjur(a.nyckel) === arDjur(b.nyckel) && over(a.yta, b.yta)) ut.push([a.nyckel, b.nyckel]);
  });
  return ut;
}
