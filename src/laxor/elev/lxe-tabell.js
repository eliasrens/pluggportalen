// ============================================================================
// Läxor E2 (#942, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.3): elevens
// gångertabell-övning. Laddas lat via OVNINGAR.tabell i lxe-bilagor.js.
// INGET nytt spel: den befintliga snabbsvarskomponenten (src/mult/fast-answer.js)
// med generatorns opts.tabeller (frågekällan i lxe-tabell-logik.js).
//
//   tabellVy(bilaga, { laxa, meId }) → { el, destroy() }
//
// Flödet: "Börja öva" → frågor tills eleven klarar lärarens mål ("Klara 20
// rätt i rad") → "Vill du köra en gång till?". Räknaren visar rätt i rad och
// bästa hittills. Ett fel nollställer rätt i rad, och talet kommer tillbaka
// strax efter. Snabbsvaret håller fokus i svarsfältet – därför startar
// övningen först på knapptryck (sidans PDF och Klar!-knapp ska gå att nå), och
// Esc eller "Sluta öva" släpper den.
//
// SPARNING (§3): bocken laxor/{id}/elev/{uid}.tabell[bilagaId] =
// { basta, ratt, forsok, senast } (betydelsen: lxe-tabell-logik.js). En
// skrivning högst var SPARA_MS under övningen (ratt/forsok som increment –
// aldrig en läsning först), direkt när målet nås, när eleven slutar och när
// fliken döljs. Fel vid skrivningen (t.ex. läxan arkiverad) stoppar aldrig
// övningen – ökningarna sparas med nästa skrivning.
//
// KROKEN FÖR PLUGGMYNT (E3 #944, §4.4): tabellMynt nedan, fylls av
// lxe-mynt.js (kopplaTabell, via OVNINGAR i lxe-bilagor.js):
//   tabellMynt.ratt    = ({ laxa, bilaga, meId, iRad, myntRad }) => …   varje rätt svar
//   tabellMynt.malNatt = ({ laxa, bilaga, meId, forstaGangen, myntRad }) => …  målet nått
// myntRad är en tom rad under räknaren (dold tills E3 skriver i den) – vid
// malNatt raden i "Du klarade …"-beskedet.
// forstaGangen = bästa hittills var under målet innan (bonusen "tabellmal:<id>"
// avgörs av bocken, inte av den). Mynt rörs inte här.
// ============================================================================

import { escHtml } from "../../ui.js";
import { increment, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { checkMultAnswer } from "../../mult/generator.js";
import { mountFastAnswer } from "../../mult/fast-answer.js";
import { laxorForMe } from "./laxor-watch.js";
import { skrivBock } from "./lxe-bock.js";
import { tabellNamn } from "../typer/tabell.js";
import { attSpara, angraSpara, nyOmgang, nyRaknare, registrera, tabellKalla } from "./lxe-tabell-logik.js";

/** E3 fyller i (se ovan). */
export const tabellMynt = { ratt: null, malNatt: null };

const SPARA_MS = 5000;

// Det som sparats i den här sessionen ({uid}/{laxaId}/{bilagaId} → bästa): bocken i
// bevakningen läses bara en gång, så en ny visning av läxan börjar härifrån. uid:t
// i nyckeln – en utloggning laddar inte om sidan (delad dator i klassrummet).
const sparatHar = new Map();

/** fast-answer.css en gång (samma mönster som Mattematchen). */
function laddaCss() {
  if (document.querySelector('link[data-lxe-css="fa"]')) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("../../mult/fast-answer.css", import.meta.url).href;
  link.dataset.lxeCss = "fa";
  const klar = new Promise((resolve) => {
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
    setTimeout(resolve, 1500);
  });
  document.head.appendChild(link);
  return klar;
}

function kalla(fn, info) {
  try {
    fn?.(info);
  } catch (err) {
    console.warn("Läxor: myntkroken", err);
  }
}

/** Ökningarna i bocken (merge, klar rörs inte – se lxe-bock.js). */
function skriv(laxa, meId, bid, ut) {
  return skrivBock(laxa, meId, {
    tabell: { [bid]: { basta: ut.basta, ratt: increment(ut.ratt), forsok: increment(ut.forsok), senast: serverTimestamp() } },
  });
}

export async function tabellVy(b, { laxa, meId }) {
  const nyckel = `${meId}/${laxa.id}/${b.id}`;
  const { bock } = await laxorForMe(meId);
  const franBock = bock(laxa.id)?.tabell?.[b.id] || null;
  const r = nyRaknare(b.mal, { basta: Math.max(Number(franBock?.basta) || 0, sparatHar.get(nyckel) || 0) });
  const mal = r.mal;
  const kallan = tabellKalla(b);

  const rot = document.createElement("section");
  rot.className = "lxe-bilaga lxe-bilaga-tabell lxe-tabell";
  rot.innerHTML = `
    <h3 class="lxe-bilaga-rubrik"><span aria-hidden="true">✖️</span> Gångertabell
      <small>${escHtml(tabellNamn(b.tabeller))}${b.division ? " · även division" : ""}</small></h3>
    <div class="lxe-tabell-start" data-steg="start">
      <p class="lxe-tabell-mal">Målet: <b>klara ${mal} rätt i rad</b>.</p>
      <p class="lxe-tabell-basta-text" data-basta-text></p>
      <button type="button" class="lxe-knapp lxe-knapp-stor" data-act="borja">Börja öva</button>
    </div>
    <div class="lxe-tabell-ovning" data-steg="ovning" hidden>
      <div class="lxe-tabell-raknare">
        <div class="lxe-tabell-irad" aria-live="polite"><b data-irad>0</b><span>rätt i rad</span></div>
        <div class="lxe-tabell-mot" aria-hidden="true"><div class="lxe-tabell-stapel"><i data-stapel></i></div><small>mål ${mal}</small></div>
        <div class="lxe-tabell-bast"><b data-basta>0</b><span>bästa hittills</span></div>
      </div>
      <p class="lxe-tabell-mynt" data-mynt hidden></p>
      <div class="lxe-tabell-fa" data-fa></div>
      <button type="button" class="lxe-knapp lxe-knapp-liten lxe-knapp-ljus lxe-tabell-sluta" data-act="sluta">Sluta öva</button>
    </div>
    <div class="lxe-tabell-klart" data-steg="klart" hidden>
      <div class="lxe-tabell-klart-emoji" aria-hidden="true">🎉</div>
      <p class="lxe-tabell-klart-rubrik">Du klarade ${mal} rätt i rad!</p>
      <p class="lxe-tabell-mynt" data-mynt-klart hidden></p>
      <p>Vill du köra en gång till?</p>
      <div class="lxe-tabell-knappar">
        <button type="button" class="lxe-knapp lxe-knapp-stor" data-act="igen">Ja, kör igen</button>
        <button type="button" class="lxe-knapp lxe-knapp-stor lxe-knapp-ljus" data-act="sluta">Nej, det räcker</button>
      </div>
    </div>`;
  const $ = (s) => rot.querySelector(s);
  const myntRad = $("[data-mynt]");
  const faRot = $("[data-fa]");

  let fa = null;
  let timer = 0;
  let klartTimer = 0;
  let borta = false;
  let skriver = Promise.resolve();

  function visaSteg(steg) {
    for (const x of rot.querySelectorAll("[data-steg]")) x.hidden = x.dataset.steg !== steg;
  }
  function ritaRaknare() {
    $("[data-irad]").textContent = r.iRad;
    $("[data-basta]").textContent = r.basta;
    $("[data-stapel]").style.width = `${Math.min(100, (r.iRad / mal) * 100)}%`;
    $("[data-basta-text]").textContent = r.basta > 0 ? `Bästa hittills: ${r.basta} rätt i rad.` : "";
  }

  function sparaNu() {
    clearTimeout(timer);
    timer = 0;
    const ut = attSpara(r);
    if (!ut) return skriver;
    sparatHar.set(nyckel, Math.max(sparatHar.get(nyckel) || 0, ut.basta));
    skriver = skriver.then(() => skriv(laxa, meId, b.id, ut)).catch((err) => {
      console.warn("Läxor: tabellresultatet kunde inte sparas", err);
      angraSpara(r, ut);
    });
    return skriver;
  }
  const sparaSnart = () => {
    if (!timer) timer = setTimeout(sparaNu, SPARA_MS);
  };

  function stang() {
    clearTimeout(klartTimer);
    fa?.destroy();
    fa = null;
    rot.removeEventListener("keydown", vidEsc);
  }
  function sluta() {
    stang();
    sparaNu();
    ritaRaknare();
    visaSteg("start");
    $('[data-act="borja"]').focus();
  }
  function vidEsc(e) {
    if (e.key === "Escape" && fa) {
      e.preventDefault();
      sluta();
    }
  }

  function vidSvar(attempt) {
    if (borta) return;
    const ratt = attempt.result.correct;
    const fore = r.basta;
    const { malNatt } = registrera(r, ratt);
    if (!ratt) kallan.missad(attempt.question);
    ritaRaknare();
    if (ratt) kalla(tabellMynt.ratt, { laxa, bilaga: b, meId, iRad: r.iRad, myntRad });
    if (malNatt) {
      kalla(tabellMynt.malNatt, { laxa, bilaga: b, meId, forstaGangen: fore < mal, myntRad: $("[data-mynt-klart]") });
      sparaNu();
      // Låt "✅ RÄTT!" synas ett ögonblick innan frågan byts mot beskedet.
      fa?.setEnabled(false, "");
      klartTimer = setTimeout(() => {
        stang();
        visaSteg("klart");
        $('[data-act="igen"]').focus();
      }, 600);
      return;
    }
    sparaSnart();
  }

  async function borja() {
    nyOmgang(r);
    ritaRaknare();
    visaSteg("ovning");
    await laddaCss();
    if (borta) return;
    stang();
    fa = mountFastAnswer(faRot, { source: kallan, check: checkMultAnswer, onAnswer: vidSvar });
    rot.addEventListener("keydown", vidEsc);
  }

  rot.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "borja" || act === "igen") borja();
    else if (act === "sluta") sluta();
  });
  const vidDold = () => {
    if (document.visibilityState === "hidden") sparaNu();
  };
  document.addEventListener("visibilitychange", vidDold);
  ritaRaknare();

  return {
    el: rot,
    destroy() {
      borta = true;
      document.removeEventListener("visibilitychange", vidDold);
      stang();
      sparaNu();
    },
  };
}
