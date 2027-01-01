// ============================================================================
// Bråkresan – lärarens testläge (src/brakresan/larare/testlage.js) · K #716
// ----------------------------------------------------------------------------
// Spec §12 "Lärarfunktioner": förhandsgranska och testspela alla 50 i ett
// TYDLIGT AVSKILT demonstrationsläge. Allt körs i klienten (demo.js: samma
// generator, omgångsplan och bedömning som servern) – inga anrop, inga
// skrivningar. Elevernas resultat, mynt, stjärnor, draknivåer och jaktdagar
// kan därför inte ändras; servern nekar dessutom lärarkonton i alla
// brakresa*-callables (functions/index.js, test/functions-brakresan*.mjs).
//
//   #/larare/material/spel?flik=brakresan                         alla 50, i ämnesgrupper
//   #/larare/material/spel?flik=brakresan&u=NN[&seed=…]           granska: tio uppgifter med facit och hjälp
//   #/larare/material/spel?flik=brakresan&u=NN&vy=spela[&seed=…]  spela som en elev (demoBackend)
// (förr #/larare/brakresan – omdirigeras, #806)
// "Ny variant" byter seed – samma seed ger alltid samma tio uppgifter.
// Ritas under rubriken Bråkresan på Spel och resor (teacher-material.js), laddad med import() (#271).
// ============================================================================

import { el, esc, icon, isTeacher, renderGate } from "../../teacher-shared.js";
import { getParams } from "../../ui.js";
import { avsnitt, flikar, h, rader } from "../../larare-ui/index.js";
import { listrad } from "../../larare-undervisning/rad.js";
import { felText, tillbaka } from "../../larare-undervisning/vy.js";
import { CHALLENGES, SECTIONS, challengeMeta, extraLabel, isChallengeId } from "../schema/katalog.js";
import { loadChallenge } from "../utmaningar/index.js";
import { laddaLarareCss } from "./vy-delat.js";

const HASH = "#/larare/material/spel?flik=brakresan"; // Material → Bråkresan (#806)
const STEG = { orientering: "Orientering", princip: "Princip", modellering: "Modellering", atergang: "Nu provar du själv" };
const nySeed = () => `larare-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
const rensaSeed = (s) => (typeof s === "string" ? s.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) : "");
const lank = (u, { vy = null, seed = null } = {}) =>
  `${HASH}&u=${u}${vy ? `&vy=${vy}` : ""}${seed ? `&seed=${encodeURIComponent(seed)}` : ""}`;

const BANNER = `<p class="mat-testbanner" role="note">${icon("eye", 18)}
  <span><b>Testläge.</b> Inget sparas: elevernas resultat, mynt, stjärnor, draknivåer och jaktdagar ändras aldrig.</span></p>`;

/** Alla 50, i ämnesgrupper: namnet öppnar Granska, knappen Spela. */
async function lista() {
  const byggda = new Map(await Promise.all(CHALLENGES.map(async (c) => [c.id, !!(await loadChallenge(c.id).catch(() => null))?.implemented])));
  const rad = (c) => {
    const klar = byggda.get(c.id);
    return listrad({
      forst: c.id, namn: c.name, under: c.goal, lage: [extraLabel(c), !klar && "Byggs"].filter(Boolean).join(" · "), hash: klar && lank(c.id), fast: !klar,
      direkt: klar ? [h("a", { class: "lu-knapp uv-direkt", href: lank(c.id, { vy: "spela" }), "aria-label": `Spela: ${c.name}` }, h("span", { class: "lu-knapp-text" }, "Spela"))] : [],
    });
  };
  return SECTIONS.flatMap((s) => [avsnitt(s.name, `åk ${s.grade}`), rader(...CHALLENGES.filter((c) => c.section === s.id).map(rad))]);
}

/** Granska: tio uppgifter ur EN planerad omgång, med kontroll, hjälp och facit. */
async function granska(yta, id, seed) {
  const [{ demoRound, gradeDemo, publicTask }, { monteraUppgift, promptNod }, { createHjalp }, { ensureOmgangCss }] = await Promise.all([
    import("../demo.js"), import("../omgang-uppgift.js"), import("../komponenter/index.js"), import("../omgang.js"),
  ]);
  await ensureOmgangCss();
  const { challenge, tasks } = await demoRound(id, seed);
  yta.replaceChildren();
  for (const task of tasks) {
    const pub = publicTask(task);
    const kort = el(`<section class="brl-test-uppg" data-index="${task.index}">
      <h4>Uppgift ${task.index + 1} av 10 <span class="brl-svag">· ${esc(task.role)} · kärna ${esc(String(task.core))}</span></h4></section>`);
    const modell = el(`<div class="brl-test-modell"></div>`);
    const knappar = el(`<div class="brl-test-knappar">
      <button type="button" class="br-knapp brl-kontroll">Kontrollera</button>
      <button type="button" class="br-knapp br-knapp--hjalp brl-hjalp">Visa hjälp</button></div>`);
    const utfall = el(`<p class="brl-test-utfall" role="status" aria-live="polite"></p>`);
    const facit = el(`<div class="brl-facit"><p><b>Facit:</b> </p>
      <p class="brl-svag"><b>Hjälpsteg:</b> ${task.help.map((h) => esc(STEG[h.step] || h.step)).join(" → ")}</p></div>`);
    facit.firstElementChild.append(promptNod(task.key.display, "span", ""));
    if (task.review) facit.append(promptNod(`Genomgång: ${typeof task.review === "string" ? task.review : task.review.text || ""}`, "p", "brl-svag"));
    const hjalpYta = el(`<div class="brl-test-hjalp"></div>`);
    kort.append(promptNod(pub.prompt), modell, knappar, utfall, facit, hjalpYta);
    yta.append(kort);
    const t = await monteraUppgift(modell, pub, { size: "stor" });
    const hjalpKnapp = knappar.querySelector(".brl-hjalp");
    const hjalp = await createHjalp(hjalpYta, pub.help, { model: t, returnFocus: hjalpKnapp });
    hjalpKnapp.addEventListener("click", () => (hjalp.isOpen() ? hjalp.next() : hjalp.open()));
    const skicka = () => {
      const v = t.validate?.();
      if (v && v.ok === false) return void (utfall.textContent = v.message);
      const r = gradeDemo(challenge, task, t.getAnswer());
      if (r.status === "invalid") return void (utfall.textContent = r.message);
      t.showResult(r);
      utfall.textContent = `${r.correct ? "✓ " : "↻ "}${r.correct ? r.reveal.feedback.correct : r.reveal.feedback.wrong}${r.message ? ` (${r.message})` : ""}`;
    };
    knappar.querySelector(".brl-kontroll").addEventListener("click", skicka);
    t.onSubmit?.(skicka);
  }
}

export async function pageLarareBrakresan(ctx) {
  if (!isTeacher()) return renderGate(ctx);
  const p = getParams();
  const id = isChallengeId(p.u) ? p.u : null;
  await laddaLarareCss();
  const banner = h("div", { class: "teacher-dark uv-form" }, el(BANNER));
  if (!id) {
    const info = h("p", { class: "lu-brod" }, h("b", {}, "Granska"), " visar tio uppgifter med facit och hjälp. Tryck på en utmaning. ", h("b", {}, "Spela"), " kör omgången som en elev ser den.");
    const laddar = h("p", { class: "lu-svag", role: "status" }, "Laddar utmaningarna…");
    ctx.app.replaceChildren(banner, info, laddar);
    return laddar.replaceWith(...await lista());
  }
  return visaUtmaning(ctx, banner, id, { vy: p.vy === "spela" ? "spela" : "granska", seed: rensaSeed(p.seed) || `larare-${id}` });
}

/** En utmaning: Granska och Spela är flikar, och varianten gäller båda. Svarar { destroy }. */
function visaUtmaning(ctx, banner, id, { vy, seed }) {
  const meta = challengeMeta(id);
  let omgang = null; // omgången i Spela, som ska städas när den byts ut
  const falt = h("input", { type: "text", maxlength: "40", spellcheck: "false", value: seed });
  const visa = (s) => {
    seed = falt.value = s;
    f.panel.replaceChildren(yta());
    history.replaceState(history.state, "", lank(id, { vy: vy === "spela" ? "spela" : null, seed }));
  };
  function yta() {
    omgang?.destroy();
    omgang = null;
    const rot = h("div", { class: "brl-ljus" }, h("p", { class: "lu-svag", role: "status" }, "Bygger uppgifterna…"));
    (vy === "granska" ? granska(rot, id, seed) : spela(ctx, rot, id, seed).then((o) => (rot.isConnected ? (omgang = o) : o.destroy())))
      .catch((err) => rot.replaceChildren(felText(`Kunde inte visa utmaningen: ${err.message}`)));
    return h("div", { class: "lu-orord" }, rot);
  }
  const f = flikar({
    namn: "Läge", vald: vy, val: [{ id: "granska", text: "Granska med facit" }, { id: "spela", text: "Spela som elev" }],
    rita: (ny) => ((vy = ny), yta()),
    onByt: () => history.replaceState(history.state, "", lank(id, { vy: vy === "spela" ? "spela" : null, seed })),
  });
  ctx.app.replaceChildren(banner,
    h("p", {}, tillbaka("Alla utmaningar", HASH)),
    avsnitt(`${id} ${meta.name}`), h("p", { class: "lu-svag" }, `${meta.goal} Samma variant ger alltid samma tio uppgifter.`),
    h("div", { class: "teacher-dark uv-form" }, h("form", { class: "ma-radform mat-variant", on: { submit: (e) => {
      e.preventDefault();
      visa(rensaSeed(falt.value) || nySeed());
    } } }, h("label", {}, "Variant ", falt), h("button", { type: "submit", class: "btn ghost" }, "Visa"),
    h("button", { type: "button", class: "btn ghost", on: { click: () => visa(nySeed()) } }, "Ny variant"))),
    f.el);
  return { destroy: () => omgang?.destroy() };
}

/** Spela omgången som en elev: samma vy, med demo.js i stället för servern. */
async function spela(ctx, yta, id, seed) {
  const [{ demoBackend }, { createUtmaningsvy }] = await Promise.all([import("../omgang-backend.js"), import("../omgang.js")]);
  return createUtmaningsvy(yta, {
    challengeId: id, backend: demoBackend(id, { seed }),
    onBack: () => ctx.go(HASH),
    onOpen: (nytt) => ctx.go(lank(nytt, { vy: "spela" })),
    onReward: () => {},
  });
}
