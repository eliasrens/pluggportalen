// ============================================================================
// Pluggporten – en rad i listorna under Undervisning (#996)
// ----------------------------------------------------------------------------
// Läxor, prov, provtillfällen, Live, frågor och Mattematchen har samma rad: namnet
// öppnar detaljytan, läget står i en egen kolumn, de vanligaste knapparna ligger direkt
// på raden och resten i menyn ⋯. När detaljytan är öppen göms de direkta knapparna, för
// då finns de i detaljerna. Kolumnernas mått: vy.css (.uv-rad).
// ============================================================================

import { h, ikon, knapp, knapprad, meny } from "../larare-ui/index.js";

/**
 * id: radens nyckel i detaljytan. forst: smal kolumn längst till vänster (dagen).
 * under: grå text under namnet. lage: kolumnen före knapparna. direkt: knappar.
 * val: raderna i ⋯ (som meny()). plats: elementet där en fråga eller ett fel visas.
 * hash: raden är en länk till en egen sida. fast: raden går inte att trycka på.
 */
export function listrad({ id, forst, namn, under, lage, direkt = [], val = [], plats, cls = "", data, hash, fast }) {
  return h("li", { class: `lu-rad uv-rad ${cls}`.trim(), ...data },
    h(hash ? "a" : fast ? "div" : "button", { ...(hash ? { href: hash } : fast ? {} : { type: "button", "data-lu-valj": id }), class: `${fast ? "uv-radfast" : "lu-radknapp"} uv-radknapp${forst ? " uv-medforst" : ""}` },
      forst && h("span", { class: "lu-svag lu-tal uv-forst" }, forst),
      h("span", { class: "uv-vad" }, h("span", { class: "lu-radnamn" }, namn), under && h("span", { class: "lu-svag" }, under)),
      h("span", { class: "lu-svag lu-tal uv-lage" }, lage), !fast && ikon("chev", 18, "lu-pil")),
    (direkt.length > 0 || val.length > 0) && h("span", { class: "uv-atgard" }, direkt, val.length > 0 && meny({ namn: `Fler val för ${namn}`, val })), plats);
}

/** Knappen direkt på raden. `om` är det raden gäller, för skärmläsaren: "Redigera Glosor vecka 2". */
export const direktknapp = (text, om, onClick) => knapp({ text, namn: `${text}: ${om}`, cls: "uv-direkt", onClick });

/** Platsen under en rad eller i detaljerna för en fråga ("Radera …?") eller ett fel. */
export const plats = () => h("div", { class: "uv-plats-svar" });

/** Knapparna överst i detaljerna, med ⋯ till höger. */
export const detaljknappar = (knappar, val, namn) =>
  h("div", { class: "uv-detaljknappar" }, knapprad(...knappar), val?.length > 0 && meny({ namn: `Fler val för ${namn}`, val }));
