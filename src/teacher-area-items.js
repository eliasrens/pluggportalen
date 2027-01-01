// ============================================================================
// Pluggporten – lärarsidan: ett områdes innehåll (teacher-area-items.js, issue #454)
// ----------------------------------------------------------------------------
// Områdets innehåll i detaljytan på Plugga-områden, i ihopfällbara delar som öppnas var
// för sig (#997, förut flikar #455): Quiz & läsförståelse · Para ihop · Tidsjakten ·
// Ämnesläsning · Lästexter, med antal. I varje del: "Lägg till …" överst och en rad per
// post med Redigera och Ta bort.
// Generatorområden (Räkna) får en kort rad om räknegeneratorn (ändras med Redigera).
// Tidsjakten (#598): händelserna (årtal + fråga) med samma redigera/ta bort/lägg till, och
// överst områdets tidsspann med en minitidslinje som förhandsvisar ändringen innan den
// sparas (op "span").
//
// SPARNING (saveArea = full överskrivning): hämta FÄRSK kopia med data.getArea,
// applicera ENBART ändringen (teacher-area-items-ops.js → validateArea som grind)
// och skriv hela dokumentet. Därefter onSaved(besked) → listan läses om tyst och
// detaljerna ritas om med samma delar öppna. Ta bort bekräftas INNE i sidan.
//
// BOOT-SÄKERT (#271): laddas BARA via import() från teacher-content-list.js.
// ============================================================================

import * as data from "./data.js";
import {
  applyItemOp,
  hasPassageMode,
  isGeneratorArea,
  lastItemWarning,
  tabsFor,
  pickTab,
  ITEM_TABS,
} from "./teacher-area-items-ops.js";
import { buildQuizForm, buildPairForm, buildTextForm, buildTimelineForm } from "./teacher-area-items-forms.js";
import { miniTimelineHtml } from "./teacher-timeline-mini.js";
import { formatYear } from "./validate-timeline.js";
import { bekrafta, fallbar, h, knapp } from "./larare-ui/index.js";
import { egetFormular, innehallI } from "./larare-material/vakt.js";
import { el, esc, icon } from "./teacher-shared.js";
import { generatorSummary } from "./teacher-generator-labels.js";
import { buildAmnesSection } from "./teacher-amnes-texts.js";

const SECTION = {
  quiz: { title: "Quizfrågor", one: "frågan", add: "Lägg till fråga" },
  pairs: { title: "Par", one: "paret", add: "Lägg till par" },
  texts: { title: "Lästexter", one: "texten", add: "Lägg till text" },
  timeline: { title: "Tidslinjehändelser", one: "händelsen", add: "Lägg till händelse" },
};

/** Delarna. Quiz-delen rymmer även läsförståelse-frågorna
 *  (samma quiz[] med passage, #151) – därför EN del, inte två. */
const DEL = {
  quiz: "Quiz & läsförståelse",
  pairs: "Para ihop",
  texts: "Lästexter",
  timeline: "Tidsjakten",
  amnes: "Ämnesläsning", // #673: teacher-amnes-texts.js
};

const SAVED = {
  add: { quiz: "Frågan lades till.", pairs: "Paret lades till.", texts: "Texten lades till.", timeline: "Händelsen lades till." },
  update: { quiz: "Frågan sparades.", pairs: "Paret sparades.", texts: "Texten sparades.", timeline: "Händelsen sparades." },
  remove: { quiz: "Frågan togs bort.", pairs: "Paret togs bort.", texts: "Texten togs bort.", timeline: "Händelsen togs bort." },
  span: { timeline: "Tidsspannet sparades." },
};

const clip = (s, n = 140) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const imgTag = (key) => `<span class="ai-tag">${icon("eye", 12)} bild: ${esc(key)}</span>`;

/** Kompakt innehåll i en listrad per typ. */
function itemHtml(kind, it) {
  if (kind === "quiz") {
    const right = (it.options || [])[it.answerIndex];
    return `<div class="ai-text">${esc(it.question || "")}</div>
      <div class="ai-sub">
        <span class="ai-answer">${icon("check", 13)} ${esc(right == null ? "–" : String(right))}</span>
        ${it.passage ? `<span class="ai-tag">Källtext</span>` : ""}
      </div>`;
  }
  if (kind === "pairs") {
    const side = (txt, img) => `${img ? imgTag(img) : ""}${txt ? `<span>${esc(txt)}</span>` : ""}`;
    return `<div class="ai-text ai-pair">
        <span class="ai-term">${side(it.term, it.termImage)}</span>
        <span class="ai-arrow" aria-label="hör ihop med">↔</span>
        <span class="ai-def">${side(it.definition, it.defImage)}</span>
      </div>
      ${it.group ? `<div class="ai-sub"><span class="ai-tag">grupp: ${esc(it.group)}</span></div>` : ""}`;
  }
  if (kind === "timeline") {
    return `<div class="ai-text">${esc(it.event || "")}</div>
      <div class="ai-sub">
        <span class="ai-answer">${icon("check", 13)} ${esc(it.year == null ? "–" : formatYear(it.year))}</span>
        <span>${esc(it.question || "")}</span>
      </div>`;
  }
  return `<div class="ai-text">${esc(it.title || "")}</div>
    <div class="ai-sub ai-excerpt">${esc(clip(String(it.body || it.passage || "")))}</div>`;
}

/**
 * Bygg innehållet för ett område.
 * @param {object} area  området som listan visar (från getAreas).
 * @param {object} deps
 * @param {string} deps.subjectId, deps.subjectName
 * @param {(besked:string)=>void} deps.onSaved
 * @param {Set<string>} [deps.oppna]  delarna som är öppna; saknas → den första med innehåll
 * @param {(oppna:Set<string>)=>void} deps.onOppna  minns dem
 * @param {(stang:()=>void)=>boolean} deps.byt  ett formulär åt gången (ettFormular i larare-material/vakt.js)
 * @returns {HTMLElement & { visaDel:(id:string)=>HTMLElement }}
 */
export function buildItemsPanel(area, { subjectId, subjectName, oppna, onOppna, byt, onSaved }) {
  const panel = h("div", { class: "ai-panel" });

  /** Färsk kopia → ENBART ändringen → validateArea → spara hela dokumentet. */
  async function commit(op) {
    try {
      const fresh = await data.getArea(subjectId, area.id);
      if (!fresh) return { ok: false, errors: ["Området finns inte längre. Ladda om sidan."] };
      const res = applyItemOp(fresh, op);
      if (!res.ok) return res;
      await data.saveArea(subjectId, area.id, res.area);
      onSaved(SAVED[op.type][op.kind]);
      return { ok: true, errors: [] };
    } catch (err) {
      return { ok: false, errors: [`Kunde inte spara till databasen: ${err.message}`] };
    }
  }

  /** Visa hela formuläret när det har öppnats. */
  const reveal = (node) => requestAnimationFrame(() => node.isConnected && node.scrollIntoView({ block: "nearest" }));

  const ref = (it, index) => ({ index, id: it?.id, snapshot: it });
  const FORMS = { quiz: buildQuizForm, pairs: buildPairForm, texts: buildTextForm, timeline: buildTimelineForm };
  const formFor = (kind, item, o) => FORMS[kind](item, o);

  /** Gemensamma form-optioner. passage: obligatorisk om frågan har en, eller
   *  (ny fråga) om ALLA frågor i området är läsförståelse-frågor. */
  function formOpts(kind, item, onSubmit, onCancel) {
    const quiz = Array.isArray(area.quiz) ? area.quiz : [];
    const passageMode = hasPassageMode(area);
    const passageRequired = item
      ? Boolean(String(item.passage || "").trim())
      : passageMode && quiz.every((q) => String(q?.passage || "").trim());
    return { passageMode, passageRequired, onSubmit, onCancel };
  }

  function buildRow(kind, it, index, list) {
    const s = SECTION[kind];
    const li = el(`<li class="ai-item">
      <div class="ai-view">
        <span class="ai-nr">${index + 1}</span>
        <div class="ai-main">${itemHtml(kind, it)}</div>
        <div class="ai-acts">
          <button type="button" class="btn" data-ai="edit" title="Redigera"
            aria-label="Redigera ${s.one} ${index + 1}">${icon("pencil", 16)}</button>
          <button type="button" class="btn danger" data-ai="del" title="Ta bort"
            aria-label="Ta bort ${s.one} ${index + 1}">${icon("trash", 16)}</button>
        </div>
      </div>
      <div class="ai-slot"></div>
    </li>`);
    const view = li.querySelector(".ai-view");
    const slot = li.querySelector(".ai-slot");
    const close = () => {
      slot.replaceChildren();
      view.hidden = false;
    };

    li.querySelector('[data-ai="edit"]').addEventListener("click", () => {
      if (!byt(close)) return;
      const cancel = () => {
        close();
        li.querySelector('[data-ai="edit"]').focus();
      };
      const submit = (fields) => commit({ type: "update", kind, ref: ref(it, index), fields });
      slot.replaceChildren(formFor(kind, it, formOpts(kind, it, submit, cancel)));
      view.hidden = true;
      reveal(slot);
    });

    li.querySelector('[data-ai="del"]').addEventListener("click", () => {
      if (!byt(close)) return;
      const warn = lastItemWarning({ [kind]: list }, kind);
      reveal(bekrafta(slot, { text: `Ta bort ${s.one}?${warn ? ` ${warn}` : ""}`, knapp: "Ta bort", onJa: async () => {
        const res = await commit({ type: "remove", kind, ref: ref(it, index) });
        if (!res.ok) throw new Error(res.errors.join(" "));
      } }));
    });
    return li;
  }

  /** En dels innehåll: "Lägg till …" överst, formuläret under den och sedan listan. */
  function buildSection(kind) {
    const s = SECTION[kind];
    const list = Array.isArray(area[kind]) ? area[kind] : [];
    const addSlot = h("div", {});
    const closeAdd = () => {
      addSlot.replaceChildren();
      addBtn.setAttribute("aria-expanded", "false");
    };
    const openAdd = () => {
      if (!addSlot.firstChild) {
        if (!byt(closeAdd)) return;
        const cancel = () => {
          closeAdd();
          addBtn.focus();
        };
        addSlot.replaceChildren(formFor(kind, null, formOpts(kind, null, (fields) => commit({ type: "add", kind, fields }), cancel)));
        addBtn.setAttribute("aria-expanded", "true");
      } else addSlot.querySelector("input, textarea, select")?.focus({ preventScroll: true });
      reveal(addSlot);
    };
    const addBtn = knapp({ text: s.add, ikon: "plus", onClick: openAdd });
    addBtn.setAttribute("aria-expanded", "false");
    const sec = h("section", { class: "ai-section" },
      kind === "quiz" && hasPassageMode(area) && h("p", { class: "hint" }, "Frågor med källtext används även i Läsförståelse."),
      kind === "timeline" && buildSpanEditor(list),
      h("div", {}, addBtn), addSlot,
      list.length ? h("ol", { class: "ai-list" }, list.map((it, i) => buildRow(kind, it, i, list))) : h("p", { class: "hint" }, `Inga ${s.title.toLowerCase()} ännu.`));
    sec.openAdd = openAdd;
    return sec;
  }

  /** Tidsspannet (#598): från/till + minitidslinje som följer fälten direkt.
   *  Tomt = automatiskt (händelsernas spann med marginal, som elevens linje). */
  function buildSpanEditor(list) {
    const span = area.timelineSpan || null;
    const box = el(`<form class="ai-span" novalidate aria-label="Tidslinjens spann">
      <div class="ai-span-row">
        <span class="ai-span-label">Tidslinjens spann</span>
        <label>Från <input type="number" step="1" name="from" value="${esc(span?.from ?? "")}" /></label>
        <label>Till <input type="number" step="1" name="to" value="${esc(span?.to ?? "")}" /></label>
        <button type="submit" class="btn ai-span-save">Spara spann</button>
        <button type="button" class="btn ghost ai-span-auto"${span ? "" : " disabled"}>Automatiskt</button>
      </div>
      <div class="ai-span-preview">${miniTimelineHtml(list, span)}</div>
      <p class="hint">Negativt år = f.Kr. Lämna tomt (Automatiskt) så räcker linjen över alla händelser
        med lite marginal. Spannet ska passa hela området – inte centreras kring ett svar.</p>
      <div class="ai-form-errors" role="alert" aria-live="polite"></div>
    </form>`);
    const from = box.elements.from;
    const to = box.elements.to;
    const preview = box.querySelector(".ai-span-preview");
    const errBox = box.querySelector(".ai-form-errors");
    const refresh = () => (preview.innerHTML = miniTimelineHtml(list, { from: from.value, to: to.value }));
    const forst = innehallI(box);
    let klar = false; // sparat, tills detaljerna ritas om
    const koll = egetFormular(box, { osparat: () => !klar && innehallI(box) !== forst, text: "Spara spannet eller skriv tillbaka det innan du går vidare.", knapp: box.querySelector(".ai-span-save") });
    from.addEventListener("input", refresh);
    to.addEventListener("input", refresh);
    async function save(next, btn) {
      btn.disabled = true;
      errBox.innerHTML = "";
      const res = await commit({ type: "span", kind: "timeline", span: next });
      klar = res.ok;
      koll();
      if (!res.ok && box.isConnected) {
        btn.disabled = false;
        errBox.innerHTML = `<div class="msg error"><div>Kunde inte spara spannet. Rätta det här:</div>
          <ul class="error-list">${res.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
      }
    }
    box.addEventListener("submit", (e) => {
      e.preventDefault();
      save({ from: from.value, to: to.value }, box.querySelector(".ai-span-save"));
    });
    box.querySelector(".ai-span-auto").addEventListener("click", (e) => save(null, e.currentTarget));
    return box;
  }

  // --- Räknegenerator: kort rad, ändras i guiden (Redigera) ------------------
  if (isGeneratorArea(area)) {
    const g = generatorSummary(area.generator);
    const variants = g.variants;
    panel.append(el(`<p><b>Räknegenerator:</b> ${esc(g.topics)}${variants ? ` · ${variants} variant${variants > 1 ? "er" : ""}` : ""}
      <span class="hint">Ändras med Redigera.</span></p>`));
  }

  // --- Delarna: innehållet byggs första gången delen öppnas och står sedan kvar ---
  const delar = new Map();
  const visade = tabsFor(area, [...(oppna || [])]);
  const ar = oppna || new Set([pickTab(visade)].filter(Boolean));
  const plats = h("div", {});
  function nyDel({ id, count }) {
    const yta = h("div", {});
    const bygg = () => {
      if (!yta.firstChild) yta.append(id === "amnes" ? buildAmnesSection(area, { subjectId, subjectName, byt, onSaved }) : buildSection(id));
    };
    if (ar.has(id)) bygg();
    const el = fallbar({ rubrik: DEL[id], info: String(count), innehall: yta, oppen: ar.has(id), onVaxla: (oppen) => {
      if (oppen) bygg();
      ar[oppen ? "add" : "delete"](id);
      onOppna(ar);
    } });
    delar.set(id, { el, yta });
    // En sen del ("Lägg till lästext") hamnar på sin plats i ordningen, inte sist.
    plats.replaceChildren(...ITEM_TABS.filter((t) => delar.has(t)).map((t) => delar.get(t).el));
  }
  visade.forEach(nyDel);

  /** Öppna (och vid behov lägg till) en del. Svarar med dess yta. */
  panel.visaDel = (id) => {
    if (!delar.has(id)) nyDel(tabsFor(area, [id]).find((t) => t.id === id));
    const { el, yta } = delar.get(id);
    const vaxel = el.querySelector(".lu-fallknapp");
    if (vaxel.getAttribute("aria-expanded") === "false") vaxel.click();
    return yta;
  };

  panel.append(plats);
  if (!visade.length && !isGeneratorArea(area)) {
    panel.append(h("p", { class: "hint" }, "Området har inget innehåll ännu. Tryck på Redigera för att välja övningstyper."));
  }
  // Lästexter är ingen övningstyp – saknas de går det att lägga till den första här.
  if (!delar.has("texts") && !isGeneratorArea(area)) {
    const forsta = knapp({ text: "Lägg till lästext", ikon: "plus", typ: "tyst", onClick: () => {
      forsta.parentElement.remove();
      panel.visaDel("texts").querySelector(".ai-section").openAdd();
    } });
    panel.append(h("p", {}, forsta));
  }
  return panel;
}
