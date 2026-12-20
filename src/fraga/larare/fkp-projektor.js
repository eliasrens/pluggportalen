// ============================================================================
// Fråga klassen (#934, spec §5.5): projektorvyn #/larare/fraga/projektor?id=
// ----------------------------------------------------------------------------
// Helskärmsyta i Live-projektorns stil (stor text, färgerna från
// src/live/proj-scale.js). Överst frågan + "Gå in på Pluggporten och tryck på
// Fråga klassen". Svaren live via EN onSnapshot på fragestunder/{id}/svar (§8),
// stängd när man lämnar vyn. Typernas renderResultat(..., { projektor: true })
// ritar staplar/ordmoln (.fkp-); den här filen MORFAR in varje ny ritning i
// den gamla så att staplarna glider till sin nya längd och nya önskningar
// poppar in (vanliga växer) i stället för att allt ritas om.
// ←/→ (och PageUp/PageDown – presentationsklickers) bläddrar mellan frågorna.
// "Dölj resultat" visar bara "17 har svarat" och en knapp för att avslöja;
// startar dold när visning == "tyst". Inga namn – typernas resultat har inga.
// Läsningar: frågestunden en gång + svarslyssnaren. Klassen läses inte.
// ============================================================================

import { el, errText, esc } from "../../teacher-shared.js";
import { hamtaFragestund, lyssnaSvar } from "../fraga-data.js";
import { sammanstallFragestund } from "../fraga-modell.js";
import { fragetyp } from "../fragetyper.js";
import { HASH } from "./fkl-logik.js";
import {
  STANGD_TEXT, UPPMANING, bladdra, fragaNrText, harSvaratText, kanSvara, ordFarg, stapelFarg, startDold,
} from "./fkp-logik.js";

// ---------------------------------------------------------------- morfning

/** Sätt gammal:s attribut till ny:s (tar bort de som ny saknar). */
function kopieraAttribut(gammal, ny) {
  for (const { name } of [...gammal.attributes]) if (!ny.hasAttribute(name)) gammal.removeAttribute(name);
  for (const { name, value } of [...ny.attributes]) if (gammal.getAttribute(name) !== value) gammal.setAttribute(name, value);
}

// Klassen tas bort med en timer (inte animationend): passa() stänger av
// animationerna en kort stund när den mäter, och då kommer inget animationend.
const ANIM_MS = 800;
const animera = (e, klass) => {
  e.classList.remove(klass);
  void e.offsetWidth; // starta om animationen
  e.classList.add(klass);
  clearTimeout(e[`_${klass}`]);
  e[`_${klass}`] = setTimeout(() => e.classList.remove(klass), ANIM_MS);
};

/**
 * Nytt innehåll: staplarna växer fram från noll (bredden har en transition i
 * CSS:en) och orden poppar in. data-intro håller stapelns riktiga längd tills
 * den sätts – en morf däremellan tar bort attributet (och har redan satt längden).
 */
function intro(rot) {
  const staplar = [...(rot.matches?.(".fkp-stapel") ? [rot] : []), ...rot.querySelectorAll(".fkp-stapel")];
  for (const s of staplar) {
    s.dataset.intro = s.style.getPropertyValue("--andel");
    s.style.setProperty("--andel", "0%");
  }
  requestAnimationFrame(() => requestAnimationFrame(() => staplar.forEach((s) => {
    if (s.dataset.intro == null) return;
    s.style.setProperty("--andel", s.dataset.intro);
    delete s.dataset.intro;
  })));
  for (const o of [...(rot.matches?.(".fkp-ord") ? [rot] : []), ...rot.querySelectorAll(".fkp-ord")]) animera(o, "fkp-ny");
}

/**
 * Ordmolnet: nyckel för nyckel (data-nyckel). Kvarvarande ord behåller sin
 * nod (byter storlek, "växer" om de blev vanligare), nya poppar in, borta tas
 * bort. Noder flyttas bara när ordningen faktiskt ändrats.
 */
function morfaMoln(gammal, ny) {
  const forut = new Map([...gammal.children].map((c) => [c.dataset.nyckel, c]));
  const lista = [...ny.children].map((n) => {
    const o = forut.get(n.dataset.nyckel);
    if (!o) {
      animera(n, "fkp-ny");
      return n;
    }
    forut.delete(n.dataset.nyckel);
    if (Number(n.dataset.niva) > Number(o.dataset.niva)) animera(o, "fkp-vaxer");
    for (const a of ["data-niva", "title", "style"]) if (o.getAttribute(a) !== n.getAttribute(a)) o.setAttribute(a, n.getAttribute(a) ?? "");
    if (o.textContent !== n.textContent) o.textContent = n.textContent;
    return o;
  });
  for (const o of forut.values()) o.remove();
  lista.forEach((n, i) => {
    if (gammal.children[i] !== n) gammal.insertBefore(n, gammal.children[i] || null);
  });
}

/** Gör `gammal` lik `ny` med så få DOM-byten som möjligt (samma struktur = bara attribut/text). */
function morfa(gammal, ny) {
  if (gammal.tagName !== ny.tagName) {
    gammal.replaceWith(ny);
    intro(ny);
    return;
  }
  if (ny.classList.contains("fkp-ordmoln") && gammal.classList.contains("fkp-ordmoln")) {
    morfaMoln(gammal, ny);
    return;
  }
  kopieraAttribut(gammal, ny);
  const g = [...gammal.children];
  const n = [...ny.children];
  if (!g.length && !n.length) {
    if (gammal.textContent !== ny.textContent) gammal.textContent = ny.textContent;
    return;
  }
  if (g.length !== n.length) {
    gammal.replaceChildren(...n);
    intro(gammal);
    return;
  }
  g.forEach((c, i) => morfa(c, n[i]));
}

/** Färgerna (proj-scale-paletten): staplarna i ordning, varje önskan sin egen. */
function farglagg(rot) {
  rot.querySelectorAll(".fkp-stapel").forEach((s, i) => s.style.setProperty("--farg", stapelFarg(i)));
  rot.querySelectorAll(".fkp-ord").forEach((o) => o.style.setProperty("--farg", ordFarg(o.dataset.nyckel)));
}

/**
 * Resultatet får plats på skärmen: krymp allt lika mycket (--k) tills det
 * inte flödar över – ordmolnet i sin ruta, staplarna i resultatytan.
 * Nivåerna/raderna står kvar sinsemellan. Mäts utan pågående pop-animationer
 * (en uppskalad önskan ska inte krympa hela molnet).
 */
function passa(resultat) {
  const mal = resultat.querySelector(".fkp-ordmoln, .fkp-rosta, .fkp-skala");
  if (!mal) return;
  const ruta = mal.classList.contains("fkp-ordmoln") ? mal : resultat;
  const flodar = () => ruta.scrollHeight > ruta.clientHeight + 1 || ruta.scrollWidth > ruta.clientWidth + 1;
  mal.classList.add("fkp-matning");
  let k = 1;
  mal.style.setProperty("--k", "1");
  while (k > 0.35 && flodar()) {
    k *= 0.88;
    mal.style.setProperty("--k", k.toFixed(3));
  }
  mal.classList.remove("fkp-matning");
}

// ---------------------------------------------------------------- vyn

/**
 * Projektorvyn. `host` är sidans rotnod (.fkp, fixerad över hela fönstret).
 * @param {object} ctx teacherCtx
 * @param {HTMLElement} host
 * @param {{ id: string, route?: string }} o route = hashen när sidan öppnades (före den lata importen)
 */
export async function renderProjektor(ctx, host, { id, route = window.location.hash }) {
  // Kvar på samma vy? Hashen kan vara densamma igen efter fram och tillbaka – då är host utbytt (#933).
  const kvar = () => window.location.hash === route && host.isConnected;
  if (!kvar()) return;
  const tillbaka = () => ctx.go(HASH);
  const visaFel = (text) => {
    const ruta = el(`<div class="fkp-besked"><p>${esc(text)}</p>
      <button type="button" class="fkp-knapp" data-act="tillbaka">← Fråga klassen</button></div>`);
    ruta.querySelector('[data-act="tillbaka"]').addEventListener("click", tillbaka);
    host.replaceChildren(ruta);
  };

  let fs;
  try {
    if (!id) throw new Error("Ingen frågestund vald.");
    fs = await hamtaFragestund(id);
    if (!fs) throw new Error("Frågestunden finns inte (den kan ha raderats).");
  } catch (err) {
    if (kvar()) visaFel(errText(err));
    return;
  }
  if (!kvar()) return;

  const fragor = (fs.fragor || []).filter((f) => fragetyp(f.typ));
  if (!fragor.length) return visaFel("Frågestunden har inga frågor.");

  host.innerHTML = `
    <div class="fkp-rad">
      <button type="button" class="fkp-knapp" data-act="tillbaka">← Fråga klassen</button>
      <span class="fkp-titel">${esc(fs.titel || "")}</span>
      <button type="button" class="fkp-knapp" data-act="dolj"></button>
      <button type="button" class="fkp-knapp" data-act="fs">⛶ Fullskärm</button>
    </div>
    <header class="fkp-huvud">
      <p class="fkp-nr" data-nr></p>
      <h1 class="fkp-fraga" data-fraga></h1>
      <p class="fkp-uppmaning">${kanSvara(fs) ? `${esc(UPPMANING)} <b>Fråga klassen</b> 💬` : esc(STANGD_TEXT)}</p>
    </header>
    <main class="fkp-scen">
      <div class="fkp-resultat" data-resultat></div>
      <div class="fkp-dolt" data-dolt hidden>
        <p class="fkp-dolt-antal" aria-live="polite" data-dolt-antal></p>
        <button type="button" class="fkp-avsloja" data-act="visa">👀 Visa resultatet</button>
      </div>
    </main>
    <footer class="fkp-fot">
      <button type="button" class="fkp-pil" data-act="forra" aria-label="Förra frågan">←</button>
      <span class="fkp-antal" aria-live="polite" data-antal></span>
      <button type="button" class="fkp-pil" data-act="nasta" aria-label="Nästa fråga">→</button>
    </footer>
    <div class="fkp-msg" role="status" data-fel hidden></div>`;
  const $ = (sel) => host.querySelector(sel);
  const resultat = $("[data-resultat]");

  let i = 0;
  let dold = startDold(fs);
  let svar = null;
  let visad = null; // fråga-id som står i resultatytan (null = tom / ritas om från noll)

  const rita = () => {
    const f = fragor[i];
    const typ = fragetyp(f.typ);
    const flera = fragor.length > 1;
    $("[data-nr]").textContent = [fragaNrText(i, fragor.length), `${typ.ikon} ${typ.namn}`].filter(Boolean).join(" · ");
    $("[data-fraga]").textContent = f.text;
    $("[data-fraga]").toggleAttribute("data-lang", f.text.length > 90);
    $('[data-act="forra"]').hidden = !flera;
    $('[data-act="nasta"]').hidden = !flera;
    $('[data-act="forra"]').disabled = i === 0;
    $('[data-act="nasta"]').disabled = i === fragor.length - 1;
    $('[data-act="dolj"]').textContent = dold ? "👀 Visa resultat" : "🙈 Dölj resultat";

    const s = svar ? sammanstallFragestund(fragor, svar).fragor[f.id] : null;
    const antal = svar ? harSvaratText(s?.antal || 0) : "Laddar svaren…";
    $("[data-antal]").textContent = dold ? "" : antal;
    $("[data-dolt-antal]").textContent = antal;
    $("[data-dolt]").hidden = !dold;
    resultat.hidden = dold;
    host.classList.toggle("fkp-ar-dold", dold);
    if (dold || !svar) {
      visad = null;
      resultat.replaceChildren();
      return;
    }
    const ny = typ.renderResultat(f, s, { projektor: true });
    farglagg(ny);
    if (visad === f.id && resultat.firstElementChild) morfa(resultat.firstElementChild, ny);
    else {
      resultat.replaceChildren(ny);
      intro(ny);
    }
    visad = f.id;
    passa(resultat);
  };

  const ga = (steg) => {
    const nytt = bladdra(i, steg, fragor.length);
    if (nytt === i) return;
    i = nytt;
    rita();
  };
  const vaxla = () => {
    dold = !dold;
    rita();
  };

  // --- Knappar och tangenter ------------------------------------------------
  const visaMsg = (text) => {
    const m = $("[data-fel]");
    m.textContent = text;
    m.hidden = !text;
  };
  host.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "tillbaka") tillbaka();
    else if (act === "dolj" || act === "visa") vaxla();
    else if (act === "forra") ga(-1);
    else if (act === "nasta") ga(1);
    else if (act === "fs") {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      else host.requestFullscreen?.().catch(() => visaMsg("Webbläsaren tillät inte fullskärm."));
    }
  });
  const onKey = (e) => {
    if (e.target.closest?.("input, textarea, select") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowLeft" || e.key === "PageUp") ga(-1);
    else if (e.key === "ArrowRight" || e.key === "PageDown") ga(1);
    else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  const onFs = () => {
    const pa = document.fullscreenElement === host;
    $('[data-act="fs"]').textContent = pa ? "⛶ Lämna fullskärm" : "⛶ Fullskärm";
    if (resultat.firstElementChild) passa(resultat);
  };
  document.addEventListener("fullscreenchange", onFs);
  const onResize = () => passa(resultat);
  window.addEventListener("resize", onResize);
  // Raden överst tonas bort när musen står still (ren projektorbild), som i Live.
  let idleT = 0;
  const onMove = () => {
    host.classList.remove("fkp-idle");
    clearTimeout(idleT);
    idleT = setTimeout(() => host.classList.add("fkp-idle"), 3500);
  };
  host.addEventListener("pointermove", onMove);
  onMove();

  rita();

  // EN lyssnare (§8) – stängs när man lämnar vyn.
  const avsluta = lyssnaSvar(fs.id, (docs) => {
    svar = docs;
    visaMsg("");
    rita();
  }, (err) => {
    console.warn("Fråga klassen: projektorns svar", err);
    visaMsg(`Svaren kunde inte läsas: ${errText(err)}`);
  });
  const lamnat = () => {
    if (kvar()) return;
    avsluta();
    clearTimeout(idleT);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("fullscreenchange", onFs);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("hashchange", lamnat);
    if (document.fullscreenElement === host) document.exitFullscreen?.().catch(() => {});
  };
  window.addEventListener("hashchange", lamnat);
}
