// ============================================================================
// Pluggporten – lärarsidan: "Skapa nytt område"-wizarden (teacher-wizard.js)
// ----------------------------------------------------------------------------
// Issue #442 (epic #438), en egen vy i sidan sedan #997:
//   1 Grundinställningar  (teacher-wizard-steg1.js)
//   2 Innehåll & AI       (teacher-wizard-steg2.js)
//   3 AI-verkstaden       (teacher-wizard-steg3.js)
//   4 Synlighet & spara   (teacher-wizard-steg4.js)
// Den här filen är STEGMOTORN: klickbar stegindikator, Föregående/Nästa/Spara,
// Avbryt med en fråga om något är osparat, och sömmen createAreaInput (befintlig)
// mellan stegens kontroller. Lämnar läraren sidan med osparat stannar vakten
// (larare-material/vakt.js) kvar på den.
//
// STATE BEVARAS: alla fyra stegen monteras EN gång och växlas med hidden, så
// DOM-kontrollerna (och fabrikerna bakom materialrutan, generatorn och lägena)
// lever kvar när man backar/hoppar. Övrigt state (namn, årskurs, emoji, typer,
// önskemål) bor i ett gemensamt objekt, wz.state (teacher-wizard-state.js).
//
// Gränssnittet utåt: { element, openNew, openEdit, requestClose }.
// BOOT-SÄKERT: laddas DYNAMISKT av teacher-content.js (#271/#290) – ingen av
// wizard-filerna får importeras statiskt från bootgrafen.
// ============================================================================

import { createAreaInput } from "./teacher-area-input.js";
import {
  WIZARD_STEPS,
  blankState,
  jsonFromArea,
  stateFromArea,
  startStepFor,
  wantsGenerator,
} from "./teacher-wizard-state.js";
import { normalizeGrade } from "./grades.js";
import { createStep1 } from "./teacher-wizard-steg1.js";
import { createStep2 } from "./teacher-wizard-steg2.js";
import { createStep3 } from "./teacher-wizard-steg3.js";
import { createStep4 } from "./teacher-wizard-steg4.js";
import { harFokus } from "./larare-ui/grund.js";
import { bekrafta } from "./larare-ui/index.js";
import { egetFormular } from "./larare-material/vakt.js";
import { el, esc } from "./teacher-shared.js";

/**
 * Skapa guiden.
 * @param {object} deps
 * @param {() => string|null} deps.getSubjectId   valt ämnes id (för Spara).
 * @param {() => string} deps.getSubjectName      valt ämnes namn (för rubriken).
 * @param {(value:object) => (void|Promise<void>)} deps.onSaved anropas efter lyckad Spara (läs om listan).
 * @param {() => void} deps.onClose anropas när guiden är klar eller avbruten (visa listan).
 * @returns {{element:HTMLElement, openNew:()=>void, openEdit:(area:object)=>void, requestClose:()=>void}}
 */
export function createAreaWizard({ getSubjectId, getSubjectName, onSaved, onClose }) {
  const root = el(`<div class="wz" role="group" aria-labelledby="wz-title">
    <header class="lu-huvud"><h1 class="lu-sidrubrik" id="wz-title" tabindex="-1"></h1></header>
    <p class="lu-svag wz-amne" id="wz-sub"></p>
    <div class="teacher-dark uv-form">
      <ol class="wz-stepper" aria-label="Steg">
        ${WIZARD_STEPS.map(
          (s) => `<li><button type="button" class="wz-stepbtn" data-go="${s.nr}" aria-label="${s.nr} ${esc(s.title)}">
            <span class="wz-stepnr">${s.nr}</span><span class="wz-steplabel">${esc(s.title)}</span>
          </button></li>`
        ).join("")}
      </ol>
      <div class="wz-body"></div>
      <div class="wz-leave"></div>
      <div class="uv-spararad wz-foot">
        <p class="uv-osparat" role="alert"></p>
        <button type="button" class="btn uv-huvud" id="wz-next">Nästa</button>
        <button type="button" class="btn uv-huvud wz-save" id="wz-save">Spara</button>
        <button type="button" class="btn ghost" id="wz-prev">Föregående</button>
        <button type="button" class="btn ghost" id="wz-close">Avbryt</button>
        <span class="hint wz-pos" id="wz-pos" aria-live="polite"></span>
      </div>
    </div>
  </div>`);

  const body = root.querySelector(".wz-body");
  const stepBtns = [...root.querySelectorAll(".wz-stepbtn")];
  const prevBtn = root.querySelector("#wz-prev");
  const nextBtn = root.querySelector("#wz-next");
  const saveBtn = root.querySelector("#wz-save");
  const posEl = root.querySelector("#wz-pos");
  const leaveBar = root.querySelector(".wz-leave"); // frågan när man avbryter

  let current = 1;
  let dirty = false;

  // Delad kontext för stegen. state byts ut vid varje öppning – stegen läser
  // alltid wz.state (aldrig en egen kopia).
  const wz = {
    state: blankState(),
    areaInput: null,
    modeVis: null,
    markDirty: () => {
      dirty = true;
      koll();
    },
    sync: () => wz.areaInput?.syncModeVisibility(),
    go: (n) => byt(n),
  };

  const s1 = createStep1(wz);
  const s2 = createStep2(wz);
  const s3 = createStep3(wz);
  const s4 = createStep4(wz, { getSubjectId, getSubjectName });
  const steps = { 1: s1, 2: s2, 3: s3, 4: s4 };
  body.append(s1.element, s2.element, s3.element, s4.element);
  wz.modeVis = s4.modeVis;

  // Generatorn räknas bara när kortet Räkna är valt. Avbockat kort → ingen
  // generator i det som valideras/sparas, men kontrollens val står kvar om
  // läraren väljer kortet igen (state bevaras).
  const generatorCtl = {
    render: s3.generatorCtl.render,
    getGenerator: (grade) => (wantsGenerator(wz.state) ? s3.generatorCtl.getGenerator(grade) : null),
  };
  // BEFINTLIG söm: material + generator + namn + emoji + årskurs → validateArea.
  wz.areaInput = createAreaInput({
    jsonEl: s3.jsonEl,
    generatorCtl,
    getSelectedGrade: () => normalizeGrade(wz.state.grade),
    modeVis: s4.modeVis,
    getName: () => wz.state.name,
    getCoverEmoji: () => wz.state.emoji,
  });
  // Kortet Räkna valt (#470) → minst ett räknesätt med minst en variant krävs;
  // annars skulle området tyst sparas utan räknegenerator.
  const validateBase = wz.areaInput.validateCurrent;
  wz.areaInput.validateCurrent = () => {
    const res = validateBase();
    if (!wantsGenerator(wz.state) || s3.generatorCtl.getGenerator(null)) return res;
    const msg = "Räknegenerator: kryssa i minst ett räknesätt med minst en variant (eller kryssa ur Räkna i steg 2).";
    return { ...res, ok: false, errors: [...(res.errors || []), msg] };
  };

  // Allt läraren skriver/väljer i guiden gör den "smutsig" (varning när man lämnar den).
  body.addEventListener("input", wz.markDirty);
  body.addEventListener("change", wz.markDirty);
  const koll = egetFormular(root, {
    osparat: () => dirty, text: "Spara området eller tryck Avbryt innan du går vidare.", fel: root.querySelector(".uv-osparat"),
    knapp: () => (current === 4 ? saveBtn : nextBtn),
  });

  // --- Stegmotorn ------------------------------------------------------------
  function go(n) {
    current = Math.min(4, Math.max(1, n));
    for (const [nr, step] of Object.entries(steps)) step.element.hidden = Number(nr) !== current;
    stepBtns.forEach((b) => {
      const nr = Number(b.dataset.go);
      b.classList.toggle("active", nr === current);
      b.classList.toggle("done", nr < current);
      if (nr === current) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    prevBtn.hidden = current === 1;
    nextBtn.hidden = current === 4;
    saveBtn.hidden = current !== 4;
    posEl.textContent = `Steg ${current} av 4`;
    steps[current].onShow?.();
    if (root.isConnected && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
  }
  /** Byt steg med en knapp: fokus till stegets rubrik, för knappen kan försvinna. */
  function byt(n) {
    leaveBar.replaceChildren();
    go(n);
    steps[current].element.querySelector(".wz-step-title").focus({ preventScroll: true });
  }
  stepBtns.forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.go))));
  prevBtn.addEventListener("click", () => byt(current - 1));
  nextBtn.addEventListener("click", () => byt(current + 1));

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    const old = saveBtn.innerHTML;
    saveBtn.textContent = "Sparar…";
    try {
      const saved = await s4.save();
      if (!saved) return;
      dirty = false; // inte varna efter lyckad Spara (X-13).
      await onSaved(saved);
      close();
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerHTML = old;
      if (root.isConnected && !harFokus()) saveBtn.focus(); // gick det inte att spara står läraren kvar
    }
  });

  // --- Öppna / stänga ----------------------------------------------------------
  function open(title, area) {
    root.querySelector("#wz-title").textContent = title;
    root.querySelector("#wz-sub").innerHTML = `I ämnet <b>${esc(getSubjectName() || "—")}</b>`;
    wz.state = area ? stateFromArea(area) : blankState();
    s1.load();
    s2.load();
    s3.load(area ? jsonFromArea(area) : "", area);
    s4.clear();
    if (area) s4.modeVis.render(area, true);
    else wz.sync();
    dirty = false;
    koll();
    leaveBar.replaceChildren();
    go(startStepFor(area));
    if (area) root.querySelector("#wz-title").focus({ preventScroll: true });
    else s1.focus();
  }

  function close() {
    dirty = false;
    koll();
    leaveBar.replaceChildren();
    onClose();
  }

  /** Avbryt och vägen tillbaka: fråga först om något är osparat. */
  function requestClose() {
    if (!dirty) return close();
    bekrafta(leaveBar, { text: "Du har ändringar som inte är sparade. Stänga ändå?", knapp: "Stäng utan att spara", tabort: false, onJa: close });
    leaveBar.scrollIntoView({ block: "nearest" });
  }
  root.querySelector("#wz-close").addEventListener("click", requestClose);

  return {
    element: root,
    openNew: () => open("Nytt arbetsområde", null),
    openEdit: (a) => open(`Redigera ${a.name}`, a),
    requestClose,
  };
}
