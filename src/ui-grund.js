// ============================================================================
// Pluggporten – UI-grunden (ui-grund.js)
// Utbruten ur ui.js (#949, radtaket 400): DOM-referenserna, mobilmenyns
// hamburgare, navigering, en liten mall-hjälpare, flash-rutan och rutan när rummet
// inte går att visa. Importerar bara gard-syns.js; ui.js re-exporterar allt härifrån,
// så sidorna importerar ui.js som förut.
// ============================================================================

import { GARDEN_SYNS } from "./gard-syns.js";

export const app = document.getElementById("app");
export const sidebar = document.getElementById("sidebar");
export const sidebarBody = document.getElementById("sidebar-body");

// --- Mobil: hopfällbar off-canvas-meny --------------------------------------
// Hamburger + overlay ligger kvar mellan sidbyten (statiska i index.html), så
// lyssnarna kopplas en gång här. På desktop är menyn alltid fast (se CSS).
export const hamburger = document.getElementById("hamburger");
const overlay = document.getElementById("sidebar-overlay");

/** Öppna/stäng sidomenyn på mobil. */
export function toggleSidomeny(open) {
  const willOpen = open ?? !document.body.classList.contains("sidomeny-oppen");
  document.body.classList.toggle("sidomeny-oppen", willOpen);
  hamburger?.setAttribute("aria-expanded", willOpen ? "true" : "false");
  if (overlay) overlay.hidden = !willOpen;
}

hamburger?.addEventListener("click", () => toggleSidomeny());
overlay?.addEventListener("click", () => toggleSidomeny(false));
// Klick på en navlänk i menyn stänger den på mobil.
sidebar?.addEventListener("click", (e) => {
  if (e.target.closest("a,button") && document.body.classList.contains("sidomeny-oppen")) {
    toggleSidomeny(false);
  }
});

/** Navigera till en hash-route. */
export function go(hash) {
  window.location.hash = hash;
}

// --- Vart eleven var på väg när inloggningen kom emellan (#982) ---------------
// En utloggad elev på en läxlänk får porten. Länken minns vi här, så att
// inloggningen kan skicka eleven vidare till läxan. sessionStorage: gäller bara
// den här fliken och överlever att porten laddas om.
//   • bara elevsidor i appen (#/elev/…) sparas och lämnas ut – aldrig en adress
//     till en annan webbplats
//   • används EN gång (taMal tömmer alltid), glöms vid utloggning och efter
//     GILTIG_MS (nästa elev vid samma dator)
//   • stod sidan redan öppen för en elev i den här fliken (sessionen gick ut) får
//     bara den eleven målet. Inloggningens spegel duger inte till det: den ligger
//     i localStorage och kan vara en annan elevs från en stängd flik
// Här och inte i en egen fil: bootgrafen (#271) ska inte växa.

const NYCKEL = "pluggportalen.efterInloggning";
const OPPEN_NYCKEL = "pluggportalen.oppenSida";
const GILTIG_MS = 30 * 60_000;
const arElevsida = (hash) => typeof hash === "string" && /^#\/elev\/[^\s\\]+$/.test(hash);

/**
 * Sidan står öppen för eleven i den här fliken: överlever en omladdning, inte en ny
 * flik, och glöms när eleven går till en annan sida. Är det en tappad session som
 * byter sida har minnsMal redan sparat ägaren.
 */
export function markeraOppen(hash, elevId) {
  try { sessionStorage.setItem(OPPEN_NYCKEL, JSON.stringify({ hash, elevId })); } catch {}
  const koll = () => {
    if (window.location.hash === hash) return;
    window.removeEventListener("hashchange", koll);
    try { if (oppenFor(hash)) sessionStorage.removeItem(OPPEN_NYCKEL); } catch {}
  };
  window.addEventListener("hashchange", koll);
}
function oppenFor(hash) {
  try {
    const oppen = JSON.parse(sessionStorage.getItem(OPPEN_NYCKEL));
    return oppen?.hash === hash ? oppen.elevId : null;
  } catch {
    return null;
  }
}

/** Minns `hash` till efter inloggningen. `agare` = eleven sidan stod öppen för, null = vem som helst. */
export function minnsMal(hash, agare = oppenFor(hash)) {
  glomMal(); // också markeringen: öppnas länken en gång till är det av den som sitter där nu
  if (!arElevsida(hash)) return;
  try { sessionStorage.setItem(NYCKEL, JSON.stringify({ hash, agare, tid: Date.now() })); } catch {}
}

export function glomMal() {
  try {
    sessionStorage.removeItem(NYCKEL);
    sessionStorage.removeItem(OPPEN_NYCKEL);
  } catch {}
}

/** Målet för eleven som just loggade in, eller null. Glöms i samma stund. */
export function taMal(elevId) {
  try {
    const { hash, agare, tid } = JSON.parse(sessionStorage.getItem(NYCKEL)) || {};
    const alder = Date.now() - tid;
    if (!arElevsida(hash) || !(alder >= 0 && alder < GILTIG_MS)) return null;
    return agare && agare !== elevId ? null : hash;
  } catch {
    return null;
  } finally {
    glomMal();
  }
}

/**
 * Direkt efter en lyckad inloggning: målet eller null (= huset som vanligt). En ny
 * elev väljer figur först – då sparas målet på eleven tills figuren är vald.
 */
export function malEfterInloggning(elevId, harAvatar) {
  const mal = taMal(elevId);
  if (mal && !harAvatar) minnsMal(mal, elevId);
  return mal;
}

/**
 * Läs query-parametrar ur hashen, t.ex. `#/elev/spela?area=vikingatiden&mode=quiz`.
 * @returns {Record<string,string>}
 */
export function getParams() {
  const hash = window.location.hash || "";
  const q = hash.indexOf("?");
  const out = {};
  if (q === -1) return out;
  const sp = new URLSearchParams(hash.slice(q + 1));
  for (const [k, v] of sp.entries()) out[k] = v;
  return out;
}

/** Escapa text för HTML (t.ex. lärarens områdesnamn i sidomenyn/flash). */
export function escHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

/** Bygg ett element från en HTML-sträng (första elementet returneras). */
export function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** Visa en enkel laddningsindikator i huvudytan. */
export function loading(msg = "Laddar…") {
  app.innerHTML = `<div class="spinner">${msg}</div>`;
}

/** Visa ett felmeddelande som fyller huvudytan. */
export function pageError(title, err) {
  app.replaceChildren(
    el(`<div class="panel"><div class="msg error">${title}: ${err?.message || err}</div></div>`)
  );
}

/**
 * Rutan som står i stället för rummet när 3D inte går att visa (#1021): vad som hänt, "Försök igen"
 * och vägarna vidare, så att ingen fastnar på en tom sida. Här och inte i rum3d/, för den behövs också
 * när rummets kod inte går att ladda. Stilen: .rum3d-reserv i styles/65-rum-3d.css.
 */
export function reservRuta(text, igen) {
  const ruta = el(`<div class="rum3d-reserv" role="status"><p></p>
    <button type="button" class="varld-knapp" data-igen="1">Försök igen</button>
    <div class="rum3d-reserv-vagar">
      <button type="button" class="varld-knapp" data-till="shop">🛍️ Till shoppen</button>
      <button type="button" class="varld-knapp" data-till="by">🏘️ Till byn</button>
      ${GARDEN_SYNS ? `<button type="button" class="varld-knapp" data-till="gard">🌾 Till gården</button>` : ""}
    </div></div>`);
  ruta.querySelector("p").textContent = text;
  ruta.addEventListener("click", (e) => {
    const knapp = e.target.closest("button");
    if (!knapp) return;
    if (knapp.dataset.till) return go(`#/elev/${knapp.dataset.till}`);
    ruta.remove();
    igen();
  });
  return ruta;
}

/** Begränsa ett tal till [min, max] (ogiltigt tal → min). */
export function clamp(n, min, max) {
  n = Number(n);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/** Liten toast-ruta längst ner på sidan. */
export function flash(text, isError = false) {
  let box = document.getElementById("flash-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "flash-box";
    box.className = "flash-box";
    document.body.appendChild(box);
  }
  const note = el(`<div class="flash${isError ? " error" : ""}">${text}</div>`);
  box.appendChild(note);
  requestAnimationFrame(() => note.classList.add("show"));
  setTimeout(() => {
    note.classList.remove("show");
    setTimeout(() => note.remove(), 300);
  }, 2600);
}
