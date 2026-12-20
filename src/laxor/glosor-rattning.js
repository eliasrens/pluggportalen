// ============================================================================
// Läxor E (#943, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.2): rättningen i
// glosövningens "Skriv". Ren modul, inga beroenden (test/laxor-glosor-rattning.test.js).
//
//   rattaGlosa(svar, facit) → { ratt, nastan, facit }
//     ratt   = svaret godtas
//     nastan = ett tecken fel ("Nästan! Rätt stavning: …") – räknas INTE som rätt
//     facit  = lärarens ord som det står (det som visas efter svaret)
//
// Vad som godtas (spec + antaganden, docs/LAXOR.md "Beslut (E)"):
//   • versaler, mellanslag i början/slutet och dubbla mellanslag spelar ingen roll;
//     samma bokstav skriven som ett eller två Unicode-tecken (NFC) är samma
//   • "to run" = "run" (och "att springa" = "springa") – åt båda hållen
//   • a/an/the före ett ord: "a dog" = "dog" = "the dog" – åt båda hållen
//   • punkt/utropstecken/frågetecken sist spelar ingen roll
//   • facit med alternativ: "glad / lycklig" (snedstreck) eller "glad, lycklig"
//     (komma – bara när varje del är ETT ord, så att "Hej, hur mår du?" inte godtar
//     "hej"): ett räcker, och hela facit godtas också
//   • ¿ ¡ först (spanska) spelar ingen roll
//   • parentes i facit är valfri: "(en) hund" godtar "hund" och "en hund"
//   • å/ä/ö, ñ, ü är egna bokstäver: "hast" för "häst" är nästan rätt, inte rätt
// ============================================================================

const FORLED = /^(?:to|att)\s+(?=\S)/;
const ARTIKEL = /^(?:a|an|the)\s+(?=\S)/;

/** Gemener, NFC, ett mellanslag mellan orden, inga skiljetecken sist. */
export function normalisera(s) {
  return String(s ?? "")
    .normalize("NFC")
    .toLocaleLowerCase("sv")
    .replace(/[‘’ʼ]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[¿¡]+\s*/, "")
    .replace(/\s*[.!?]+$/, "")
    .trim();
}

/** Utan "to"/"att" och a/an/the först (normaliserad text in). */
function karna(s) {
  let t = s.replace(FORLED, "");
  t = t.replace(ARTIKEL, "");
  return t;
}

/** Facitets godtagbara former (normaliserade, utan to/att/artikel). */
export function facitFormer(facit) {
  const former = new Set();
  const hela = String(facit ?? "");
  const delar = new Set([hela]);
  for (const d of hela.split("/")) {
    delar.add(d);
    const komma = d.split(",");
    // Komma = alternativ bara när varje del är ett ord (artikel/to får stå före).
    if (komma.length > 1 && komma.every((k) => karna(normalisera(k.replace(/[()]/g, ""))).split(" ").length === 1)) {
      for (const k of komma) delar.add(k);
    }
  }
  for (const d of [...delar].map((x) => x.trim()).filter(Boolean)) {
    const utan = d.replace(/\([^)]*\)/g, " ");     // "(en) hund" → "hund"
    const med = d.replace(/[()]/g, "");            // "(en) hund" → "en hund"
    for (const v of [utan, med]) {
      const n = normalisera(v);
      if (n) former.add(karna(n));
    }
  }
  return [...former];
}

/** Optimal string alignment-avstånd (byte, tillägg, borttag, två bokstäver i fel ordning). */
export function avstand(a, b) {
  const x = [...a];
  const y = [...b];
  if (Math.abs(x.length - y.length) > 1) return 2; // vi bryr oss bara om 0, 1 eller "mer"
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      const kost = x[i - 1] === y[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + kost);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[x.length][y.length];
}

export function rattaGlosa(svar, facit) {
  const ut = { ratt: false, nastan: false, facit: String(facit ?? "").trim() };
  const n = normalisera(svar);
  if (!n) return ut;
  const s = karna(n);
  const former = facitFormer(facit);
  if (former.includes(s)) return { ...ut, ratt: true };
  // Nästan: ett tecken fel mot någon form. Ord på ett tecken räknas aldrig som "nästan".
  ut.nastan = former.some((f) => [...f].length > 1 && avstand(s, f) === 1);
  return ut;
}
