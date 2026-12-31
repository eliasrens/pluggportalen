// ============================================================================
// Mattematchen – lärarens resultatvyer (#459)
// ----------------------------------------------------------------------------
//   renderFollow(host, comp, classNames)    – "Följ tävlingen": Topp 25 +
//       Klasskamp (alla deltagande klasser, 1 decimal). Uppdateras med knapp
//       och var 30:e s medan tävlingen är aktiv och vyn syns.
//   renderHistoryResult(host, result, classNames) – sparad ögonblicksbild:
//       vinnare, klassresultat, Topp 25, statistik (totalt + per tabell).
//   renderStudentResults(ctx, host, comp, classes, api) – Elevresultat: välj
//       klass → sorterbar tabell → elevdetalj (teacher-mm-stats.js).
// Topp 25/Klasskamp läses som på elevsidan (mm-data.js, aggregerade dokument).
// Klasskampen har ett årskursfilter (#845) i Följ + historik: Alla · Åk 3 ·
// Åk 4 … (bara årskurser i matchen), filtrerat i klienten på de redan lästa
// raderna – inga extra läsningar. Topp 25 är oförändrad.
// ============================================================================

import { el, esc } from "../teacher-shared.js";
import { formatScore, TABLES } from "./mm-core.js";
import { renderMmTable, tablesHtml } from "./teacher-mm-stats.js";
import { getStudentsByIds } from "../data.js";
import { ALLA, arskursLabel, arskurserIMatch, filtreraArskurs } from "./arskurs.js";
import { skapaArskursFilter } from "./mm-arskurs-ui.js";
import { h, fakta, fallbar } from "../larare-ui/index.js";
import { temaAttribut } from "../larare-undervisning/vy.js";
import { onKlass, readSavedClass } from "../teacher-classes-store.js";

const plats = (r) => `${r}.`;
const FOLLOW_MS = 30_000;

/** Topp 25-lista (rows = topList-rader). */
export function topHtml(rows, classNames) {
  if (!rows?.length) return `<p class="hint">Ingen har fått poäng än.</p>`;
  return `<ol class="mmt-lista">${rows.map((r) => `
    <li class="mmt-rad${r.rank <= 3 ? " mmt-pall" : ""}">
      <span class="mmt-plats">${plats(r.rank)}</span>
      <span class="mmt-namn">${esc(r.name)}<small>${esc(classNames.get(r.classId) || r.classId || "")}</small></span>
      <b class="mmt-tal">${r.correct}</b>
    </li>`).join("")}</ol>`;
}

/** Klasskamp (rows = classStandings-rader, ev. filtrerade per årskurs). */
export function classFightHtml(rows, ak = ALLA) {
  if (!rows?.length) return `<p class="hint">${ak === ALLA ? "Inga klasser." : `Inga klasser i ${esc(arskursLabel(ak).toLowerCase())}.`}</p>`;
  return `<ol class="mmt-lista">${rows.map((r) => `
    <li class="mmt-rad${r.rank === 1 && r.correct > 0 ? " mmt-pall" : ""}">
      <span class="mmt-plats">${r.correct > 0 ? plats(r.rank) : "–"}</span>
      <span class="mmt-namn">${esc(r.name)}<small>${r.correct} rätt / ${r.students} elever</small></span>
      <b class="mmt-tal">${formatScore(r.score)}</b>
    </li>`).join("")}</ol>`;
}

/** Två kort; Klasskampens kort har plats för årskursfiltret (.mmt-ak-host). */
function twoCols(top, fight) {
  return `<div class="mmt-tva">
    <section class="mmt-kort"><h3>Topp 25</h3>${top}</section>
    <section class="mmt-kort mmt-klasskamp"><h3>Klasskamp <span class="hint">rätt per elev</span></h3>
      <div class="mmt-ak-host"></div><div class="mmt-klasskamp-lista">${fight}</div></section>
  </div>`;
}

/** Årskursfiltret (#845) för klasserna i `classIds`; el = null om bara en årskurs. */
function akFilter(classIds, classNames, onChange) {
  return skapaArskursFilter({ arskurser: arskurserIMatch(classIds, classNames), prefix: "mmt", onChange });
}

/** Följ en pågående tävling (Topp 25 + Klasskamp). */
export function renderFollow(host, comp, classNames) {
  const box = el(`<div class="mmt-follow">
    <div class="mmt-follow-topp">
      <span class="hint mmt-uppdaterad"></span>
      <button type="button" class="btn" data-uppdatera="1">Uppdatera</button>
    </div>
    <div class="mmt-follow-body"><div class="spinner">Laddar topplistor…</div></div>
  </div>`);
  const body = box.querySelector(".mmt-follow-body");
  const stamp = box.querySelector(".mmt-uppdaterad");
  let busy = false;
  let fight = [];
  // Filtret ritar om Klasskampen ur de redan lästa raderna (ingen läsning).
  const filter = akFilter(comp.participatingClassIds, classNames, (ak) => {
    const lista = body.querySelector(".mmt-klasskamp-lista");
    if (lista) lista.innerHTML = classFightHtml(filtreraArskurs(fight, ak, classNames, "score"), ak);
  });
  const load = async () => {
    if (busy) return;
    busy = true;
    try {
      const { loadTop25, loadClassFight } = await import("./mm-data.js");
      const [top, rader] = await Promise.all([loadTop25(comp.id, { fresh: true }), loadClassFight(comp, { fresh: true })]);
      fight = rader;
      body.innerHTML = twoCols(topHtml(top, classNames), classFightHtml(filtreraArskurs(fight, filter.vald, classNames, "score"), filter.vald));
      if (filter.el) body.querySelector(".mmt-ak-host").replaceChildren(filter.el);
      stamp.textContent = `Uppdaterad ${new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
    } catch (err) {
      body.replaceChildren(el(`<div class="msg error">Kunde inte ladda topplistorna: ${esc(err.message)}</div>`));
    } finally {
      busy = false;
    }
  };
  box.querySelector("[data-uppdatera]").addEventListener("click", load);
  // Stannar av sig själv när vyn lämnas (samma mönster som fokuslägets status).
  const tick = setInterval(() => {
    if (!box.isConnected) return clearInterval(tick);
    if (!document.hidden) load();
  }, FOLLOW_MS);
  host.replaceChildren(box);
  load();
}

/** Sparad historik (MathCompetition.result). */
export function renderHistoryResult(host, result, classNames) {
  const w = result.winner;
  const wc = result.classes?.find((k) => k.classId === result.winnerClass);
  const t = result.totals || {};
  const tables = (result.tables || TABLES.map((n) => ({ table: n, correct: 0, wrong: 0 }))).map((r) => {
    const total = (r.correct || 0) + (r.wrong || 0);
    return { ...r, total, pct: total ? Math.round((r.correct * 100) / total) : 0 };
  });
  const pct = t.total ? Math.round((t.correct * 100) / t.total) : null;
  // Årskursen ur klassnamnet SOM DET VAR vid avslutet (result.classes[].name),
  // så historiken inte flyttar klasser om de döps om senare.
  const namnDa = new Map((result.classes || []).map((k) => [k.classId, k.name || classNames.get(k.classId) || k.classId]));
  const klasskamp = (ak) => classFightHtml(filtreraArskurs(result.classes, ak, namnDa, "score"), ak);
  const classIds = [...namnDa.keys()];
  const rad = (namn, om) => h("span", {}, h("b", {}, namn), h("span", { class: "lu-svag" }, ` ${om}`));
  host.replaceChildren(h("div", { class: "mmt-historik" },
    fakta([
      ["Vinnare individuellt", w ? rad(w.name, `${classNames.get(w.classId) || w.classId} · ${w.correct} rätt`) : "Ingen. Inga rätta svar."],
      ["Vinnande klass", wc ? rad(wc.name, `${formatScore(wc.score)} poäng (${wc.correct} rätt av ${wc.students} elever)`) : "Ingen. Inga rätta svar."],
      ["Statistik", rad(`${t.total || 0} svar`, `${t.correct || 0} rätt · ${t.incorrect || 0} fel${pct == null ? "" : ` · ${pct} % rätt`} · ${t.participants || 0} elever`)],
    ]),
    el(twoCols(topHtml(result.top, classNames), klasskamp(ALLA))),
    fallbar({ rubrik: "Hela tävlingen per tabell 0–10", innehall: el(`<div>${tablesHtml(tables)}</div>`) })));
  const filter = akFilter(classIds, namnDa, (ak) => { host.querySelector(".mmt-klasskamp-lista").innerHTML = klasskamp(ak); });
  if (filter.el) host.querySelector(".mmt-ak-host").replaceChildren(filter.el);
}

/** Elevresultat: välj en deltagande klass → tabell. Klassen i menyn är förvald om den är med. */
export function renderStudentResults(ctx, host, comp, classes, api) {
  const deltar = (comp.participatingClassIds || []).map((id) => classes.find((k) => k.id === id) || { id, name: id, studentIds: [] });
  const box = el(`<div class="mmt-elevres">
    <label class="mmt-period">Klass
      <select class="select mmt-klass-sel" aria-label="Välj klass">
        ${deltar.map((k) => `<option value="${esc(k.id)}">${esc(k.name || k.id)}</option>`).join("")}
      </select>
    </label>
    <div class="mmt-elevres-body"></div>
  </div>`);
  const sel = box.querySelector(".mmt-klass-sel");
  const iMenyn = (id) => deltar.some((k) => k.id === id);
  if (iMenyn(readSavedClass())) sel.value = readSavedClass();
  const body = box.querySelector(".mmt-elevres-body");
  const show = async () => {
    const k = deltar.find((x) => x.id === sel.value);
    if (!k) return;
    body.replaceChildren(el(`<div class="spinner">Laddar elevresultat…</div>`));
    try {
      const ids = Array.isArray(k.studentIds) ? k.studentIds : [];
      const [students, statsById] = await Promise.all([getStudentsByIds(ids), api.loadStatsFor(comp.id, ids, k.id)]);
      if (sel.value !== k.id) return;
      students.sort((a, b) => String(a.namn || "").localeCompare(String(b.namn || ""), "sv"));
      renderMmTable(ctx, body, { students, statsById, competition: comp, onOppna: klaRutan });
    } catch (err) {
      body.replaceChildren(el(`<div class="msg error">Kunde inte ladda elevresultat: ${esc(err.message)}</div>`));
    }
  };
  sel.addEventListener("change", show);
  host.replaceChildren(box);
  if (deltar.length) show();
  const sluta = onKlass((id) => {
    if (!box.isConnected) return sluta();
    if (iMenyn(id) && id !== sel.value) { sel.value = id; show(); }
  });
}

/** Elevens ruta ligger utanför sidan: samma läge och utseende som rutorna under Undervisning. Stängs den får raden fokus igen. */
function klaRutan(ruta, rad) {
  ruta.classList.add("larare-ui", "mmt-ruta");
  if (temaAttribut()) ruta.dataset.tema = "ljus";
  const vakt = new MutationObserver(() => {
    if (ruta.isConnected) return;
    vakt.disconnect();
    if (rad.isConnected) rad.focus();
  });
  vakt.observe(document.body, { childList: true });
}
