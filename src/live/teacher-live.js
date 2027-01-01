// ============================================================================
// Live – lärarmodulen #/larare/live (#460, #996)
// ----------------------------------------------------------------------------
//   #/larare/live              matcherna som pågår eller väntar i lobbyn (realtid,
//                              teacher-live-aktiva.js) och historiken, hopfälld
//   #/larare/live?vy=ny        Ny match (teacher-live-form.js)
//   #/larare/live?id=<sid>     projektorvyn (projector.js, #461)
//   #/larare/live?id=<sid>&skarm=elev  elevskärmen: utvidgad skärm utan
//                              kontroller, styrs från projektorvyn (#533)
//   #/larare/live?historik=<sid>  en avslutad matchs resultat + elevresultat
// Sessionerna lever i Firestore – vilken lärare som helst kan öppna/starta
// vilken session som helst, och en omladdning hittar tillbaka till samma läge.
// Laddas DYNAMISKT via TEACHER_TABS (#271).
// ============================================================================

import { isTeacher, renderGate, teacherNav } from "../teacher-shared.js";
import { getParams } from "../ui.js";
import { auth } from "../firebase-config.js";
import * as data from "../data.js";
import { myRole, filterClasses } from "../teacher-role.js";
import { gallandeKlass } from "../teacher-classes-store.js";
import { syncLiveClock } from "./live-clock.js";
import { avsnitt, fallbar, h, knapp, sidhuvud } from "../larare-ui/index.js";
import { enkelYta, felText, oppnaYta, tillbaka } from "../larare-undervisning/vy.js";
import { foljKlassen } from "../larare-undervisning/klassval.js";
import { aktivaRader, foljAktiva } from "./teacher-live-aktiva.js";
import { renderCreateForm } from "./teacher-live-form.js";
import { renderHistoryList, renderHistoryDetail } from "./teacher-live-history.js";
import { ensureLiveCss, onLeaveRoute } from "./live-css.js";

const LIVE = "#/larare/live";

let activeCleanup = null;

export async function pageLarareLive(ctx) {
  activeCleanup?.();
  activeCleanup = null;
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  ensureLiveCss();
  const uid = auth.currentUser?.uid || "larare";
  syncLiveClock(uid);
  const cleanups = [];
  const cleanup = () => cleanups.splice(0).forEach((fn) => { try { fn(); } catch {} });
  activeCleanup = cleanup;
  cleanups.push(onLeaveRoute("/larare/live", () => { cleanup(); activeCleanup = null; }));

  const aktuell = () => activeCleanup === cleanup; // sidan visas fortfarande
  const params = getParams();
  if (params.id) {
    const { mountProjector } = await import("./projector.js");
    if (!aktuell()) return;
    return mountProjector(ctx, params.id, { cleanups, uid, screen: params.skarm === "elev" });
  }

  teacherNav(ctx, "live");
  const rot = await oppnaYta(ctx, { cls: "live-sida", laddar: params.historik ? "Laddar matchen…" : "Laddar Live…", stilar: ["former.css", "live.css"] });
  if (!aktuell()) return;
  if (params.historik) return renderHistoryDetail(ctx, rot, params.historik);

  const role = await myRole();
  if (!aktuell()) return;
  if (params.vy !== "ny") return visaMatcher(ctx, rot, role, cleanups);

  // En match vars tid har gått ut avslutas härifrån också, som i listan.
  cleanups.push(foljAktiva({ role }));
  const classes = await data.getClasses().catch(() => []);
  if (!aktuell()) return;
  const skapa = h("div", {});
  rot.replaceChildren(enkelYta(tillbaka("Live", LIVE), sidhuvud({ rubrik: "Ny match" }), skapa));
  const email = auth.currentUser?.email || "";
  renderCreateForm(skapa, {
    classes,
    role,
    uid,
    createdByName: email.split("@")[0] || "",
    onCreated: (sid) => ctx.go(`${LIVE}?id=${sid}`),
  });
  cleanups.push(foljKlassen(skapa, gallandeKlass(filterClasses(classes, role))?.id));
}

/** Listan: det som pågår överst och historiken under. Pågår inget är historiken öppen från början. */
function visaMatcher(ctx, rot, role, cleanups) {
  const pagar = h("div", {}, h("p", { class: "lu-svag", role: "status" }, "Laddar matcherna…")), tidigare = h("section", { class: "uv-del" }), historik = h("div", {});
  rot.replaceChildren(enkelYta(
    sidhuvud({ rubrik: "Live", knappar: [knapp({ text: "Ny match", ikon: "plus", typ: "huvud", onClick: () => ctx.go(`${LIVE}?vy=ny`) })] }),
    h("section", { class: "uv-del", "aria-label": "Pågår" }, avsnitt("Pågår"), pagar), tidigare));
  const visaHistorik = (oppen) => {
    if (!tidigare.firstChild) tidigare.append(fallbar({ rubrik: "Historik", innehall: historik, oppen, niva: 2 }));
  };
  let rita = null;
  cleanups.push(foljAktiva({
    role,
    onLista: (lista) => {
      if (!rita) { pagar.replaceChildren(); rita = aktivaRader(ctx, pagar); }
      rita(lista);
      visaHistorik(!lista.length);
    },
    onFel: (err) => {
      rita = null;
      pagar.replaceChildren(felText(`Kunde inte läsa matcherna: ${err.message}`));
      visaHistorik(true);
    },
  }));
  renderHistoryList(ctx, historik, role);
}
