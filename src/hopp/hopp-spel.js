// ============================================================================
// Havshoppet (#968): spelslingan. Allt i src/hopp/ laddas med import(), aldrig i
// bootgrafen (#271).
//
//   const spel = await startaHavshoppet({ mount, kalla, uid, avatarId, avatarItems, paSvar, paSluta });
//   spel.stada()
//
//   kalla    { next(), missad(fraga) } ur hopp-kallor.js
//   uid      elevens id, för rekordet i webbläsaren
//   paSvar   ({ ratt, fraga, spel }) efter varje svar (mynt och sparning)
//   paSluta  (spel) när eleven trycker på Sluta. Spelet har då städat efter sig.
//            spel = läget ur hopp-logik.js: ratt, langst, rekord …
//
// Lägena: in → val → hopp → ratt → in …
//                         → fel → omstart → in …
//                         → o → ohopp → olandat → byt → in …   (tio rätt)
//                         → byt → in …   (vid prefers-reduced-motion, utan att hoppa till ön)
// Det går bara att svara i läget "val". Reglerna finns i hopp-logik.js, tiderna i
// hopp-tider.js, bilden i scenen (gränssnittet står i hopp-scen-tre.js). Hinner datorn
// inte med 3D byts scenen mot 2D-reserven mitt i spelet. Allt annat fortsätter.
// ============================================================================

import { BIOM } from "./biom/index.js";
import { RATT_PER_BIOM, SAKERT_FLAK, biomNr, lasRekord, nyttSpel, sparaRekord, svara, varv } from "./hopp-logik.js";
import { EFTER_RATT, FLYT_IN, HOPP, O_LANDAT, O_UPP, SLOJA, VISA_SVAR } from "./hopp-tider.js";
import { minstaBlock, plattorRyms, valjVy } from "./hopp-vy.js";
import { flyttaMarkering, lyssnaTangenter } from "./hopp-inmatning.js";
import { skapaPanel } from "./hopp-panel.js";
import { laddaScener } from "./hopp-ladda.js";
import { lager } from "../tre/val.js";
import { sound } from "../fx.js";

const MAX_STEG = 0.1; // sekunder: efter en paus fortsätter spelet där det var
const MINSTA_FRI = 300; // px under frågan som blocken alltid får

/** "3 × 7 = 21" på en tabellfråga, annars "". */
const utrakning = ({ text, forklaring = "" }) => (forklaring.startsWith(`${text} =`) ? forklaring : "");

/**
 * Lösningen som visas efter ett plask: uträkningen, eller det rätta svaret på en quizfråga.
 * Står svaren i A–D-rutor räcker bokstaven: rutan med svaret lyser, och beskedet får plats.
 */
export function losning(fraga, bokstaver = false) {
  const i = fraga.alternativ.findIndex((a) => a.ratt);
  return utrakning(fraga) || `Rätt svar: ${bokstaver ? "ABCD"[i] : fraga.alternativ[i].text}`;
}

export async function startaHavshoppet({ avatarId, avatarItems, ...o }) {
  const vantar = document.createElement("div");
  vantar.className = "spinner";
  vantar.setAttribute("role", "status");
  vantar.textContent = "Laddar Havshoppet …";
  o.mount.replaceChildren(vantar);
  const scener = await laddaScener({ avatarId, avatarItems });
  if (!vantar.isConnected) return null; // eleven gick vidare medan det laddades
  return startaSpel({ ...o, ...scener });
}

/** skapaScen, skapaReserv: se laddaScener i hopp-ladda.js. */
export function startaSpel({ mount, kalla, uid = "anon", paSvar = () => {}, paSluta = () => {}, skapaScen, skapaReserv, biomen = BIOM }) {
  const lugnt = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minne = lager("localStorage");
  const spel = nyttSpel({ rekord: lasRekord(minne, uid), antalBiom: biomen.length });

  let lage = null, t = 0;
  let fraga = null, nasta = null;
  let vald = null, markerad = null;
  let raf = 0, forra = null, slut = false;

  const panel = skapaPanel({ valj, markera: (i) => { if (lage === "val") markera(i); }, sluta });
  let scen = skapaScen({ biomen, lugnt, tillReserv });
  panel.stage.prepend(scen.el);
  mount.replaceChildren(panel.stage);

  /** Till 2D mitt i spelet: banan följer med, så frågan, blocken och ett pågående hopp är där de var. */
  function tillReserv() {
    if (slut || !skapaReserv) return;
    const { bana, el } = scen;
    scen.stada();
    el.remove();
    scen = skapaReserv({ biomen, lugnt, bana });
    panel.stage.prepend(scen.el);
  }

  function matt() {
    const topp = panel.topp();
    // En lång quizfråga får ytan att växa, så att blocken alltid får plats under den. Nästa korta krymper den.
    const minst = topp + MINSTA_FRI;
    const { bredd, hojd } = panel.satMinst(minst);
    const yta = { bredd: bredd || 1, hojd: Math.max(minst, hojd), topp };
    if (!textenRyms(yta)) return matt(); // nu med bokstäver, och rutorna gör frågan högre
    scen.storlek(yta);
  }
  /** Skulle svaren täcka varandra byter de till A–D. Efter hoppet ändras de inte. */
  function textenRyms(yta) {
    if (lage !== "in" && lage !== "val") return true;
    const antal = fraga.alternativ.length;
    const vy = valjVy({ ...yta, antal });
    if (panel.passaText(minstaBlock(vy, yta, antal), (p) => plattorRyms(vy, yta, p, biomNr(spel))) || panel.bokstaver) return true;
    panel.bytTillBokstaver();
    panel.satLast(lage !== "val");
    panel.markera(markerad);
    return false;
  }
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(matt);
  ro?.observe(panel.stage);

  function visaLage(raknare = spel.raknare) {
    panel.satLage({ raknare, varv: varv(spel), rekord: spel.rekord, biom: biomen[biomNr(spel)].namn });
  }
  function satLage(nytt) { lage = nytt; t = 0; }

  function markera(i) {
    markerad = i;
    panel.markera(i);
    scen.markera(i);
  }

  function nyFraga() {
    fraga = nasta || kalla.next();
    nasta = null;
    vald = null;
    satLage("in");
    panel.visaFraga(fraga);
    markera(null);
    visaLage();
    matt();
    scen.nyFraga({ antal: fraga.alternativ.length, flest: kalla.flest, lika: kalla.lika, biom: biomNr(spel), varv: varv(spel) });
    if (spel.raknare === SAKERT_FLAK) panel.skrollaTillBeskedOchFraga();
  }

  function oppna() {
    panel.satLast(false);
    // Det säkra flaket står kvar tills eleven hoppar vidare: det ska hinna läsas.
    if (spel.raknare !== SAKERT_FLAK) panel.doljBesked();
    satLage("val");
  }

  function valj(i) {
    if (lage !== "val" || !fraga.alternativ[i]) return;
    vald = i;
    markera(null);
    panel.markera(i);
    panel.satLast(true);
    panel.doljBesked();
    scen.hoppa(i);
    satLage("hopp");
  }

  function landa() {
    const { ratt } = fraga.alternativ[vald];
    const nu = svara(spel, ratt);
    nasta = kalla.next(); // före missad: då kommer talet tillbaka strax efteråt
    if (!ratt) kalla.missad(fraga);
    if (nu.nyttRekord) sparaRekord(minne, uid, spel.rekord);
    if (ratt) landatRatt(nu);
    else plaska();
    paSvar({ ratt, fraga, spel });
  }

  function landatRatt({ nyttBiom }) {
    panel.visaSvar(vald, "ratt");
    sound.correct();
    const sakert = !nyttBiom && spel.raknare === SAKERT_FLAK;
    panel.tomBlock();
    scen.ratt({ flagga: sakert });
    visaLage(nyttBiom ? RATT_PER_BIOM : spel.raknare);
    if (sakert) panel.visaBesked("Säkert flak!", `Plaskar du nu börjar du om från ${SAKERT_FLAK}.`);
    else panel.visaBesked(`✓ ${utrakning(fraga) || "Rätt!"}`);
    if (!nyttBiom) return satLage("ratt");
    panel.visaBesked("Tio rätt!", `${biomen[biomNr(spel)].namn}${varv(spel) > 1 ? `, varv ${varv(spel)}` : ""} väntar.`);
    panel.skrollaTillBesked();
    if (lugnt) return satLage("lugntbyte");
    scen.visaO();
    satLage("o");
  }

  function plaska() {
    const rattI = fraga.alternativ.findIndex((a) => a.ratt);
    panel.visaSvar(vald, "fel");
    panel.visaSvar(rattI, "ratt");
    scen.fel(rattI);
    sound.plask(biomen[biomNr(spel)].plask.toner);
    panel.visaBesked(`Plask! ${losning(fraga, panel.bokstaver)}`, spel.raknare
      ? `Du börjar om från det säkra flaket: ${spel.raknare} av ${RATT_PER_BIOM}.`
      : `Du börjar om från 0 av ${RATT_PER_BIOM}.`);
    panel.skrollaTillBesked();
    satLage("fel");
  }

  /** Bakom slöjan: figuren står på startplattformen. */
  function stallOm() {
    scen.start({ biom: biomNr(spel), flagga: spel.raknare === SAKERT_FLAK });
    panel.sloja(false);
    panel.doljBesked();
    panel.skrollaTillbaka();
    nyFraga();
  }
  function tona(nytt) {
    panel.sloja(true, biomen[biomNr(spel)].himmel);
    satLage(nytt);
  }

  const klart = {
    in: [FLYT_IN, oppna],
    hopp: [HOPP, landa],
    ratt: [EFTER_RATT, nyFraga],
    fel: [VISA_SVAR, () => tona("omstart")],
    omstart: [SLOJA, stallOm],
    o: [O_UPP, () => { scen.hoppaTillO(); satLage("ohopp"); }],
    ohopp: [HOPP, () => { sound.finish(); satLage("olandat"); }],
    lugntbyte: [O_UPP + HOPP + O_LANDAT, () => { sound.finish(); tona("byt"); }],
    olandat: [O_LANDAT, () => tona("byt")],
    byt: [SLOJA, stallOm],
  };

  function ruta(nu) {
    raf = 0;
    if (slut) return;
    if (!panel.stage.isConnected) return stada(); // sidan byttes
    const dt = forra === null ? 0 : Math.min(MAX_STEG, (nu - forra) / 1000);
    forra = nu;
    t += dt;
    const steg = klart[lage];
    if (steg && t >= steg[0]) steg[1]();
    if (slut) return; // paSvar kan ha stängt spelet
    raf = requestAnimationFrame(ruta);
    scen.ruta(dt, nu);
    panel.placera(scen.rutor(), lage === "in" ? Math.min(1, t / FLYT_IN) ** 2 : 1);
  }

  const slutaLyssna = lyssnaTangenter({
    oppen: () => lage === "val",
    flytta: (steg) => markera(flyttaMarkering(markerad, steg, fraga.alternativ.length)),
    hoppa: () => { if (markerad !== null) valj(markerad); },
    valj,
  });

  function stada() {
    if (slut) return;
    slut = true;
    cancelAnimationFrame(raf);
    ro?.disconnect();
    slutaLyssna();
    scen.stada();
    panel.stage.remove();
  }
  function sluta() {
    if (slut) return; // dubbelklick: resultatet betalas en gång
    stada();
    paSluta(spel);
  }

  scen.start({ biom: 0, flagga: false });
  nyFraga();
  raf = requestAnimationFrame(ruta);
  return { stada, spel, get scen() { return scen; }, lage: () => lage, fraga: () => fraga };
}
