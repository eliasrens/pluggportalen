// ============================================================================
// Läxor F (#941, spec §3, §6.2): ren logik bakom lärarens "18 av 24 klara" och
// översikten per elev (laxl-klara.js ritar). Ingen DOM, ingen Firebase –
// testas i Node (test/laxor-klara.test.js).
//
//   klaraText(antal, totalt)      "18 av 24 klara" / "Alla 24 klara" / "Inga elever i klassen"
//   kapaAntal(antal, totalt)      räknefrågans svar klämt till 0…totalt (bockar från
//                                 elever som lämnat klassen räknas aldrig över)
//   raknaKlara(studentIds, bockar) { antal, totalt } – bara klassens elever
//   skaRaknas(laxa, nu)           läxor som får en räknare (synliga; schemalagda = 0)
//   resultatBilagor(laxa)         glosor-/tabellbilagorna med en kort rubrik
//   lasGlos(v) / lasTabell(v)     elevens resultat, defensivt (reglerna prövar inte
//                                 fälten: fel typ → null, tal klämda)
//   resultatText(bilaga, r)       "80 % · 2 försök" / "Bäst 15 i rad · 40 rätt"
//   klarNarText(v, nu)            "idag 14:05", "igår 9:12", "fre 18/12"
//   oversikt({ laxa, studentIds, namn, bockar, nu })
//                                 { antal, totalt, rader: [{ uid, namn, klar, nar, resultat }] }
//   skaUppdatera(senast, nu, synlig) räknarna läses om medan listan visas (#945)
// ============================================================================

import { tillMs, VECKODAGAR } from "../veckans-laxor.js";
import { STANDARD_MAL, tabellNamn } from "../typer/tabell.js";

const DAG_MS = 24 * 60 * 60 * 1000;
/** Taket för räknade tal (forsok, ratt …) – en elev kan skriva vad som helst i sin bock. */
const MAX_TAL = 1_000_000;

/** Heltal i [min, max] – annars null (inte ett tal, NaN, Infinity). */
export function klamTal(v, min, max) {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.min(max, Math.max(min, Math.round(v)));
}

export function kapaAntal(antal, totalt) {
  const t = klamTal(totalt, 0, MAX_TAL) ?? 0;
  return klamTal(antal, 0, t) ?? 0;
}

export function klaraText(antal, totalt) {
  const t = klamTal(totalt, 0, MAX_TAL) ?? 0;
  if (!t) return "Inga elever i klassen";
  const a = kapaAntal(antal, t);
  return a === t ? `Alla ${t} klara` : `${a} av ${t} klara`;
}

const hamta = (bockar, uid) => (bockar instanceof Map ? bockar.get(uid) : bockar?.[uid]) ?? null;
const arKlar = (bock) => !!bock && typeof bock === "object" && bock.klar === true;

/** Klassens elever (studentIds) som bockat läxan. Bockar från andra uid räknas inte. */
export function raknaKlara(studentIds, bockar) {
  const elever = [...new Set(Array.isArray(studentIds) ? studentIds.filter((u) => typeof u === "string" && u) : [])];
  return { antal: elever.filter((u) => arKlar(hamta(bockar, u))).length, totalt: elever.length };
}

/** Räknaren visas för läxor som eleverna ser eller har sett (synligFran passerad). */
export function skaRaknas(laxa, nu) {
  const fran = tillMs(laxa?.synligFran);
  return fran !== null && fran <= nu;
}

/** Bilagorna som har resultat i bocken (glosor, tabell) – i lärarens ordning. */
export function resultatBilagor(laxa) {
  const lista = (Array.isArray(laxa?.bilagor) ? laxa.bilagor : [])
    .filter((b) => b && typeof b.id === "string" && (b.typ === "glosor" || b.typ === "tabell"));
  const antalGlosor = lista.filter((b) => b.typ === "glosor").length;
  let nr = 0;
  return lista.map((b) => {
    if (b.typ === "glosor") {
      nr += 1;
      const sprak = typeof b.fran === "string" && typeof b.till === "string" && b.fran && b.till ? ` ${b.fran}–${b.till}` : "";
      return { id: b.id, typ: "glosor", rubrik: `Glosor${antalGlosor > 1 ? ` ${nr}` : ""}${sprak}` };
    }
    const namn = tabellNamn(b.tabeller);
    return {
      id: b.id, typ: "tabell",
      rubrik: `${namn.charAt(0).toUpperCase()}${namn.slice(1)}${b.division === true ? " + division" : ""}`,
      mal: klamTal(b.mal, 1, 100) ?? STANDARD_MAL,
    };
  });
}

const arObjekt = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/** Glosresultatet { basta 0–100 %, forsok, senast } – null om det saknas eller är trasigt. */
export function lasGlos(v) {
  if (!arObjekt(v)) return null;
  const basta = klamTal(v.basta, 0, 100);
  const forsok = klamTal(v.forsok, 0, MAX_TAL);
  if (basta === null && !forsok) return null;
  return { basta, forsok: forsok ?? 0, senast: tillMs(v.senast) };
}

/** Tabellresultatet { basta (rätt i rad), ratt (totalt), forsok, senast } – null om det saknas/är trasigt. */
export function lasTabell(v) {
  if (!arObjekt(v)) return null;
  const basta = klamTal(v.basta, 0, MAX_TAL);
  const ratt = klamTal(v.ratt, 0, MAX_TAL);
  const forsok = klamTal(v.forsok, 0, MAX_TAL);
  if (basta === null && ratt === null && !forsok) return null;
  return { basta: basta ?? 0, ratt: ratt ?? 0, forsok: forsok ?? 0, senast: tillMs(v.senast) };
}

/** Elevens resultat för en bilaga ur bocken (bock.glosor[id] / bock.tabell[id]). */
export function lasResultat(bock, bilaga) {
  if (!arObjekt(bock)) return null;
  const falt = bock[bilaga.typ];
  if (!arObjekt(falt)) return null;
  return bilaga.typ === "glosor" ? lasGlos(falt[bilaga.id]) : lasTabell(falt[bilaga.id]);
}

export function resultatText(bilaga, r) {
  if (!r) return "–";
  if (bilaga.typ === "glosor") {
    const forsok = `${r.forsok} försök`;
    return r.basta === null ? forsok : `${r.basta} % · ${forsok}`;
  }
  return `Bäst ${r.basta} i rad · ${r.ratt} rätt`;
}

/** Nått målet? Glosor: 100 %, tabell: lärarens mål i rad. */
export function resultatNatt(bilaga, r) {
  if (!r) return false;
  return bilaga.typ === "glosor" ? r.basta === 100 : r.basta >= (bilaga.mal ?? STANDARD_MAL);
}

const tid = (d) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
const dagStart = (ms) => new Date(ms).setHours(0, 0, 0, 0);

export function klarNarText(v, nu = Date.now()) {
  const ms = tillMs(v);
  if (ms === null) return "";
  const d = new Date(ms);
  const dagar = Math.round((dagStart(nu) - dagStart(ms)) / DAG_MS);
  if (dagar === 0) return `idag ${tid(d)}`;
  if (dagar === 1) return `igår ${tid(d)}`;
  return `${VECKODAGAR[d.getDay()].slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1}`;
}

/**
 * Översikten för en läxa: klassens elever i bokstavsordning (sv) med bock och
 * resultat. `namn` = { uid: namn }; en elev utan namn heter "Okänd elev".
 */
export function oversikt({ laxa, studentIds, namn = {}, bockar, nu = Date.now() }) {
  const bilagor = resultatBilagor(laxa);
  const { antal, totalt } = raknaKlara(studentIds, bockar);
  const elever = [...new Set(Array.isArray(studentIds) ? studentIds.filter((u) => typeof u === "string" && u) : [])];
  const rader = elever.map((uid) => {
    const bock = hamta(bockar, uid);
    const klar = arKlar(bock);
    return {
      uid,
      namn: (typeof namn[uid] === "string" && namn[uid].trim()) || "Okänd elev",
      klar,
      nar: klar ? klarNarText(bock.klarNar, nu) : "",
      resultat: bilagor.map((b) => {
        const r = lasResultat(bock, b);
        return { id: b.id, text: resultatText(b, r), natt: resultatNatt(b, r), finns: !!r };
      }),
    };
  }).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
  return { antal, totalt, bilagor, rader };
}

/** Räknarna läses om så här ofta medan listan och fliken syns (#945) – en räknefråga per läxa. */
export const UPPDATERA_MS = 60 * 1000;

/** Läsa om räknarna nu? Bara när fliken syns och senaste läsningen är minst UPPDATERA_MS gammal. */
export function skaUppdatera(senast, nu, synlig) {
  return !!synlig && nu - (Number(senast) || 0) >= UPPDATERA_MS;
}
