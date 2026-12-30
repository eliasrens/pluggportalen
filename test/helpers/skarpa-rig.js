// ============================================================================
// Rigg för skärpan i 3D-spelen (#976): en flik med sessionStorage, en påhittad dator och en
// spelomgång där den riktiga vakten och skärpan körs mot datorn. Datorn är en skärm med en viss
// takt, och en bild som kostar olika mycket tid beroende på hur många bildpunkter som ritas.
//   vidVarjeTest()                  en gång per testfil
//   omgang({ yta, dpr, niva, vakten })   vakten = den gamla vakten, för jämförelser
//     kort = (punkter) => ms   vad en bild kostar på grafikkortet när den mäts (#980). Utan det finns bara stegen
//     byte = ms som den första bilden i en ny storlek tar extra
//     skarpan = den gamla skärpan, för jämförelser
// ============================================================================

import { beforeEach, afterEach } from "node:test";
import { Handelse } from "./prov-mini-dom.js";
import { skapaRigg } from "./aventyr-rig.js";
import { duk } from "./tre-rig.js";
import { rng } from "../../src/adventure/themes/gruvan-scen-svg.js";
import { ytfaktor } from "../../src/tre/niva.js";
import { skapaSkarpa } from "../../src/tre/skarpa.js";
import { skapaVakt } from "../../src/tre/vakt.js";

export const NYCKEL = "prov:skarpa";
export let rig, lagret;

export function vidVarjeTest() {
  beforeEach(async () => {
    rig = await skapaRigg();
    duk(rig.doc);
    lagret = new Map();
    rig.fonster.sessionStorage = {
      getItem: (k) => lagret.get(k) ?? null, setItem: (k, v) => lagret.set(k, String(v)), removeItem: (k) => lagret.delete(k),
    };
  });
  afterEach(() => rig.stada());
}

/** ms per bild. Skärmen visar bara hela bilder: hinner datorn inte i tid får den vänta till nästa. */
export const dator = ({ hz = 60, fast = 0, perMiljon = 0, brus = 0 }) => {
  const takt = 1000 / hz, slump = rng(976);
  return (punkter) => {
    const kostar = (fast + (perMiljon * punkter) / 1e6) * (1 + brus * (2 * slump() - 1));
    return Math.max(1, Math.ceil(kostar / takt - 1e-9)) * takt;
  };
};
/** Som dator, men en bild som inte hinner i tid blir ibland en skärmbild sen, ibland två: snittet är det bilden kostar. */
export const ojamnDator = (hz, ms) => {
  const takt = 1000 / hz, slump = rng(976);
  return (punkter) => Math.max(1, Math.floor(ms(punkter) / takt + slump())) * takt;
};
export const stark = (hz) => dator({ hz, fast: 1, perMiljon: 1 });

/** En omgång i samma flik: vakten och skärpan mot datorn. vakt = null ger den nya. */
export function omgang({ yta = [1920, 1080], dpr = 1, niva = 1, vakten = skapaVakt, skarpan = skapaSkarpa, kort = null, byte = 0 } = {}) {
  const o = { nu: 0, faktor: 0, hojningar: 0, sankningar: 0, handelser: [], logg: [], matningar: [], dyrast: 0, reserv: false };
  let ms = NaN, mattes = false, extra = 0; // bildrutan som ritas, om den förra mättes, och det nya minnets tid
  const skarpa = skarpan({ nyckel: NYCKEL, kostar: kort && (() => ms) });
  const stall = () => { o.faktor = vakten === skapaVakt ? skarpa.faktor(niva, dpr, ...yta) : ytfaktor(niva, dpr, ...yta); };
  const satSkarpa = () => {
    const forr = o.faktor;
    stall();
    extra = byte;
    if (o.faktor > forr) o.hojningar++;
    else o.sankningar++;
    o.logg.push([Math.round(o.nu), Number(o.faktor.toFixed(3))]);
  };
  const canvas = rig.doc.createElement("canvas");
  const vakt = vakten({
    canvas, niva, skarpa, satSkarpa, nivaNyckel: "prov:niva", langsamNyckel: "prov:langsam",
    satNiva(n) { niva = n; stall(); o.handelser.push([`nivå ${n}`, Math.round(o.nu)]); },
    tillReserv() { o.reserv = true; o.handelser.push(["2D", Math.round(o.nu)]); },
  });
  stall();
  o.punkter = () => yta[0] * yta[1] * o.faktor ** 2;
  o.ruta = (tid, vila = false, lugnt = true) => {
    const mats = kort ? skarpa.vill() : 0, punkter = o.punkter();
    if (mats && !mattes) o.matningar.push(Math.round(o.nu)); // en mätning är flera bildrutor i rad
    if (mats) o.dyrast = Math.max(o.dyrast, punkter); // den största duken som har mätts
    mattes = mats;
    ms = mats ? kort(punkter * mats) + extra : NaN; // flera gånger = lika många bildpunkter som en större bild
    o.nu += tid + extra;
    extra = 0;
    vakt.bildruta(o.nu, vila, lugnt);
  };
  o.spela = (s, d, vila = false, lugnt = true) => {
    for (const slut = o.nu + s * 1000; o.nu < slut && !o.reserv;) o.ruta(typeof d === "number" ? 1000 / d : d(o.punkter()), vila, lugnt);
    return o;
  };
  o.nyYta = (ny, handelse = "resize") => {
    if (handelse === "resize") rig.fonster.dispatchEvent(new Handelse("resize"));
    if (handelse === "helskarm") rig.doc.dispatchEvent(new Handelse("fullscreenchange"));
    yta = ny;
    stall();
  };
  o.tappa = () => canvas.dispatchEvent(new Handelse("webglcontextlost"));
  o.slut = () => vakt.stada();
  o.lamna = () => rig.fonster.dispatchEvent(new Handelse("pagehide")); // sidan laddas om: ingen stada()
  return o;
}
/** Efter en sänkning höjs det tidigast efter 5 s, sedan 20 s, 80 s och så vidare (#980): aldrig fram och tillbaka. */
export function glesare(logg, grund) {
  let forra = grund, sankningar = 0, ner = null, uppe = false; // ner = när den senaste sänkningen kom
  for (const [t, f] of logg) {
    if (f < forra) {
      if (uppe) sankningar++; // flera steg ner i rad är samma sänkning
      ner = t;
    } else if (ner !== null) {
      if (t - ner < 5000 * 4 ** (sankningar - 1) - 1) return false;
      ner = null;
    }
    uppe = f > forra;
    forra = f;
  }
  return true;
}
export const minne = () => JSON.parse(lagret.get(NYCKEL) ?? "null");
export const nyFlik = () => lagret.clear();
