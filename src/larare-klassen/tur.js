// ============================================================================
// Pluggporten – Klassen: klassens sparningar i tur och ordning (#995)
// ----------------------------------------------------------------------------
// Listorna på klassdokumentet skrivs hela, så två snabba klick får inte skriva över varandra.
// Läraren kan ha gått vidare och kommit tillbaka innan allt är sparat. Då har sidan ett nytt
// klassobjekt: nästa sparning får det som redan har sparats i kön, och sidan får veta det
// (narSparat). Gick det inte att spara och läraren inte ser valet längre säger missat.js vilket det var.
//
// Här står också det som sparas utan kön (folj) och val som väntar på nästa tangent (vantaMed), så att
// utloggningen hinner få fram allt och webbläsaren varnar om fliken stängs för tidigt (#999). Det som
// ändå är kvar i kön när någon annan loggar in skrivs inte: det var den förra lärarens val.
// ============================================================================

import { onAuthChange } from "../auth.js";
import { inloggning, sagMissat } from "./missat.js";

/** Det på klassen som sparas genom kön. */
const FALT = ["studentIds", "elevModuler", "enabledModules", "hiddenModules", "matchdagenInst", "schema", "assignedAreas", "areaModes", "hiddenVillages", "rumstid"];

let koer = new Map(); // klassens id → { antal, sist, nytt: det som har sparats sedan kön var tom }
const lyssnare = new Set();

const ovriga = new Set(); // löften för det som sparas utan kön
const tangentval = new Set(); // spola() för val som väntar på nästa tangent

/** Sparas något, eller väntar något på att sparas? */
export const sparar = () => koer.size + ovriga.size + tangentval.size > 0;
const varna = (e) => {
  spolaVal();
  e.preventDefault();
  e.returnValue = ""; // äldre Chrome kräver returnValue
};
/** Varna när fliken stängs eller laddas om, bara så länge något sparas. */
const vaktaFliken = () => globalThis.window?.[sparar() ? "addEventListener" : "removeEventListener"]?.("beforeunload", varna);

/** Följ en sparning som inte går genom kön. Svarar samma löfte. */
export function folj(lofte) {
  ovriga.add(lofte);
  vaktaFliken();
  const klar = () => { ovriga.delete(lofte); vaktaFliken(); };
  lofte.then(klar, klar);
  return lofte;
}
/** Ett val väntar på nästa tangent: spola() sparar det. Svarar med en funktion som säger att det inte väntar längre. */
export function vantaMed(spola) {
  tangentval.add(spola);
  vaktaFliken();
  return () => { tangentval.delete(spola); vaktaFliken(); };
}
/** Spara val som väntar på nästa tangent, nu. */
export function spolaVal() { for (const spola of [...tangentval]) spola(); }

onAuthChange(() => { // den förra lärarens val
  koer = new Map();
  ovriga.clear();
  tangentval.clear();
  vaktaFliken();
});

/** Ser läraren elementet? */
export const syns = (e) => !!e?.isConnected && e.getClientRects?.().length !== 0;

/**
 * Kör spara när klassens tidigare sparningar är klara, också om någon av dem gick fel. spara ändrar
 * cls först när det är sparat. vad = vad läraren valde ("Matchdagen för Alva"), och vid = det på sidan
 * som läraren tryckte på: syns det än är det sidan som visar hur det gick.
 */
export function iTur(cls, spara, { vad, vid } = {}) {
  const vem = inloggning(), kon = koer;
  const ko = kon.get(cls.id) || { antal: 0, sist: Promise.resolve(), nytt: {} };
  kon.set(cls.id, ko);
  ko.antal++;
  vaktaFliken();
  const nasta = ko.sist.then(async () => {
    if (vem !== inloggning()) throw new Error("Läraren har loggat ut.");
    Object.assign(cls, ko.nytt);
    const fore = { ...cls };
    let fel = null;
    try {
      return await spara();
    } catch (err) {
      fel = err;
      throw err;
    } finally {
      for (const f of FALT) if (cls[f] !== fore[f]) ko.nytt[f] = cls[f];
      if (!--ko.antal) kon.delete(cls.id);
      vaktaFliken();
      if (vem === inloggning() && !syns(vid)) {
        if (fel && vad) sagMissat(vad, cls, fel, vem);
        for (const fn of [...lyssnare]) {
          try { fn(cls.id, ko.nytt); } catch (err) { console.error("Klassen: sidan kunde inte visa det som sparades", err); }
        }
      }
    }
  });
  ko.sist = nasta.catch(() => {});
  return nasta;
}

/** fn(klassens id, { fält: värde }) när något har sparats, eller inte gick att spara, och läraren inte ser valet. Svarar med en funktion som slutar. */
export function narSparat(fn) {
  lyssnare.add(fn);
  return () => lyssnare.delete(fn);
}

/** Väntar någon sparning, för klassen eller för någon klass? */
export const vantar = (id) => (id ? koer.has(id) : koer.size > 0);

/** Klar när inget sparas eller väntar, hur det än gick, dock senast efter `tak` ms. */
export async function allaSparade(tak) {
  let ur;
  const klart = (async () => { while (sparar()) {
    spolaVal();
    await Promise.allSettled([...[...koer.values()].map((k) => k.sist), ...ovriga]);
  } })();
  await Promise.race([klart, new Promise((r) => { ur = setTimeout(r, tak); })]);
  clearTimeout(ur);
}
