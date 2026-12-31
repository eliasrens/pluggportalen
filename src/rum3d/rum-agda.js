// ============================================================================
// Rummet i 3D (#1009): vad eleven äger som kan stå i ett rum. Ren logik ur studentData.
//
//   agdaSaker(sd, pokaler) → [{ id, antal }]   möbler, dekor, mat, värmelampan, pokaler
//   agerAntal(sd, id, pokaler) → antal          0 = äger inte / hör inte hemma i ett rum
//   agdaDjur(sd) → [{ id, sort, art, namn, … }] husdjur, ägg, vanliga djur, gårdsdjur, draken
//
// `pokaler` = listan från laddaHusPokaler ([{ nyckel, namn, … }]), eller null när den
// inte är läst: då räknas en pokal som står framme som elevens, så att den inte försvinner.
// Detsamma gäller kartpokalerna när listan har utanKartor (deras dokument saknas eller gick inte att läsa).
// Säsongs-, köks- och matvarorna läggs i katalogen först av loadCollectionArt(). Ett id
// som katalogen inte känner till räknas därför som ägt (okand: true), aldrig som borta.
// ============================================================================

import { getItem, isAnimalItem, isGardenItem, isHouseItem, isWearable } from "../shop-items.js";
import { ownedCount, petsFromData } from "../klass-membership.js";
import { farmFromData } from "../farm-core.js";
import { arPokalNyckel } from "../hitta-ratt/hr-pokal.js";
import { DRAKE_NYCKEL } from "./rum-tal.js";

const SCHACKPOKAL = "hrpokal-schack-";
const lista = (v) => (Array.isArray(v) ? v : []);
const harText = (v) => typeof v === "string" && v !== "";

/** Samma urval som 2D-rummets låda (roomItemsOwned i varld-rum.js). */
function arRumssak(id) {
  return !isWearable(id) && !isAnimalItem(id) && !isHouseItem(id) && !isGardenItem(id)
    && id !== "mystery-egg" && getItem(id)?.category !== "avatar";
}

function agerPokal(sd, nyckel, pokaler) {
  if (!pokaler || pokaler.some((p) => p.nyckel === nyckel)) return 1;
  // Schackets pokaler står i elevens egen data. De kan saknas i listan när de inte gick att ladda.
  if (nyckel.startsWith(SCHACKPOKAL)) return sd?.schack?.pokaler?.[nyckel.slice(SCHACKPOKAL.length)] != null ? 1 : 0;
  return pokaler.utanKartor ? 1 : 0;
}

export function agerAntal(sd, id, pokaler = null) {
  if (arPokalNyckel(id)) return agerPokal(sd, id, pokaler);
  return arRumssak(id) ? ownedCount(sd, id) : 0;
}

export function agdaSaker(sd, pokaler = null) {
  const counts = sd?.ownedCounts && typeof sd.ownedCounts === "object" ? Object.keys(sd.ownedCounts) : [];
  const ids = [...new Set([...lista(sd?.ownedItems), ...counts])].filter((id) => harText(id) && !arPokalNyckel(id));
  return [...lista(pokaler).map((p) => p.nyckel), ...ids]
    .map((id) => ({ id, antal: agerAntal(sd, id, pokaler), ...(arPokalNyckel(id) || getItem(id) ? {} : { okand: true }) }))
    .filter((s) => s.antal > 0);
}

/**
 * Elevens djur. `id` är djurets nyckel i `tre.djur`: samma id/uid som i 2D.
 * Gårdsdjuren är med var de än bor på gården (farm.placedAnimals). Det valet hör till gården och
 * ändras inte av att djuret står i 3D-rummet.
 */
export function agdaDjur(sd) {
  const ut = [];
  const tagna = new Set();
  const lagg = (id, resten) => {
    let nyckel = id; // två äldre poster utan uid kan ha samma id: löpnummer, så att inget djur saknas
    for (let n = 2; tagna.has(nyckel); n++) nyckel = `${id}#${n}`;
    tagna.add(nyckel);
    ut.push({ id: nyckel, ...resten, namn: harText(resten.namn) ? resten.namn : null });
  };

  if (sd?.brakdrake?.id) lagg(DRAKE_NYCKEL, { sort: "drake", art: "brakdrake", namn: sd.brakdrake.name });
  for (const p of petsFromData(sd || {}, "aldre-husdjur")) {
    if (!p || !harText(p.id)) continue;
    if (p.hatchedAt) lagg(p.id, { sort: "husdjur", art: p.speciesId, namn: p.name });
    else lagg(p.id, { sort: "agg", art: p.eggSpecies || null, namn: p.name });
  }
  const djur = lista(sd?.roomAnimals).filter((a) => a && harText(a.id) && (isAnimalItem(a.id) || !getItem(a.id)));
  for (const a of djur) lagg(harText(a.uid) ? a.uid : a.id, { sort: "djur", art: a.id, namn: a.name });
  // Djur köpta som möbler förr finns bara i ownedItems, ett per art (som animalsFromData).
  const arter = new Set(djur.map((a) => a.id));
  for (const id of new Set(lista(sd?.ownedItems))) {
    if (isAnimalItem(id) && !arter.has(id)) lagg(id, { sort: "djur", art: id, namn: null });
  }
  for (const a of farmFromData(sd).animals) lagg(a.uid, { sort: "gard", art: a.id, namn: a.name });
  return ut;
}
