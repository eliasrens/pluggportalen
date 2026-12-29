// ============================================================================
// Pluggporten – UI-grunden (ui-grund.js)
// Utbruten ur ui.js (#949, radtaket 400): DOM-referenserna, mobilmenyns
// hamburgare, navigering, en liten mall-hjälpare och flash-rutan. Importerar
// inget; ui.js re-exporterar allt härifrån, så sidorna importerar ui.js som förut.
// ============================================================================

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
