// ============================================================================
// Havshoppet (#977): sakerna i vattnet – isberg, palmöar, vass. De ligger still på
// havet, så när figuren hoppar framåt kommer de närmare, växer och glider förbi vid
// sidan. 3D-scenen och 2D-reserven ritar samma saker på samma platser. Ren räkning.
//
//   const dekor = skapaDekor({ kam, slump });      kam = hopp-kamera.js
//   saker    [{ x, z, s, hojd, vrid }]  platsen på HAVET, storleken, höjden gånger detta och
//            vridningen i radianer. Fast antal, de återanvänds
//   nolla    { x, z }  där havets nollpunkt är i världen: plats i världen = nolla + plats på havet.
//            Vågmönstret räknas från samma punkt (bana.hav), så sakerna följer det exakt
//   version  ändras när någon sak har fått en ny plats
//   lage(s), iBild(s), dis(djup)
//   visa(pa)                                  anropas av scenen: på nivå Låg syns sakerna inte
//   borja, yta, fraga, hoppa, flytta, tillbaka, nyttDrag, stega   anropas av banan
//
// NYA PLATSER: en sak byter plats bara när den är utanför bilden, och hamnar då så långt
// fram att diset döljer den. Alla ställs om på en gång bara i borja, bakom slöjan (eller när de inte syntes,
// eller när mobilen vrids).
//
// FRI KORRIDOR: inget får stå där blocken är eller flyter in, och inget framför dem i bild.
// Hoppen går upp till 4,2 enheter i sidled och bara 4,6 framåt, så en sak som står still kan
// hamna i vägen. Då glider HELA havet i sidled, vågorna och alla sakerna som en enhet, precis
// så långt som behövs och bara medan kameran ändå rör sig. Framåt glider det aldrig.
// Platserna är valda så att det sker sällan: små saker nära, stora längre ut.
// ============================================================================

import { BLOCK_BOTTEN, korridor, projicera } from "./hopp-vy.js";

export const ANTAL_SAKER = 20;
/** Rutan som ett bioms sak ryms i vid storlek 1, foten med skummet också. Höjden räknas från vattnet. */
export const SAK = { radie: 2, hojd: 4 };
/** Diset börjar och är tätt så här många enheter bortom kamerans avstånd. */
export const DIS = { fran: 8, till: 70 };

const LUFT = 0.4;       // mellan en sak och blocken
const FIGUR = 1.3;      // figurens och plattformens halva bredd
const KANT = 20;        // px utanför bilden innan en sak får byta plats
const NARMAST = 9;      // de första sakerna, enheter framför figuren
const BORTERST = 80;    // … och de sista
const TIDIGT = 14;      // så långt bortom blocken börjar korridoren smalt: glidet delas upp på flera hopp
const DRIFT = 6;        // så många hopp i sidled räcker rummet åt sidan till
const NARA_FARA = 4.3;  // ett hopp i sidled till
const EPS = 1e-6;

export function skapaDekor({ kam, slump = Math.random }) {
  const mellan = (a, b) => a + (b - a) * slump();
  const saker = Array.from({ length: ANTAL_SAKER }, () => ({ x: 0, z: 0, s: 1, hojd: 1, vrid: 0 }));
  const nolla = { x: 0, z: 0 };
  let version = 0, nytt = true, syns = true, tur = 0;
  let glid = { d: 0, gjort: 0, fran: 0 }; // havets glid i sidled: d enheter medan kam.andel går från `fran` till 1
  let hoppets = 0;                        // så långt har havet glidit sedan hoppet började

  const radie = (s) => s.s * SAK.radie;
  const lage = (s) => ({ x: nolla.x + s.x, z: nolla.z + s.z });
  const dis = (djup) => Math.min(1, Math.max(0, (djup - kam.vy.avstand - DIS.fran) / (DIS.till - DIS.fran)));
  /** Halva bildens bredd i enheter, så långt framför figuren. */
  const halvBild = (fram) => kam.yta.bredd / 2 / projicera(kam.vy, kam.yta, { x: 0, y: 0, z: -fram }).skala;

  /** På en smal skärm är sakerna mindre, så att de får plats bredvid blocken. */
  const lagomStor = (storlek) => storlek * Math.min(1, halvBild(30) / 18);

  /** Syns något av saken från där kameran är nu? */
  function iBild(s) {
    const { x, z } = lage(s), r = radie(s), k = kam.lage(), topp = BLOCK_BOTTEN + s.s * s.hojd * SAK.hojd;
    let v = Infinity, h = -Infinity, o = Infinity, n = -Infinity, narmast = Infinity;
    for (const dx of [-r, r]) for (const dz of [-r, r]) for (const y of [BLOCK_BOTTEN, topp]) {
      const p = projicera(kam.vy, kam.yta, { x: x + dx, y, z: z + dz }, k);
      narmast = Math.min(narmast, p.djup);
      if (p.djup < 0.05) continue; // bakom kameran
      v = Math.min(v, p.x); h = Math.max(h, p.x);
      o = Math.min(o, p.y); n = Math.max(n, p.y);
    }
    return dis(narmast) < 1 && h > -KANT && v < kam.yta.bredd + KANT && n > -KANT && o < kam.yta.hojd + KANT;
  }

  /** Så långt från mitten måste saken vara när figuren står i (0, 0) och saken `fram` framför. 0 = var som helst. */
  function behov(s, fram, k) {
    const r = radie(s);
    const tidigt = 1 - Math.max(0, fram - r - k.bort) / TIDIGT; // 1 = blocken når dit nu
    if (tidigt <= 0) return 0;
    const bak = projicera(kam.vy, kam.yta, { x: 0, y: BLOCK_BOTTEN, z: -fram - r });
    if (bak.djup <= 0) return 0;
    // Närmare kameran än raden: då räcker det att den är utanför raden i bild.
    const rad = projicera(kam.vy, kam.yta, { x: 0, y: BLOCK_BOTTEN, z: -k.nara });
    return (Math.max(FIGUR, k.halv * Math.min(1, bak.djup / rad.djup)) + LUFT + r) * tidigt;
  }

  /** Kortaste glidet som ger fri korridor när figuren står i p. Sakerna byter aldrig sida om den. */
  function kortaste(p, k) {
    const kvar = glid.d - glid.gjort, krav = [];
    for (const s of saker) {
      const l = lage(s), fore = l.x + kvar, rel = fore - p.x, b = behov(s, p.z - l.z, k);
      if (!b) continue;
      const sida = -l.z - radie(s) <= k.bort ? Math.sign(fore) || 1 : 0; // 0 = längre bort: valfri sida
      krav.push({ fran: sida > 0 ? -Infinity : -b - rel, till: sida < 0 ? Infinity : b - rel }); // hit får glidet inte hamna
    }
    const fritt = (d) => krav.every((q) => d <= q.fran + EPS || d >= q.till - EPS);
    return [0, ...krav.flatMap((q) => [q.fran, q.till])].filter((d) => Number.isFinite(d) && fritt(d))
      .reduce((a, d) => (Math.abs(d) < Math.abs(a) ? d : a), Infinity);
  }
  function glidTill(p, k) {
    const d = syns ? kortaste(p, k) : 0; // syns inget behöver havet inte glida
    glid = { d: glid.d - glid.gjort + (Number.isFinite(d) ? d : 0), gjort: 0, fran: kam.andel };
  }

  const ut = (s, x, z, storlek) => Object.assign(s, { x: x - nolla.x, z: z - nolla.z, s: storlek, hojd: mellan(0.85, 1.2), vrid: mellan(0, 2 * Math.PI) });
  const krockar = (s) => saker.some((q) => q !== s && Math.hypot(q.x - s.x, q.z - s.z) < radie(q) + radie(s) + 1);

  /** En ny plats långt fram där diset är tätt. */
  function langtFram(s) {
    const p = kam.lage(), storlek = lagomStor(mellan(0.6, 1.8));
    const fram = (DIS.till + storlek * 3) / Math.cos(Math.PI / 6) - kam.vy.malZ + storlek * SAK.radie;
    for (let i = 0; i < 12; i++) {
      ut(s, p.x + mellan(-1, 1) * halvBild(45), p.z - fram - mellan(0, 10), storlek);
      if (!krockar(s)) break;
    }
    version++;
  }

  /** Alla på nya platser, varannan på var sida, från strax framför figuren till långt in i diset. */
  function laggUt(antal) {
    const { halv, sidhopp } = korridor(kam.yta, antal, kam.smal), steg = (BORTERST - NARMAST) / ANTAL_SAKER;
    let sida = slump() < 0.5 ? -1 : 1;
    saker.forEach((s, i) => {
      const fram = NARMAST + (i + mellan(-0.3, 0.3)) * steg, liten = i % 3 !== 2;
      const storlek = lagomStor(liten ? mellan(0.55, 0.9) : mellan(1.3, 1.6) + fram / 130);
      // Så långt utanför korridoren: figuren driver i sidled på vägen dit, men saken ska hinna synas när den passerar.
      const rum = Math.min(halvBild(fram) - halv, DRIFT * sidhopp) * (liten ? mellan(0.5, 0.95) : mellan(0.65, 1.15));
      const ute = Math.max(1.6 * sidhopp + mellan(0, 1.5), rum);
      ut(s, sida * (halv + LUFT + ute + storlek * SAK.radie), -fram, storlek);
      sida = -sida;
    });
    version++;
  }

  return {
    saker, nolla, lage, iBild, dis, halvBild,
    get version() { return version; },
    /** Hur långt i sidled havet glider under det här hoppet. */
    get glid() { return hoppets + glid.d - glid.gjort; },
    /** Bakom slöjan: figuren står på startplattformen. Sakerna läggs ut när frågan är känd. */
    borja() {
      nytt = true;
      Object.assign(nolla, { x: 0, z: 0 });
      glid = { d: 0, gjort: 0, fran: 0 };
      hoppets = 0;
    },
    /** Sakerna lades ut för den andra sortens rad: mobilen vreds, och hela bilden byts ändå. */
    yta(antal) { if (!nytt) laggUt(antal); },
    visa(pa) {
      if (pa && !syns && !nytt) laggUt(4);
      syns = pa;
    },
    fraga(antal) {
      if (nytt) laggUt(antal);
      else if (kam.andel < 1) glidTill({ x: 0, z: 0 }, korridor(kam.yta, antal, kam.smal));
      nytt = false;
    },
    /** Anropas när kameran har börjat röra sig mot p. */
    hoppa(p, antal) {
      hoppets = 0;
      glidTill(p, korridor(kam.yta, antal, kam.smal));
    },
    flytta(dx, dz) { nolla.x += dx; nolla.z += dz; },
    /** Fel svar: kameran går tillbaka, och havet med. Anropas före kam.till, som de andra. */
    tillbaka() { glid = { d: -hoppets, gjort: 0, fran: 0 }; },
    /** Kameran börjar en ny rörelse: resten av glidet följer med den. */
    nyttDrag() { glid = { d: glid.d - glid.gjort, gjort: 0, fran: 0 }; },
    /** En bildruta. */
    stega() {
      const u = glid.fran < 1 ? Math.max(0, (kam.andel - glid.fran) / (1 - glid.fran)) : 1;
      const steg = glid.d * u - glid.gjort;
      glid.gjort += steg;
      hoppets += steg;
      nolla.x += steg;
      if (nytt || !kam.vy) return;
      const s = saker[tur = (tur + 1) % ANTAL_SAKER]; // en i taget räcker
      const { x, z } = lage(s), p = kam.lage(), fram = p.z - z, vid = Math.abs(x - p.x) - radie(s);
      const k = korridor(kam.yta, 4, kam.smal);
      const forbi = fram < 2, bortom = vid > halvBild(Math.max(0, fram)) + 14;
      const fara = fram < k.bort + 12 && vid < k.halv + LUFT + NARA_FARA;
      if ((forbi || bortom || fara) && !iBild(s)) langtFram(s);
    },
  };
}
