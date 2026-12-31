// ============================================================================
// Live – lärarmodulen #/larare/live (#460)
// ----------------------------------------------------------------------------
//   #/larare/live[?vy=ny]      skapa match + Aktiva Live-sessioner (ALLA lärares,
//                              realtid; Ändra nämnare / Radera ej startad, #543)
//                              + historik
//   #/larare/live?id=<sid>     projektorvyn (projector.js, #461)
//   #/larare/live?id=<sid>&skarm=elev  elevskärmen: utvidgad skärm utan
//                              kontroller, styrs från projektorvyn (#533)
//   #/larare/live?historik=<sid>  en avslutad matchs resultat + elevresultat
// Sessionerna lever i Firestore – vilken lärare som helst kan öppna/starta
// vilken session som helst, och en omladdning hittar tillbaka till samma läge.
// Laddas DYNAMISKT via TEACHER_TABS (#271).
// ============================================================================

import { el, esc, isTeacher, renderGate, teacherNav, teacherHead } from "../teacher-shared.js";
import { getParams } from "../ui.js";
import { auth } from "../firebase-config.js";
import * as data from "../data.js";
import { getGameMode } from "./modes/index.js";
import { formatOf } from "./formats/index.js";
import { watchActiveSessions, autoFinish, setClassDivisor, deleteLiveSession } from "./live-data.js";
import { openDivisorDialog } from "./live-divisor-dialog.js";
import { myRole, canSeeLiveSession, filterClasses } from "../teacher-role.js";
import { gallandeKlass, onKlass } from "../teacher-classes-store.js";
import { serverNow, syncLiveClock } from "./live-clock.js";
import { phaseAt, formatClock } from "./live-core.js";
import { renderCreateForm } from "./teacher-live-form.js";
import { renderHistoryList, renderHistoryDetail } from "./teacher-live-history.js";
import { ensureLiveCss, onLeaveRoute } from "./live-css.js";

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

  const params = getParams();
  if (params.id) {
    const { mountProjector } = await import("./projector.js");
    return mountProjector(ctx, params.id, { cleanups, uid, screen: params.skarm === "elev" });
  }

  const page = el(`<div class="teacher-page teacher-dark live-teacher"></div>`);
  page.appendChild(teacherNav(ctx, "live"));
  page.appendChild(teacherHead(ctx, "live"));
  ctx.app.replaceChildren(page);

  if (params.historik) {
    const host = el(`<div></div>`);
    page.appendChild(host);
    return renderHistoryDetail(ctx, host, params.historik);
  }

  const grid = el(`<div class="live-teacher-grid">
    <div class="live-col-create"></div>
    <div class="live-col-side">
      <section class="panel live-active"><h2 class="live-h2">Aktiva Live-sessioner</h2><div class="live-active-list"><div class="spinner">Laddar…</div></div></section>
      <section class="panel live-history"><h2 class="live-h2">Historik</h2><div class="live-history-list"></div></section>
    </div></div>`);
  page.appendChild(grid);

  const [classes, role] = await Promise.all([data.getClasses().catch(() => []), myRole()]);
  const email = auth.currentUser?.email || "";
  const skapa = grid.querySelector(".live-col-create");
  renderCreateForm(skapa, {
    classes,
    role,
    uid,
    createdByName: email.split("@")[0] || "",
    onCreated: (sid) => ctx.go(`#/larare/live?id=${sid}`),
  });
  cleanups.push(foljKlassen(skapa, gallandeKlass(filterClasses(classes, role))?.id));

  // Aktiva sessioner i realtid + klocka per sekund. Årskurskontot (#678) ser
  // bara matcher med någon av sina klasser – andra får det inte styra.
  const listHost = grid.querySelector(".live-active-list");
  let active = [];
  const draw = () => drawActive(ctx, listHost, active);
  const unsub = watchActiveSessions((list) => { active = list.filter((s) => canSeeLiveSession(s, role)); draw(); }, (err) => {
    listHost.replaceChildren(el(`<p class="err-inline">Kunde inte läsa sessioner: ${esc(err.message)}</p>`));
  });
  const iv = setInterval(draw, 1000);
  cleanups.push(unsub, () => clearInterval(iv));

  renderHistoryList(ctx, grid.querySelector(".live-history-list"), role);
}

/**
 * Klassen i menyn är förvald i formuläret. Byts den i menyn byts den här också, så länge
 * läraren inte har kryssat i andra klasser själv. Svarar med en funktion som slutar följa.
 */
function foljKlassen(host, startKlass) {
  let forvald = null;
  const valj = (id) => {
    const rutor = [...host.querySelectorAll('input[name="klass"]')];
    const ny = rutor.find((r) => r.value === id);
    if (!ny || rutor.some((r) => r.checked && r.value !== forvald)) return;
    for (const r of rutor) r.checked = r === ny;
    forvald = id;
    ny.dispatchEvent(new Event("change", { bubbles: true }));
  };
  valj(startKlass);
  return onKlass(valj);
}

function statusText(s) {
  const ph = phaseAt(s, serverNow());
  if (ph.phase === "lobby") return { cls: "lobby", txt: "Lobby – väntar på start" };
  if (ph.phase === "countdown") return { cls: "live", txt: "Startar…" };
  if (ph.phase === "live") return { cls: "live", txt: s.durationSeconds == null ? "Pågår" : `Pågår · ${formatClock(ph.msLeft)} kvar` };
  return { cls: "ended", txt: "Tiden är ute" };
}

// En match vars tid gått ut utan att någon projektor var öppen markeras klar
// härifrån (vilken klient som helst får, reglerna kollar tiden).
const finishTried = new Set();

function drawActive(ctx, host, list) {
  for (const s of list) {
    if (phaseAt(s, serverNow()).phase === "ended" && !finishTried.has(s.id)) {
      finishTried.add(s.id);
      autoFinish(s.id);
    }
  }
  if (!list.length) {
    host.replaceChildren(el(`<p class="hint">Inga pågående matcher. Skapa en till vänster.</p>`));
    return;
  }
  const html = list.map((s) => {
    const st = statusText(s);
    const mode = getGameMode(s.gameMode);
    return `<li class="live-active-item">
      <div><b>${esc(s.name)}</b> <span class="live-status ${st.cls}">${esc(st.txt)}</span>
        <div class="hint">${esc(mode ? mode.displayName : s.gameMode)} · ${s.durationSeconds == null ? `${formatOf(s)?.icon || ""} ${Number(s.questionCount) || 0} frågor` : `${Math.round(s.durationSeconds / 60)} min`}${
          s.createdByName ? ` · skapad av ${esc(s.createdByName)}` : ""}</div></div>
      <div class="live-active-btns">
        <button class="btn small" data-open="${esc(s.id)}">Öppna projektorvy</button>
        ${formatOf(s)?.classDivisors ? `<button class="btn small ghost" data-div="${esc(s.id)}">Ändra nämnare</button>` : ""}
        ${s.status === "lobby" ? `<button class="btn small ghost danger" data-del="${esc(s.id)}">Radera</button>` : ""}
      </div></li>`;
  }).join("");
  const ul = el(`<ul class="live-active-ul">${html}</ul>`);
  const byId = (id) => list.find((s) => s.id === id);
  ul.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => ctx.go(`#/larare/live?id=${b.dataset.open}`)));
  ul.querySelectorAll("[data-div]").forEach((b) => b.addEventListener("click", () => {
    const s = byId(b.dataset.div);
    if (s) openDivisorDialog(document.body, { session: s, save: (cid, n) => setClassDivisor(s.id, cid, n) });
  }));
  ul.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
    const s = byId(b.dataset.del);
    if (!s || !confirm(`Radera "${s.name}"? Matchen har inte startat och tas bort helt. Elever som väntar i lobbyn får se att den ställts in.`)) return;
    try {
      await deleteLiveSession(s.id);
    } catch (err) {
      alert(err.message);
    }
  }));
  host.replaceChildren(ul);
}
