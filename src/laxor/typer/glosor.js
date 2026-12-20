// ============================================================================
// Läxor (#937, spec §2, §4.1) – bilagetypen "glosor": en inbäddad gloslista.
// Två kolumner med rubriker ("Svenska" | "Engelska", går att ändra) och 2–40
// ordpar. Dubbletter ger en varning, inget fel. Editorn och inklistringen
// byggs i D, övningslägena i E.
//   { fran, till, par: [{ a, b }] }
// ============================================================================

import { GRANS, arText, resultat, tecken, trimmad } from "./delat.js";

export const STANDARD_FRAN = "Svenska";
export const STANDARD_TILL = "Engelska";

/** Dubbletter (samma ord i vänsterkolumnen, utan hänsyn till versaler). */
export function glosDubbletter(par) {
  const sett = new Set();
  const dubbel = [];
  for (const p of par) {
    const k = trimmad(p?.a).toLocaleLowerCase("sv");
    if (k && sett.has(k) && !dubbel.includes(p.a.trim())) dubbel.push(p.a.trim());
    sett.add(k);
  }
  return dubbel;
}

function sprak(v, standard, namn, fel) {
  if (v === undefined || v === null || v === "") return standard;
  if (!arText(v)) {
    fel.push(`${namn} måste vara en text`);
    return standard;
  }
  const t = v.trim();
  if (tecken(t) > GRANS.sprak) fel.push(`${namn} är för lång (högst ${GRANS.sprak} tecken)`);
  return t;
}

export default {
  id: "glosor",
  namn: "Glosor",
  ikon: "🔤",
  beskrivning: "Ordpar som eleven övar på: vändkort, para ihop och skriv.",

  validera(b) {
    const fel = [];
    const varningar = [];
    const fran = sprak(b.fran, STANDARD_FRAN, "rubriken för första kolumnen", fel);
    const till = sprak(b.till, STANDARD_TILL, "rubriken för andra kolumnen", fel);
    const par = [];
    if (!Array.isArray(b.par)) fel.push('gloslistan ("par") saknas');
    else {
      b.par.forEach((p, i) => {
        const a = trimmad(p?.a);
        const bb = trimmad(p?.b);
        if (!a && !bb) return; // tom rad hoppas över
        if (!a || !bb) fel.push(`rad ${i + 1}: båda orden behövs`);
        else if (tecken(a) > GRANS.ord || tecken(bb) > GRANS.ord) fel.push(`rad ${i + 1}: ett ord är för långt (högst ${GRANS.ord} tecken)`);
        par.push({ a, b: bb });
      });
      if (par.length < GRANS.glosparMin) fel.push(`minst ${GRANS.glosparMin} ordpar behövs`);
      if (par.length > GRANS.glosparMax) fel.push(`högst ${GRANS.glosparMax} ordpar`);
      const dubbel = glosDubbletter(par);
      if (dubbel.length) varningar.push(`samma ord finns flera gånger: ${dubbel.join(", ")}`);
    }
    return resultat(fel, varningar, { fran, till, par });
  },
};
