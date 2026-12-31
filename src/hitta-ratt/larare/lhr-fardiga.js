// ============================================================================
// Hitta rätt! – "Färdiga områden" (src/hitta-ratt/larare/lhr-fardiga.js) · #634
// ----------------------------------------------------------------------------
// …&vy=fardiga. De officiella packen ur content/packs/index.json, grupperade som på
// elevens startsida. Varje pack är en ihopfälld del (#997) med beskrivningen, frågorna
// ur packs/<id>.json, "Provspela" och "Duplicera till Mina områden" (→ osparad kopia i
// formuläret). Inga Firestore-läsningar. omradesdel() delas med kollegornas områden.
// ============================================================================

import { avsnitt, fallbar, h, knapp, knapprad } from "../../larare-ui/index.js";
import { felText } from "../../larare-undervisning/vy.js";
import { grupperaPack, SVARIGHET } from "../hr-start-vy.js";
import { TYPER, geoNamn } from "./lhr-modell.js";
import { hamtaOfficielltPack, hamtaPackIndex } from "./lhr-data.js";

const HASH = "#/larare/material/spel?flik=hitta-ratt"; // Material → Hitta rätt! (#806)

/** Frågorna i ett pack som en lista (lärarvyn får visa namnen). */
function fragor(pack) {
  const items = pack?.items || [];
  if (!items.length) return h("p", { class: "lu-svag" }, "Inga frågor.");
  return h("ol", { class: "lhr-innehall" }, items.map((it) => h("li", {}, h("b", {}, it.name), it.prompt && h("span", { class: "lu-svag" }, ` – ${it.prompt}`))));
}

/** Ett område som går att titta i men inte ändra: hamta() läser frågorna första gången delen öppnas. */
export function omradesdel(ctx, p, { info, fran, kopiaText, hamta }) {
  const lista = h("div", {});
  let laddad = false;
  return fallbar({
    rubrik: p.title, info: [info, `${Number(p.antal) || 0} ${Number(p.antal) === 1 ? "fråga" : "frågor"}`, (TYPER[p.type] || TYPER.point).namn, geoNamn(p.geo)].filter(Boolean).join(" · "),
    innehall: [
      p.description && h("p", { class: "lu-svag" }, p.description), lista,
      knapprad(
        knapp({ text: kopiaText, ikon: "copy", namn: `${kopiaText}: ${p.title}`, onClick: () => ctx.go(`${HASH}&vy=ny&kopia=${encodeURIComponent(p.id)}`) }),
        knapp({ text: "Provspela", ikon: "eye", namn: `Provspela: ${p.title}`, onClick: () => ctx.go(`${HASH}&prov=${encodeURIComponent(p.id)}&fran=${fran}`) })),
    ],
    onVaxla: async (oppen) => {
      if (!oppen || laddad) return;
      laddad = true;
      lista.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Laddar…"));
      try {
        lista.replaceChildren(fragor(await hamta()));
      } catch {
        laddad = false; // nästa gång delen öppnas görs ett nytt försök
        lista.replaceChildren(felText("Innehållet gick inte att hämta."));
      }
    },
  });
}

export async function renderFardiga(ctx, host) {
  host.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Laddar…"));
  let index;
  try {
    index = await hamtaPackIndex();
  } catch {
    return host.replaceChildren(felText("De färdiga områdena gick inte att ladda. Ladda om sidan."));
  }
  host.replaceChildren(
    h("p", { class: "lu-svag lhr-ingress" }, "Områdena som följer med Hitta rätt!. Alla klasser med modulen påslagen ser dem. Provspela för att se hur eleverna möter dem, eller duplicera ett område och gör det till ditt eget."),
    ...grupperaPack(index).map((g) => h("section", { class: "uv-del" }, avsnitt(g.namn),
      g.pack.map((p) => omradesdel(ctx, p, { info: (SVARIGHET[p.difficulty] || SVARIGHET.medel).namn, fran: "fardiga", kopiaText: "Duplicera till Mina områden", hamta: () => hamtaOfficielltPack(p.id) })))));
}
