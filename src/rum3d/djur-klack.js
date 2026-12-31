// ============================================================================
// Rummet i 3D (#1018): äggen kläcks när deras tid har gått ut, också de som ligger i lådan. Ägget ser likadant ut till dess.
//
//   const klackning = skapaKlackning({ hamtaSd, klack, tick })
//     hamtaSd() → elevens data      klack() → Promise, kläcker på servern      tick() → var 15:e sekund
//   klackning.kolla()   är något ägg klart nu? Frågar inte servern innan det är det
//   klackning.stada()
//   aggKort(djur, sd, nu)   det som står i äggets panel
// ============================================================================

import { getSpecies } from "../art-pets-creatures.js";
import { hatchTimeFor } from "../data-pet.js";
import { petsFromData } from "../klass-membership.js";
import { lampan } from "./djur-data.js";

const KOLLA_MS = 15000;

/** "kläcks om ~2 dagar", en grov nedräkning. */
function countdownText(msLeft) {
  if (msLeft <= 0) return "kläcks vilken sekund som helst!";
  const min = Math.ceil(msLeft / 60000);
  if (min < 60) return `kläcks om ~${min} minut${min === 1 ? "" : "er"}`;
  const hours = Math.ceil(msLeft / 3600000);
  if (hours <= 36) return `kläcks om ~${hours} timm${hours === 1 ? "e" : "ar"}`;
  const days = Math.round(msLeft / 86400000) || 1;
  return `kläcks om ~${days} dag${days === 1 ? "" : "ar"}`;
}

/** Klart att kläckas, eller sparat på det gamla sättet (`pet`), som samma funktion skriver om. */
function finnsKlart(sd, nu) {
  const pets = petsFromData(sd, "aldre-husdjur").filter(Boolean);
  return pets.some((p) => p.eggBoughtAt && !p.hatchedAt && nu >= hatchTimeFor(p, lampan(sd))) || (pets.length > 0 && !Array.isArray(sd.pets));
}

export function skapaKlackning({ hamtaSd, klack, tick = () => {} }) {
  let pagar = false;
  async function kolla() {
    const sd = hamtaSd();
    if (pagar || !sd || !finnsKlart(sd, Date.now())) return;
    pagar = true;
    try {
      await klack();
    } finally {
      pagar = false;
    }
  }
  const timer = setInterval(() => {
    tick();
    kolla();
  }, KOLLA_MS);
  return { kolla, stada: () => clearInterval(timer) };
}

export function aggKort({ post }, sd, nu = Date.now()) {
  const valt = post?.eggSpecies ? getSpecies(post.eggSpecies) : null, varmt = post?.hasHeatLamp || lampan(sd);
  return {
    titel: valt ? `Ett ${valt.eggName || "ägg"} ruvar… ${valt.eggEmoji || "🥚"}` : "Ett ägg ruvar… 🥚",
    rader: [
      `Ägget ${countdownText(hatchTimeFor(post, varmt) - nu)}`,
      varmt && "🔦 Din värmelampa värmer ägget, så det kläcks mycket snabbare!",
      valt ? `Där inne sover en liten ${valt.name}. Titta in igen snart! 💤` : "Ingen vet vilken varelse som bor där inne. Titta in igen snart! 💤",
    ].filter(Boolean),
  };
}
