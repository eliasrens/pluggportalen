// ============================================================================
// Havshoppet (#967): spelets rena regler – biom, varv, räknare, sträcka, plask
// och rekord. Ingen DOM, ingen three; testas i Node (test/hopp-logik.test.js).
//
//   nyttSpel({ rekord?, antalBiom? }) → spelet s (en omgång: start → "Sluta")
//     s.klarade  klarade biom i omgången      s.raknare  rätt i pågående biom, 0–9
//     s.ratt     rätt svar totalt (även omgjorda – Pluggmynten räknas på dem)
//     s.langst   omgångens längsta sträcka    s.rekord   högsta någonsin
//   biomNr(s)  → 0-baserat index i biomregistret
//   varv(s)    → 1, 2, 3 … (efter sista biomet börjar nästa varv)
//   stracka(s) → 10 per klarat biom + räknaren
//   svara(s, ratt) → { plask, nyttBiom, nyttVarv, nyttRekord }
//   lasRekord(lager, uid) / sparaRekord(lager, uid, rekord)
//     lager = localStorage. Nyckeln har elevens uid: flera elever delar dator.
//
// PLASK: 0–4 rätt i biomet → 0 av 10. 5–9 rätt → det säkra flaket, 5 av 10.
// Eleven stannar alltid i samma biom. Sträckan sjunker, rekordet aldrig – och
// svar som görs om höjer det inte förrän sträckan passerar det.
// ============================================================================

export const RATT_PER_BIOM = 10;
export const SAKERT_FLAK = 5;
export const ANTAL_BIOM = 3;

const heltal = (n) => Math.max(0, Math.floor(Number(n)) || 0);

export function nyttSpel({ rekord = 0, antalBiom = ANTAL_BIOM } = {}) {
  return { antalBiom, klarade: 0, raknare: 0, ratt: 0, langst: 0, rekord: heltal(rekord) };
}

export const biomNr = (s) => s.klarade % s.antalBiom;
export const varv = (s) => Math.floor(s.klarade / s.antalBiom) + 1;
export const stracka = (s) => s.klarade * RATT_PER_BIOM + s.raknare;

/** Ett svar. Efter tio rätt står räknaren på 0 i nästa biom; efter plask på 0 eller 5. */
export function svara(s, ratt) {
  if (!ratt) {
    s.raknare = s.raknare >= SAKERT_FLAK ? SAKERT_FLAK : 0;
    return { plask: true, nyttBiom: false, nyttVarv: false, nyttRekord: false };
  }
  s.ratt++;
  s.raknare++;
  const nyttBiom = s.raknare >= RATT_PER_BIOM;
  if (nyttBiom) {
    s.klarade++;
    s.raknare = 0;
  }
  const nu = stracka(s);
  s.langst = Math.max(s.langst, nu);
  const nyttRekord = nu > s.rekord;
  if (nyttRekord) s.rekord = nu;
  return { plask: false, nyttBiom, nyttVarv: nyttBiom && biomNr(s) === 0, nyttRekord };
}

const rekordNyckel = (uid) => `pp:havshoppet:${uid}:rekord`;

export function lasRekord(lager, uid) {
  try {
    return heltal(lager.getItem(rekordNyckel(uid)));
  } catch {
    return 0; // ingen lagring
  }
}

/** Sparar bara ett högre rekord (en annan flik kan ha hunnit längre). */
export function sparaRekord(lager, uid, rekord) {
  try {
    if (heltal(rekord) > lasRekord(lager, uid)) lager.setItem(rekordNyckel(uid), String(heltal(rekord)));
  } catch { /* ingen lagring */ }
}
