// ============================================================================
// Rummet i 3D (#1018): djurens promenader. Ren logik, ingen DOM och inget three.
//
//   const gang = skapaDjurgang({ matten, lugnt, slump })
//     matten(nyckel) → { bredd, gar }    hur brett djuret är, och om det går (ägg och draken står still)
//   gang.platser(rum) → { id: { x, z } }   var djuren i rummet är just nu. Läses varje gång rummet kan ha ändrats
//   gang.plats(nyckel), gang.riktning(nyckel), gang.gar(nyckel)
//   gang.stall(nyckel, rum, plats)         eleven har ställt djuret här
//   gang.stega(dt, { niva, star, figur, hungrig, mat, framme }) → rörde sig något djur?
//     niva = 0–2 (tre/niva.js). star(nyckel) → djuret ska stå still. figur = { x, z } | null, eleven i rummet
//     hungrig(nyckel), mat = [{ id, x, z }]     hungriga djur går till maten. framme(nyckel, matId) när de är där
//   gang.matFor(matId, nyckel)             maten är till det här djuret. Andra tar den bara om det inte kan eller vill
//   gang.slappMat(matId)                   gick det inte att äta: någon får försöka igen
//   gang.ledigVid(nyckel, undvik) → plats | null      en fri plats strax bredvid djuret
//   gang.naraGolv(p) → plats               närmaste plats på golvet
//
// Platserna finns bara här och sparas aldrig: `tre.djur` är där eleven ställde djuret, och där börjar det nästa gång.
// Djuren går runt möblerna (rutnätet i rum-golv.js). Rummet ritas bara när något rör sig, så djuren går i omgångar:
// en stund med promenader och sedan en stund då alla vilar. På en svag dator går ett i taget, och de vilar längre.
// ============================================================================

import { skapaGolv } from "./rum-golv.js";
import { arDjur, djurId, djurNyckel } from "./rum-ledigt.js";

const FART = 0.5, FART_MAT = 0.7; // meter i sekunden
const RAMP = 0.35, SAKTAST = 0.28; // mjuk start och mjukt stopp
const PAUS = [1.6, 5.2], LANG_PAUS = [6, 9.5], LANG_ANDEL = 0.18; // sekunder, som i 2D-rummet
// Per nivå: så länge går djuren, och så länge vilar alla sedan.
const OMGANG = [[5, 9], [10, 16], [10, 16]];
const VILA = [[20, 30], [9, 15], [9, 15]];
const SAMTIDIGT = [1, 2, 2];
const FORSOK = 14;
const SVANG = 1.5, KORTAST = 0.5; // en kort sväng, och kortaste promenaden
const FRI_FRAN_ELEV = 0.9;
const NAR_MATEN = 0.5; // så nära maten måste djuret kunna komma
const IGEN = 1.5; // sekunder innan ett djur letar väg till maten igen
const SMALT = { luft: 0.15, vagg: 0.3 };
const PROV = 0.08; // steget när en rak väg provas

const bort = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const klamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ruta = ({ x, z }) => `${Math.round(x * 4)},${Math.round(z * 4)}`;

/** Går det att gå rakt från a till b? */
function rakt(golv, a, b) {
  const delar = Math.max(1, Math.ceil(bort(a, b) / PROV));
  for (let i = 1; i <= delar; i++) if (!golv.fri(a.x + ((b.x - a.x) * i) / delar, a.z + ((b.z - a.z) * i) / delar)) return false;
  return true;
}

/** Allt golv som går att nå från `fran`: [{ x, z, fore }], närmast först. */
export function naaliga(golv, fran) {
  golv.natet ??= new Map([...golv.rutor()].map((r) => [ruta(r), r]));
  const start = [...golv.natet.values()].filter((r) => bort(r, fran) < 0.5).sort((a, b) => bort(a, fran) - bort(b, fran)).find((r) => rakt(golv, fran, r));
  if (!start) return [];
  const ko = [{ ...start, fore: null }], sedda = new Set([ruta(start)]);
  for (const r of ko) {
    for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const n = golv.natet.get(ruta({ x: r.x + dx, z: r.z + dz }));
      if (!n || sedda.has(ruta(n))) continue;
      sedda.add(ruta(n));
      ko.push({ ...n, fore: r });
    }
  }
  return ko;
}

/** Vägen dit som så få raka sträckor som möjligt. `mal` ur naaliga. */
export function vagTill(golv, fran, mal) {
  const steg = [];
  for (let r = mal; r; r = r.fore) steg.unshift({ x: r.x, z: r.z });
  const ut = [];
  for (let har = fran, i = 0; i < steg.length;) {
    let langst = i;
    for (let j = steg.length - 1; j > i; j--) if (rakt(golv, har, steg[j])) {
      langst = j;
      break;
    }
    ut.push((har = steg[langst]));
    i = langst + 1;
  }
  return ut;
}

export function skapaDjurgang({ matten = () => ({ bredd: 0.75, gar: true }), lugnt = false, slump = Math.random } = {}) {
  const alla = new Map(); // nyckel → det vi vet om djuret, också i rummen eleven inte är i
  const till = new Map(); // matens id → djuret som den lades fram till
  let rum = null, har = [], golven = new Map();
  let gar = true, kvar = OMGANG[2][1]; // omgången
  const mellan = ([a, b]) => a + slump() * (b - a);
  const paus = () => mellan(slump() < LANG_ANDEL ? LANG_PAUS : PAUS);
  const marke = (index, { x, z }) => [index, x, z].join();

  /** Golvet som djuret får gå på. Breda djur håller längre avstånd till möbler och väggar. */
  function golvFor(d, smalt = false) {
    const { bredd, gar: gaende } = d.matt;
    const luft = smalt ? SMALT : { luft: klamp(bredd * 0.4, SMALT.luft, 0.45), vagg: klamp(bredd / 2, SMALT.vagg, gaende ? 0.5 : rum.matt.b / 2 - 0.5) };
    const nyckel = [luft.luft, luft.vagg, d.matt.gar].join();
    if (!golven.has(nyckel)) {
      // Den som går går också runt dem som står still.
      const stilla = d.matt.gar ? har.filter((s) => s.klar && !s.matt.gar).map(({ p: { x, z }, matt }) => {
        const h = Math.max(0.3, matt.bredd * 0.4);
        return [x - h, z - h, x + h, z + h];
      }) : [];
      golven.set(nyckel, skapaGolv(rum, luft, stilla));
    }
    const golv = golven.get(nyckel);
    return smalt || golv.narmast(d.p) ? golv : golvFor(d, true);
  }

  const langs = (a, b) => ((a.matt.bredd + b.matt.bredd) / 2) * 0.8;

  /** Djuret kan stå i en möbel som just ställts dit, eller mitt i ett annat djur. */
  function rattaTill(d, ny) {
    const golv = golvFor(d, !ny), andra = har.filter((s) => s !== d && s.klar);
    const ledig = (p) => golv.fri(p.x, p.z) && (!ny || andra.every((s) => bort(s.p, p) >= langs(s, d)));
    if (!ledig(d.p)) {
      const platser = [...golv.rutor()].sort((a, b) => bort(a, d.p) - bort(b, d.p));
      d.p = platser.find(ledig) ?? golv.narmast(d.p) ?? d.p;
      d.vag = null;
    }
    d.klar = true;
    if (d.vag && ![d.p, ...d.vag].every((p, i, v) => !i || rakt(golv, v[i - 1], p))) stanna(d);
  }

  function stanna(d) {
    d.vag = d.mat = null;
    d.vila = paus();
  }

  function platser(nytt) {
    if (nytt !== rum) {
      rum = nytt;
      golven = new Map();
      har = Object.entries(rum.djur).map(([id, sparad]) => {
        const nyckel = djurNyckel(id), sista = marke(rum.index, sparad);
        let d = alla.get(nyckel);
        if (d?.sparad !== sista) alla.set(nyckel, (d = { nyckel, id, sparad: sista, p: { x: sparad.x, z: sparad.z }, vag: null, mat: null, vila: paus(), riktning: null }));
        d.ny = d.klar === undefined;
        d.klar = false;
        d.matt = matten(nyckel);
        return d;
      });
      // De som står still väljer plats först, så att de andra går runt dem.
      for (const d of [...har].sort((a, b) => a.matt.gar - b.matt.gar)) rattaTill(d, d.ny);
    }
    return Object.fromEntries(har.map((d) => [d.id, d.p]));
  }

  const upptaget = (d, p, faktor) => har.some((s) => s !== d && (bort(s.p, p) < langs(s, d) * faktor || (s.vag && bort(s.vag.at(-1), p) < langs(s, d) * faktor)));

  function borjaGa(d, vag, mat = null) {
    Object.assign(d, { vag, mat, gatt: 0 });
    return true;
  }

  function promenera(d, figur) {
    let golv = golvFor(d), nas = naaliga(golv, d.p);
    if (!nas.length) nas = naaliga((golv = golvFor(d, true)), d.p); // står trångt, till exempel vid maten
    const nara = nas.filter((r) => bort(r, d.p) < SVANG);
    for (let i = 0; i < FORSOK; i++) {
      const ur = i % 2 ? nas : nara, mal = ur[Math.floor(slump() * ur.length)];
      if (!mal || bort(mal, d.p) < KORTAST || upptaget(d, mal, 1.1) || (figur && bort(mal, figur) < FRI_FRAN_ELEV)) continue;
      return borjaGa(d, vagTill(golv, d.p, mal));
    }
    d.vila = mellan([0.7, 1.6]);
    return false;
  }

  /** Närmaste maten som ingen annan är på väg till, och som inte är till någon annan. */
  function gaTillMaten(d, mat, hungrig) {
    if (d.igen > 0) return false;
    const annans = (b) => har.some((s) => s !== d && s.nyckel === till.get(b.id) && !(s.igen > 0) && hungrig(s.nyckel));
    const lediga = mat.filter((b) => !annans(b) && !har.some((s) => s.mat === b.id || s.ater === b.id)).sort((a, b) => bort(a, d.p) - bort(b, d.p));
    if (!lediga.length) return false;
    const golv = golvFor(d, true), nas = lugnt ? [] : naaliga(golv, d.p);
    for (const b of lediga) {
      if (lugnt) return borjaGa(d, [], b.id); // går inte omkring, men ska inte bli utan mat
      const mal = nas.reduce((bast, r) => (!bast || bort(r, b) < bort(bast, b) ? r : bast), null);
      if (mal && bort(mal, b) < NAR_MATEN) return borjaGa(d, vagTill(golv, d.p, mal), b.id);
    }
    d.igen = IGEN;
    return false;
  }

  /** Ett steg på vägen. → rörde det sig? */
  function steg(d, dt, figur) {
    const [mal] = d.vag, fran = d.p;
    if (!mal) return false;
    const kvarDit = bort(fran, mal) + d.vag.slice(1).reduce((s, p, i) => s + bort(d.vag[i], p), 0);
    const mjukt = Math.max(SAKTAST, Math.min(1, d.gatt / RAMP, kvarDit / RAMP));
    const dit = bort(fran, mal), langd = Math.min(dit, (d.mat ? FART_MAT : FART) * mjukt * dt);
    const till = dit > 1e-9 ? { x: fran.x + ((mal.x - fran.x) * langd) / dit, z: fran.z + ((mal.z - fran.z) * langd) / dit } : mal;
    if (!d.mat) {
      const krockar = (p, minst) => bort(till, p) < minst && bort(till, p) < bort(fran, p);
      if ((figur && krockar(figur, FRI_FRAN_ELEV)) || har.some((s) => s !== d && krockar(s.p, langs(s, d) * 0.8))) {
        stanna(d);
        return false;
      }
    }
    d.riktning = { x: mal.x - fran.x, z: mal.z - fran.z };
    d.p = till;
    d.gatt += langd;
    if (dit - langd < 1e-6) d.vag.shift();
    return true;
  }

  return {
    platser,
    plats: (nyckel) => har.find((d) => d.nyckel === nyckel)?.p ?? null,
    riktning: (nyckel) => alla.get(nyckel)?.riktning ?? null,
    gar: (nyckel) => !!alla.get(nyckel)?.vag?.length,
    stall(nyckel, index, plats) {
      if (!arDjur(nyckel)) return;
      const d = alla.get(nyckel);
      if (d) alla.set(nyckel, { nyckel, id: djurId(nyckel), sparad: marke(index, plats), p: { x: plats.x, z: plats.z }, vag: null, mat: null, vila: paus(), riktning: d.riktning });
      rum = null; // läs om
    },
    stega(dt, { niva = 2, star = () => false, figur = null, hungrig = () => false, mat = [], framme = () => {} } = {}) {
      if ((kvar -= dt) <= 0) {
        gar = !gar;
        kvar = mellan((gar ? OMGANG : VILA)[niva]);
      }
      let rorde = false;
      for (const d of har) {
        if (!d.matt.gar) continue;
        if (d.igen > 0) d.igen -= dt;
        if (star(d.nyckel)) {
          if (d.vag) stanna(d);
          continue;
        }
        if (d.ater) {
          if (mat.some((b) => b.id === d.ater)) continue;
          d.ater = null;
          d.vila = paus();
        }
        if (d.mat && !mat.some((b) => b.id === d.mat)) stanna(d); // någon tog upp den
        if (!d.mat && mat.length && hungrig(d.nyckel)) gaTillMaten(d, mat, hungrig);
        if (d.vag) {
          rorde = steg(d, dt, figur) || rorde;
          if (d.vag && !d.vag.length) {
            const { mat: id } = d;
            stanna(d);
            if (id) framme(d.nyckel, (d.ater = id));
          }
          continue;
        }
        d.vila -= dt;
        if (lugnt || !gar || d.vila > 0 || (figur && bort(figur, d.p) < FRI_FRAN_ELEV)) continue;
        if (har.filter((s) => s.vag).length < SAMTIDIGT[niva]) promenera(d, figur);
      }
      return rorde;
    },
    matFor: (id, nyckel) => till.set(id, nyckel),
    slappMat(id) {
      for (const d of alla.values()) if (d.ater === id) Object.assign(d, { ater: null, igen: IGEN * 4 });
    },
    ledigVid(nyckel, undvik = []) {
      const d = har.find((s) => s.nyckel === nyckel);
      if (!d) return null;
      const nas = naaliga(golvFor(d, true), d.p).filter((r) => bort(r, d.p) > 0.55 && undvik.every((p) => bort(p, r) > 0.3) && har.every((s) => s === d || bort(s.p, r) > 0.3));
      const nara = nas.filter((r) => bort(r, d.p) < SVANG), ur = nara.length ? nara : nas;
      const { x, z } = ur[Math.floor(slump() * ur.length)] ?? d.p;
      return { x, z };
    },
    naraGolv(p) {
      return rum ? skapaGolv(rum, SMALT).narmast(p) ?? p : p;
    },
  };
}
