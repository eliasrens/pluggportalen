// ============================================================================
// Rummet i 3D (#1043): figuren som bär något går undan för möblerna, så att saken inte hamnar i dem. Ren geometri.
//
//   const undan = skapaUndan({ lugnt })
//   undan.stega({ p, rot, sak, lador, golv, dt }) → { x, z, ror }    dit figuren ritas, och om den flyttas just nu
//       sak    lådan runt det den bär, från figurens mitt: { x0, x1, z0, z1, y0 }. null = inget, och då är svaret p
//       lador  möblerna ur lasSaker (rum-nara.js)     golv = skapaGolv(rum)
//   undan.flytta()      nästa steg är den på plats direkt
//
// Bara det som ritas flyttas. Var figuren får gå, vad den når och vart kameran ser räknas från p som vanligt, så ingen
// springa blir smalare. Ryms saken ingenstans väljs platsen där den går minst in i möblerna.
// ============================================================================

import { arDjur } from "./rum-ledigt.js";

const LANGST = 0.9; // meter: längre än så går den aldrig undan
const DELAR = [0.25, 0.5, 0.75, 1];
const TAKT = 12; // så mjukt glider den undan och tillbaka
const SEDAN = [0.15, 0.3]; // sekunder framåt den ser sig för, så att saken är undan innan möbeln kommer
const BAKAT = 2, BYTA = 0.5; // vad det kostar att gå bakåt, och att byta plats, mot en meter åt sidan

/** Lådan runt saken när figuren är vriden. */
function runt({ x0, x1, z0, z1 }, rot) {
  const [s, c] = [Math.sin(rot), Math.cos(rot)], horn = [[x0, z0], [x0, z1], [x1, z0], [x1, z1]];
  const x = horn.map(([a, b]) => a * c + b * s), z = horn.map(([a, b]) => b * c - a * s);
  return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
}

/**
 * Den kortaste vägen undan: { x, z }.
 * sedan = platserna figuren snart är på, så att den hinner undan i tid. hall = { x, z } åt vilket håll den går: då går den
 * hellre åt sidan än bakåt. nu = så långt undan den är redan, så att den inte byter sida i onödan.
 */
export function vagUndan(p, rot, sak, lador, golv, { sedan = [], hall = { x: 0, z: 0 }, nu = null } = {}) {
  const ruta = runt(sak, rot), platser = [p, ...sedan], rutor = platser.map((q) => ruta.map((v, i) => v + (i % 2 ? q.z : q.x)));
  const nara = lador.filter((l) => !arDjur(l.nyckel) && l.y1 > sak.y0 && rutor.some(([x0, z0, x1, z1]) => l.x0 < x1 + LANGST && l.x1 > x0 - LANGST && l.z0 < z1 + LANGST && l.z1 > z0 - LANGST));
  const inne = (dx, dz) => rutor.reduce((sum, [x0, z0, x1, z1]) => nara.reduce((s, l) => s + Math.max(0, Math.min(x1 + dx - l.x0, l.x1 - x0 - dx, z1 + dz - l.z0, l.z1 - z0 - dz)), sum), 0);
  if (inne(0, 0) < 1e-9) return { x: 0, z: 0 };
  const pris = (x, z) => 100 * inne(x, z) + Math.hypot(x, z) + BAKAT * Math.max(0, -(x * hall.x + z * hall.z)) + (nu ? BYTA * Math.hypot(x - nu.x, z - nu.z) : 0);
  const at = (a, b, k) => [...new Set([0, ...nara.flatMap((l) => rutor.flatMap((r) => [l[a] - r[k + 2], l[b] - r[k]]))])].filter((v) => Math.abs(v) <= LANGST);
  let bast = { x: 0, z: 0, pris: pris(0, 0) };
  const djupt = at("z0", "z1", 1);
  for (const x of at("x0", "x1", 0)) for (const z of djupt) if (Math.hypot(x, z) <= LANGST) for (const del of DELAR) {
    const [dx, dz] = [x * del, z * del];
    if (!platser.every((q) => golv.fri(q.x + dx, q.z + dz))) break; // aldrig genom en möbel till andra sidan
    const nytt = pris(dx, dz);
    if (nytt < bast.pris - 1e-9) bast = { x: dx, z: dz, pris: nytt };
  }
  return { x: bast.x, z: bast.z };
}

export function skapaUndan({ lugnt }) {
  let nu = { x: 0, z: 0 }, fore = null;
  return {
    flytta() { nu = { x: 0, z: 0 }; fore = null; },
    stega({ p, rot, sak, lador, golv, dt }) {
      let mal = { x: 0, z: 0 };
      if (sak) {
        const [vx, vz] = fore && dt > 0 ? [(p.x - fore.x) / dt, (p.z - fore.z) / dt] : [0, 0], fart = Math.hypot(vx, vz);
        mal = vagUndan(p, rot, sak, lador, golv, fart > 0.01
          ? { sedan: SEDAN.map((t) => golv.ga(p, vx * t, vz * t)), hall: { x: vx / fart, z: vz / fart }, nu } : { nu });
      }
      const kvar = Math.hypot(mal.x - nu.x, mal.z - nu.z), k = lugnt || !fore || kvar < 0.002 ? 1 : 1 - Math.exp(-TAKT * dt);
      nu = { x: nu.x + (mal.x - nu.x) * k, z: nu.z + (mal.z - nu.z) * k };
      fore = { x: p.x, z: p.z };
      return { x: p.x + nu.x, z: p.z + nu.z, ror: kvar > 0 };
    },
  };
}
