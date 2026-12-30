// ============================================================================
// Lärarsidan, förslag (#986): små byggstenar som alla tre förslagen delar.
// Allt är strängar med data-act/data-v; app.js lyssnar på ett ställe.
// ============================================================================

import { KLASSER, LARARE, klass } from "./data.js";
import { sida } from "./sidor.js";

export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Linje-ikonerna är desamma som i src/teacher-shared.js (den filen laddar Firebase
// och går inte att importera i en skiss utan nät). Nya: calendar, search, dots, chev, sun, moon, menu.
const IKON = {
  users: '<path d="M16 19v-1.4a3.4 3.4 0 0 0-3.4-3.4H7.4A3.4 3.4 0 0 0 4 17.6V19"/><circle cx="10" cy="8" r="3.1"/><path d="M16.8 6.8a3.3 3.3 0 0 1 0 6.4"/><path d="M20 19v-1.3a3.3 3.3 0 0 0-2.4-3.2"/>',
  book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H6a2 2 0 0 0-2 2z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5a2 2 0 0 1 2 2z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15" r="1.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M16 7l3 3M14 9l2 2"/>',
  pencil: '<path d="M4 16.4V20h3.6L18.2 9.4l-3.6-3.6L4 16.4z"/><path d="M12.8 7.2l3.6 3.6"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 16v-4"/><path d="M12 16V8"/><path d="M16 16v-6"/>',
  school: '<path d="M3 21h18"/><path d="M5 21V9.5L12 5l7 4.5V21"/><path d="M9.5 21v-4.5h5V21"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
  printer: '<path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v4H7z"/><circle cx="17" cy="12" r="0.8"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 3h6v3H9z"/><path d="M8.5 11h7M8.5 15h5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4.5M16 6h3a3 3 0 0 1-3 4.5"/><path d="M12 13v4"/><path d="M8.5 20h7l-.8-3H9.3z"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3z"/>',
  chat: '<path d="M5.5 4.5h13A1.5 1.5 0 0 1 20 6v9a1.5 1.5 0 0 1-1.5 1.5H11L6.5 20v-3.5h-1A1.5 1.5 0 0 1 4 15V6a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5 10 17.5 19 6.5"/>',
  sparkle: '<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/><path d="M18.5 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/>',
  bag: '<rect x="5" y="7" width="14" height="14" rx="3"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7"/><path d="M8.5 14h7v3.5h-7z"/><path d="M5 12h14"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  dots: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="2.6"/>',
  chev: '<path d="M7 10l5 5 5-5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};
export const ikon = (namn, px = 18) =>
  `<svg class="ik" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IKON[namn] || ""}</svg>`;

/** data-act + data-v på ett ställe, så att fokus kan läggas tillbaka efter en omritning. */
export const act = (a, v = "") => `data-act="${a}" data-v="${esc(v)}"`;

export const knapp = (text, a, v, { cls = "", ik = "", attr = "" } = {}) =>
  `<button type="button" class="knapp ${cls}" ${act(a, v)} ${attr}>${ik ? ikon(ik, 16) : ""}<span>${esc(text)}</span></button>`;
/** Knapp till något som inte ingår i skissen: säger vad den gör i stället. */
export const skiss = (text, o = {}) => knapp(text, "skiss", o.v || text, o);

export const reglage = (pa, a, v, namn) =>
  `<button type="button" class="reglage" role="switch" aria-checked="${!!pa}" aria-label="${esc(namn)}" ${act(a, v)}><i></i></button>`;

export const lank = (id, inre, cls = "", aktiv = false) =>
  `<a class="${cls}" href="#sida=${id}" ${act("sida", id)}${aktiv ? ' aria-current="page"' : ""}>${inre}</a>`;

/** En knapp som öppnar en liten lista. `rader` = HTML med knappar eller länkar. */
export function popup(S, id, knappInre, rader, { cls = "", namn = "", lista = "" } = {}) {
  const open = S.popup === id;
  return `<span class="pw ${open ? "oppen" : ""}"><button type="button" class="${cls}" ${act("popup", id)} aria-expanded="${open}"${namn ? ` aria-label="${esc(namn)}"` : ""}>${knappInre}</button>
    ${open ? `<span class="pop ${lista}">${rader}</span>` : ""}</span>`;
}
export const popRad = (text, { fara = false, a = "skiss", v = text, ik = "" } = {}) =>
  `<button type="button" class="pop-rad ${fara ? "fara" : ""}" ${act(a, v)}>${ik ? ikon(ik, 16) : ""}<span>${esc(text)}</span></button>`;
export const mer = (S, id, namn, rader) => popup(S, id, ikon("dots", 18), rader, { cls: "ikonknapp", namn, lista: "hoger" });

/** Klassväljarens rader. Hänglås = fokusläge på, kalender = veckoschema på. */
export const klassMarken = (S, k) => `${fokusPa(S, k.id) ? `<span class="marke" title="Fokusläget är på">${ikon("lock", 14)}<span class="sr">fokusläget är på</span></span>` : ""}${k.schema ? `<span class="marke" title="Veckoschemat är på">${ikon("calendar", 14)}<span class="sr">veckoschemat är på</span></span>` : ""}`;
export const klassRader = (S) => KLASSER.map((k) => `<button type="button" class="pop-rad" ${act("klass", k.id)} aria-pressed="${k.id === S.klass}">
  <b>${k.id}</b><span class="svag">24 elever</span>${klassMarken(S, k)}${k.id === S.klass ? ikon("check", 16) : ""}</button>`).join("");
export const fokusPa = (S, id) => !!klass(id).fokus && !S.fokusAv.has(id);

/** Profilmenyn. Mörkt och ljust väljs här, som i uppdragets §5. */
export const profil = (S, cls = "profil", lista = "") => popup(S, "profil",
  `<span class="ava" aria-hidden="true">${LARARE.initialer}</span><span class="profil-namn">${LARARE.namn}<small>${LARARE.roll}</small></span>${ikon("chev", 16)}`,
  popRad(S.tema === "mork" ? "Byt till ljust läge" : "Byt till mörkt läge", { a: "tema", v: S.tema === "mork" ? "ljus" : "mork", ik: S.tema === "mork" ? "sun" : "moon" })
  + popRad("Hjälp och guide", { ik: "book" }) + popRad("Logga ut", { ik: "key" }), { cls, namn: `Profil: ${LARARE.namn}, ${LARARE.roll}`, lista });

/** Sökfältet. Träffarna fylls i av app.js medan man skriver. */
export const sok = () => `<span class="sok"><span class="sok-falt">${ikon("search", 16)}<input id="sok" type="text" autocomplete="off" placeholder="Vad vill du göra?" aria-label="Sök: vad vill du göra?" /><kbd>Ctrl K</kbd></span><span class="sok-traffar" aria-live="polite" hidden></span></span>`;

export const sparat = (S, nyckel) => `<span class="sparat" data-sparat="${esc(nyckel)}">${S.sparat === nyckel ? `${ikon("check", 14)}Sparat` : ""}</span>`;

export const stapel = (n, av = 24) => `<span class="stapel" aria-hidden="true"><i style="width:${Math.round((100 * n) / av)}%"></i></span>`;

/** Flikar: högst ett lager per sida (§2). */
export const flikar = (S, a, val, namn) => `<div class="flikar" role="group" aria-label="${esc(namn)}">${val.map(([id, text]) =>
  `<button type="button" class="flik" ${act(a, id)} aria-pressed="${S.flik === id}">${text}</button>`).join("")}</div>`;

/** Sidor som inte är ritade: rubrik och vad som hamnar där. */
export function oritad(S) {
  const s = sida(S.sida);
  const iKlass = s.grupp === "klassen" || s.grupp === "undervisning";
  return `<header class="huvud"><h1>${s.namn}${iKlass ? ` <span class="svag">${S.klass}</span>` : ""}</h1></header>
    <section class="oritad"><p>Den här sidan är inte ritad i skissen. Här hamnar:</p><ul>${s.har.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></section>`;
}
