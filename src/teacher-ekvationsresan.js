// ============================================================================
// Pluggporten – lärarsidan: Ekvationsresan-klassöversikt (teacher-ekvationsresan.js)
// ----------------------------------------------------------------------------
// Fliken "Ekvationsresan" i klasskortets Statistik-panel (teacher-class.js,
// issue #619, spec E1.12). Samma upplägg och mörka stil som Läsresan
// (teacher-lasresan.js):
//   Elev | I korthet | Nivå | Trend | Uppgifter | ⭐⭐⭐/⭐⭐/⭐ | Lösta % | 💡 % | Drag jämfört med optimalt
// "I korthet" (#626, E2.5) = färdighetsmodellens viktigaste sammanfattning
// (sammanfattning.js) – räknas ur samma progressdokument, inga fler läsningar.
// Den ligger direkt efter namnet (#647) och syns utan sidscroll på 1366×768.
// "💡 %" (#647) = uppgifter med NÅGON hjälp (💡, Visa lösningen, visat svar).
// Sorterbar på namn, nivå och uppgifter. Klick på en rad → elevdetaljen
// (teacher-ekvationsresan-elev.js) med räknegången. Nivåerna ändras under
// Klassen → Elever och Vad eleverna ser (#995).
//
// KVOT (#114/#231): tabellen läser BARA elevernas progressdokument
// (ekvationsresa/progress, ett per elev, en gång) – sammanfattningen räknas
// ur det (teacherSummary). Försöken hämtas först när läraren öppnar EN elev.
//
// Laddas DYNAMISKT från teacher-class.js – aldrig i app.js bootgraf (#271).
// Datakällorna kan injiceras (preview/preview-ekvationsresan-larare.html).
// ============================================================================

import { avatarEmoji } from "./avatars.js";
import { el, esc, emptyState, icon } from "./teacher-shared.js";
import { HJALP_TITEL, KOLUMNER, TREND, dragText, klassRader, klassSummering, nastaSortering, sorteraRader } from "./ekvationsresan/larare.js";
import { openEkvationsresanDetail } from "./teacher-ekvationsresan-elev.js";

const lazy = (name) => async (...args) => (await import("./ekvationsresan/ekv-data.js"))[name](...args);
/** Standardbryggan (Firestore), laddad först när den behövs. Kan injiceras. */
export const DEFAULT_EKV_API = {
  loadClass: lazy("getClassEkvationsresa"),
  loadAttempts: lazy("listAttempts"),
  setStudentLevel: lazy("setStudentLevel"),
  setClassLevel: lazy("setClassLevel"),
};

/** Lärarvyns egna stilar (dynamiska, som spelets ekvationsresan.css). */
export function loadTeacherCss() {
  if (typeof document === "undefined" || document.querySelector("link[data-ekt-css]")) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./ekvationsresan/larare.css", import.meta.url).href;
  link.dataset.ektCss = "1";
  const p = new Promise((resolve) => {
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
  });
  document.head.appendChild(link);
  return p;
}

let lastSort = { key: "namn", dir: "asc" };
const dash = `<span class="lrt-dash" aria-label="inget än">–</span>`;

/** Stjärnfördelningen ⭐⭐⭐ / ⭐⭐ / ⭐ (antal uppgifter). */
export const starsCell = (s) =>
  `<span class="ekt-stars" title="${s.three} med ⭐⭐⭐, ${s.two} med ⭐⭐, ${s.one} med ⭐, ${s.none} ej lösta">${s.three}<span class="lrt-of"> / </span>${s.two}<span class="lrt-of"> / </span>${s.one}</span>`;

/** "I korthet": det eleven har svårt för + det hen behärskar; alla meningar i title. */
export const korthetHtml = (f) =>
  `<span class="ekt-korthet-txt" title="${esc(f.rader.map((r) => r.text).join("\n"))}">${f.korthet
    .map((r) => `<span class="ekt-mening ekt-mening--${r.ton}">${esc(r.text)}</span>`).join("")}</span>`;

function rowHtml(r, student) {
  const name = student ? student.namn || student.username || r.studentId : r.namn;
  const t = TREND[r.trend] || TREND.flat;
  const s = r.started && r.tasks > 0;
  const drag = dragText(r.extraMoves);
  return `<tr class="lrt-row${r.started ? "" : " lrt-not-started"}" data-student="${esc(r.studentId)}" data-lu-valj="${esc(r.studentId)}" tabindex="0"
      role="button" title="Klicka för Ekvationsresan om ${esc(name)}">
    <th class="lrt-name" scope="row">
      <span class="cx-avatar">${avatarEmoji(student && student.avatarId)}</span>
      <span class="lrt-name-txt">${esc(name)}</span>
      ${r.started ? "" : `<span class="lrt-badge">ej börjat</span>`}
    </th>
    <td class="ekt-korthet">${s ? korthetHtml(r.fardighet) : dash}</td>
    <td class="lrt-num"><span class="lrt-lvl${r.started ? "" : " start"}">${r.level}</span></td>
    <td class="lrt-num ekt-trend ekt-trend--${s ? r.trend : "tom"}" title="${s ? esc(t.text) : "inga uppgifter än"}">${s ? t.sym : dash}</td>
    <td class="lrt-num">${r.started ? r.tasks : dash}</td>
    <td class="lrt-num">${s ? starsCell(r.stars) : dash}</td>
    <td class="lrt-num">${r.solvedPct == null ? dash : `${r.solvedPct}%`}</td>
    <td class="lrt-num" title="${esc(HJALP_TITEL)}">${r.helpPct == null ? dash : `${r.helpPct}%`}</td>
    <td class="lrt-num" title="${drag == null ? "" : "extra drag per löst uppgift"}">${drag == null ? dash : esc(drag)}</td>
  </tr>`;
}

function headHtml(sort) {
  return `<tr>${KOLUMNER.map((c) => {
    const title = c.title ? ` title="${esc(c.title)}"` : "";
    if (!c.sort) return `<th scope="col" class="lrt-th${c.num ? " lrt-num" : ""}"${title}>${esc(c.label)}</th>`;
    const active = sort.key === c.key;
    const aria = active ? (sort.dir === "asc" ? "ascending" : "descending") : "none";
    const arrow = active ? (sort.dir === "asc" ? "▲" : "▼") : "↕";
    return `<th scope="col" class="lrt-th${c.num ? " lrt-num" : ""}${active ? " active" : ""}" aria-sort="${aria}">
      <button type="button" class="lrt-sort" data-key="${c.key}"><span>${esc(c.label)}</span><span class="lrt-arrow" aria-hidden="true">${arrow}</span></button>
    </th>`;
  }).join("")}</tr>`;
}

function summaryHtml(rows) {
  const s = klassSummering(rows);
  const span = s.levelMin == null ? "" : s.levelMin === s.levelMax ? `nivå ${s.levelMin}` : `nivå ${s.levelMin}–${s.levelMax}`;
  return `<div class="lrt-summary">
    <span><b>${s.started}</b> av ${s.total} elever har börjat</span>
    <span><b>${s.tasks}</b> uppgifter</span>
    ${span ? `<span>Eleverna är på <b>${span}</b></span>` : ""}
  </div>`;
}

/**
 * Rita klassens Ekvationsresan-översikt in i `host`.
 * @param {object} ctx
 * @param {HTMLElement} host
 * @param {{ students: object[], api?: typeof DEFAULT_EKV_API }} opts
 */
export async function renderClassEkvationsresan(ctx, host, opts = {}) {
  const { students, api = DEFAULT_EKV_API } = opts;
  const list = Array.isArray(students) ? students : [];
  if (!list.length) {
    host.replaceChildren(emptyState(ctx, { icon: "users", title: "Klassen har inga elever än",
      text: "Lägg till elever på klasskortet (Elever) så syns deras ekvationer här." }));
    return;
  }
  host.replaceChildren(el(`<div class="spinner">Laddar Ekvationsresan…</div>`));
  let entries;
  try {
    [entries] = await Promise.all([api.loadClass(list.map((s) => s.id)), loadTeacherCss()]);
  } catch (err) {
    host.replaceChildren(el(`<div class="msg error">Kunde inte ladda Ekvationsresan: ${esc(err.message)}</div>`));
    return;
  }
  const byId = new Map(list.map((s) => [s.id, s]));
  const progressById = new Map((entries || []).map((e) => [e.studentId, e.progress || null]));
  const rows = klassRader(list.map((s) => ({ studentId: s.id, namn: s.namn || s.username || s.id, progress: progressById.get(s.id) || null })));
  const rowById = new Map(rows.map((r) => [r.studentId, r]));

  const view = el(`<div class="lrt-teacher ekt-teacher">
    <div class="lrt-intro">
      <h3 class="subhead lrt-title">${icon("sliders", 18)}<span>Ekvationsresan</span></h3>
      ${summaryHtml(rows)}
    </div>
    <div class="table-scroll">
      <table class="tbl lrt-tbl ekt-tbl"><thead></thead><tbody></tbody></table>
    </div>
    <div class="cx-legend lrt-legend">
      <span class="cx-legend-item">Trend ↗ → ↘ ur de senaste uppgifterna</span>
      <span class="cx-legend-item">💡 % = uppgifter med hjälp: alla hjälptryck, inklusive Visa lösningen och visade svar</span>
      <span class="cx-legend-item">Drag = extra drag per löst uppgift jämfört med optimalt</span>
      <span class="cx-legend-item">I korthet = vad eleven har svårt för och behärskar, ur elevens försök</span>
      <span class="cx-legend-tip">Klicka på en elev för räknegången</span>
    </div>
  </div>`);
  const thead = view.querySelector("thead");
  const tbody = view.querySelector("tbody");
  const draw = () => {
    thead.innerHTML = headHtml(lastSort);
    tbody.innerHTML = sorteraRader(rows, lastSort.key, lastSort.dir).map((r) => rowHtml(r, byId.get(r.studentId))).join("");
  };
  thead.addEventListener("click", (e) => {
    const b = e.target.closest(".lrt-sort");
    if (!b) return;
    lastSort = nastaSortering(lastSort, b.dataset.key);
    draw();
    thead.querySelector(`.lrt-sort[data-key="${lastSort.key}"]`)?.focus();
  });

  const open = (tr) => {
    const student = byId.get(tr?.dataset.student);
    if (student) openEkvationsresanDetail(student, { row: rowById.get(student.id), api });
  };
  tbody.addEventListener("click", (e) => open(e.target.closest("tr.lrt-row")));
  tbody.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const tr = e.target.closest("tr.lrt-row");
    if (!tr) return;
    e.preventDefault();
    open(tr);
  });
  draw();
  host.replaceChildren(view);
}
