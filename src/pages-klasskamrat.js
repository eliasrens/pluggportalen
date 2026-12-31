// ============================================================================
// Pluggporten – Klasskamratens rum (#/elev/klasskamrat?id=<studentId>)
// ----------------------------------------------------------------------------
// En LÄS-ENDAST vy av en annan elevs rum. Öppnas genom att klicka på en klasskamrats hus i klassbyn (#/elev/by).
// Besökaren går runt i kamratens 3D-rum (#1020, rum3d/besok-sida.js). Kommer hen från en grannby (?klass=…, bara när
// grannbyarna visas) är vyn densamma, och knappen leder tillbaka dit (#1021).
//
// Vi läser BARA den andra elevens data (getStudentData) och skriver aldrig.
// ============================================================================

import * as data from "./data.js";
import { avatarMarkup, DEFAULT_AVATAR, avatarName } from "./avatars.js";
import { app, el, go, loading, pageError, getParams, renderTopbar, reservRuta } from "./ui.js";
import { loadCollectionArt } from "./art-items.js";
import { possessiv } from "./text-format.js";
import { classmateIds } from "./klass-membership.js";
import { visar } from "./gamemode-visibility.js";

/** Minimal HTML-escape för elevnamn som kommer från Firestore. */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

/**
 * Sant när ett fel beror på att Firestore NEKADE läsningen (behörighet). Det är
 * INTE ett äkta fel – det betyder att kamraten har låst sitt hus (med husLast==true
 * läser bara eleven själv och läraren, se studentData i firestore.rules) → vi visar den
 * vänliga låst-vyn i stället för den generiska felrutan.
 */
function isPermissionDenied(err) {
  return (
    err?.code === "permission-denied" ||
    /Missing or insufficient permissions/i.test(err?.message || "")
  );
}

/**
 * Bygger och monterar den vänliga "🔒 Låst"-vyn (samma markup/klass som husLast-
 * tillståndet). Återanvänds både när vi VET att huset är låst (husLast i datan)
 * och när servern nekar läsningen (permission-denied → vi kan inte se datan men
 * vet att det beror på låset). rubrik/text hålls vänliga; ingen redirect.
 */
function showLocked(heading, body, back = { href: "#/elev/by", label: "Till klassbyn" }) {
  const locked = el(`<div>
    <a class="back-link" id="back">← ${back.label}</a>
    <div class="panel center klasskamrat-last">
      <div class="klasskamrat-last-ikon" aria-hidden="true">🔒</div>
      <h1>${heading}</h1>
      <p class="hint">${body}</p>
      <button class="btn ghost" id="to-klass">🏘️ ${back.label}</button>
    </div>
  </div>`);
  locked.querySelector("#back").addEventListener("click", () => go(back.href));
  locked.querySelector("#to-klass").addEventListener("click", () => go(back.href));
  app.replaceChildren(locked);
}

/**
 * Besöket i 3D (#1020): husvärldens scen med kamratens rum. `namn` är ren text här och
 * sätts med textContent. Besökarens figur tas ur det som redan är läst om hen själv, så att
 * besöket inte läser den en gång till. Bara efter en omladdning på den här adressen saknas det.
 * Alla läsningar görs här: besok-sida.js får det den ska visa.
 */
async function visaBesok3d({ otherId, sd, namn, back, kvar }) {
  const jag = data.minSenasteData() ?? await data.getStudentData().catch(() => null) ?? {};
  const [mod, pokaler] = await Promise.all([import("./rum3d/besok-sida.js"), import("./rum3d/rum-pokaler.js")]).catch((err) => {
    console.warn("Besökets kod gick inte att ladda", err);
    return [];
  });
  if (!kvar()) return;
  const view = el(`<div>
    <div class="varld-stage rum3d-hemma-hos" data-niva="rum">
      <div class="varld-lager room-stage varld-rum" id="rum-lager"></div>
      <div class="varld-ui">
        <div class="varld-ui-topp">
          <button class="varld-knapp" id="ut-btn">← <span>${back.label}</span></button>
          <div class="varld-titel rum3d-titel" id="rum-titel"></div>
        </div>
      </div>
      <div class="rum3d-vard">
        <div class="klasskamrat-figur">${avatarMarkup(sd.avatarId || DEFAULT_AVATAR, sd.avatarItems || [])}</div>
        <h1 id="vardens-namn"></h1>
      </div>
    </div>
  </div>`);
  view.querySelector("#vardens-namn").textContent = namn;
  view.querySelector("#ut-btn").addEventListener("click", () => go(back.href));
  document.body.classList.add("varld-lage"); // hela ytan, som eget rum. Routern tar bort den på nästa sida
  app.replaceChildren(view);
  const lager = view.querySelector("#rum-lager");
  if (!mod) return void lager.append(reservRuta("Rummet gick inte att öppna.", () => window.location.reload()));
  mod.oppnaBesok({
    lager, titel: view.querySelector("#rum-titel"),
    hem: { sd, namn, hamtaPokaler: () => pokaler.hamtaPokaler({ sd }, otherId) },
    avatar: { avatarId: jag.avatarId || DEFAULT_AVATAR, avatarItems: jag.avatarItems || [] },
  });
}

let senaste = 0; // vilket anrop av sidan som är det senaste

export async function pageElevKlasskamrat() {
  if (!data.isLoggedIn()) return go("#/elev");

  // Läsningarna kan dröja. Har eleven gått till en annan sida under tiden, eller gått ut och in
  // hos samma kamrat, ritar den här inget.
  const adress = window.location.hash, nr = ++senaste;
  const kvar = () => nr === senaste && window.location.hash === adress;

  const otherId = getParams().id;
  if (!otherId) return go("#/elev/by");

  // Cross-class-besök (#114): klick i en GRANNBY bär klassens id i ?klass=…, så
  // "tillbaka" landar i grannbyn (deras by), inte den egna klassbyn. Utan klass
  // (klick i egna byn) → tillbaka till egna byn som förr, även när grannbyarna
  // inte visas (MELLAN_KLASSER, gamemode-visibility.js).
  const fromKlass = visar("grannbyar") ? getParams().klass : null;
  const back = fromKlass
    ? { href: `#/elev/grannby?id=${encodeURIComponent(fromKlass)}`, label: "Till klassens by" }
    : { href: "#/elev/by", label: "Till klassbyn" };

  // Säkerhetsnät: den egna profilen redigeras i det riktiga rummet.
  const meId = data.currentStudentId();
  if (otherId === meId) return go("#/elev/rum");

  loading("Kikar in i hemmet…");
  renderTopbar().catch(() => {}); // sidomenyn, också efter en omladdning här. Besöket väntar inte på den

  // Besök i andra klasser visas inte: gamla länkar dit landar i egna byn.
  if (!visar("besok")) {
    const klasser = await data.getClasses().catch(() => []);
    if (!kvar()) return;
    if (!classmateIds(meId, klasser).includes(otherId)) return go("#/elev/by");
  }

  let sd;
  let student;
  try {
    // Endast LÄSNING av den andra elevens data. Hämta bara DEN eleven per
    // dokument (getStudent) – en elev får inte lista hela students-kollektionen,
    // bara läsa klasskamrater i samma klass (minaKlasser i firestore.rules).
    const [sdRes, studentRes] = await Promise.all([
      data.getStudentData(otherId),
      data.getStudent(otherId).catch(() => null),
      loadCollectionArt(), // säsongssamlingarnas konst (#692, lazy)
    ]);
    sd = sdRes;
    student = studentRes;
  } catch (err) {
    // Nekad läsning (permission-denied) = kamraten har låst sitt hus (husLast).
    // Det är INTE ett äkta fel: visa den vänliga låst-vyn i stället för den
    // generiska felrutan, och kasta INTE ut användaren. Detta är en säkerhets-
    // fallback – normalt fångas låset redan i byn (pages-varld.js) och man
    // navigerar aldrig hit till ett låst hus.
    if (isPermissionDenied(err)) {
      // Vi kan inte läsa studentData, men elevens namn ligger i students-
      // kollektionen (egen regel) – hämta det för en personlig text om möjligt.
      const s = await data.getStudent(otherId).catch(() => null);
      if (!kvar()) return;
      const who = esc(s?.namn || s?.username || "");
      showLocked(
        "Dörren verkar vara låst 🔒",
        who
          ? `${possessiv(who)} hus är låst, kika in en annan gång! 🙂`
          : "Huset är låst just nu, kika in en annan gång! 🙂",
        back
      );
      return;
    }
    return kvar() ? pageError("Kunde inte ladda rummet", err) : undefined;
  }
  if (!kvar()) return;

  const rentNamn = student?.namn || student?.username || sd.namn || avatarName(sd.avatarId || DEFAULT_AVATAR);
  const namn = esc(rentNamn);

  // Huslås: har kamraten låst sitt hus visar vi ett "🔒 Låst"-tillstånd i
  // stället för rummets innehåll (samma husLast-fält som toggeln i by-vyn skriver;
  // isHouseLocked är den delade hjälparen så sub-issue #34 kan återanvända exakt
  // samma lås). Husets exteriör i byn påverkas inte – bara den inre läs-vyn.
  if (data.isHouseLocked(sd)) {
    showLocked(
      `${possessiv(namn)} hus är låst`,
      `${namn} har låst sitt hus, så rummet är privat just nu. Kika in en annan gång! 🙂`,
      back
    );
    return;
  }

  return visaBesok3d({ otherId, sd, namn: String(rentNamn), back, kvar });
}
