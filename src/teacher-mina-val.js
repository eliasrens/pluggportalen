// ============================================================================
// Pluggporten – lärarsidan: sidorna under Klassen (teacher-mina-val.js)
// ----------------------------------------------------------------------------
// #804 och #994 (epic #985 §2). Ren modul utan DOM, så att den kan testas i node
// (test/lararsida-mina-klasser.test.js):
//   * KLASS_SIDOR – de fem sidorna, med hjälptexten överst och vilka sektioner ur
//                   CLASS_SECTIONS de visar (för årskurslärare resp. admin)
//   * startVal    – klassen och delen som visas när sidan öppnas:
//                   adressen (?klass=&del=&oppen=) → sparat → första klassen
//   * klassHash   – adressen som speglar valet (#/larare/klassen/hur?klass=…)
// Klassen väljs i menyn (larare-ram/klassval.js). Gamla adresser (?flik=, ?sektion=)
// omdirigeras av TEACHER_REDIRECTS. Laddas bara med import() (#271).
// ============================================================================

import { gallandeKlass } from "./teacher-classes-store.js";

export const KLASSEN_BASE = "#/larare/klassen";

const lank = (hash, text) => `<a href="${hash}" data-hash="${hash}">${text}</a>`;

/**
 * Sidorna (key = nyckeln i TEACHER_TABS). sections = vad årskurslärare ser; admin = vad admin ser i
 * stället (Elever: hela medlemshanteraren – den har allt Inloggning har). del = de ?del= som adressen
 * kan peka ut på sidan (Hur går det?: statistikens underflikar). Nivåerna för Läsresan och
 * Ekvationsresan bor i statistikens underflikar (#506) och följer alltså med Hur går det?.
 */
export const KLASS_SIDOR = [
  {
    key: "hur", sections: ["statistik"],
    hjalp: `Här ser du hur det går för klassen i varje del av Pluggporten och ändrar elevernas nivåer i Läsresan och Ekvationsresan. Delar som är avstängda slår du på under ${lank(`${KLASSEN_BASE}/ser?del=spel`, "Vad eleverna ser")}.`,
  },
  {
    // #867: Anpassningar per elev (Matchdagen) under tabellen, för båda rollerna.
    key: "elever", sections: ["inloggning", "anpassningar"], admin: ["elever", "anpassningar"],
    hjalp: "Här ser du klassens elever med användarnamn och lösenord, skriver ut inloggningskort och slår på Matchdagen för hela klassen eller enskilda elever och väljer frågorna under Anpassningar per elev. Byt lösenord ligger i menyn ⋯ på varje rad.",
    hjalpAdmin: "Här ser du klassens elever med användarnamn och lösenord, skriver ut inloggningskort och slår på Matchdagen för hela klassen eller enskilda elever och väljer frågorna under Anpassningar per elev. Som admin lägger du också till elever, ger mynt och tar bort konton i menyn ⋯.",
  },
  {
    key: "ser", sections: ["omraden", "synlighet", "lagen"], del: ["omraden", "spel"],
    hjalp: `Det du slår på här dyker upp i elevernas meny och får sin statistik under ${lank(`${KLASSEN_BASE}/hur`, "Hur går det?")}. Nya områden skapar du under ${lank("#/larare/material/plugga", "Material → Plugga-områden")}.`,
  },
  {
    key: "schema", sections: ["fokus"], hjalpNyckel: "mina-fokus",
    hjalp: "Fokusläge låser klassen till en sak, till exempel ett område eller ett prov, tills tiden är ute eller du låser upp. Veckoschemat under det styr vad som är öppet på lektionerna.",
  },
  {
    key: "klasscentret", sections: [], admin: ["klasscenter"], del: ["pokaler", "kassa", "rummet"],
    hjalp: "Här styr du klassens gemensamma rum: vem som får inreda, insamlingen, klasskassan och pokalerna.",
  },
];

export const klassSida = (key) => KLASS_SIDOR.find((s) => s.key === key) || null;

/** Hjälptexten för sidan och rollen (hjalpAdmin finns där admin har fler val). */
export const sidHjalp = (sida, admin) => (admin && sida.hjalpAdmin) || sida.hjalp;

/** Sidans sektionsnycklar för rollen. */
export const sidSektioner = (sida, admin) => (admin && sida.admin) || sida.sections;

/** Delen som adressen får peka ut på sidan (Hur går det?: vilken underflik som helst), annars null. */
const giltigDel = (sida, del) => (del && (sida === "hur" || klassSida(sida)?.del?.includes(del)) ? del : null);

/**
 * Valet när en sida öppnas.
 * @param {Array} klasser
 * @param {{sida: string, query?: URLSearchParams, statsSaved?: string|null}} o
 * @returns {{id: string|null, del: string|null, oppen: string|null}}
 */
export function startVal(klasser, { sida, query = new URLSearchParams(), statsSaved = null }) {
  return {
    id: gallandeKlass(klasser, query.get("klass"))?.id || null,
    del: giltigDel(sida, query.get("del")) || (sida === "hur" ? statsSaved : null),
    oppen: sida === "ser" && query.get("oppen") === "lagen" ? "lagen" : null,
  };
}

/**
 * Laddningarna av sidorna under Klassen. nyLaddning() svarar med en funktion som säger om just den
 * laddningen fortfarande gäller: ingen senare har börjat, och man är kvar på samma sida. Det efter "?" får
 * ändras under tiden, för adressen följer klassen man väljer i menyn.
 */
export function laddningar(adress = () => window.location.hash) {
  let senaste = 0;
  return () => {
    const jag = ++senaste, sida = adress().split("?")[0];
    return () => jag === senaste && sida.startsWith(`${KLASSEN_BASE}/`) && adress().split("?")[0] === sida;
  };
}

/** Adressen till en sida under Klassen, med klassen (id eller null) och delen. */
export function klassHash(id, sida, { del = null, oppen = null } = {}) {
  const q = new URLSearchParams(id ? { klass: id } : {});
  if (giltigDel(sida, del)) q.set("del", del);
  if (oppen) q.set("oppen", oppen);
  return `${KLASSEN_BASE}/${sida}${q.size ? `?${q}` : ""}`;
}
