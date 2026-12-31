// ============================================================================
// Pluggporten – Klassen: klassens sparningar i tur och ordning (#995)
// ----------------------------------------------------------------------------
// Listorna på klassdokumentet skrivs hela, så två snabba klick får inte skriva över varandra.
// Läraren kan ha gått vidare och kommit tillbaka innan allt är sparat. Då har sidan ett nytt
// klassobjekt: nästa sparning får det som redan har sparats i kön, och sidan får veta det
// (narSparat). Gick det inte att spara och läraren inte ser valet längre säger missat.js vilket det var.
// ============================================================================

import { sagMissat } from "./missat.js";

/** Det på klassen som sparas genom kön. */
const FALT = ["studentIds", "elevModuler", "enabledModules", "hiddenModules", "matchdagenInst", "schema", "assignedAreas", "areaModes", "hiddenVillages"];

const koer = new Map(); // klassens id → { antal, sist, nytt: det som har sparats sedan kön var tom }
const lyssnare = new Set();

const syns = (e) => !!e?.isConnected && e.getClientRects?.().length !== 0;

/**
 * Kör spara när klassens tidigare sparningar är klara, också om någon av dem gick fel. spara ändrar
 * cls först när det är sparat. vad = vad läraren valde ("Matchdagen för Alva"), och vid = det på sidan
 * som läraren tryckte på: syns det än är det sidan som visar hur det gick.
 */
export function iTur(cls, spara, { vad, vid } = {}) {
  const ko = koer.get(cls.id) || { antal: 0, sist: Promise.resolve(), nytt: {} };
  koer.set(cls.id, ko);
  ko.antal++;
  const nasta = ko.sist.then(async () => {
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
      if (!--ko.antal) koer.delete(cls.id);
      if (!syns(vid)) {
        if (fel && vad) sagMissat(vad, cls, fel);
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

/** Klar när inget väntar, hur det än gick, dock senast efter `tak` ms. */
export async function allaSparade(tak) {
  let ur;
  const klart = (async () => { while (vantar()) await Promise.all([...koer.values()].map((k) => k.sist)); })();
  await Promise.race([klart, new Promise((r) => { ur = setTimeout(r, tak); })]);
  clearTimeout(ur);
}
