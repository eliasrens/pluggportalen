// ============================================================================
// Live – lärarens formulär "Ny match" (#460, formatväljaren #548)
// ----------------------------------------------------------------------------
// Flödet (spec §3.4), allt ur registren – inget hårdkodat per format:
//   1. format       stora kort ur formatregistret (live-formats.js). Bara ETT
//                   registrerat format → inget val visas, det är auto-valt.
//   2. innehåll     spellägen där formatets compatibleGameModes stämmer;
//                   lägets egna setupFields (quiz: ämne + område, #553)
//                   ritas direkt under och byts när läget byts
//   3. svarssätt    bara om formatet + spelläget har fler än ett gemensamt
//                   (answerKindsFor) – annars inget val. Förval "free" (skriv
//                   själv) om möjligt. Sparas som liveSessions.answerKind och
//                   låses när matchen startar (firestore.rules, #551)
//   4. klasser      inom formatets minClasses–maxClasses; högst en när Live bara
//                   spelas inom klassen (MELLAN_KLASSER.live, gamemode-visibility.js)
//   5. inställningar formatets setupFields, ritade generiskt (live-setup-
//                   fields.js; matchlängden vid pacing "tid")
//   6. Skapa        → status "lobby" → lobbyn öppnas direkt
// Klassmatchen är förvald (DEFAULT_FORMAT) när den går att välja: samma fält,
// samma ordning och samma antal klick som före #548 (nämnare, trollkarlsval #536,
// matchlängd, mynt-pris #526 är Klassmatchens setupFields). Annars är det första
// formatet i väljaren förvalt.
//
// API: renderCreateForm(host, { classes, uid, createdByName, onCreated(sid), role? })
//   role = myRole() (#678): årskurskontot får inget kassapris och – utom i
//   Klassmatchen – bara sina klasser att välja bland.
// ============================================================================

import { el, errText, esc } from "../teacher-shared.js";
import { listGameModes, DEFAULT_GAME_MODE } from "./modes/index.js";
import { requireFormat, listFormats, answerKindsFor, defaultAnswerKind, DEFAULT_FORMAT } from "./formats/index.js";
import { createLiveSession } from "./live-data.js";
import { validateSessionInput } from "./live-core.js";
import { defaultSessionName } from "./formats/klassmatch/klassmatch-core.js";
import { liveClassChoices, liveFieldsFor, liveFormatChoices } from "../teacher-role-core.js";
import { visar } from "../gamemode-visibility.js";
import {
  valbart, setupFieldsHtml, perClassRowsHtml, coerceSetupValue, CUSTOM_CHOICE, coerceCustomChoice, formatPickerHtml, answerKindHtml, classHint,
  answerKindDefaults,
} from "./live-setup-fields.js";

export function renderCreateForm(host, opts) {
  const val = liveFormatChoices(listFormats(), opts.role);
  const formatId = val.some((f) => f.id === DEFAULT_FORMAT) ? DEFAULT_FORMAT : val[0].id;
  const keep = { formatId, classIds: [], name: "", nameTouched: false, mode: null, perClass: {} };
  drawForm(host, opts, keep);
}

function drawForm(host, opts, keep) {
  const { uid, createdByName, onCreated, role } = opts;
  const format = requireFormat(keep.formatId);
  const modes = listGameModes().filter((m) => format.compatibleGameModes(m));
  // Årskurskontot (#678): inget kassapris, och utom i Klassmatchen bara sina klasser.
  const { fields: allaFalt, fasta, maxClasses } = valbart(format);
  const fields = liveFieldsFor(allaFalt, role);
  const classes = liveClassChoices(opts.classes, format.id, role);
  keep.classIds = keep.classIds.filter((id) => classes.some((c) => c.id === id));
  const modeId = modes.some((m) => m.id === keep.mode) ? keep.mode
    : modes.some((m) => m.id === DEFAULT_GAME_MODE) ? DEFAULT_GAME_MODE : modes[0]?.id;
  const form = el(`<form class="teacher-dark uv-form uv-smal live-form" novalidate>
    ${formatPickerHtml(liveFormatChoices(listFormats(), role), format.id)}
    <div class="field"><label>Spelläge</label>
      <div class="live-modes">${modes.map((m) => `<label class="live-chip">
        <input type="radio" name="mode" value="${esc(m.id)}" ${m.id === modeId ? "checked" : ""} />
        <span>${esc(m.displayName)}</span></label>`).join("")}</div>
    </div>
    <div class="live-mode-setup"></div>
    <div class="field live-answerkind" hidden></div>
    <div class="field"><label>Klasser <small class="hint">(${esc(classHint(format, maxClasses))})</small></label>
      <div class="live-classes">${classes.map((c) => `<label class="live-chip">
        <input type="checkbox" name="klass" value="${esc(c.id)}" ${keep.classIds.includes(c.id) ? "checked" : ""} />
        <span>${esc(c.name || c.id)} <small>(${(c.studentIds || []).length})</small></span></label>`).join("") ||
        `<p class="hint">Inga klasser ännu – admin skapar dem under Admin → Klasser.</p>`}</div>
      ${visar("live") ? "" : `<p class="hint">Live spelas just nu med en klass i taget.</p>`}
    </div>
    ${setupFieldsHtml(fields)}
    <div class="field"><label for="live-name">Matchnamn</label>
      <input id="live-name" maxlength="80" placeholder="t.ex. ${visar("live") ? "4B mot 5E" : "4B"}" /></div>
    <div class="live-form-msg"></div>
    <div class="uv-spararad"><button class="btn uv-huvud" type="submit">Skapa lobby</button><a class="btn" href="#/larare/live">Avbryt</a></div>
  </form>`);
  host.replaceChildren(form);

  const byId = new Map(classes.map((c) => [c.id, c]));
  const className = (id) => byId.get(id)?.name || id;
  const nameInput = form.querySelector("#live-name");
  nameInput.value = keep.name;
  nameInput.addEventListener("input", () => { keep.nameTouched = true; keep.name = nameInput.value; });
  const boxOf = (f) => form.querySelector(`[data-field="${CSS.escape(f.key)}"]`);
  const selected = () => [...form.querySelectorAll('input[name="klass"]:checked')].map((i) => i.value);
  const selectedMode = () => modes.find((m) => m.id === form.querySelector('input[name="mode"]:checked')?.value);

  // Egna sektioner (custom) laddas latt och synkas när de kommit.
  const mountCustoms = (list) => list.filter((f) => f.kind === "custom").map((f) => {
    const c = { f, api: null };
    const box = boxOf(f);
    f.load().then((m) => {
      if (!box.isConnected) return;
      c.api = m.mount(box, box.querySelector(".live-setup-custom"), { className, format });
      c.api.sync(selected());
    }).catch((err) => console.warn(`Live: ${f.key} kunde inte laddas`, err));
    return c;
  });
  const customs = mountCustoms(fields);
  // "Egen tid" (#589): skriver läraren i fältet gäller det egna värdet.
  form.querySelectorAll(".live-egen").forEach((i) => i.addEventListener("focus", () => {
    const r = i.closest(".live-chip-egen")?.querySelector('input[type="radio"]');
    if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
  }));

  // Spellägets egna fält (#553) – ritas om när läget byts.
  let modeFields = [];
  let modeCustoms = [];
  function syncModeSetup() {
    modeFields = selectedMode()?.setupFields || [];
    form.querySelector(".live-mode-setup").innerHTML = setupFieldsHtml(modeFields);
    modeCustoms = mountCustoms(modeFields);
  }

  function syncAnswerKinds() {
    const box = form.querySelector(".live-answerkind");
    const prev = form.querySelector('input[name="answerKind"]:checked')?.value;
    const html = answerKindHtml(answerKindsFor(format, selectedMode()), prev).replace(/✍️ |🔘 /gu, "");
    box.hidden = !html;
    box.innerHTML = html;
    box.querySelectorAll('input[name="answerKind"]').forEach((i) => i.addEventListener("change", applyKindDefaults));
    applyKindDefaults();
  }

  // Förval som följer svarssättet (Snilleblixtens frågetid) – tills läraren
  // själv rört fältet.
  const touched = new Set();
  fields.forEach((f) => boxOf(f)?.addEventListener("change", (e) => { if (e.isTrusted) touched.add(f.key); }));
  function applyKindDefaults() {
    const kind = form.querySelector('input[name="answerKind"]:checked')?.value || defaultAnswerKind(answerKindsFor(format, selectedMode()));
    for (const [key, v] of Object.entries(answerKindDefaults(fields, kind))) {
      if (touched.has(key)) continue;
      const r = boxOf({ key })?.querySelector(`input[value="${CSS.escape(String(v))}"]`);
      if (r) r.checked = true;
    }
  }

  function syncClasses() {
    const ids = selected();
    keep.classIds = ids;
    for (const f of fields.filter((x) => x.kind === "perClass")) {
      const vals = (keep.perClass[f.key] ||= {});
      for (const id of ids) if (vals[id] == null) vals[id] = f.defaultFor ? f.defaultFor(byId.get(id)) : "";
      const box = boxOf(f);
      box.hidden = !ids.length;
      const rows = box.querySelector(".live-divisor-rows");
      rows.innerHTML = perClassRowsHtml(f, ids.map((id) => ({ id, name: className(id) })), vals);
      rows.querySelectorAll("input[data-id]").forEach((i) => i.addEventListener("input", (e) => (vals[i.dataset.id] = e.target.value)));
    }
    for (const c of [...customs, ...modeCustoms]) c.api?.sync(ids);
    if (!keep.nameTouched) {
      const names = ids.map(className);
      nameInput.value = keep.name = format.defaultSessionName ? format.defaultSessionName(names) : defaultSessionName(names);
    }
    form.querySelectorAll('input[name="klass"]').forEach((i) => {
      i.disabled = !i.checked && ids.length >= maxClasses;
    });
  }

  function readSetup() {
    const out = { ...fasta };
    for (const f of [...fields, ...modeFields]) {
      if (f.kind === "perClass") {
        const vals = keep.perClass[f.key] || {};
        out[f.key] = Object.fromEntries(keep.classIds.map((id) => [id, Number(vals[id])]));
      } else if (f.kind === "custom") {
        out[f.key] = [...customs, ...modeCustoms].find((c) => c.f === f)?.api?.value();
      } else if (f.kind === "choice") {
        const v = boxOf(f).querySelector('input[type="radio"]:checked')?.value;
        out[f.key] = v === CUSTOM_CHOICE ? coerceCustomChoice(boxOf(f).querySelector(".live-egen")?.value) : coerceSetupValue(f, v);
      } else if (f.kind === "toggle") {
        out[f.key] = coerceSetupValue(f, boxOf(f).querySelector("input").checked);
      } else {
        out[f.key] = coerceSetupValue(f, boxOf(f).querySelector("input")?.value);
      }
    }
    return out;
  }

  form.querySelectorAll('input[name="klass"]').forEach((i) => i.addEventListener("change", syncClasses));
  form.querySelectorAll('input[name="mode"]').forEach((i) => i.addEventListener("change", () => {
    keep.mode = selectedMode()?.id;
    syncModeSetup();
    syncAnswerKinds();
  }));
  form.querySelectorAll('input[name="format"]').forEach((i) => i.addEventListener("change", () => {
    keep.formatId = i.value;
    keep.mode = selectedMode()?.id;
    keep.classIds = keep.classIds.slice(0, valbart(requireFormat(i.value)).maxClasses);
    drawForm(host, opts, keep);
  }));
  syncModeSetup();
  syncAnswerKinds();
  if (keep.classIds.length) syncClasses();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = form.querySelector(".live-form-msg");
    const ids = selected();
    const mode = selectedMode();
    const kinds = answerKindsFor(format, mode);
    const input = {
      name: nameInput.value,
      format: format.id,
      gameMode: mode?.id,
      answerKind: form.querySelector('input[name="answerKind"]:checked')?.value || defaultAnswerKind(kinds),
      classIds: ids,
      classNames: Object.fromEntries(ids.map((id) => [id, className(id)])),
      ...readSetup(),
      createdByName,
    };
    const errs = validateSessionInput(input, { knownModes: modes.map((m) => m.id) });
    if (errs.length) {
      msg.innerHTML = `<div class="msg error">${errs.map(esc).join("<br>")}</div>`;
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    msg.innerHTML = "";
    try {
      const sid = await createLiveSession(input, uid);
      onCreated?.(sid);
    } catch (err) {
      msg.innerHTML = `<div class="msg error">Kunde inte skapa matchen: ${esc(errText(err))}</div>`;
    } finally {
      btn.disabled = false;
    }
  });
}
