// ============================================================================
// Pluggporten – lärarsidan: klassens stjärnor per ämne (teacher-amnen.js)
// ----------------------------------------------------------------------------
// Delen "Ämnen" i Hur går det? (STATS_TABS i teacher-class.js): elever × arbetsområden
// i det valda ämnet. Progress läses en gång per elev och delas med Per område (#114).
// Klick på en elev → elevens detaljer (teacher-class-detail.js). Laddas bara via
// teacher-class.js, aldrig i bootgrafen (#271).
// ============================================================================

import { avatarEmoji } from "./avatars.js";
import { el, esc, emptyState } from "./teacher-shared.js";
import { MAX_STARS_PER_MODE, areaModes, areaEarned, progressLevel } from "./teacher-class-stats.js";
import { openStudentDetail } from "./teacher-class-detail.js";

/** Cellens innehåll för en elev × ett område. */
function cellHtml(earned, maxStars) {
  if (maxStars === 0) {
    return `<td class="cx tom" title="Området saknar övningar än"><span class="cx-empty">–</span></td>`;
  }
  if (earned.played === 0) {
    return `<td class="cx tom"><span class="cx-empty">ej börjat</span></td>`;
  }
  const ratio = maxStars > 0 ? earned.stars / maxStars : 0;
  const pct = Math.round(ratio * 100);
  const lvl = progressLevel(ratio);
  return `<td class="cx ${lvl}" title="${earned.stars} av ${maxStars} stjärnor · ${earned.completed} avklarade övningar">
    <span class="cx-stars">${earned.stars}<span class="cx-slash">/${maxStars}</span> ★</span>
    <span class="cx-bar"><span class="cx-bar-fill" style="width:${pct}%"></span></span>
  </td>`;
}

/** Ämnesfliken: klassens stjärnmatris (elever × arbetsområden). */
export async function renderSubjectStats(ctx, host, { students, subjects, studentById, loadAreas, loadProgress, cls }) {
  students = (students || [])
    .slice()
    .sort((a, b) => String(a.namn || "").localeCompare(String(b.namn || ""), "sv"));
  const byId = studentById || new Map(students.map((s) => [s.id, s]));

  if (students.length === 0) {
    host.replaceChildren(
      emptyState(ctx, {
        emoji: "🧑‍🎓",
        title: "Klassen har inga elever än",
        text: "Lägg till elever under Klassen → Elever så syns deras framsteg här.",
      })
    );
    return;
  }
  if (!subjects || subjects.length === 0) {
    host.replaceChildren(
      emptyState(ctx, {
        emoji: "📚",
        title: "Inga ämnen än",
        text: "Lägg in ditt första arbetsområde så dyker klassens framsteg upp här.",
        actionLabel: "Lägg in innehåll",
        actionHash: "#/larare/material/plugga",
      })
    );
    return;
  }

  // Valt ämne: SO först om det finns, annars första.
  let selectedSubject = subjects.find((s) => s.id === "so")?.id || subjects[0]?.id || null;

  const view = el(`<div>
    <div class="field" style="max-width:320px">
      <label for="stats-subject">Ämne</label>
      <select id="stats-subject" class="select"></select>
    </div>
    <div class="stats-matrix"><div class="spinner">Laddar framsteg…</div></div>
  </div>`);
  const subjectSel = view.querySelector("#stats-subject");
  const matrixEl = view.querySelector(".stats-matrix");
  subjectSel.innerHTML = subjects
    .map(
      (s) =>
        `<option value="${esc(s.id)}"${s.id === selectedSubject ? " selected" : ""}>${esc(s.name || s.id)}</option>`
    )
    .join("");
  host.replaceChildren(view);

  // Klassens progress (EN läsning per elev, delad med övriga underflikar).
  let progressByStudent;
  try {
    progressByStudent = await loadProgress();
  } catch (err) {
    matrixEl.replaceChildren(
      el(`<div class="msg error">Kunde inte ladda elevernas framsteg: ${esc(err.message)}</div>`)
    );
    return;
  }

  async function renderMatrix() {
    matrixEl.replaceChildren(el(`<div class="spinner">Laddar arbetsområden…</div>`));
    let areas = [];
    try {
      areas = await loadAreas(selectedSubject);
    } catch (err) {
      matrixEl.replaceChildren(
        el(`<div class="msg error">Kunde inte ladda arbetsområden: ${esc(err.message)}</div>`)
      );
      return;
    }
    if (areas.length === 0) {
      matrixEl.replaceChildren(
        emptyState(ctx, {
          emoji: "📖",
          title: "Ämnet har inga arbetsområden än",
          text: "Lägg in innehåll i ämnet så visas elevernas stjärnor per område.",
          actionLabel: "Lägg in innehåll",
          actionHash: "#/larare/material/plugga",
        })
      );
      return;
    }

    // Stjärn-lägena per område (areaStarModes, #467): samma lägen för möjligt
    // OCH intjänat, med klassens dolda lägen invägda → aldrig över 100 %.
    const areaStar = areas.map((a) => areaModes(a, cls).map((m) => m.id));
    const areaMax = areaStar.map((ids) => ids.length * MAX_STARS_PER_MODE);
    const subjectMaxStars = areaMax.reduce((sum, m) => sum + m, 0);

    const headCols = areas
      .map(
        (a, i) =>
          `<th class="cx-head" title="${esc(a.name || a.id)}${areaMax[i] === 0 ? " (inga övningar än)" : ""}">
            <span class="cx-head-emoji">${esc(a.coverEmoji || "📖")}</span>
            <span class="cx-head-name">${esc(a.name || a.id)}</span>
          </th>`
      )
      .join("");

    const bodyRows = students
      .map((s) => {
        const progress = progressByStudent.get(s.id) || {};
        let earnedTotal = 0;
        const cells = areas
          .map((a, i) => {
            const earned = areaEarned(progress, a.id, areaStar[i]);
            earnedTotal += earned.stars;
            return cellHtml(earned, areaMax[i]);
          })
          .join("");

        const totRatio = subjectMaxStars > 0 ? earnedTotal / subjectMaxStars : 0;
        const totPct = Math.round(totRatio * 100);
        const totLvl = progressLevel(totRatio);
        return `<tr class="cx-row" data-student="${esc(s.id)}" data-lu-valj="${esc(s.id)}" tabindex="0" role="button"
            title="Klicka för fördjupad statistik om ${esc(s.namn || s.username || s.id)}">
          <th class="cx-name" scope="row">
            <span class="cx-avatar">${avatarEmoji(s.avatarId)}</span>
            <span class="cx-name-txt">${esc(s.namn || s.username || s.id)}</span>
            <span class="cx-row-more" aria-hidden="true">›</span>
          </th>
          ${cells}
          <td class="cx-total ${totLvl}" title="${earnedTotal} av ${subjectMaxStars} möjliga stjärnor">
            <span class="cx-total-pct">${totPct}%</span>
            <span class="cx-total-stars">${earnedTotal}/${subjectMaxStars} ★</span>
          </td>
        </tr>`;
      })
      .join("");

    const table = el(`<div class="table-scroll">
      <table class="tbl class-tbl">
        <thead>
          <tr>
            <th class="cx-corner">Elev</th>
            ${headCols}
            <th class="cx-total-head">Totalt</th>
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>`);

    const legend = el(`<div><div class="cx-legend">
      <span class="cx-legend-item"><span class="cx-dot hog"></span>Ligger bra till</span>
      <span class="cx-legend-item"><span class="cx-dot mellan"></span>På gång</span>
      <span class="cx-legend-item"><span class="cx-dot lag"></span>Precis börjat</span>
      <span class="cx-legend-item"><span class="cx-dot tom"></span>Ej börjat</span>
    </div>
    <details class="cx-stjarnor"><summary>Vad betyder stjärnorna?</summary>
      <p class="hint">Varje spelläge i ett område ger upp till tre stjärnor: ★ eleven klarade övningen, ★★ eleven kunde det mesta,
        ★★★ eleven kunde allt. Elevens bästa omgång räknas.</p>
    </details></div>`);

    const openRow = (tr) => {
      const s = byId.get(tr.dataset.student);
      if (s) openStudentDetail(s, progressByStudent.get(s.id) || {}, subjects, loadAreas, cls);
    };
    table.querySelectorAll("tr.cx-row").forEach((tr) => {
      tr.addEventListener("click", () => openRow(tr));
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openRow(tr);
        }
      });
    });

    matrixEl.replaceChildren(table, legend);
  }

  subjectSel.addEventListener("change", () => {
    selectedSubject = subjectSel.value;
    renderMatrix();
  });

  await renderMatrix();
}
