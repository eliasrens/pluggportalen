// ============================================================================
// Pluggporten – games-havshoppet.js (#971, docs/UTVECKLINGSUPPDRAG_HAVSHOPPET.md §6.3)
// ----------------------------------------------------------------------------
// Havshoppet (src/hopp/) som spelläge i Plugga: startskärm → spel → resultat.
//   • Generator-område med multiplikation, tabeller: eleven väljer tabeller med
//     lärarens snabbval eller kryssrutor. Valet sparas i webbläsaren per elev.
//   • Annars områdets quizfrågor utan lästext (quizFragor i hopp-kallor.js).
//
// EN OMGÅNG = start → "Sluta". Då, och bara då, delar showResult ut mynt, XP,
// stjärnor, kategoristatistik och klass-EXP, en gång. Plask och omstarter i spelet
// ger inget. Utan ett enda rätt svar går eleven tillbaka utan resultat. Lämnar eleven
// sidan mitt i betalas inget, som i de andra spelen. "Spela igen" är en ny omgång.
//
// Laddas dynamiskt av gamemodes.js, och src/hopp/ först när eleven startar (#271).
// ============================================================================

import * as data from "./data.js";
import { app, el, go } from "./ui.js";
import { sound } from "./fx.js";
import { enc, esc, gameFrame, showResult } from "./game-shared.js";
import { tallyCategory } from "./exercise-types.js";
import { hasMultTabeller } from "./gamemode-visibility.js";
import { skapaHelskarmsram } from "./helskarmsram.js";
import { foljSpelyta } from "./spelyta.js";
import { TABELL_SNABBVAL, tabellNamn } from "./laxor/typer/tabell.js";
import { lager } from "./tre/val.js";

const MODE = "havshoppet";
const ALLA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const FORSTA_VALET = [2, 5, 10]; // innan eleven har valt själv
const TRE_STJARNOR = 30, TVA_STJARNOR = 20; // längsta sträckan i omgången

export const stjarnorFor = (langst) => (langst >= TRE_STJARNOR ? 3 : langst >= TVA_STJARNOR ? 2 : 1);

// --- Tabellvalet, per elev: flera elever delar dator ---------------------------

const valNyckel = (uid) => `pp:havshoppet:${uid}:tabeller`;

export function lasTabeller(minne, uid) {
  try {
    const sparat = JSON.parse(minne.getItem(valNyckel(uid)));
    const tabeller = ALLA.filter((t) => sparat.includes(t));
    if (tabeller.length) return tabeller;
  } catch { /* inget sparat, eller ingen lagring */ }
  return [...FORSTA_VALET];
}

export function sparaTabeller(minne, uid, tabeller) {
  try {
    minne.setItem(valNyckel(uid), JSON.stringify(tabeller));
  } catch { /* ingen lagring: valet gäller bara nu */ }
}

/** Snabbvalen och kryssrutorna. andrat(tabeller) anropas vid varje ändring. */
function tabellVal(tabeller, andrat) {
  let valda = tabeller;
  const vy = el(`<div class="hopp-start">
    <div class="hopp-start-val" role="group" aria-label="Snabbval">
      ${TABELL_SNABBVAL.map((s, i) => `<button type="button" class="hopp-chip" data-snabb="${i}">${esc(s.namn)}</button>`).join("")}
    </div>
    <fieldset class="hopp-start-val">
      <legend>Vilka tabeller vill du öva på?</legend>
      ${ALLA.map((t) => `<label class="hopp-chip"><input type="checkbox" value="${t}" /><span>${t}:an</span></label>`).join("")}
    </fieldset>
    <p class="hint" aria-live="polite" data-valt></p>
  </div>`);
  const snabb = [...vy.querySelectorAll("[data-snabb]")];
  const kryss = [...vy.querySelectorAll("input")];
  function valj(nya) {
    valda = nya;
    for (const k of kryss) k.checked = valda.includes(Number(k.value));
    for (const k of snabb) k.setAttribute("aria-pressed", String(TABELL_SNABBVAL[k.dataset.snabb].tabeller.join() === valda.join()));
    vy.querySelector("[data-valt]").textContent = valda.length ? `Du övar på ${tabellNamn(valda)}.` : "Kryssa i minst en tabell.";
    andrat(valda);
  }
  for (const k of snabb) k.addEventListener("click", () => valj([...TABELL_SNABBVAL[k.dataset.snabb].tabeller]));
  for (const k of kryss) k.addEventListener("change", () => valj(kryss.filter((x) => x.checked).map((x) => Number(x.value))));
  valj(valda);
  return vy;
}

// --- Spelet -----------------------------------------------------------------------

/** @param {{subj:string, area:string, areaData:object}} ctx */
export function startHavshoppet({ subj, area, areaData }) {
  const uid = data.currentStudentId() || "anon";
  const minne = lager("localStorage");
  const medTabeller = hasMultTabeller(areaData);
  const tillOmradet = () => go(`#/elev/omrade?subj=${enc(subj)}&area=${enc(area)}`);

  const view = gameFrame({ subj, area, title: "Havshoppet", emoji: "🌊" });
  app.replaceChildren(view);
  foljSpelyta(view); // världen fyller hela ytan medan eleven spelar (#974)
  const { mount } = skapaHelskarmsram(view.querySelector("#game-body"));

  function visaStart(fel = "") {
    let tabeller = lasTabeller(minne, uid);
    let startat = false; // dubbelklick: ett spel
    const intro = el(`<div class="panel center hopp-start">
      <div class="big-emoji" aria-hidden="true">🌊</div>
      <h2>Havshoppet</h2>
      <p>Hoppa på blocket med <b>rätt svar</b>. Efter tio rätt kommer du till en ny plats. Hoppar du fel blir det plask!</p>
      <div data-tabeller></div>
      ${fel ? `<div class="msg error" role="alert">${esc(fel)}</div>` : ""}
      <button type="button" class="btn stor gron" data-starta>Starta!</button>
      <p class="hint">Klicka på ett block, eller använd piltangenterna och mellanslag. Ta den tid du behöver. Tryck på Sluta när du är klar, så får du dina Pluggmynt.</p>
    </div>`);
    const knapp = intro.querySelector("[data-starta]");
    if (medTabeller) {
      intro.querySelector("[data-tabeller]").replaceWith(tabellVal(tabeller, (nya) => {
        tabeller = nya;
        knapp.disabled = !nya.length;
      }));
    } else intro.querySelector("[data-tabeller]").remove();
    knapp.addEventListener("click", () => {
      if (startat || (medTabeller && !tabeller.length)) return;
      startat = true;
      sound.click();
      if (medTabeller) sparaTabeller(minne, uid, tabeller);
      spela(tabeller);
    });
    mount.replaceChildren(intro);
  }

  async function spela(tabeller) {
    mount.replaceChildren(el(`<div class="spinner" role="status">Laddar Havshoppet …</div>`));
    const catStats = {}; // rätt/totalt per frågekategori, bara quizfrågor har en
    try {
      const [{ startaHavshoppet }, { quizFragor, tabellFragor }, utseende] = await Promise.all([
        import("./hopp/hopp-spel.js"),
        import("./hopp/hopp-kallor.js"),
        data.getStudentData().catch(() => null), // utan nät hoppar räven
      ]);
      if (!mount.isConnected) return; // eleven gick vidare medan det laddades
      const kalla = medTabeller ? tabellFragor({ tabeller }) : quizFragor(areaData.quiz);
      if (!kalla) return tillOmradet();
      await startaHavshoppet({
        mount, kalla, uid,
        avatarId: utseende?.avatarId || undefined,
        avatarItems: utseende?.avatarItems || [],
        paSvar: ({ ratt, fraga }) => tallyCategory(catStats, fraga.kategori, ratt),
        paSluta: (spel) => visaResultat(spel, catStats),
      });
    } catch (err) {
      console.warn("Havshoppet kunde inte öppnas", err);
      if (mount.isConnected) visaStart("Havshoppet gick inte att öppna. Försök igen.");
    }
  }

  function visaResultat({ ratt, langst, rekord }, catStats) {
    if (!ratt) return tillOmradet();
    return showResult({
      container: mount,
      subj, area, mode: MODE,
      stars: stjarnorFor(langst),
      scoreLine: `${ratt} rätt svar · Längsta sträckan: ${langst} · Ditt rekord: ${rekord}`,
      baseCoins: ratt,
      bestScore: rekord,
      catStats,
      replay: () => visaStart(),
    });
  }

  visaStart();
}
