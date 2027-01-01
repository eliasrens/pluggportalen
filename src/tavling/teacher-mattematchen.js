// ============================================================================
// Pluggporten – lärarsidan: Undervisning → Mattematchen (#459, #996)
// ----------------------------------------------------------------------------
// #/larare/mattematchen            – det som pågår och kommer överst, tidigare
//                                    tävlingar hopfällda under
// #/larare/mattematchen?vy=ny      – Skapa Mattematch (teacher-mm-form.js)
// #/larare/mattematchen?id=<cid>   – en tävlings egen sida (teacher-mm-detail.js):
//                                    kontroller, följ, resultat, elevresultat
// Registreras i TEACHER_TABS (teacher-shared.js) och laddas DYNAMISKT (#271).
// Status (kommande/aktiv/stoppad/avslutad) härleds ur tid + lärarens styrning
// – samma definition som elevsidan (mm-core.competitionPhase).
// ============================================================================

import { isTeacher, lamnad, renderGate, teacherNav } from "../teacher-shared.js";
import { getParams } from "../ui.js";
import { getClasses } from "../data-classes.js";
import { gallandeKlass } from "../teacher-classes-store.js";
import { avsnitt, fallbar, h, knapp, rader, sidhuvud, tomtLage } from "../larare-ui/index.js";
import { enkelYta, felText, oppnaYta, tillbaka } from "../larare-undervisning/vy.js";
import { listrad } from "../larare-undervisning/rad.js";
import { foljKlassen } from "../larare-undervisning/klassval.js";
import { ensureMmTeacherCss } from "./teacher-mm-stats.js";
import { PHASE_LABEL, formatPeriod, splitCompetitions } from "./mm-teacher-core.js";
import { formatScore } from "./mm-core.js";

export const HASH = "#/larare/mattematchen";
const sidan = (cid) => `${HASH}?id=${encodeURIComponent(cid)}`;

/** Klassnamn för en lista id:n ("4A, 4B, 5E"). */
export function classList(ids, classNames) {
  return (ids || []).map((id) => classNames.get(id) || id).join(", ");
}

/** Vinnarna i en avslutad tävling: "Alva · 4A (18,4)". */
function vinnare(c, classNames) {
  const r = c.result;
  if (!r) return "Avslutad";
  const poang = (r.classes || []).find((k) => k.classId === r.winnerClass)?.score;
  return [r.winner?.name || "–", r.winnerClass && `${classNames.get(r.winnerClass) || r.winnerClass} (${formatScore(poang)})`].filter(Boolean).join(" · ");
}

const rad = (c, classNames) => listrad({
  hash: sidan(c.id),
  namn: c.name || "Mattematchen",
  under: [formatPeriod(c), classList(c.participatingClassIds, classNames)].filter(Boolean).join(" · "),
  lage: c.phase === "avslutad" ? h("span", {}, h("span", { class: "uv-dold" }, "Vinnare: "), vinnare(c, classNames)) : PHASE_LABEL[c.phase] || c.phase,
});

async function visaLista(ctx, rot, api) {
  const [comps, classes] = await Promise.all([api.listCompetitions(), getClasses().catch(() => [])]);
  const classNames = new Map(classes.map((k) => [k.id, k.name || k.id]));
  const { current, history } = splitCompetitions(comps, Date.now());
  const lista = (list) => rader(...list.map((c) => rad(c, classNames)));
  return () => rot.replaceChildren(enkelYta(
    sidhuvud({ rubrik: "Mattematchen", knappar: [knapp({ text: "Skapa Mattematch", ikon: "plus", typ: "huvud", onClick: () => ctx.go(`${HASH}?vy=ny`) })] }),
    h("p", { class: "lu-svag mmt-om" }, "Långa tävlingsperioder i multiplikation 0–10. Varje rätt svar ger 1 poäng, inga Pluggmynt. Eleverna ser tävlingen bara när den är aktiv."),
    h("section", { class: "uv-del", "aria-label": "Pågår och kommer" }, avsnitt("Pågår och kommer"),
      current.length ? lista(current) : tomtLage({ ikon: "trophy", rubrik: "Ingen tävling pågår eller är planerad", text: "Tryck på Skapa Mattematch för att planera en." })),
    h("section", { class: "uv-del" }, fallbar({
      rubrik: "Tidigare tävlingar", info: String(history.length), niva: 2, oppen: !current.length,
      innehall: history.length ? lista(history) : h("p", { class: "lu-svag" }, "Avslutade tävlingar sparas här."),
    }))));
}

async function visaNy(ctx, rot, api) {
  const [classes, { renderCompetitionForm }] = await Promise.all([getClasses().catch(() => []), import("./teacher-mm-form.js")]);
  return () => {
    const host = h("div", {});
    rot.replaceChildren(enkelYta(tillbaka("Mattematchen", HASH), sidhuvud({ rubrik: "Skapa Mattematch" }), host));
    renderCompetitionForm(host, { classes, api, onSaved: (cid) => ctx.go(sidan(cid)), onCancel: () => ctx.go(HASH) });
    foljKlassen(host, gallandeKlass(classes)?.id);
  };
}

/** Route-handler (TEACHER_TABS). */
export async function pageLarareMattematchen(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  ensureMmTeacherCss();
  const startHash = window.location.hash;
  const { id, vy } = getParams();
  const kvar = () => !lamnad(ctx) && window.location.hash === startHash;
  teacherNav(ctx, "mattematchen");
  const rot = await oppnaYta(ctx, { cls: "mmt-sida", laddar: "Laddar Mattematchen…", stilar: ["former.css", "mattematchen.css"] });
  if (!kvar()) return;
  try {
    const api = await import("./mm-teacher-data.js");
    if (!kvar()) return;
    if (id) {
      const { renderCompetitionDetail } = await import("./teacher-mm-detail.js");
      await renderCompetitionDetail(ctx, rot, api, id);
    } else {
      const visa = await (vy === "ny" ? visaNy : visaLista)(ctx, rot, api);
      if (kvar()) visa();
    }
  } catch (err) {
    if (kvar()) rot.replaceChildren(enkelYta(sidhuvud({ rubrik: "Mattematchen" }), felText(`Kunde inte ladda Mattematchen: ${err.message}`)));
  }
}
