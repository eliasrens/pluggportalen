// ============================================================================
// Läxor E2 (#942, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.3): elevens
// gångertabell-övning. Laddas lat via OVNINGAR.tabell i lxe-bilagor.js. Två knappar (#969):
//   "Hoppa på isflak"  nöta: Havshoppet (src/hopp/, kopplingen i lxe-tabell-spel.js)
//   "Skriv svaren"     visa att det sitter: den befintliga snabbsvarskomponenten
//                      (src/mult/fast-answer.js) med generatorns opts.tabeller
//                      (frågekällan i lxe-tabell-logik.js)
//
//   tabellVy(bilaga, { laxa, meId }) → { el, destroy() }
//
// "Skriv svaren": frågor tills eleven klarar lärarens mål ("Klara 20
// rätt i rad") → "Vill du köra en gång till?". Räknaren visar rätt i rad och
// bästa hittills. Ett fel nollställer rätt i rad, och talet kommer tillbaka
// strax efter. Snabbsvaret håller fokus i svarsfältet – därför startar
// övningen först på knapptryck (sidans PDF och Klar!-knapp ska gå att nå), och
// Esc eller "Sluta öva" släpper den.
//
// "Hoppa på isflak" ökar ratt och forsok i bocken och ger mynt per rätt svar,
// men rör aldrig basta och anropar aldrig malNatt: målet och bonusen nås bara i
// "Skriv svaren". Bara en övning i taget är igång på sidan.
//
// SPARNING (§3): lxe-tabell-spara.js, gemensam för båda. Fel vid skrivningen
// (t.ex. läxan arkiverad) stoppar aldrig övningen.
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
import { checkMultAnswer } from "../../mult/generator.js";
import { mountFastAnswer } from "../../mult/fast-answer.js";
import { laxorForMe } from "./laxor-watch.js";
import { tabellNamn } from "../typer/tabell.js";
import { innanUtloggning } from "./lxe-lamna.js";
import { nyOmgang, registrera, tabellKalla } from "./lxe-tabell-logik.js";
import { tabellSparning } from "./lxe-tabell-spara.js";
import { oppnaHavshoppet } from "./lxe-tabell-spel.js";

/** E3 fyller i (se ovan). */
export const tabellMynt = { ratt: null, malNatt: null };

// Övningen som är igång på sidan (en läxa kan ha flera tabeller): spelet lyssnar på
// hela sidans tangenter, och snabbsvaret håller kvar fokus.
let igang = null;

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

export async function tabellVy(b, { laxa, meId }) {
  const { bock } = await laxorForMe(meId);
  const post = { laxa, meId, bilagaId: b.id };
  const sparning = tabellSparning({ ...post, hur: "skriv", mal: b.mal, sparat: bock(laxa.id)?.tabell?.[b.id] || null });
  const spelsparning = tabellSparning({ ...post, hur: "spel" });
  const { r } = sparning;
  const mal = r.mal;
  const kallan = tabellKalla(b);

  const rot = document.createElement("section");
  rot.className = "lxe-bilaga lxe-bilaga-tabell lxe-tabell";
  rot.innerHTML = `
    <h3 class="lxe-bilaga-rubrik"><span aria-hidden="true">✖️</span> Gångertabell
      <small>${escHtml(tabellNamn(b.tabeller))}${b.division ? " · även division" : ""}</small></h3>
    <div class="lxe-tabell-start" data-steg="start">
      <p class="lxe-tabell-mal">Målet: <b>klara ${mal} rätt i rad</b> när du skriver svaren.</p>
      <p class="lxe-tabell-basta-text" data-basta-text></p>
      <p class="lxe-tyst" data-spelfel role="status" hidden>Isflaken går inte att öppna just nu. Öva genom att skriva svaren i stället.</p>
      <div class="lxe-tabell-val">
        <button type="button" class="lxe-knapp lxe-knapp-stor" data-act="hoppa">Hoppa på isflak<small>Öva så länge du vill</small></button>
        <button type="button" class="lxe-knapp lxe-knapp-stor lxe-knapp-ljus" data-act="borja">Skriv svaren<small>Visa att du kan</small></button>
      </div>
    </div>
    <div class="lxe-tabell-spel" data-steg="spel" hidden>
      <div data-hav></div>
      <button type="button" class="lxe-knapp lxe-knapp-liten lxe-knapp-ljus lxe-tabell-sluta" data-act="avbryt">Avbryt</button>
      <p class="lxe-tabell-mynt" data-mynt-spel hidden></p>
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
  let hav = null;
  let omgang = 0; // räknas upp när övningen stängs: en laddning som blir klar efteråt gäller inte
  let klartTimer = 0;
  let borta = false;

  function visaSteg(steg) {
    for (const x of rot.querySelectorAll("[data-steg]")) x.hidden = x.dataset.steg !== steg;
  }
  function ritaRaknare() {
    $("[data-irad]").textContent = r.iRad;
    $("[data-basta]").textContent = r.basta;
    $("[data-stapel]").style.width = `${Math.min(100, (r.iRad / mal) * 100)}%`;
    $("[data-basta-text]").textContent = r.basta > 0 ? `Bästa hittills: ${r.basta} rätt i rad.` : "";
  }

  function stang() {
    omgang++;
    clearTimeout(klartTimer);
    fa?.destroy();
    fa = null;
    hav?.stang();
    hav = null;
    rot.removeEventListener("keydown", vidEsc);
    if (igang === tillStart) igang = null;
  }
  function tillStart() {
    stang();
    sparning.nu();
    spelsparning.nu();
    ritaRaknare();
    visaSteg("start");
  }
  /** Den här övningen startar: stäng det som är igång, här eller i en annan bilaga. */
  function taOver() {
    if (igang !== tillStart) igang?.();
    stang();
    igang = tillStart;
    $("[data-spelfel]").hidden = true;
  }
  function sluta() {
    tillStart();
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
      sparning.nu();
      // Låt "✅ RÄTT!" synas ett ögonblick innan frågan byts mot beskedet.
      fa?.setEnabled(false, "");
      klartTimer = setTimeout(() => {
        stang();
        visaSteg("klart");
        $('[data-act="igen"]').focus();
      }, 600);
      return;
    }
    sparning.snart();
  }

  async function borja() {
    taOver();
    nyOmgang(r);
    ritaRaknare();
    visaSteg("ovning");
    const min = omgang;
    await laddaCss();
    if (min !== omgang) return;
    fa = mountFastAnswer(faRot, { source: kallan, check: checkMultAnswer, onAnswer: vidSvar });
    rot.addEventListener("keydown", vidEsc);
  }

  // --- Hoppa på isflak -------------------------------------------------------------

  function vidHopp({ ratt }) {
    if (borta) return;
    registrera(spelsparning.r, ratt);
    if (ratt) kalla(tabellMynt.ratt, { laxa, bilaga: b, meId, iRad: spelsparning.r.iRad, myntRad: $("[data-mynt-spel]") });
    spelsparning.snart();
  }

  function hoppa() {
    taOver();
    visaSteg("spel");
    const avbryt = $('[data-act="avbryt"]');
    hav = oppnaHavshoppet({
      plats: $("[data-hav]"),
      yta: $('[data-steg="spel"]'),
      bilaga: b,
      meId,
      paLaddar: () => {
        nyOmgang(spelsparning.r); // ett försök per spelstart
        avbryt.hidden = false;
      },
      paStart: () => { avbryt.hidden = true; },
      paSvar: vidHopp,
      paSluta: () => spelsparning.nu(),
      paSkriv: borja,
      paFel: () => {
        tillStart();
        $("[data-spelfel]").hidden = false;
        $('[data-act="borja"]').focus();
      },
    });
  }

  rot.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "borja" || act === "igen") borja();
    else if (act === "sluta") sluta();
    else if (act === "hoppa") hoppa();
    else if (act === "avbryt") {
      tillStart();
      $('[data-act="hoppa"]').focus();
    }
  });
  const slutaVanta = innanUtloggning(tillStart);
  ritaRaknare();

  return {
    el: rot,
    destroy() {
      borta = true;
      slutaVanta();
      stang();
      sparning.stang();
      spelsparning.stang();
    },
  };
}
