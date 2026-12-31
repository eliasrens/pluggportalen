// ============================================================================
// Pluggporten – lärarsidan: sidorna under Klassen (teacher-mina-val.js)
// ----------------------------------------------------------------------------
// #804 och #994 (epic #985 §2). Ren modul utan DOM, så att den kan testas i node
// (test/lararsida-mina-klasser.test.js):
//   * KLASS_SIDOR – de fem sidorna, med hjälptexten överst och vilka sektioner ur
//                   CLASS_SECTIONS de visar (för årskurslärare resp. admin)
//   * startVal    – klassen och delen som visas när sidan öppnas:
//                   adressen (?klass=&del=&oppen=&elev=) → sparat → första klassen
//   * klassHash   – adressen som speglar valet (#/larare/klassen/hur?klass=…)
// Klassen väljs i menyn (larare-ram/klassval.js). Gamla adresser (?flik=, ?sektion=)
// omdirigeras av TEACHER_REDIRECTS. Laddas bara med import() (#271).
// ============================================================================

import { TOGGLABLE_MODULES } from "./gamemode-moduler.js";
import { gallandeKlass } from "./teacher-classes-store.js";

export const KLASSEN_BASE = "#/larare/klassen";

const lank = (hash, text) => `<a href="${hash}" data-hash="${hash}">${text}</a>`;

/** Schema och fokus öppnar en lektion (dess id), "ny" eller "amnen". Finns lektionen inte tar sidan bort den ur adressen. */
const LEKTION = { includes: (id) => /^[A-Za-z0-9_-]{1,20}$/.test(id) };

/**
 * Sidorna (key = nyckeln i TEACHER_TABS). sections = vad årskurslärare ser; admin = vad admin ser i
 * stället (Elever: hela medlemshanteraren – den har allt Inloggning har). del = de ?del= som adressen
 * kan peka ut på sidan (Hur går det?: statistikens underflikar), oppen = det ?oppen= får öppna och
 * elev = sidan kan öppna en elev med ?elev=.
 */
export const KLASS_SIDOR = [
  {
    key: "hur", sections: ["statistik"], elev: true,
    hjalp: `Här ser du hur det går för klassen i varje del av Pluggporten. Klicka på en elev för detaljer, och ändra nivåer och inställningar under ${lank(`${KLASSEN_BASE}/elever`, "Elever")} och ${lank(`${KLASSEN_BASE}/ser?del=spel`, "Vad eleverna ser")}.`,
  },
  {
    // Anpassningar (Matchdagen, #867) öppnas i elevens detaljer, för båda rollerna (#995).
    key: "elever", sections: ["inloggning", "anpassningar"], admin: ["elever", "anpassningar"], oppen: ["klassen"], elev: true,
    hjalp: "Klicka på en elev för inloggning, nivåer och anpassningar, eller kryssa för flera för att slå på eller av Matchdagen för dem. Byt lösenord ligger i menyn ⋯ på varje rad.",
    hjalpAdmin: "Klicka på en elev för inloggning, nivåer och anpassningar, eller kryssa för flera för att slå på eller av Matchdagen för dem. I menyn ⋯ byter du lösenord, ger mynt och tar bort konton.",
  },
  {
    key: "ser", sections: ["omraden", "synlighet", "lagen"], del: ["omraden", "spel"],
    oppen: ["lagen", "byar", ...TOGGLABLE_MODULES.map((m) => m.id)], // en del i elevernas meny öppnar sina inställningar
    hjalp: `Det du slår på här dyker upp i elevernas meny och får sin statistik under ${lank(`${KLASSEN_BASE}/hur`, "Hur går det?")}. Nya områden skapar du under ${lank("#/larare/material/plugga", "Material → Plugga-områden")}.`,
  },
  {
    key: "schema", sections: ["fokus"], oppen: LEKTION, hjalpNyckel: "mina-fokus",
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

/** Det ?oppen= får öppna på sidan, annars null. */
const giltigOppen = (sida, oppen) => (oppen && klassSida(sida)?.oppen?.includes(oppen) ? oppen : null);

/**
 * Valet när en sida öppnas. elev finns bara med när adressen pekar ut en.
 * @param {Array} klasser
 * @param {{sida: string, query?: URLSearchParams, statsSaved?: string|null}} o
 * @returns {{id: string|null, del: string|null, oppen: string|null, elev?: string}}
 */
export function startVal(klasser, { sida, query = new URLSearchParams(), statsSaved = null }) {
  const elev = klassSida(sida)?.elev && query.get("elev");
  return {
    id: gallandeKlass(klasser, query.get("klass"))?.id || null,
    del: giltigDel(sida, query.get("del")) || (sida === "hur" ? statsSaved : null),
    oppen: giltigOppen(sida, query.get("oppen")),
    ...(elev ? { elev } : {}),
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

/** Adressen till en sida under Klassen, med klassen (id eller null), delen och det som är öppet. */
export function klassHash(id, sida, { del = null, oppen = null, elev = null } = {}) {
  const q = new URLSearchParams(id ? { klass: id } : {});
  if (giltigDel(sida, del)) q.set("del", del);
  if (oppen) q.set("oppen", oppen);
  if (elev) q.set("elev", elev);
  return `${KLASSEN_BASE}/${sida}${q.size ? `?${q}` : ""}`;
}
