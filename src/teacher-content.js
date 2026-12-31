// ============================================================================
// Pluggporten – lärarsidan: Plugga-områden (teacher-content.js, #303, #997)
// ----------------------------------------------------------------------------
//   #/larare/material/plugga?amne=<id>                 ämnesflikar och listan med
//                                                      arbetsområden (ärlig status, #441)
//   …&omrade=<id>                                      området i detaljytan: åtgärderna och
//                                                      innehållet (teacher-content-list.js)
//   …&vy=ny  ·  …&vy=redigera&omrade=<id>              guiden i fyra steg (#442,
//                                                      teacher-wizard.js + en modul per steg)
//
// INGEN funktion är borttagen mot förr – bara omgrupperad. AI-genererat innehåll
// autosparas ALDRIG: materialrutan är ett redigerbart utkast och Spara sker först
// efter Kontrollera/granskning. Osparat → vakten (larare-material/vakt.js) stannar kvar.
//
// #679: ett årskurskonto ser "Skapat av …" och kan Använda/Duplicera allt men bara
// ändra/radera sitt eget; nya ämnen skapar bara admin.
//
// Guiden visas i samma yta och byter bara adressen: listan, filtren och det som är öppet
// står kvar, och inget läses om. Tillbaka i webbläsaren går till listan.
//
// BOOT-SÄKERT: laddas med import() från Material; teacher-wizard.js + dess tunga
// imports laddas DYNAMISKT nedan (#271, jfr #290).
// ============================================================================

import * as data from "./data.js";
import { omradesdetalj, omradesrad } from "./teacher-content-list.js";
import { urval } from "./teacher-content-view.js";
import { wireNewSubjectForm } from "./teacher-subject-form.js";
import { filterSortAreas } from "./grades.js";
import { canEditArea, myRole } from "./teacher-role.js";
import { errText, isTeacher, renderGate } from "./teacher-shared.js";
import { bekrafta, detaljyta, flikar, h, knapp, rader, tomtLage } from "./larare-ui/index.js";
import { fokusNara, harFokus } from "./larare-ui/grund.js";
import { besked, enkelYta, felText, tillbaka } from "./larare-undervisning/vy.js";
import { huvud, oppnaSida } from "./larare-material/sida.js";
import { farLamna, harOsparat } from "./larare-material/vakt.js";
import { getParams } from "./ui.js";

const HASH = "#/larare/material/plugga";

export async function pageLarareInnehall(ctx) {
  if (!isTeacher()) return renderGate(ctx);
  const start = getParams();
  const rot = await oppnaSida(ctx, { cls: "om-sida", laddar: "Laddar ämnen…", stilar: ["omraden.css"] });
  if (!rot) return;
  const fel = (text) => rot.replaceChildren(enkelYta(huvud(ctx, { rubrik: "Plugga-områden" }), felText(text)));

  let subjects, role, createAreaWizard;
  try {
    [subjects, role] = await Promise.all([data.getSubjects(), myRole()]);
  } catch (err) {
    return fel(`Kunde inte ladda ämnen: ${err.message}`);
  }
  // Guiden (och dess tunga imports) laddas DYNAMISKT så att inget nytt hamnar i den
  // statiska bootgrafen (#271/#290). Fel visas INNE i vyn – aldrig vit sida.
  try {
    ({ createAreaWizard } = await import("./teacher-wizard.js"));
  } catch (err) {
    console.error("Guiden kunde inte laddas:", err);
    return fel("Kunde inte ladda innehållsverktygen just nu. Prova att ladda om sidan om en stund.");
  }
  if (!rot.isConnected) return;

  // Valt ämne: adressens, annars SO om det finns, annars första.
  let selected = (subjects.find((s) => s.id === start.amne) || subjects.find((s) => s.id === "so") || subjects[0])?.id || null;
  let currentAreas = null; // områdena i valt ämne, null tills de är hämtade
  let detaljen = null; // det öppna områdets { visaDel }
  let kvittoFor = null; // området som beskedet gäller: då står det i detaljerna
  const oppnaDelar = new Map(); // område → öppna delar, så att de står kvar när detaljerna ritas om
  const kvitto = besked();
  const subjectName = () => subjects.find((s) => s.id === selected)?.name || selected || "";
  // "Mitt material" (#679): eget createdBy; material utan createdBy är admins (§2.3).
  const isMine = (a) => (a.createdBy ? a.createdBy === role.uid : role.admin);
  const hitta = (id) => currentAreas?.find((a) => a.id === id);

  const adress = (o) => `${HASH}?${new URLSearchParams(Object.entries({ amne: selected, ...o }).filter(([, v]) => v))}`;
  const minnsAdress = () => history.replaceState(history.state, "", adress({ omrade: yta.vald }));

  // --- Åtgärderna, lika på raden och i detaljerna ------------------------------
  const gor = {
    // Använd = välj området för en klass (Vad eleverna ser → Områden).
    anvand: () => ctx.go("#/larare/klassen/ser?del=omraden"),
    redigera: (a) => { if (farLamna(rot)) visaGuiden(a); },
    oppna(a, del) {
      if (yta.oppna(a.id)) detaljen?.visaDel(del);
    },
    async duplicera(a, svar) {
      if (!farLamna(rot)) return;
      try {
        await data.duplicateArea(selected, a.id);
        await refreshAreaList({ quiet: true });
        visaBesked(`"${a.name}" är duplicerat. Kopian är din och ligger i listan.`);
      } catch (err) {
        svar.replaceChildren(felText(`Kunde inte duplicera: ${errText(err)}`));
      }
    },
    taBort(a, svar) {
      if (!farLamna(rot)) return;
      bekrafta(svar, { text: `Ta bort arbetsområdet "${a.name}"? Detta går inte att ångra.`, knapp: "Ta bort området", onJa: async () => {
        await data.deleteArea(selected, a.id);
        await refreshAreaList({ quiet: true });
        visaBesked(`"${a.name}" är borttaget.`);
      } });
    },
  };

  /** Beskedet står överst på sidan, eller i detaljerna när det gäller området som är öppet. */
  function visaBesked(text, id = null, varningar) {
    kvittoFor = id;
    kvitto.visa(text, varningar);
    if (id === null) kvittoplats.append(kvitto.el);
    kvitto.el.scrollIntoView({ block: "nearest" });
    fokusKvar();
  }
  /** Knappen man tryckte på kan vara borta: då får beskedet fokus, så att tangentbordet inte börjar om överst. */
  const fokusKvar = () => { if (!harFokus()) fokusNara([kvitto.el]); };

  // --- Listan --------------------------------------------------------------------
  const lista = h("div", { class: "uv-del" });
  const val = urval(() => ritaLista());
  const amnesplats = h("div", {}), nyttAmne = h("div", { class: "teacher-dark uv-form" }), kvittoplats = h("div", {}, kvitto.el);
  const nyttAmneKnapp = role.admin && knapp({ text: "Nytt ämne", ikon: "plus", typ: "tyst" }); // ämnen skapar bara admin (§2.2)
  const vy = h("div", {},
    huvud(ctx, { rubrik: "Plugga-områden", knappar: [nyttAmneKnapp, knapp({ text: "Skapa nytt område", ikon: "plus", typ: "huvud", onClick: () => {
      if (!selected) return visaBesked("Skapa ett ämne först.");
      if (farLamna(rot)) visaGuiden();
    } })].filter(Boolean) }), kvittoplats, nyttAmne, amnesplats);

  const yta = detaljyta({
    lista: vy, sidnamn: "Plugga-områden",
    farLamna: () => farLamna(yta.el.querySelector(".lu-detalj")),
    visa: (id) => {
      const a = hitta(id);
      detaljen = a && canEditArea(a, role) ? omradesdetalj(a, {
        subjectId: selected, subjectName: subjectName(), gor, kvitto: kvittoFor === id && kvitto.el,
        oppna: oppnaDelar.get(`${selected}/${id}`), onOppna: (delar) => oppnaDelar.set(`${selected}/${id}`, delar),
        onSaved: (text, varningar) => sparat(id, text, varningar),
      }) : null;
      if (detaljen && kvittoFor !== id) kvittoplats.append(kvitto.el);
      return detaljen?.detalj;
    },
    onByt: (id) => {
      if (!id) kvittoplats.append(kvitto.el);
      minnsAdress();
    },
  });

  /** Något i området är sparat: läs om tyst. Finns något annat osparat får detaljerna stå som de är. */
  async function sparat(id, text, varningar) {
    await new Promise((r) => setTimeout(r)); // formuläret som sparade hinner säga att det är klart
    await refreshAreaList({ quiet: true });
    const kvar = harOsparat(yta.el);
    visaBesked(text, !kvar && yta.vald === id ? id : null, varningar);
    if (!kvar) yta.uppdatera();
    fokusKvar();
  }

  function ritaAmnen() {
    if (!subjects.length) return amnesplats.replaceChildren(tomtLage({ ikon: "book", rubrik: "Inga ämnen än", text: role.admin ? "Skapa det första med Nytt ämne." : "Admin skapar ämnena." }));
    amnesplats.replaceChildren(flikar({
      namn: "Ämnen", vald: selected, val: subjects.map((s) => ({ id: s.id, text: s.name || s.id })),
      farByta: () => farLamna(rot),
      rita: () => [val.el, lista],
      onByt: (id) => {
        yta.stang();
        selected = id;
        kvitto.visa("");
        refreshAreaList();
        minnsAdress();
      },
    }).el);
  }

  function ritaLista() {
    if (!currentAreas) return;
    const { arskurs, mina, sort, dir } = val.las();
    const shown = filterSortAreas(mina ? currentAreas.filter(isMine) : currentAreas, { filter: arskurs, sort, dir });
    lista.replaceChildren(
      shown.length ? rader(...shown.map((a) => omradesrad(a, { role, gor })))
      : currentAreas.length ? h("p", { class: "lu-svag" }, "Inga arbetsområden matchar. Ändra Årskurs eller Visa ovanför.")
      : tomtLage({ ikon: "book", rubrik: "Inga arbetsområden i ämnet ännu", text: "Tryck på Skapa nytt område för att lägga in det första." }));
    if (!harOsparat(yta.el)) yta.uppdatera();
  }

  /** quiet: listan står kvar medan den läses om, så att sidan inte hoppar. */
  async function refreshAreaList({ quiet = false } = {}) {
    const amne = selected;
    if (!amne) return;
    if (!quiet) {
      currentAreas = null;
      lista.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Laddar…"));
    }
    try {
      const areas = await data.getAreas(amne);
      if (amne !== selected) return; // läraren hann byta ämne
      currentAreas = areas;
    } catch (err) {
      if (amne === selected) lista.replaceChildren(felText(`Kunde inte ladda arbetsområden: ${err.message}`));
      return;
    }
    ritaLista();
  }

  // --- Guiden: skapa eller redigera ett område --------------------------------------
  let aterOppna = null; // området vars detaljer var öppna när guiden visades
  const wizard = createAreaWizard({
    getSubjectId: () => selected,
    getSubjectName: subjectName,
    onSaved: async (value) => {
      await refreshAreaList({ quiet: true });
      visaBesked(`"${value.name}" är sparat i ${subjectName()}.`);
      aterOppna = kvittoFor = value.id; // området öppnas, med beskedet i detaljerna
    },
    onClose: () => visaListan(),
  });
  const guide = enkelYta(tillbaka("Plugga-områden", HASH), wizard.element);
  guide.querySelector(".uv-tillbaka").addEventListener("click", (e) => {
    e.preventDefault();
    wizard.requestClose();
  });
  function visaGuiden(a) {
    aterOppna = yta.vald;
    yta.stang();
    const till = adress(a ? { vy: "redigera", omrade: a.id } : { vy: "ny" });
    history[getParams().vy ? "replaceState" : "pushState"](history.state, "", till); // redan guidens adress: inget nytt steg
    rot.replaceChildren(guide);
    window.scrollTo(0, 0);
    if (a) wizard.openEdit(a);
    else wizard.openNew();
  }
  function visaListan() {
    rot.replaceChildren(yta.el);
    minnsAdress();
    window.scrollTo(0, 0);
    if (!aterOppna || !yta.oppna(aterOppna, { fokus: true })) vy.querySelector("h1").focus();
  }

  if (role.admin) wireNewSubjectForm({
    toggleBtn: nyttAmneKnapp,
    formEl: nyttAmne,
    subjects,
    onCreated: (id) => {
      yta.stang();
      selected = id;
      ritaAmnen();
      refreshAreaList();
      minnsAdress();
    },
  });

  ritaAmnen();
  rot.replaceChildren(yta.el);
  await refreshAreaList();
  if (!rot.isConnected) return;
  const oppna = hitta(start.omrade);
  if (start.vy === "ny" && selected) visaGuiden();
  else if (start.vy === "redigera" && oppna && canEditArea(oppna, role)) visaGuiden(oppna);
  else if (oppna) yta.oppna(oppna.id);
}
