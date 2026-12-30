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
// fram att diset döljer den. Alla ställs om på en gång bara i borja, bakom slöjan (eller när
// de inte syntes, eller när mobilen vrids).
//
// FRI KORRIDOR: rakt fram från figuren är det alltid fritt, så brett som blocken behöver och så långt som figuren
// kan komma innan allt ställs om. Hoppen går upp till 4,2 enheter i sidled, så en sak som står still kan ändå hamna
// i vägen. Är den utanför bilden får den en ny plats. Syns den glider HELA havet i sidled, vågorna och alla sakerna
// som en enhet, precis så långt som behövs och bara medan kameran ändå rör sig. Glidet går alltid åt samma håll som
// hoppet och är aldrig längre än hoppets steg i sidled: då har saken precis samma avstånd till figuren som före
// hoppet, och där var det fritt. Framåt glider havet aldrig. Platserna är valda så att det sker sällan.
// På en mobil byter raderna form när frågan blir lång eller adressfältet kommer fram. Då gäller korridoren båda formerna
// från början (radformer i hopp-vy.js), så att inget behöver flyttas i bild. I gångertabeller, där frågorna är lika höga,
// räcker ofta formen raderna har.
// Längre bort än blocken hinner komma innan allt ställs om får sakerna ligga var som helst (nasBar).
// ============================================================================

import { BLOCK_BOTTEN, LUTNING, korridor, projicera, radformer, valjVy } from "./hopp-vy.js";

export const ANTAL_SAKER = 30;
/** Rutan som ett bioms sak ryms i vid storlek 1, foten med skummet också. Höjden räknas från vattnet. */
export const SAK = { radie: 2, hojd: 4 };
/** Diset börjar och är tätt så här många enheter bortom kamerans avstånd. */
export const DIS = { fran: 20, till: 70 };

const LUFT = 0.4;       // mellan en sak och blocken
const FIGUR = 1.3;      // figurens och plattformens halva bredd
const KANT = 20;        // px utanför bilden innan en sak får byta plats
const NARMAST = 9;      // de första sakerna, enheter framför figuren
const BORTERST = 100;   // … och de sista
const MARGINAL = 0.3;   // så mycket längre än den måste glider havet, så att det dröjer till nästa gång
const BRED_BILD = 18;   // halva bilden 30 enheter bort när sakerna har full storlek

export function skapaDekor({ kam, slump = Math.random }) {
  const mellan = (a, b) => a + (b - a) * slump();
  const saker = Array.from({ length: ANTAL_SAKER }, () => ({ x: 0, z: 0, s: 1, hojd: 1, vrid: 0 }));
  const nolla = { x: 0, z: 0 };
  let version = 0, nytt = true, syns = true, tur = 0;
  let glid = { d: 0, gjort: 0, fran: 0 }; // havets glid i sidled: d enheter medan kam.andel går från `fran` till 1
  let k = null, omgang = null, hoppKvar = 0; // korridoren till nästa omställning, och så många hopp dit
  let hoppets = 0;                        // så långt har havet glidit sedan hoppet började

  const nyKorridor = () => korridor(kam.yta, omgang.flest, radformer(kam.yta, omgang.flest, omgang.lika));
  const radie = (s) => s.s * SAK.radie;
  const lage = (s) => ({ x: nolla.x + s.x, z: nolla.z + s.z });
  const dis = (djup) => Math.min(1, Math.max(0, (djup - kam.vy.avstand - DIS.fran) / (DIS.till - DIS.fran)));
  /** Halva bildens bredd i enheter, så långt framför figuren. */
  const halvBild = (fram) => kam.yta.bredd / 2 / projicera(kam.vy, kam.yta, { x: 0, y: 0, z: -fram }).skala;

  /** På en smal skärm är sakerna mindre, så att de får plats bredvid blocken. */
  const lagomStor = (storlek) => storlek * Math.min(1, halvBild(30) / BRED_BILD);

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

  /** Kommer blocken så långt fram innan allt ställs om? Bortom det får saker ligga var som helst. */
  const nasBar = (s, fram) => fram - radie(s) <= k.bort + hoppKvar * k.steg;

  /** Så långt från mitten måste saken vara när figuren står i (0, 0) och saken `fram` framför. 0 = var som helst. */
  function behov(s, fram) {
    const r = radie(s);
    if (!nasBar(s, fram)) return 0;
    // Perspektivet drar in det som ligger bortom raden mot mitten. Närmare kameran än raden räcker det att den är
    // utanför raden i bild. Behovet växer aldrig när saken kommer närmare.
    const nu = (f) => projicera(kam.vy, kam.yta, { x: 0, y: BLOCK_BOTTEN, z: -f }).djup;
    if (nu(fram) <= 0) return 0;
    const djup = k.kamera === null ? nu : (f) => k.kamera + f * Math.cos(LUTNING);
    return Math.max(FIGUR, (k.halv * djup(Math.min(fram + r, k.nara + r))) / djup(k.nara)) + LUFT + r;
  }

  /** Hur långt havet måste glida, åt samma håll som hoppet, för att det ska vara fritt när figuren står i p. */
  function glidTill(p) {
    const hall = Math.sign(p.x), kvar = glid.d - glid.gjort;
    let d = 0;
    for (const s of syns && hall ? saker : []) {
      const l = lage(s), vid = (l.x + kvar) * hall;
      const b = vid > 0 ? behov(s, p.z - l.z) : 0, fattas = b - (vid - Math.abs(p.x));
      if (!b || fattas <= d) continue;
      if (iBild(s)) d = Math.min(fattas + MARGINAL, Math.abs(p.x));
      else langtFram(s);
    }
    glid = { d: kvar + d * hall, gjort: 0, fran: kam.andel };
  }

  const ut = (s, x, z, storlek) => Object.assign(s, { x: x - nolla.x, z: z - nolla.z, s: storlek, hojd: mellan(0.85, 1.2), vrid: mellan(0, 2 * Math.PI) });
  const krockar = (s, antal = ANTAL_SAKER) => saker.some((q, i) => i < antal && q !== s && Math.hypot(q.x - s.x, q.z - s.z) < radie(q) + radie(s) + 1);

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
  function laggUt() {
    const steg = (BORTERST - NARMAST) / ANTAL_SAKER;
    // Kan raderna byta form är korridoren bred för formen de har nu. I sicksack syns då bara det som ligger nära den.
    const sidhopp = k.sidhopp * (k.former.length < 2 ? 1 : kam.smal ? 0.85 : 1.15);
    // På en smal bild måste sakerna ligga närmare, annars åker de ut ur bilden redan långt bort.
    const narmst = Math.min(1.4, (0.6 * (halvBild(15) - k.halv)) / sidhopp - 0.45);
    const mitt = kam.mot; // dit figuren är på väg
    let sida = slump() < 0.5 ? -1 : 1;
    saker.forEach((s, i) => {
      const fram = NARMAST + (i + mellan(-0.3, 0.3)) * steg, liten = i % 3 !== 2;
      s.s = lagomStor(liten ? mellan(0.55, 1) : mellan(1.3, 1.7) + fram / 80);
      // Så långt utanför korridoren: figuren driver i sidled på vägen dit, men saken ska hinna synas när den passerar.
      const ute = sidhopp * (narmst + 0.95 * Math.sqrt(Math.max(0, fram - k.nara) / k.steg) + mellan(0, 0.6) + (liten ? 0 : 0.4));
      for (let n = 0; n < 12; n++) {
        const x = nasBar(s, fram) ? k.halv + LUFT + ute + n * 0.5 + radie(s) : mellan(0.05, 1) * halvBild(BORTERST / 2);
        ut(s, mitt.x + sida * x, mitt.z - fram, s.s);
        if (!krockar(s, i)) break;
      }
      sida = -sida;
    });
    version++;
  }

  return {
    saker, nolla, lage, iBild, dis, halvBild,
    get version() { return version; },
    /** Hur långt i sidled havet glider under det här hoppet. */
    get glid() { return hoppets + glid.d - glid.gjort; },
    /** Så långt det har kvar. */
    get kvar() { return glid.d - glid.gjort; },
    /** Bakom slöjan: figuren står på startplattformen. Sakerna läggs ut när frågan är känd. */
    borja(antalHopp) {
      nytt = true;
      hoppKvar = antalHopp;
      Object.assign(nolla, { x: 0, z: 0 });
      glid = { d: 0, gjort: 0, fran: 0 };
      hoppets = 0;
    },
    /** Vrids mobilen byts hela bilden: då läggs sakerna om. Annars står de kvar, för korridoren gäller hur hög ytan än blir. */
    yta() {
      if (nytt) return;
      const ny = nyKorridor(), { smal } = valjVy({ ...kam.yta, antal: omgang.flest });
      if (ny.trang === k.trang && k.former.includes(smal)) return;
      k = ny;
      glid = { d: 0, gjort: 0, fran: 0 };
      hoppets = 0;
      laggUt();
    },
    visa(pa) {
      if (pa && !syns && !nytt) laggUt();
      syns = pa;
    },
    fraga(hogst, lika) {
      if (!nytt) return;
      omgang = { flest: hogst, lika };
      k = nyKorridor();
      laggUt();
      nytt = false;
    },
    /** Anropas när kameran har börjat röra sig mot p. */
    hoppa(p) {
      hoppets = 0;
      hoppKvar = Math.max(0, hoppKvar - 1);
      glidTill(p);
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
      if ((fram < 2 || vid > halvBild(Math.max(0, fram)) + 14) && !iBild(s)) langtFram(s);
    },
  };
}
