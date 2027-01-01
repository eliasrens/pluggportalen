// ============================================================================
// Mattematchen – en tävlings egen sida för läraren (#459, #996)
// ----------------------------------------------------------------------------
// #/larare/mattematchen?id=<cid>:
//   • huvud: namn, läge, period, deltagande klasser
//   • kontroller per läge (mm-teacher-core.phaseActions): Starta nu, Stoppa,
//     Fortsätt, Avsluta (sparar resultatet), Ändra (namn/klasser/tider)
//   • Följ tävlingen (pågående/kommande) ELLER sparat resultat (avslutad)
//   • Totalt per klass och Elevresultat (sorterbar tabell → elevdetalj per tabell 0–10)
//   • Nollställ – bara efter att läraren SKRIVIT tävlingsnamnet
// En tävling som tagit slut av sig själv arkiveras (result sparas) första
// gången den öppnas här (archiveIfEnded).
// ============================================================================

import { el, esc, lamnad } from "../teacher-shared.js";
import { getClasses } from "../data-classes.js";
import { avsnitt, bekrafta, h, knapp, knapprad, sidhuvud, tomtLage } from "../larare-ui/index.js";
import { besked, enkelYta, felText, tillbaka } from "../larare-undervisning/vy.js";
import { plats } from "../larare-undervisning/rad.js";
import { competitionPhase, toMs } from "./mm-core.js";
import { PHASE_LABEL, formatPeriod, phaseActions, resetConfirmOk } from "./mm-teacher-core.js";
import { classList, HASH } from "./teacher-mattematchen.js";
import { renderFollow, renderHistoryResult, renderStudentResults } from "./teacher-mm-results.js";

// Starta nu och Fortsätt är sidans huvudknapp, de andra ligger på raden under.
const KNAPPAR = {
  start: { text: "Starta nu", typ: "huvud" },
  resume: { text: "Fortsätt", typ: "huvud" },
  stop: { text: "Stoppa", ikon: "lock" },
  finish: { text: "Avsluta", ikon: "x" },
  edit: { text: "Ändra", ikon: "pencil" },
};

const KLART = {
  start: "Tävlingen är igång. Eleverna i de valda klasserna ser den nu.",
  stop: "Tävlingen är stoppad. Eleverna ser den inte och svar godtas inte.",
  resume: "Tävlingen fortsätter.",
  finish: "Tävlingen är avslutad och resultatet sparat.",
};

/** Nollställ: knappen låses upp först när namnet skrivits exakt. */
function resetBox(comp, api, onDone) {
  const box = el(`<div class="teacher-dark uv-form uv-smal mmt-farlig">
    <p>Raderar <b>alla</b> svar, all statistik, topplistan och klasskampen för den här tävlingen, även ett
      sparat resultat. Tävlingen, namnet och perioden finns kvar. <b>Det går inte att ångra.</b></p>
    <label class="field">Skriv tävlingens namn <b>${esc(comp.name)}</b> för att bekräfta
      <input type="text" class="mmt-reset-in" autocomplete="off" aria-label="Tävlingens namn" />
    </label>
    <div class="row-inline">
      <button type="button" class="btn danger" data-reset="1" disabled>Nollställ tävlingen</button>
      <span class="mmt-reset-msg hint" role="status"></span>
    </div>
  </div>`);
  const input = box.querySelector(".mmt-reset-in");
  const btn = box.querySelector("[data-reset]");
  const msg = box.querySelector(".mmt-reset-msg");
  input.addEventListener("input", () => (btn.disabled = !resetConfirmOk(input.value, comp.name)));
  btn.addEventListener("click", async () => {
    if (!resetConfirmOk(input.value, comp.name)) return;
    btn.disabled = true;
    input.disabled = true;
    msg.textContent = "Nollställer…";
    try {
      const n = await api.resetCompetition(comp.id, (sub, count) => (msg.textContent = `Raderar ${sub}: ${count}…`));
      msg.textContent = `Nollställd (${n.answers + (n.liveAnswers || 0)} svar raderade).`;
      setTimeout(onDone, 900);
    } catch (err) {
      msg.innerHTML = `<span class="err-inline">Kunde inte nollställa: ${esc(err.message)}</span>`;
      input.disabled = false;
      btn.disabled = !resetConfirmOk(input.value, comp.name);
    }
  });
  return box;
}

/** Rita sidan för tävlingen `cid` i `rot` (sidans yta). */
export async function renderCompetitionDetail(ctx, rot, api, cid) {
  const startHash = window.location.hash;

  async function draw(flash = "") {
    const [comp, classes] = await Promise.all([api.getCompetition(cid), getClasses().catch(() => [])]);
    if (lamnad(ctx) || window.location.hash !== startHash) return;
    const bakat = tillbaka("Mattematchen", HASH);
    if (!comp) {
      rot.replaceChildren(enkelYta(bakat, sidhuvud({ rubrik: "Mattematchen" }), tomtLage({ ikon: "trophy", rubrik: "Tävlingen finns inte", text: "Den kan ha tagits bort." })));
      return;
    }
    const classNames = new Map(classes.map((k) => [k.id, k.name || k.id]));
    const phase = competitionPhase(comp, Date.now());
    let archiveErr = "";
    if (phase === "avslutad" && !comp.result) {
      try {
        comp.result = await api.archiveIfEnded(comp);
      } catch (err) {
        archiveErr = err.message;
      }
      if (lamnad(ctx) || window.location.hash !== startHash) return;
    }

    const kvitto = besked(), fraga = plats(), andra = h("div", {});
    const utfor = async (act) => {
      if (act === "start") await api.startNow(comp.id);
      else if (act === "stop") await api.stopCompetition(comp.id);
      else if (act === "resume") await api.resumeCompetition(comp.id);
      else if (act === "finish") await api.finishCompetition(comp);
      await draw(KLART[act]);
    };
    let upptagen = false;
    const tryck = async (act) => {
      if (upptagen) return;
      if (act === "edit") return oppnaFormular();
      if (act === "finish") {
        return bekrafta(fraga, { text: `Avsluta "${comp.name}" nu? Eleverna kan inte svara mer och resultatet sparas.`, knapp: "Avsluta tävlingen", tabort: false, onJa: () => utfor("finish") });
      }
      if (act === "start" && toMs(comp.endAt) <= Date.now()) return;
      upptagen = true;
      fraga.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Sparar…"));
      try {
        await utfor(act);
      } catch (err) {
        upptagen = false;
        fraga.replaceChildren(felText(`Kunde inte spara: ${err.message}`));
      }
    };
    const knappar = phaseActions(phase).filter((a) => KNAPPAR[a]).map((a) => ({ a, el: knapp({ ...KNAPPAR[a], onClick: () => tryck(a) }) }));
    const huvud = knappar.filter((k) => KNAPPAR[k.a].typ).map((k) => k.el), ovriga = knappar.filter((k) => !KNAPPAR[k.a].typ).map((k) => k.el);

    const del = (rubrik, info, host) => h("section", { class: "uv-del", "aria-label": rubrik }, avsnitt(rubrik, info), host);
    const form = (cls) => h("div", { class: `teacher-dark uv-form ${cls}` });
    const resHost = form("mmt-res-host"), totHost = form("mmt-totalt-host"), elevHost = form("mmt-elev-host");
    totHost.append(el(`<div class="spinner">Räknar…</div>`));
    const sida = h("div", {},
      sidhuvud({ rubrik: comp.name || "Mattematchen", knappar: huvud }),
      h("p", { class: "mmt-meta" }, h("b", {}, PHASE_LABEL[phase] || phase), h("span", { class: "lu-svag" }, ` · ${formatPeriod(comp)} · ${classList(comp.participatingClassIds, classNames)}`)),
      ovriga.length > 0 && knapprad(...ovriga), fraga, kvitto.el,
      del(phase === "avslutad" ? "Resultat" : "Följ tävlingen", null, resHost),
      del("Totalt per klass", "rätt, fel och felprocent", totHost),
      del("Elevresultat", null, elevHost),
      del("Nollställ tävlingen", null, resetBox(comp, api, () => draw("Tävlingen är nollställd."))));

    // Formuläret Ändra tar sidans plats. Sidan ligger kvar under och läses inte om vid Avbryt.
    const oppnaFormular = async () => {
      const { renderCompetitionForm } = await import("./teacher-mm-form.js");
      const falt = h("div", {});
      andra.replaceChildren(sidhuvud({ rubrik: "Ändra Mattematch" }), falt);
      sida.hidden = true;
      renderCompetitionForm(falt, {
        classes, competition: comp, api,
        onSaved: () => draw("Ändringarna är sparade."),
        onCancel: () => {
          andra.replaceChildren();
          sida.hidden = false;
          knappar.find((k) => k.a === "edit")?.el.focus();
        },
      });
    };

    rot.replaceChildren(enkelYta(bakat, andra, sida));
    if (flash) {
      kvitto.visa(flash);
      sida.querySelector(".lu-sidrubrik").focus(); // knappen som trycktes finns inte längre
    }

    if (phase !== "avslutad") renderFollow(resHost, comp, classNames);
    else if (comp.result) renderHistoryResult(resHost, comp.result, classNames);
    else resHost.replaceChildren(el(`<div class="msg error">Kunde inte spara resultatet: ${esc(archiveErr || "okänt fel")}</div>`));
    // Totalt per klass + Hela skolan (#863): rollen avgör vilka klasser som läses.
    Promise.all([import("./teacher-mm-totalt.js"), import("../teacher-role.js").then((m) => m.myRole())])
      .then(([mod, role]) => { if (totHost.isConnected) mod.renderClassTotals(totHost, comp, { api, classes, role }); })
      .catch((err) => totHost.replaceChildren(el(`<div class="msg error">Kunde inte räkna klasserna: ${esc(err.message)}</div>`)));
    renderStudentResults(ctx, elevHost, comp, classes, api);
  }

  try {
    await draw();
  } catch (err) {
    if (window.location.hash !== startHash) return;
    rot.replaceChildren(enkelYta(tillbaka("Mattematchen", HASH), sidhuvud({ rubrik: "Mattematchen" }), felText(`Kunde inte ladda tävlingen: ${err.message}`)));
  }
}
