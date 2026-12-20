// ============================================================================
// Läxor (#937, spec §3): validering av en hel läxa innan den sparas i
// laxor/{laxaId} – samma form som validateProv:
//   validateLaxa(obj, ctx) → { ok, errors: string[], warnings: string[], value }
// `value` är läxdokumentets innehåll utan classId/createdBy/skapad/andrad
// (dem sätter formuläret, B): titel, amne, beskrivning, bilagor, synligFran,
// klarTill (Date), arkiverad, myntPa. Gränserna speglas i firestore.rules
// (lxLaxaOk) – test/laxor-bilagor.test.js håller dem i synk.
// ============================================================================

import { validateBilagor } from "./bilagetyper.js";
import { GRANS, arText, tecken } from "./typer/delat.js";
import { tillMs } from "./veckans-laxor.js";

/**
 * @param {object} l läxan ({ titel, amne?, beskrivning?, bilagor, klarTill, synligFran?, myntPa?, arkiverad? })
 * @param {{ classId?: string, laxaId?: string, nu?: number }} [ctx]
 */
export function validateLaxa(l, ctx = {}) {
  if (!l || typeof l !== "object" || Array.isArray(l)) {
    return { ok: false, errors: ["Läxan måste vara ett objekt."], warnings: [], value: null };
  }
  const errors = [];
  const warnings = [];
  const titel = typeof l.titel === "string" ? l.titel.trim() : "";
  if (!arText(titel)) errors.push("Läxan: titeln saknas.");
  else if (tecken(titel) > GRANS.titel) errors.push(`Läxan: titeln är för lång (högst ${GRANS.titel} tecken).`);

  let amne = null;
  if (l.amne !== undefined && l.amne !== null && String(l.amne).trim() !== "") {
    if (typeof l.amne !== "string") errors.push("Läxan: ämnet måste vara en text.");
    else if (tecken(l.amne.trim()) > GRANS.amne) errors.push(`Läxan: ämnet är för långt (högst ${GRANS.amne} tecken).`);
    else amne = l.amne.trim();
  }
  let beskrivning = "";
  if (l.beskrivning !== undefined && l.beskrivning !== null) {
    if (typeof l.beskrivning !== "string") errors.push("Läxan: beskrivningen måste vara en text.");
    else if (tecken(l.beskrivning.trim()) > GRANS.beskrivning) errors.push(`Läxan: beskrivningen är för lång (högst ${GRANS.beskrivning} tecken).`);
    else beskrivning = l.beskrivning.trim();
  }

  const klarMs = tillMs(l.klarTill);
  if (klarMs === null) errors.push("Läxan: slutdatum (klarTill) saknas.");
  const nu = ctx.nu ?? Date.now();
  const synligMs = l.synligFran === undefined || l.synligFran === null ? nu : tillMs(l.synligFran);
  if (synligMs === null) errors.push("Läxan: \"Synlig från\" är inget giltigt datum.");
  if (klarMs !== null && synligMs !== null && synligMs > klarMs) {
    errors.push("Läxan: läxan måste synas innan slutdatumet.");
  } else if (klarMs !== null && klarMs < nu) {
    warnings.push("Läxan: slutdatumet har redan passerat.");
  }
  for (const k of ["myntPa", "arkiverad"]) {
    if (l[k] !== undefined && l[k] !== null && typeof l[k] !== "boolean") errors.push(`Läxan: "${k}" måste vara true eller false.`);
  }

  const b = validateBilagor(l.bilagor, ctx);
  errors.push(...b.errors);
  warnings.push(...b.warnings);
  if (errors.length) return { ok: false, errors, warnings, value: null };
  return {
    ok: true, errors, warnings,
    value: {
      titel, amne, beskrivning, bilagor: b.value,
      synligFran: new Date(synligMs), klarTill: new Date(klarMs),
      arkiverad: l.arkiverad === true, myntPa: l.myntPa !== false,
    },
  };
}
