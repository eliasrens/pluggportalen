// ============================================================================
// Hitta rätt! – lärarfliken (src/hitta-ratt/larare/page-larare-hitta-ratt.js) · #634
// ----------------------------------------------------------------------------
//   #/larare/material/spel?flik=hitta-ratt[&vy=mina]    fliken Mina områden (+ kollegors, lhr-mina.js)
//   #/larare/material/spel?flik=hitta-ratt&vy=fardiga   fliken Färdiga områden (lhr-fardiga.js)
//   #/larare/material/spel?flik=hitta-ratt&vy=ny[&id=|&kopia=]  skapa / redigera / duplicera (lhr-redigera.js)
//   #/larare/material/spel?flik=hitta-ratt&prov=<packId>&fran=<vy>  provspel (lhr-provspel.js)
// Förr #/larare/hitta-ratt (omdirigeras, ?prov= följer med, #806). Ritas som underfliken
// Hitta rätt! i Material (teacher-material.js); allt i src/hitta-ratt/larare/ laddas
// DYNAMISKT, bootgrafen ändras inte (#271).
// Arkitektur §11.9.
// ============================================================================

import { isTeacher, lamnad, renderGate } from "../../teacher-shared.js";
import { flikar, h, knapp, knapprad } from "../../larare-ui/index.js";
import { getParams } from "../../ui.js";

const HASH = "#/larare/material/spel?flik=hitta-ratt"; // Material → Hitta rätt! (#806)
const FLIKAR = [
  { id: "mina", text: "Mina områden", rita: async (...a) => (await import("./lhr-mina.js")).renderMina(...a) },
  { id: "fardiga", text: "Färdiga områden", rita: async (...a) => (await import("./lhr-fardiga.js")).renderFardiga(...a) },
];

/** Ladda ett stilark en gång (högst en kort väntan, fel = kör vidare). */
function laddaCss(rel, attr) {
  if (document.querySelector(`link[${attr}]`)) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL(rel, import.meta.url).href;
  link.setAttribute(attr, "1");
  const klar = new Promise((resolve) => {
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
    setTimeout(resolve, 1500);
  });
  document.head.appendChild(link);
  return klar;
}

export async function pageLarareHittaRatt(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  // hitta-ratt.css (elevens) behövs för provspelet och delas med elevsidan.
  await Promise.all([
    laddaCss("./hitta-ratt-larare.css", "data-hitta-ratt-larare-css"),
    p.prov ? laddaCss("../hitta-ratt.css", "data-hitta-ratt-css") : null,
  ]);
  if (lamnad(ctx)) return;

  if (p.prov) {
    const fran = FLIKAR.some((f) => f.id === p.fran) ? p.fran : "mina";
    const { provspela } = await import("./lhr-provspel.js");
    return provspela(ctx, p.prov, `${HASH}&vy=${fran}`);
  }

  const host = h("div", { class: "teacher-dark uv-form lhr-sida" });
  ctx.app.replaceChildren(host);
  if (p.vy === "ny" || p.id || p.kopia) {
    const { renderRedigera } = await import("./lhr-redigera.js");
    return renderRedigera(ctx, host, { id: p.id, kopia: p.kopia }); // { destroy } – kartan städas när sidan lämnas
  }
  host.append(
    knapprad(knapp({ text: "Skapa nytt område", ikon: "plus", typ: "huvud", onClick: () => ctx.go(`${HASH}&vy=ny`) })),
    flikar({
      namn: "Hitta rätt!", vald: FLIKAR.some((f) => f.id === p.vy) ? p.vy : "mina", val: FLIKAR,
      rita: (id) => {
        const yta = h("div", { class: "uv-del" });
        FLIKAR.find((f) => f.id === id).rita(ctx, yta);
        return yta;
      },
      onByt: (id) => history.replaceState(history.state, "", `${HASH}&vy=${id}`),
    }).el);
}
