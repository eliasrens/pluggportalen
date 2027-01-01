// ============================================================================
// Prov (#739, spec §5.1/§8): lärarfliken "Mina prov" (src/prov/larare/page-larare-prov.js)
// ----------------------------------------------------------------------------
//   #/larare/prov[?vy=mina]              listan: mina prov + kollegors (provl-lista.js),
//                                        med "Att rätta" överst (prov-att-ratta.js, #807)
//   #/larare/prov?vy=ny                  nytt prov (provl-redigera.js)
//   #/larare/prov?vy=ny&id=<provId>      redigera (bara ägaren/admin – andra kopierar)
//   #/larare/prov?vy=ny&kopia=<provId>   kopiera → osparat utkast
// Registreras i TEACHER_TABS (teacher-shared.js, gruppen "Prov") med lazyPage –
// allt i src/prov/ laddas DYNAMISKT, bootgrafen ändras inte (#271).
// Utseendet (#996): larare-ui och larare-undervisning/ (vy.css, former.css, prov.css).
// ============================================================================

import { isTeacher, renderGate, teacherNav } from "../../teacher-shared.js";
import { getParams } from "../../ui.js";
import { h } from "../../larare-ui/index.js";
import { oppnaYta } from "../../larare-undervisning/vy.js";

export const HASH = "#/larare/prov";

/** Ladda redigerarens stilark en gång (högst en kort väntan, fel = kör vidare). */
export function laddaCss() {
  if (document.querySelector("link[data-prov-larare-css]")) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./prov-larare.css", import.meta.url).href;
  link.setAttribute("data-prov-larare-css", "1");
  const klar = new Promise((resolve) => {
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
    setTimeout(resolve, 1500);
  });
  document.head.appendChild(link);
  return klar;
}

export async function pageLarareProv(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  const form = p.vy === "ny" || p.id || p.kopia;
  const flikar = teacherNav(ctx, "prov");
  const host = h("div", { class: "uv-plats" });
  const [rot] = await Promise.all([
    oppnaYta(ctx, { cls: "provl-sida", laddar: form ? "Laddar provet…" : "Laddar proven…", stilar: ["former.css", "prov.css"] }),
    laddaCss(),
  ]);
  if (!rot.isConnected) return; // läraren gick vidare medan stilarna laddades
  rot.replaceChildren(host);

  if (form) {
    const { renderRedigera } = await import("./provl-redigera.js");
    return renderRedigera(ctx, host, { id: p.id, kopia: p.kopia });
  }
  const { renderLista } = await import("./provl-lista.js");
  return renderLista(ctx, host, { flikar });
}
