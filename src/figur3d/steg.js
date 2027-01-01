// ============================================================================
// Figurerna i 3D (#1048): kroppen och kläderna räknas ut i steg, med en paus mellan stegen, så att bilden inte stannar.
//
//   byggISteg(T, { recept, klader, enkel, kropp, avbruten }) → löfte
//     kropp      det som redan är byggt i samma form ({ uppstick }), eller null när kroppen också ska byggas
//     avbruten() → true när bygget inte behövs längre. Frågas efter varje paus
//     svaret     { kropp: { bitar, uppstick, synliga } | null, byggda, tata, genom }, eller null när det avbröts
//       byggda   delarna till varje plagg, i samma ordning som klader      bitar, tata, genom   till skarvaGeo i bygg.js
//   paus() → löfte som är klart när webbläsaren har hunnit rita en bild
//
// Här skapas inget som måste släppas: ett bygge som avbryts lämnar bara tal efter sig. Ett steg bygger högst kroppen eller ett plagg.
// ============================================================================

import { antalNat, dela, raknaGeo } from "./bygg.js";
import { medUppstick } from "./genom.js";
import { medDetalj } from "./nat.js";
import { ryggkarta } from "./ryggsaker.js";
import { ledNummer } from "./skelett.js";

const ENKEL = 0.5; // den enklare formen har hälften så många steg åt varje håll, alltså runt en fjärdedel av trianglarna
const LANGST = 100; // millisekunder: kommer ingen bildruta på så länge fortsätter bygget ändå

export const paus = () => new Promise((klar) => {
  let klocka = null, gjort = false;
  // Ett meddelande kommer fram först när bilden är ritad, och till skillnad från en timer bromsas det inte i en dold flik.
  const vidare = () => {
    if (gjort) return;
    gjort = true;
    clearTimeout(klocka);
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => { port1.close(); klar(); };
    port2.postMessage(null);
  };
  if (typeof requestAnimationFrame !== "function" || globalThis.document?.hidden) return vidare();
  klocka = setTimeout(vidare, LANGST); // fliken kan döljas medan vi väntar
  requestAnimationFrame(vidare);
});

/** Varje yield är en paus. */
function* stegen(T, { recept, klader, enkel, kropp }) {
  const { matt } = recept, nummer = ledNummer(matt);
  const bygg = (delar) => medDetalj(enkel ? ENKEL : 1, () => delar(matt)), rakna = (delar) => raknaGeo(T, delar, nummer, matt.golv);
  let ny = null;
  yield;
  if (!kropp) {
    // Horn, öron och antenner (uppstick) ritas med hatten, där de går genom den. De ligger sist i kroppen, så att de går att hoppa över.
    const delar = bygg(recept.delar), synliga = delar.filter((d) => !d.uppstick), uppstick = delar.filter((d) => d.uppstick);
    ny = { bitar: [rakna([...synliga, ...uppstick])], uppstick, synliga: 3 * antalNat(synliga) };
    yield;
  }
  const { uppstick } = kropp ?? ny, hatt = klader.find((plagg) => plagg.plats === "hatt"), pa = (plagg) => plagg.plats === "rygg";
  // Det på ryggen hänger utanpå figuren och de andra kläderna. Det byggs sist, och får de andra färdigbyggda.
  const egna = new Map(), fardig = (plagg) => (egna.has(plagg) ? { ...plagg, delar: () => egna.get(plagg) } : plagg), klara = new Map();
  for (const plagg of [...klader.filter((p) => !pa(p)), ...klader.filter(pa)]) {
    if (pa(plagg)) {
      ryggkarta(matt, { figur: recept }); // figurens del av kartan är lika mycket arbete som kroppen. Den räknas ut en gång
      yield;
    }
    const sallskap = { figur: recept, klader: klader.map(fardig) };
    let delar = bygg((m) => plagg.delar(m, sallskap));
    egna.set(plagg, delar);
    if (plagg === hatt && uppstick.length) {
      yield;
      delar = bygg((m) => medUppstick({ delar: () => uppstick }, fardig(hatt), m));
    }
    const { tata, genom } = dela(delar);
    klara.set(plagg, { delar, tata: rakna(tata), genom: rakna(genom) });
    yield;
  }
  const alla = klader.map((plagg) => klara.get(plagg));
  return { kropp: ny, byggda: alla.map((p) => p.delar), tata: alla.map((p) => p.tata), genom: alla.map((p) => p.genom) };
}

export async function byggISteg(T, { avbruten, ...val }) {
  const steg = stegen(T, val);
  for (;;) {
    const { done, value } = steg.next();
    if (done) return value;
    await paus();
    if (avbruten()) return null;
  }
}
