// ============================================================================
// Rummet i 3D (#1016): pokalens korta namn på kortet i lådan.
//
//   kortNamn(nyckel, pokaler) → text eller null (inte en pokal)
//
// Kortet har plats för två rader. Alla kartpokaler heter "Kartmästare – Skolrekord …", så där hade det som skiljer
// dem åt klippts bort. Hela namnet står i `title`, i raden för vald sak och för skärmläsaren.
// En lärares egen karta visar sin titel. Är den lång klipps slutet.
// ============================================================================

import { packIdFranNyckel } from "../hitta-ratt/hr-pokal.js";

/** Högst 12 tecken på en rad och 11 i ett ord, annars blir det tre rader eller ett brutet ord. */
const KARTOR = {
  "sverige-stader": "Sverige: städer",
  "sverige-landskap": "Sverige: landskap",
  "sverige-lan": "Sverige: län",
  "sverige-geografi": "Sverige: geografi",
  "europa-lander-20": "Europa: 20 länder",
  "europa-lander-alla": "Europa: alla länder",
  "europa-huvudstader-20": "Europa: 20 huvudstäder",
  "europa-huvudstader-alla": "Europa: alla huvudstäder",
  "varlden-lander-30": "Världen: 30 länder",
  "varlden-huvudstader-30": "Världen: 30 huvudstäder",
  "europa-kanda-platser": "Europa: sevärdheter",
  "varlden-kanda-platser": "Världen: sevärdheter",
};

export function kortNamn(nyckel, pokaler) {
  const packId = packIdFranNyckel(nyckel);
  if (packId === null) return null;
  return KARTOR[packId] ?? pokaler?.find((p) => p.nyckel === nyckel)?.titel ?? null;
}
