// ============================================================================
// Läxor E (#943, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.2): elevens glosövning.
// Laddas lat via OVNINGAR.glosor i lxe-bilagor.js.
//
//   glosVy(bilaga, { laxa, meId }) → { el, destroy() }
//
// Skalet: ordlistan (🔊 vid varje ord), riktningen och tre steg som eleven
// väljer fritt – 1. Lär dig (lxe-glosor-lar.js), 2. Para ihop
// (lxe-glosor-para.js, Plugga-brädet ur games-match.js), 3. Skriv
// (lxe-glosor-skriv.js). Riktningen ("Svenska → Engelska" ⇄) gäller alla
// stegen; ett byte startar om steget. Ren logik: lxe-glosor-logik.js.
//
// UPPLÄSNING: speechSynthesis med språket ur kolumnrubriken (sprakKod). Finns
// ingen röst för språket döljs 🔊 – rösterna kan komma efter en stund
// (voiceschanged visar dem då).
//
// SPARNING (§3): bocken laxor/{id}/elev/{uid}.glosor[bilagaId] =
// { basta, forsok, senast } – basta = bästa "Skriv"-omgången i procent (0–100),
// forsok = antal FÄRDIGA Skriv-omgångar (increment). En skrivning per färdig
// omgång via lxe-bock.js (klar rörs aldrig; meId = eleven när vyn ritades).
// Lär dig och Para ihop sparas inte. Misslyckas skrivningen fortsätter
// övningen; ett nytt försök görs efter OMFORSOK_MS (en gång), annars räknas
// omgången med i nästa skrivning. basta skrivs som vyns största värde – en
// äldre flik kan i värsta fall skriva ett lägre basta (som E2:s tabell, ofarligt;
// E3:s bonusar ska ändå kontrolleras mot resultatet).
//
// KROKEN FÖR PLUGGMYNT (E3 #944, §4.4): glosorMynt nedan, fylls av
// lxe-mynt.js (kopplaGlosor, via OVNINGAR i lxe-bilagor.js):
//   glosorMynt.ratt       = ({ laxa, bilaga, meId, myntRad }) => …   varje rätt svar i Skriv
//   glosorMynt.omgangKlar = ({ laxa, bilaga, meId, procent, forsta80, forsta100, myntRad }) => …
// forsta80/forsta100 = bästa hittills var under 80/100 innan (bonusarna
// "glosor80:<id>"/"glosor100:<id>" avgörs av bocken, inte av dem).
// myntRad är en tom, dold rad i Skriv (E3 skriver i den och visar den).
// Lär dig och Para ihop ger inga mynt. Mynt rörs inte här.
// ============================================================================

import { escHtml } from "../../ui.js";
import { increment, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { laxorForMe } from "./laxor-watch.js";
import { skrivBock } from "./lxe-bock.js";
import { glosKort, nyttResultat } from "./lxe-glosor-logik.js";
import { langFran, langTill, lasUpp, rostFor, tal, talKnapp } from "./lxe-glosor-delat.js";
import { larDig } from "./lxe-glosor-lar.js";
import { paraIhop } from "./lxe-glosor-para.js";
import { skrivSteg } from "./lxe-glosor-skriv.js";

/** E3 fyller i (se ovan). */
export const glosorMynt = { ratt: null, omgangKlar: null };

// Bästa i den här sessionen ({uid}/{laxaId}/{bilagaId} → procent): bocken i
// bevakningen läses bara en gång. uid:t i nyckeln – delad dator i klassrummet.
const sparatHar = new Map();
const OMFORSOK_MS = 5000;

const STEG = [
  { id: "lar", nr: 1, namn: "Lär dig", ikon: "🃏", starta: larDig },
  { id: "para", nr: 2, namn: "Para ihop", ikon: "🧩", starta: paraIhop },
  { id: "skriv", nr: 3, namn: "Skriv", ikon: "✏️", starta: skrivSteg },
];

function kalla(fn, info) {
  try {
    fn?.(info);
  } catch (err) {
    console.warn("Läxor: myntkroken", err);
  }
}

export async function glosVy(b, { laxa, meId }) {
  const nyckel = `${meId}/${laxa.id}/${b.id}`;
  const { bock } = await laxorForMe(meId);
  let basta = Math.max(Number(bock(laxa.id)?.glosor?.[b.id]?.basta) || 0, sparatHar.get(nyckel) || 0);
  let omvand = false;
  let g = glosKort(b, false);
  let steg = null;     // null = ordlistan
  let stad = null;     // det aktiva stegets städning
  let borta = false;
  let skriver = Promise.resolve();
  let osparade = 0;    // färdiga Skriv-omgångar som inte sparats än
  let omforsok = 0;    // timern för ett nytt försök (bara ett per vy)

  const rot = document.createElement("section");
  rot.className = "lxe-bilaga lxe-bilaga-glosor lxe-glos";
  rot.innerHTML = `
    <h3 class="lxe-bilaga-rubrik"><span aria-hidden="true">🔤</span> Glosor <small data-antal></small></h3>
    <div class="lxe-glos-topp">
      <button type="button" class="lxe-glos-riktning" data-act="vand" title="Byt riktning">
        <span data-riktning></span><span class="lxe-glos-byt" aria-hidden="true">⇄</span>
      </button>
    </div>
    <div class="lxe-glos-steg" role="group" aria-label="Välj övning">
      ${STEG.map((s) => `<button type="button" class="lxe-glos-stegknapp" data-steg="${s.id}" aria-pressed="false">
        <span class="lxe-glos-nr" aria-hidden="true">${s.nr}</span>
        <span class="lxe-glos-stegnamn"><span aria-hidden="true">${s.ikon}</span> ${s.namn}</span>
        ${s.id === "skriv" ? `<small data-basta-steg></small>` : ""}
      </button>`).join("")}
    </div>
    <div class="lxe-glos-yta" data-yta></div>`;
  const $ = (s) => rot.querySelector(s);
  const yta = $("[data-yta]");
  // Färre än två ord (bör inte hända – validateLaxa kräver 2) → bara listan.
  if (g.kort.length < 2) $(".lxe-glos-steg").hidden = true;

  function ritaHuvud() {
    $("[data-antal]").textContent = `${g.kort.length} ord`;
    $("[data-riktning]").textContent = `${g.fran} → ${g.till}`;
    $("[data-basta-steg]").textContent = basta > 0 ? `Bästa: ${basta} %` : "";
    for (const k of rot.querySelectorAll(".lxe-glos-stegknapp")) k.setAttribute("aria-pressed", String(k.dataset.steg === steg));
  }

  /** Visa 🔊 bara där det finns en röst för språket. */
  function ritaTal() {
    for (const k of rot.querySelectorAll("[data-tal]")) k.hidden = !rostFor(k.dataset.lang);
  }

  function ordlistan() {
    yta.innerHTML = `
      ${g.kort.length >= 2 ? `<p class="lxe-glos-intro">Välj en övning. Börja gärna med <b>Lär dig</b>, sedan <b>Para ihop</b> och sist <b>Skriv</b>.</p>` : ""}
      <table class="lxe-glos-lista">
        <thead><tr><th scope="col">${escHtml(g.fran)}</th><th scope="col">${escHtml(g.till)}</th></tr></thead>
        <tbody>${g.kort.map((k) => `<tr>
          <td><span class="lxe-glos-ord">${escHtml(k.fram)}${talKnapp(k.fram, langFran(g))}</span></td>
          <td><span class="lxe-glos-ord">${escHtml(k.bak)}${talKnapp(k.bak, langTill(g))}</span></td>
        </tr>`).join("")}</tbody>
      </table>`;
  }

  function byt(nytt) {
    stad?.();
    stad = null;
    tal?.cancel();
    steg = g.kort.length >= 2 ? nytt : null;
    ritaHuvud();
    const s = STEG.find((x) => x.id === steg);
    if (s) {
      stad = s.starta({ yta, g, ritaTal, basta: () => basta, ratt: vidRatt, omgangKlar: vidOmgangKlar });
      // Stegraden överst: kortet och Kan/Inte än syns utan att skrolla på en Chromebook (#945).
      rot.querySelector(".lxe-glos-steg")?.scrollIntoView?.({ block: "start" });
    } else ordlistan();
    ritaTal();
  }

  // --- Skriv: mynt och sparning -------------------------------------------------

  function vidRatt(myntRad) {
    kalla(glosorMynt.ratt, { laxa, bilaga: b, meId, myntRad });
  }

  function vidOmgangKlar(pr, myntRad) {
    const res = nyttResultat(basta, pr);
    basta = res.basta;
    sparatHar.set(nyckel, Math.max(sparatHar.get(nyckel) || 0, basta));
    osparade++;
    spara();
    ritaHuvud();
    kalla(glosorMynt.omgangKlar, { laxa, bilaga: b, meId, procent: pr, forsta80: res.forsta80, forsta100: res.forsta100, myntRad });
    return res;
  }

  function spara() {
    if (!osparade) return skriver;
    const ut = { basta, forsok: osparade };
    osparade = 0;
    skriver = skriver
      .then(() => skrivBock(laxa, meId, {
        glosor: { [b.id]: { basta: ut.basta, forsok: increment(ut.forsok), senast: serverTimestamp() } },
      }))
      .catch((err) => {
        console.warn("Läxor: glosresultatet kunde inte sparas", err);
        osparade += ut.forsok;
        // Ett nytt försök om en stund (även efter destroy – meId är vyns elev).
        // Misslyckas det också följer omgångarna med nästa färdiga omgång.
        if (!omforsok) omforsok = setTimeout(() => spara(), OMFORSOK_MS);
      });
    return skriver;
  }

  // --- Händelser ------------------------------------------------------------------

  rot.addEventListener("click", (e) => {
    const talK = e.target.closest("[data-tal]");
    if (talK) return lasUpp(talK.dataset.tal, talK.dataset.lang);
    const stegK = e.target.closest(".lxe-glos-stegknapp");
    if (stegK) return byt(stegK.dataset.steg);
    const act = e.target.closest("[data-act]")?.dataset;
    if (act?.act === "vand") {
      omvand = !omvand;
      g = glosKort(b, omvand);
      byt(steg);
    } else if (act?.act === "lista") byt(null);
    else if (act?.act === "nasta-steg") byt(act.till);
  });
  // Esc i ett steg → ordlistan.
  rot.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && steg) {
      e.preventDefault();
      const fore = steg;
      byt(null);
      rot.querySelector(`.lxe-glos-stegknapp[data-steg="${fore}"]`)?.focus();
    }
  });
  const vidRoster = () => !borta && ritaTal();
  tal?.addEventListener?.("voiceschanged", vidRoster);

  byt(null);

  return {
    el: rot,
    destroy() {
      borta = true;
      stad?.();
      stad = null;
      tal?.cancel();
      tal?.removeEventListener?.("voiceschanged", vidRoster);
      spara();
    },
  };
}
