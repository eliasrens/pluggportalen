// ============================================================================
// Pluggporten – lärarsidan: Material (teacher-material.js, #806, #994, #997)
// ----------------------------------------------------------------------------
//   #/larare/material/plugga            Plugga-områden (teacher-content.js)
//   #/larare/material/spel              Spel och resor: en rad per spel
//   #/larare/material/spel?flik=<…>     spelets testläge, med vägen tillbaka och raden om
//                                       var klassinställningarna finns
// Raderna står i teacher-material-flikar.js; vyerna laddas med import() (#271).
//
// Ett spel ritas i `sub` = lärarkontexten med app = ytan (och embedded: true, så att det
// hoppar över meny och sidhuvud). Ett spel som rollen inte har visas inte; en direktlänk
// till det ger det vanliga "bara admin"-beskedet. De gamla adresserna (#/larare/material?flik=…,
// /innehall, /brakresan, /hitta-ratt?prov=…) omdirigeras hit via TEACHER_REDIRECTS.
// ============================================================================

import { ADMIN_ONLY, isAdmin, isTeacher, renderGate, teacherNav, wireHashLinks } from "./teacher-shared.js";
import { materialFlik, materialFlikar } from "./teacher-material-flikar.js";
import { h, rader } from "./larare-ui/index.js";
import { enkelYta, felText, tillbaka } from "./larare-undervisning/vy.js";
import { listrad } from "./larare-undervisning/rad.js";
import { html, huvud, oppnaSida } from "./larare-material/sida.js";
import { getParams } from "./ui.js";

const SPEL_HASH = "#/larare/material/spel";

export async function pageLarareMaterial(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const params = getParams();
  if (location.hash.split("?")[0] !== SPEL_HASH) {
    teacherNav(ctx, "plugga");
    return materialFlik("plugga").rita(ctx, params);
  }
  const vald = materialFlik(params.flik);
  const flik = vald?.key === "plugga" ? null : vald;
  const far = !flik?.admin || isAdmin();
  // Provspelet i Hitta rätt! (?prov=) är en helskärmsvy som styr hela sidan, som förut.
  if (flik?.helsida?.(params) && far) return flik.rita({ ...ctx, embedded: false });
  teacherNav(ctx, "spel");
  return flik ? visaSpel(ctx, flik, params, far) : visaLista(ctx);
}

async function visaLista(ctx) {
  const rot = await oppnaSida(ctx, { cls: "mat-sida", laddar: "Laddar spelen…" });
  if (!rot) return;
  const spel = materialFlikar(isAdmin()).filter((f) => f.key !== "plugga");
  rot.replaceChildren(enkelYta(huvud(ctx, { rubrik: "Spel och resor" }),
    h("div", { class: "uv-del" }, rader(...spel.map((f) => listrad({ namn: f.label, under: f.under, hash: `${SPEL_HASH}?flik=${f.key}` }))))));
}

async function visaSpel(ctx, flik, params, far) {
  let res = null; // städas när sidan lämnas (t.ex. schackmotorns worker)
  const rot = await oppnaSida(ctx, { cls: "mat-sida", laddar: `Laddar ${flik.label}…`, stilar: ["spel.css"], stada: () => res?.destroy?.() });
  if (!rot) return;
  const topp = [tillbaka("Spel och resor", SPEL_HASH), huvud(ctx, { rubrik: flik.label })];
  if (!far) return rot.replaceChildren(enkelYta(...topp, felText(ADMIN_ONLY)));
  const host = h("div", { class: "mat-host" });
  const hint = html("p", { class: "lu-svag mat-hint" }, flik.hint);
  wireHashLinks(ctx, hint);
  rot.replaceChildren(enkelYta(...topp, hint, host));
  const sub = { ...ctx, app: host, renderTopbar() {}, embedded: true };
  try {
    res = await flik.rita(sub, params);
    if (!rot.isConnected) res?.destroy?.();
  } catch (err) {
    console.error("Material: spelet kunde inte laddas:", err);
    host.replaceChildren(felText(`Kunde inte ladda ${flik.label} – ladda om sidan om en stund. (${err?.message || err})`));
  }
}
