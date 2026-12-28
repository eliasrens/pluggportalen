// ============================================================================
// Läxor E (#943, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.2): glosövningens
// rena logik – riktningen, vändkorten, Para ihop-omgångarna, Skriv-omgångarna
// och språket för uppläsningen. Ingen DOM, ingen Firebase; testas i Node
// (test/laxor-glosor.test.js). Vyn är lxe-glosor.js, rättningen
// src/laxor/glosor-rattning.js.
//
//   glosKort(bilaga, omvand) → { fran, till, kort: [{ id, fram, bak, godtar }] }
//     fram = ordet som visas, bak = översättningen; omvand = en→sv (till → fran).
//     godtar = alla översättningar för samma ord (läraren kan ha skrivit ett
//     ord två gånger med olika översättning – båda räknas som rätt i Skriv).
//   sprakKod(rubrik) → "sv-SE" | "en-GB" | "es-ES" | "de-DE" | "fr-FR" | null
//
//   Lär dig:  nyLek(kort, rng?) · lekKort(lek) · lekKan(lek) · lekInteAn(lek)
//             Ett "Inte än"-kort kommer tillbaka efter TILLBAKA_EFTER andra kort
//             (eller sist när färre är kvar). Leken är slut när alla är "Kan".
//   Para ihop: paraPar(kort) → [{ id, term, definition }] – ord som står flera
//             gånger (samma ord på någon sida) slås ihop till ETT par ("glad" →
//             "happy / cheerful"), annars vore två likadana kort "fel" par.
//             paraOmgangar(par, rng?) → [[par…], …] högst PARA_MAX per bräde
//             (games-match.js håller brädet på 6 par), jämnt fördelade.
//   Skriv:    skrivOmgang(kort, missade, rng?) → [id…] alla ord en gång i
//             blandad ordning + en extra gång för varje ord eleven svarade fel på
//             i förra omgången (inte direkt efter sig självt). procent(ratt, antal).
//             nyttResultat(sparat, procent) → det som ska in i bocken + vad
//             myntkroken (E3) behöver veta.
// ============================================================================

import { normalisera } from "../glosor-rattning.js";
import { STANDARD_FRAN, STANDARD_TILL } from "../typer/glosor.js";

export const TILLBAKA_EFTER = 3;
export const PARA_MAX = 6;

/** Fisher–Yates med valfri slumpkälla (tester). */
export function blanda(lista, rng = Math.random) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function glosKort(b, omvand = false) {
  const fran = String(b?.fran || STANDARD_FRAN);
  const till = String(b?.till || STANDARD_TILL);
  const par = (Array.isArray(b?.par) ? b.par : [])
    .map((p) => ({ a: String(p?.a ?? "").trim(), b: String(p?.b ?? "").trim() }))
    .filter((p) => p.a && p.b);
  const kort = par.map((p, id) => (omvand ? { id, fram: p.b, bak: p.a } : { id, fram: p.a, bak: p.b }));
  const perOrd = new Map();
  for (const k of kort) {
    const n = normalisera(k.fram);
    if (!perOrd.has(n)) perOrd.set(n, []);
    perOrd.get(n).push(k.bak);
  }
  for (const k of kort) k.godtar = perOrd.get(normalisera(k.fram));
  return omvand ? { fran: till, till: fran, kort } : { fran, till, kort };
}

// Kolumnrubriken → språk för speechSynthesis. Svenska och engelska namn, och
// språkens egna (läraren kan skriva "Español"). Okänd rubrik → ingen uppläsning.
const SPRAK = [
  [/^(svenska|swedish|svensk)$/, "sv-SE"],
  [/^(engelska|english|engelsk)$/, "en-GB"],
  [/^(spanska|spanish|español|espanol|spansk)$/, "es-ES"],
  [/^(tyska|german|deutsch|tysk)$/, "de-DE"],
  [/^(franska|french|français|francais|fransk)$/, "fr-FR"],
];

export function sprakKod(rubrik) {
  const r = String(rubrik ?? "").normalize("NFC").trim().toLocaleLowerCase("sv");
  return SPRAK.find(([re]) => re.test(r))?.[1] ?? null;
}

// --- Lär dig (vändkort) ------------------------------------------------------

export function nyLek(kort, rng = Math.random) {
  return { ko: blanda(kort.map((k) => k.id), rng), kan: 0, total: kort.length };
}

/** Id för kortet som visas nu, eller null när alla är "Kan". */
export const lekKort = (lek) => (lek.ko.length ? lek.ko[0] : null);

export function lekKan(lek) {
  if (!lek.ko.length) return;
  lek.ko.shift();
  lek.kan++;
}

export function lekInteAn(lek) {
  if (!lek.ko.length) return;
  const id = lek.ko.shift();
  lek.ko.splice(Math.min(TILLBAKA_EFTER, lek.ko.length), 0, id);
}

// --- Para ihop ---------------------------------------------------------------

export function paraPar(kort) {
  const grupp = kort.map((_, i) => i);
  const rot = (i) => (grupp[i] === i ? i : (grupp[i] = rot(grupp[i])));
  for (const sida of ["fram", "bak"]) {
    const forst = new Map();
    kort.forEach((k, i) => {
      const n = normalisera(k[sida]);
      if (forst.has(n)) grupp[rot(i)] = rot(forst.get(n));
      else forst.set(n, i);
    });
  }
  const per = new Map();
  kort.forEach((k, i) => {
    const r = rot(i);
    if (!per.has(r)) per.set(r, []);
    per.get(r).push(k);
  });
  // Varje ord en gång, i den stavning det först stod.
  const unika = (lista) => {
    const sett = new Map();
    for (const t of lista) if (!sett.has(normalisera(t))) sett.set(normalisera(t), t);
    return [...sett.values()].join(" / ");
  };
  return [...per.values()].map((g) => ({ id: g[0].id, term: unika(g.map((k) => k.fram)), definition: unika(g.map((k) => k.bak)) }));
}

export function paraOmgangar(kort, rng = Math.random) {
  const alla = blanda(kort, rng);
  if (!alla.length) return [];
  const antal = Math.ceil(alla.length / PARA_MAX);
  const storlek = Math.ceil(alla.length / antal);
  const ut = [];
  for (let i = 0; i < alla.length; i += storlek) ut.push(alla.slice(i, i + storlek));
  return ut;
}

// --- Skriv -------------------------------------------------------------------

/**
 * En omgång: alla ord en gång, blandade, och de missade en gång till – den
 * extra gången läggs inte direkt efter samma ord (om det går).
 */
export function skrivOmgang(kort, missade = [], rng = Math.random) {
  const lista = blanda(kort.map((k) => k.id), rng);
  const finns = new Set(lista);
  for (const id of blanda([...new Set(missade)].filter((id) => finns.has(id)), rng)) {
    const tillatna = [];
    for (let i = 0; i <= lista.length; i++) {
      if (lista[i - 1] !== id && lista[i] !== id) tillatna.push(i);
    }
    const pos = tillatna.length ? tillatna[Math.floor(rng() * tillatna.length)] : lista.length;
    lista.splice(pos, 0, id);
  }
  return lista;
}

export const procent = (ratt, antal) => (antal > 0 ? Math.round((100 * ratt) / antal) : 0);

/**
 * Omgången klar: bockens nya bästa och vad myntkroken behöver.
 *   sparat = bästa hittills (bocken/sessionen), pr = omgångens procent
 */
export function nyttResultat(sparat, pr) {
  const fore = Math.max(0, Math.min(100, Number(sparat) || 0));
  const p = Math.max(0, Math.min(100, Math.round(Number(pr) || 0)));
  return {
    basta: Math.max(fore, p),
    nyttBasta: p > fore,
    forsta80: p >= 80 && fore < 80,
    forsta100: p === 100 && fore < 100,
  };
}

/**
 * Raden under omgångens resultat (#945): nytt rekord, det bästa hittills – men
 * aldrig "Bästa hittills: 0 %" (inget rekord än = en uppmuntran i stället).
 */
export function rekordText(pr, fore) {
  if (pr > fore) return "Nytt rekord!";
  if (fore > 0) return `Bästa hittills: ${fore} %`;
  return "Kör igen – det går bättre för varje gång!";
}
