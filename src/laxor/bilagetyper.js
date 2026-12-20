// ============================================================================
// Läxor (#937, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §2): bilagetypregistret.
// Varje typ är ett objekt i en egen fil i src/laxor/typer/ – NY TYP = en ny
// fil + en rad i BILAGETYPER nedan (och en import), samma mönster som
// src/prov/prov-fragetyper.js. Det rena kontraktet (docs/LAXOR.md):
//   id, namn, ikon, beskrivning
//   validera(bilaga, ctx) → { ok, fel: [], varningar: [], value }
//                          (svenska fel utan plats – validateBilagor sätter
//                          "Bilaga 2 (Länk): "; value = typens fält utan id/typ)
// Vyerna (lärarens formulär B/D, elevens visning C/E) lägger sina egna filer
// bredvid – typfilerna är rena så att valideringen går att testa i Node.
//
// Hela src/laxor/ laddas med import() – aldrig statiskt från bootgrafen (#271).
// ============================================================================

import pdf from "./typer/pdf.js";
import lank from "./typer/lank.js";
import text from "./typer/text.js";
import glosor from "./typer/glosor.js";
import tabell from "./typer/tabell.js";
import plugga from "./typer/plugga.js";
import { GRANS, ID_RE } from "./typer/delat.js";

/** Registret i formulärets ordning ("+ PDF/bild", "+ Länk" …). */
export const BILAGETYPER = Object.freeze([pdf, lank, text, glosor, tabell, plugga]);

const PER_ID = new Map(BILAGETYPER.map((t) => [t.id, t]));

/** Alla typ-id i registrets ordning (speglas i firestore.rules lxBilagaOk). */
export const TYP_IDS = BILAGETYPER.map((t) => t.id);

/** Typen för ett id, eller null. */
export function bilagetyp(id) {
  return PER_ID.get(id) || null;
}

/** Ikonen för en bilaga (okänd typ = 📎). */
export const bilageIkon = (b) => bilagetyp(b?.typ)?.ikon || "📎";

/**
 * Validera läxans bilagor (1–6). Saknade och dubblerade id får nya (b1, b2 …),
 * givna giltiga id byts aldrig – de är nycklar i elevernas bock-dokument.
 * @param {object[]} lista
 * @param {{ classId?: string, laxaId?: string }} [ctx] skickas vidare till typerna (pdf: filens mapp)
 * @returns {{ ok: boolean, errors: string[], warnings: string[], value: object[] }}
 */
export function validateBilagor(lista, ctx = {}) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(lista)) return { ok: false, errors: ["Bilagorna måste vara en lista."], warnings, value: [] };
  if (lista.length < GRANS.bilagorMin) errors.push("Läxan behöver minst en bilaga.");
  if (lista.length > GRANS.bilagorMax) errors.push(`Läxan kan ha högst ${GRANS.bilagorMax} bilagor.`);

  const givna = new Set();
  const ids = lista.map((b) => {
    const id = typeof b?.id === "string" ? b.id.trim() : "";
    if (!ID_RE.test(id) || givna.has(id)) return null;
    givna.add(id);
    return id;
  });
  let n = 0;
  const nyttId = () => {
    do n++; while (givna.has(`b${n}`));
    givna.add(`b${n}`);
    return `b${n}`;
  };

  const value = lista.map((b, i) => {
    const plats = `Bilaga ${i + 1}`;
    if (!b || typeof b !== "object" || Array.isArray(b)) {
      errors.push(`${plats}: bilagan måste vara ett objekt.`);
      return null;
    }
    const typ = bilagetyp(b.typ);
    if (!typ) {
      errors.push(`${plats}: okänd bilagetyp "${b.typ}". Giltiga: ${TYP_IDS.map((t) => `"${t}"`).join(", ")}.`);
      return null;
    }
    if (ids[i] === null && b.id !== undefined && b.id !== null && b.id !== "") {
      warnings.push(`${plats} (${typ.namn}): id "${b.id}" byttes (ogiltigt eller dubblett).`);
    }
    const r = typ.validera(b, ctx);
    for (const f of r.fel) errors.push(`${plats} (${typ.namn}): ${f}.`);
    for (const v of r.varningar) warnings.push(`${plats} (${typ.namn}): ${v}.`);
    return { id: ids[i] ?? nyttId(), typ: typ.id, ...r.value };
  });
  return { ok: !errors.length, errors, warnings, value: errors.length ? [] : value };
}
