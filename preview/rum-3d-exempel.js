// Exempelrum för förhandsvisningen av 3D-rummet (#1010), och för testerna som räknar ritanrop.
// Samma form som `saker` ur lasRum3d: { nyckel: { x, z, r } | { vagg, u, y } | { pa, x, z, r } }.
import { GRUPPER, harRecept, receptFor } from "../src/rum3d/recept.js";
import { RUM_MATT, RUTA } from "../src/rum3d/rum-tal.js";
import { vaggLangd } from "../src/rum3d/rum-plats.js";

/** Skissens rum, och resten av dess katalog (22 saker, och en växt till). TV:n flyttas lite för matbordet. */
const SKISSEN = {
  tavla: { vagg: 1, u: 0.75, y: 1.75 }, "poster-varld": { vagg: 0, u: -2.75, y: 1.75 }, vaggklocka: { vagg: 0, u: 2.25, y: 2 },
  matta: { x: 0.25, z: 0, r: 0 }, soffa: { x: 0.25, z: -2.5, r: 0 }, tv: { x: 0.25, z: 1.75, r: 2 }, lampa: { x: 1.75, z: -2.75, r: 0 },
  sang: { x: -3.25, z: -1.75, r: 0 }, nattduksbord: { x: -2.25, z: -2.75, r: 0 }, lavalampa: { pa: "nattduksbord", x: 0, z: 0, r: 0 },
  bokhylla: { x: 3.75, z: -0.75, r: 3 }, skrivbord: { x: -3.25, z: 1.75, r: 1 }, dator: { pa: "skrivbord", x: 0, z: 0, r: 0 },
  stol: { x: -2.25, z: 1.75, r: 0 }, krukvaxt: { x: 3.75, z: -2.75, r: 0 }, nallebjorn: { x: -3.75, z: -0.25, r: 0 }, fatolj: { x: 2.5, z: 1.5, r: 3 },
};
const RESTEN = {
  byra: { x: 2.5, z: -2.75, r: 0 }, akvarium: { pa: "byra", x: 0, z: 0, r: 0 }, kylskap: { x: 3.5, z: 0.5, r: 3 },
  tv: { x: 0.75, z: 1.75, r: 2 }, matbord: { x: -1, z: 2.25, r: 0 }, sittpuff: { x: -1.5, z: 0.5, r: 0 },
  "krukvaxt#2": { x: -3.75, z: 2.75, r: 0 },
};

const I_RUMMET = new Set([...Object.keys(GRUPPER.rummet), ...Object.keys(GRUPPER.agg), ...Object.keys(GRUPPER.pokaler)]);
export const ALLA_SAKER = Object.values(GRUPPER).flatMap(Object.keys).filter((id) => !I_RUMMET.has(id));
export const MED_RECEPT = ALLA_SAKER.filter(harRecept);

/** Ställer in så många av sakerna som får plats, bakifrån och fram. Småsaker hamnar på ett bord när det finns ett ledigt. */
export function mobleraSjalv(matt, ids) {
  const saker = {}, golv = [], vaggar = [0, 1, 2, 3].map(() => []), bord = [], antal = {};
  const krockar = (lista, x, z, b, d) => lista.some(([a, c, w, h]) => Math.abs(x - a) < (b + w) / 2 - 0.01 && Math.abs(z - c) < (d + h) / 2 - 0.01);
  function plats(id, r) {
    const { yta: [b, d], sort, hojd } = r;
    if (sort === "vagg") {
      for (const vagg of [0, 1, 2, 3]) for (let u = -vaggLangd(matt, vagg) / 2 + b / 2; u <= vaggLangd(matt, vagg) / 2 - b / 2; u += 0.25) {
        const y = 1.75;
        if (vagg === 0 && Math.abs(u) < (b + 1.5) / 2) continue; // fönstret
        if (vagg === 1 && Math.abs(u + 2) < (b + 1) / 2) continue; // dörren
        if (krockar(vaggar[vagg], u, y, b, hojd)) continue;
        vaggar[vagg].push([u, y, b, hojd]);
        return { vagg, u, y };
      }
      return null;
    }
    if (sort === "smasak" && bord.length) return { pa: bord.shift(), x: 0, z: 0, r: 0 };
    if (sort === "matta") return { x: 0, z: 0, r: 0 };
    for (let z = -matt.d / 2 + d / 2; z <= matt.d / 2 - d / 2; z += RUTA) for (let x = -matt.b / 2 + b / 2; x <= matt.b / 2 - b / 2; x += RUTA) {
      if (krockar(golv, x, z, b, d)) continue;
      golv.push([x, z, b, d]);
      return { x, z, r: 0 };
    }
    return null;
  }
  for (const id of ids) {
    const r = receptFor(id), p = plats(id, r);
    if (!p) continue;
    antal[id] = (antal[id] ?? 0) + 1;
    const nyckel = antal[id] > 1 ? `${id}#${antal[id]}` : id;
    saker[nyckel] = p;
    if (r.bord) bord.push(nyckel);
  }
  return saker;
}

/** Fyller på med små saker tills det är `antal`. */
function fyll(matt, ids, antal) {
  const sma = ["nattduksbord", "lavalampa", "stol", "krukvaxt", "nattduksbord", "nallebjorn", "lampa", "vaggklocka"];
  const lista = ids.slice(0, antal);
  for (let i = 0; lista.length < 200; i++) lista.push(sma[i % sma.length]);
  return Object.fromEntries(Object.entries(mobleraSjalv(matt, lista)).slice(0, antal));
}

/** @param {{ litet?: boolean, antal?: number, blandat?: boolean }} o  blandat = också saker utan recept */
export function exempelRum({ litet = false, antal = 23, blandat = false, paletteId = "persika", golv = "tragolv" } = {}) {
  const storlek = litet ? "litet" : "normal", matt = RUM_MATT[storlek];
  const saker = antal === 0 ? {}
    : antal === 23 && !litet && !blandat ? { ...SKISSEN, ...RESTEN }
      : fyll(matt, blandat ? [...ALLA_SAKER].sort((a, b) => receptFor(a).yta[0] * receptFor(a).yta[1] - receptFor(b).yta[0] * receptFor(b).yta[1]) : MED_RECEPT, antal);
  return { index: 0, storlek, matt, paletteId, golv, fonster: null, fonster2d: null, saker, djur: {} };
}

/** Rummet precis som skissen öppnar, för jämförelsen. */
export const skissRum = () => ({ ...exempelRum(), saker: { ...SKISSEN } });
