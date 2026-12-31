// ============================================================================
// Hitta rätt! – Kartmästare-pokalerna i huset (src/hitta-ratt/hr-pokal-rum.js) · #610
// ----------------------------------------------------------------------------
// Bron mellan elevens pokaldokument (hittaRattPokaler/{uid}, skrivs av
// functions/hitta-ratt-pokaler.js) och rummen. Laddas bara DYNAMISKT av
// varld-rum.js (eget hus) och pages-klasskamrat.js (kompisens hus, läsläge).
// EN läsning per hus (#231), cachad POKALER_TTL_MS per elev. hr-data.js nollar
// cachen när eleven själv skickat en omgång, så en ny etta ser pokalen direkt.
//
// API
//   hamtaPokaler(uid)      → { packId: { titel, typ, scope? } }, eller null när
//                            dokumentet saknas eller inte gick att läsa
//   invalideraPokaler()
//   laddaHusPokaler({ uid, rum, schack }) → { pokaler: Map<nyckel, pokal>, rensade: number[] }
//       Servern skriver alltid ALLA kartor eleven leder: en karta som saknas i
//       dokumentet är tappad och placeringen städas. Utan dokument (null) ritas
//       inga Kartmästare-pokaler och deras placeringar rörs inte.
//       schack = husägarens studentData.schack: schackets pokaler (#798, t.ex.
//       "Damens besegrare") ritas med samma väg – ingen extra läsning, konsten
//       laddas dynamiskt bara när eleven har en.
//       rum = lista med varje rums placements (muteras: pokaler eleven inte
//       längre har tas bort; rensade = rum-index som ändrats och ska sparas)
//   pokalSakHtml(pokal, { key, x, y, vald })  dragbar rum-sak (eget rum)
//   pokalLasHtml(pokal, { x, y })            läsläge (kompisens rum)
//   pokalLadaHtml(pokal)                     knapp i Möbler-lådan (data-place)
//   POKAL_STORLEK
// ============================================================================

import { db } from "../firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { rumSakHtml, ramLeft } from "../rum-promenad-golv.js";
import { kartmastareSvg, POKAL_STORLEK } from "./hr-pokal-art.js";
import { arPokalNyckel, minaPokaler, rensaPokaler, schackPokaler } from "./hr-pokal.js";

export { POKAL_STORLEK };

const POKALER_TTL_MS = 60_000;
const cache = new Map(); // uid → { at, p: Promise<packs|null> }

/** Elevens kartor ur hittaRattPokaler/{uid} (eleven själv och klasskamrater). Läsfel cachas inte. */
export function hamtaPokaler(uid) {
  const nu = Date.now();
  const hit = cache.get(uid);
  if (hit && nu - hit.at < POKALER_TTL_MS) return hit.p;
  const p = getDoc(doc(db, "hittaRattPokaler", uid))
    .then((s) => (s.exists() ? s.data().packs || {} : null))
    .catch(() => {
      if (cache.get(uid)?.p === p) cache.delete(uid);
      return null;
    });
  cache.set(uid, { at: nu, p });
  return p;
}

export function invalideraPokaler() {
  cache.clear();
}

function ensureStyles() {
  if (typeof document === "undefined" || document.querySelector("link[data-hr-pokal-css]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./hr-pokal.css", import.meta.url).href;
  link.dataset.hrPokalCss = "1";
  document.head.appendChild(link);
}

/**
 * Elevens pokaler + städning av placeringar som inte längre gäller.
 * @param {{ uid: string, rum?: Array<Record<string, object>> }} o
 */
export async function laddaHusPokaler({ uid, rum = [], schack = null }) {
  ensureStyles();
  const [packs, schackLista] = await Promise.all([hamtaPokaler(uid), laddaSchackPokaler(schack)]);
  const mina = Object.fromEntries(Object.entries(packs || {}).map(([id, p]) => [id, { ...p, uids: [uid] }]));
  const lista = [...minaPokaler({ packs: mina }, uid), ...(schackLista || [])];
  const pokaler = new Map(lista.map((p) => [p.nyckel, p]));
  const giltiga = new Set(pokaler.keys());
  // En sort som inte kunde läsas (kartorna) eller laddas (schackkonsten) ritas inte nu, men platsen får stå kvar.
  for (const pl of rum) for (const k of Object.keys(pl || {})) {
    if (arPokalNyckel(k) && (k.startsWith("hrpokal-schack-") ? schackLista : packs) === null) giltiga.add(k);
  }
  const rensade = [];
  rum.forEach((pl, i) => {
    if (rensaPokaler(pl, giltiga) > 0) rensade.push(i);
  });
  return { pokaler, rensade };
}

/** Schackets pokaler (#798) med sin ritning – modulerna laddas bara när eleven har en. null = laddningsfel. */
async function laddaSchackPokaler(schack) {
  if (!schack?.pokaler || typeof schack.pokaler !== "object" || !Object.keys(schack.pokaler).length) return [];
  try {
    const [{ SCHACK_POKALER }, { schackPokalSvg }] = await Promise.all([
      import("../schack/schack-mynt-delat.js"), import("../schack/schack-pokal-art.js"),
    ]);
    return schackPokaler(schack, SCHACK_POKALER).map((p) => ({ ...p, ritning: (o) => schackPokalSvg(o) }));
  } catch {
    return null; // laddningsfel – placeringen får stå kvar (se laddaHusPokaler)
  }
}

const ritaPokal = (p, opts) => (p.ritning ? p.ritning(opts) : kartmastareSvg(p, opts));

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Skylten under pokalen: syns vid hover och när pokalen är vald (tryck).
const skylt = (p) => `<span class="hr-pokal-skylt" aria-hidden="true">🏆 ${esc(p.namn)}</span>`;

/** Dragbar pokal i elevens eget rum (samma pipeline som möblerna). */
export function pokalSakHtml(p, { key, x, y, vald = false, ram }) {
  const html = rumSakHtml({
    key, x, y, titel: esc(p.namn), w: POKAL_STORLEK.w, h: POKAL_STORLEK.h, vald, ram, // ram: litet rum (#926)
    art: ritaPokal(p, { aria: p.namn }),
  });
  return html.replace('class="room-item', 'class="room-item hr-pokal').replace(/<\/div>\s*$/, `${skylt(p)}</div>`);
}

/** Pokal i kompisens rum (läsläge: inga knappar, samma rem-mått som vyns möbler). */
export function pokalLasHtml(p, { x, y }, ram) {
  return `<div class="room-item readonly hr-pokal" style="left:${ramLeft(x, POKAL_STORLEK.w, ram, "1rem")};top:${y}%" title="${esc(p.namn)}">
    <span class="ri-emoji" style="width:${POKAL_STORLEK.w}rem;height:${POKAL_STORLEK.h}rem">${ritaPokal(p, { aria: p.namn })}</span>
    ${skylt(p)}
  </div>`;
}

/** Knapp i Möbler-lådan – data-place = pokal-nyckeln (samma klick som möbler). */
export function pokalLadaHtml(p) {
  return `<button class="tray-item hr-pokal-lada" data-place="${esc(p.nyckel)}" title="${esc(p.namn)}">
    <span class="tray-emoji">${ritaPokal(p, { animera: false })}</span>
    <span class="tray-namn">${esc(p.namn)}</span>
  </button>`;
}
