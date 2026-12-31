// ============================================================================
// Pluggporten – lärarsidan: Hjälp och guide (teacher-hjalp.js, #803, #808, #997)
// ----------------------------------------------------------------------------
// #/larare/hjalp[?guide=<key>] – nås via profilmenyn ("Hjälp och guide").
// Korta guider, 3–5 steg vardera, med länkar direkt till rätt ställe. Varje guide är en
// ihopfälld del som öppnas för sig; ?guide= öppnar en av dem från början.
// Guiderna ligger som ren data i teacher-hjalp-guider.js; admin ser admin-stegen,
// årskurslärare ser sina. Inga läsningar.
// Laddas med import() ur TEACHER_TABS – aldrig i den statiska bootgrafen (#271).
// ============================================================================

import { isAdmin, isTeacher, renderGate, teacherNav, wireHashLinks } from "./teacher-shared.js";
import { guiderFor } from "./teacher-hjalp-guider.js";
import { fallbar, h } from "./larare-ui/index.js";
import { enkelYta } from "./larare-undervisning/vy.js";
import { html, huvud, oppnaSida } from "./larare-material/sida.js";
import { getParams } from "./ui.js";

const HASH = "#/larare/hjalp";

/** Ett steg: texten (guidens egen markup) och länken direkt till rätt ställe. */
const steg = (s) => h("li", {}, html("span", {}, s.text), s.roll === "admin" && h("span", { class: "lu-svag" }, " (bara admin)"),
  s.hash && [" ", h("a", { href: s.hash, "data-hash": s.hash }, s.knapp || "Gå dit")]);

export async function pageLarareHjalp(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  teacherNav(ctx, "hjalp");
  const { guide } = getParams();
  const rot = await oppnaSida(ctx, { cls: "hj-sida", laddar: "Laddar guiderna…" });
  if (!rot) return;
  const vald = (key) => history.replaceState(history.state, "", key ? `${HASH}?guide=${key}` : HASH);
  const delar = guiderFor(isAdmin()).map((g) => ({ g, el: fallbar({
    rubrik: g.titel, info: `${g.steg.length} steg`, niva: 2, oppen: g.key === guide,
    innehall: [h("p", { class: "lu-svag" }, g.kort), h("ol", { class: "hj-steg" }, g.steg.map(steg))],
    onVaxla: (oppen) => vald(oppen ? g.key : null),
  }) }));
  rot.replaceChildren(enkelYta(huvud(ctx, { rubrik: "Hjälp och guide" }),
    h("p", { class: "lu-svag" }, "Korta guider steg för steg. Länkarna går direkt till rätt ställe."),
    h("div", { class: "uv-del" }, delar.map((d) => d.el))));
  wireHashLinks(ctx, rot);
  delar.find((d) => d.g.key === guide)?.el.scrollIntoView({ block: "nearest" });
}
