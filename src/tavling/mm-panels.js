// ============================================================================
// Mattematchen – elevens paneler (#458): 🏆 Topplistor och 📊 Min statistik
// ----------------------------------------------------------------------------
// Öppnas bara när eleven trycker på knappen (aldrig mitt i spelflödet).
// Datat kommer ur aggregerade dokument (mm-data.js) – inga svar scannas.
//
// API (båda returnerar { close() }):
//   openTopplista({ competition, classId, uid, myPoints, onClose })
//     "Din klass" (klassens Topp 25). Med MELLAN_KLASSER.topplistor på:
//     Individuellt (exakt Topp 25 av alla). Med MELLAN_KLASSER.utmaningar på
//     visas också fliken Klasskamp (alla deltagande klasser, rätt / elevantal
//     med 1 decimal och svensk komma) – gamemode-visibility.js.
//     Klasskampen har ett årskursfilter (#845): Alla · Åk 3 · Åk 4 … – bara
//     årskurser som finns i matchen, elevens egen (classId) förvald. Filtret
//     görs i klienten på de redan lästa klassräknarna: raderna och klass-
//     listan hålls i panelen, ett filterbyte ritar bara om – inga läsningar.
//     Topp 25 startar sin läsning direkt, parallellt med klasslistan.
//   openStatistik({ competition, uid, onClose })
//     rätt, fel, totalt, % rätt, % fel + per tabell 0–10. Bara egen data.
// Stäng: ✕, Esc eller klick utanför kortet.
// ============================================================================

import { el, escHtml } from "../ui.js";
import { getClasses } from "../data-classes.js";
import { visar } from "../gamemode-visibility.js";
import { loadTop25, loadKlassTopp, loadClassFight, loadMyStats } from "./mm-data.js";
import { formatScore, formatPct, TOP_N } from "./mm-core.js";
import { ALLA, arskursAvKlass, arskursLabel, arskurserIMatch, filtreraArskurs } from "./arskurs.js";
import { skapaArskursFilter } from "./mm-arskurs-ui.js";

const MEDALJ = { 1: "🥇", 2: "🥈", 3: "🥉" };
const plats = (rank) => MEDALJ[rank] || `${rank}.`;

/** Gemensamt panelskal: scrim + kort + rubrik + stäng. */
function panelSkal(titel, innehall, onClose) {
  const lager = el(`<div class="mm-lager" role="dialog" aria-modal="true" aria-label="${escHtml(titel)}">
    <div class="mm-panel">
      <header class="mm-panel-topp">
        <h2>${titel}</h2>
        <button type="button" class="mm-stang" aria-label="Stäng">✕</button>
      </header>
      <div class="mm-panel-kropp">${innehall}</div>
    </div>
  </div>`);
  let stangd = false;
  function close() {
    if (stangd) return;
    stangd = true;
    document.removeEventListener("keydown", onKey, true);
    lager.remove();
    onClose?.();
  }
  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }
  lager.addEventListener("click", (e) => { if (e.target === lager) close(); });
  lager.querySelector(".mm-stang").addEventListener("click", close);
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(lager);
  lager.querySelector(".mm-stang").focus({ preventScroll: true });
  return { lager, close };
}

const laddar = `<p class="mm-laddar">Laddar…</p>`;
const felRad = `<p class="mm-laddar">Kunde inte hämta listan just nu. Prova igen om en stund.</p>`;

/** Topp 25. raderP = läsningens löfte (startat före klasslistan, parallellt). */
async function ritaIndividuellt(box, { uid, myPoints, klassNamn, raderP, giltig = () => true }) {
  box.innerHTML = laddar;
  try {
    const rader = await raderP;
    if (!giltig()) return; // eleven hann byta flik – den nyare ritningen äger ytan
    if (!rader.length) {
      box.innerHTML = `<p class="mm-tom">Ingen har fått poäng än – bli först! 🚀</p>`;
      return;
    }
    const jagMed = rader.some((r) => r.uid === uid);
    box.innerHTML = `<ol class="mm-topp25">${rader.map((r) => `
        <li class="mm-rad${r.uid === uid ? " mm-jag" : ""}${r.rank <= 3 ? ` mm-pall mm-pall-${r.rank}` : ""}">
          <span class="mm-plats">${plats(r.rank)}</span>
          <span class="mm-elev">${escHtml(r.name)}<small>${escHtml(klassNamn.get(r.classId) || r.classId)}</small></span>
          <b class="mm-tal">${r.correct}</b>
        </li>`).join("")}</ol>
      <p class="mm-not">Topp ${TOP_N} · 1 rätt = 1 poäng${
        jagMed ? "" : ` · <b>Du: ${Number(myPoints) || 0} poäng</b> – fortsätt så!`}</p>`;
  } catch (err) {
    console.warn("Mattematchen: Topp 25", err);
    box.innerHTML = felRad;
  }
}

/** Klasskampen: ren ritning av redan lästa (och filtrerade) rader – inga läsningar. */
function ritaKlassrader(box, rader, { myClassIds, ak }) {
  if (!rader.length) {
    box.innerHTML = `<p class="mm-tom">Inga klasser i ${escHtml(arskursLabel(ak).toLowerCase())}.</p>`;
    return;
  }
  const max = Math.max(...rader.map((r) => r.score), 0);
  box.innerHTML = `<ol class="mm-klasser">${rader.map((r) => `
      <li class="mm-klassrad${myClassIds.includes(r.classId) ? " mm-jag" : ""}">
        <span class="mm-plats">${plats(r.rank)}</span>
        <span class="mm-klassnamn">${escHtml(r.name)}</span>
        <span class="mm-stapel" aria-hidden="true"><i style="width:${max > 0 ? Math.max(2, (r.score / max) * 100) : 0}%"></i></span>
        <b class="mm-tal">${formatScore(r.score)}</b>
      </li>`).join("")}</ol>
    <p class="mm-not">Poäng = klassens rätt ÷ antal elever i klassen</p>`;
}

/** Topp 25: klassens egen, eller alla klassers när topplistor mellan klasser visas. */
const laddaTopp = ({ id, participatingClassIds }) =>
  (visar("topplistor") ? loadTop25(id) : loadKlassTopp(id, participatingClassIds));

/** 🏆 Topplistan, och Klasskampen med årskursfiltret när den visas. */
export function openTopplista(ctx) {
  const kamp = visar("utmaningar");
  const egna = ctx.competition.participatingClassIds.length > 1 ? "Dina klasser" : "Din klass";
  const topp = visar("topplistor") ? "Individuellt" : egna;
  const { lager, close } = panelSkal(kamp ? "🏆 Topplistor" : `🏆 ${topp}`, `
    ${kamp ? `<div class="mm-flikar" role="tablist">
      <button type="button" role="tab" class="mm-flik" data-flik="ind" aria-selected="true">${topp}</button>
      <button type="button" role="tab" class="mm-flik" data-flik="klass" aria-selected="false">Klasskamp</button>
    </div>` : ""}
    <div class="mm-ak-host"></div>
    <div class="mm-flik-yta"${kamp ? ` role="tabpanel"` : ""}>${laddar}</div>`, ctx.onClose);
  const yta = lager.querySelector(".mm-flik-yta");
  // Klasslistan (TTL-cachad) ger namn → årskurser i matchen + elevens klasser.
  const klasserP = getClasses().catch(() => []);
  // Topp 25 startar REDAN VID ÖPPNING, parallellt med klasslistan (oavsett
  // vilken flik som ritas först) – används av första Individuellt-ritningen.
  let toppP = laddaTopp(ctx.competition);
  toppP.catch(() => {}); // felet hanteras i ritaIndividuellt
  let klasser = null; // klasslistan när den kommit – läses aldrig om i panelen
  let klassRader = null; // Klasskampens rader – läses EN gång per panel, filtret ritar bara om
  let flik = null;
  let ak = ALLA;
  let stund = 0; // senaste ritningen vinner (flik-/filterbyte mitt i en laddning)
  async function rita() {
    const egen = ++stund;
    const giltig = () => egen === stund;
    // Individuellt: första gången löftet från öppningen, sedan laddaTopp (20 s-cachen).
    let raderP = null;
    if (flik === "ind") {
      raderP = toppP || laddaTopp(ctx.competition);
      raderP.catch(() => {}); // felet hanteras i ritaIndividuellt (om den ritningen fortfarande gäller)
      toppP = null;
    }
    klasser ??= await klasserP;
    if (!giltig()) return;
    const klassNamn = new Map(klasser.map((k) => [k.id, k.name || k.id]));
    const myClassIds = klasser.filter((k) => (k.studentIds || []).includes(ctx.uid)).map((k) => k.id);
    if (flik === "ind") return ritaIndividuellt(yta, { ...ctx, klassNamn, raderP, giltig });
    if (!klassRader) {
      yta.innerHTML = laddar;
      try {
        const rader = await loadClassFight(ctx.competition);
        if (!giltig()) return;
        klassRader = rader;
      } catch (err) {
        console.warn("Mattematchen: Klasskamp", err);
        if (giltig()) yta.innerHTML = felRad;
        return;
      }
    }
    ritaKlassrader(yta, filtreraArskurs(klassRader, ak, klassNamn, "score"), { myClassIds, ak });
  }
  function visa(namn) {
    if (namn === flik) return;
    flik = namn;
    lager.querySelectorAll(".mm-flik").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.flik === namn)));
    lager.querySelector(".mm-ak-host").hidden = namn !== "klass"; // filtret gäller bara Klasskampen
    rita();
  }
  lager.querySelectorAll(".mm-flik").forEach((b) => b.addEventListener("click", () => visa(b.dataset.flik)));
  klasserP.then((klasser) => {
    if (!lager.isConnected) return;
    const klassNamn = new Map(klasser.map((k) => [k.id, k.name || k.id]));
    const arskurser = arskurserIMatch(ctx.competition.participatingClassIds, klassNamn);
    const egen = arskursAvKlass(klassNamn.get(ctx.classId));
    const filter = skapaArskursFilter({ arskurser, vald: egen, prefix: "mm", onChange: (val) => { ak = val; rita(); } });
    ak = filter.vald;
    if (filter.el) lager.querySelector(".mm-ak-host").replaceChildren(filter.el);
    // Eleven kan ha valt flik innan klasslistan kom – rita om den med rätt filter.
    const vald = flik ?? "ind";
    flik = null;
    visa(vald);
  });
  return { close };
}

/** Färgklass för en procentsats (grön = säker, gul = nästan, orange = öva mer). */
function niva(p, total) {
  if (!total) return "mm-niva-ingen";
  return p >= 85 ? "mm-niva-bra" : p >= 60 ? "mm-niva-mellan" : "mm-niva-ova";
}

/** 📊 Elevens egen statistik. */
export function openStatistik(ctx) {
  const { lager, close } = panelSkal("📊 Min statistik", laddar, ctx.onClose);
  const kropp = lager.querySelector(".mm-panel-kropp");
  loadMyStats(ctx.competition.id, ctx.uid)
    .then((s) => {
      const ruta = (klass, tal, text) => `<div class="mm-ruta ${klass}"><b>${tal}</b><span>${text}</span></div>`;
      kropp.innerHTML = `
        <div class="mm-rutor">
          ${ruta("mm-ruta-ratt", s.correct, "rätt")}
          ${ruta("mm-ruta-fel", s.incorrect, "fel")}
          ${ruta("mm-ruta-tot", s.total, "totalt")}
          ${ruta("mm-ruta-pr", formatPct(s.pctCorrect), "rätt")}
          ${ruta("mm-ruta-pf", formatPct(s.pctWrong), "fel")}
        </div>
        <h3 class="mm-tabell-rubrik">Per tabell</h3>
        <ul class="mm-tabeller">${s.tables.map((t) => `
          <li class="mm-tabell ${niva(t.pct, t.total)}" title="${t.correct} rätt · ${t.wrong} fel">
            <span class="mm-tabell-namn">${t.table}:ans tabell</span>
            <span class="mm-stapel" aria-hidden="true"><i style="width:${t.total ? Math.max(2, t.pct) : 0}%"></i></span>
            <b class="mm-tal">${t.total ? formatPct(t.pct) : "–"}</b>
          </li>`).join("")}</ul>
        <p class="mm-not">Bara du ser din statistik. 7 × 8 räknas i både 7:ans och 8:ans tabell.</p>`;
    })
    .catch((err) => {
      console.warn("Mattematchen: statistik", err);
      kropp.innerHTML = felRad;
    });
  return { close };
}
