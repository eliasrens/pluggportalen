// ============================================================================
// Pluggporten – Klassen → Hur går det?: det som sticker ut (#995)
// ----------------------------------------------------------------------------
// Raderna överst på sidan: vilka elever som inte har börjat, inte har spelat på länge,
// behöver hjälp eller har kommit långt i Plugga. Räknas ur samma progress som Ämnen och
// Per område (ingen ny läsning). Ett klick på ett namn öppnar elevens detaljer.
// ============================================================================

import { avsnitt, h, rader } from "../larare-ui/index.js";
import { summarizeClass } from "../plugga-stats.js";

const DYGN = 86_400_000;
const LANGE = 14; // dagar utan spel
const UNDERLAG = 20; // så många frågor innan andelen rätt säger något
const LAG = 50, HOG = 85; // procent rätt

/**
 * Det som sticker ut i klassen.
 * @param {object[]} students @param {Map<string, object>} progress elev-id → progress
 * @returns {{aktiva: number, antal: number, svagast: {label: string, pct: number}|null, rader: {rubrik: string, elever: {id: string, namn: string, info: string}[]}[]}}
 *   aktiva = elever som har spelat de senaste sju dagarna; svagast = frågekategorin med lägst andel rätt.
 */
export function stickerUt(students, progress, nu = Date.now()) {
  const klass = summarizeClass(students.map((s) => ({ studentId: s.id, namn: s.namn || s.username || s.id, progress: progress.get(s.id) || {} })));
  const dagar = (r) => (r.lastPlayed ? Math.floor((nu - r.lastPlayed.getTime()) / DYGN) : 0);
  const elev = (info) => (r) => ({ id: r.studentId, namn: r.namn, info: info(r) });
  const procent = elev((r) => `${r.pct} %`);
  const rad = (rubrik, valj, visa, ordning = (a, b) => a.namn.localeCompare(b.namn, "sv")) =>
    ({ rubrik, elever: klass.rows.filter(valj).sort(ordning).map(visa) });
  const provade = (r) => r.pct !== null && r.answered >= UNDERLAG;
  const kategorier = klass.perCategory.filter((c) => c.t >= UNDERLAG).sort((a, b) => a.pct - b.pct);
  return {
    antal: students.length,
    aktiva: klass.rows.filter((r) => r.active && r.lastPlayed && dagar(r) < 7).length,
    svagast: kategorier.length > 1 ? kategorier[0] : null,
    rader: [
      rad(`Under ${LAG} % rätt`, (r) => provade(r) && r.pct < LAG, procent, (a, b) => a.pct - b.pct),
      rad("Inte spelat på två veckor", (r) => r.active && r.lastPlayed && dagar(r) >= LANGE, elev((r) => `${dagar(r)} dagar`), (a, b) => a.lastPlayed - b.lastPlayed),
      rad("Har inte börjat", (r) => !r.active, elev(() => "")),
      rad(`Minst ${HOG} % rätt`, (r) => provade(r) && r.pct >= HOG, procent, (a, b) => b.pct - a.pct),
    ].filter((x) => x.elever.length),
  };
}

const FLEST = 6; // namn per rad innan resten göms bakom "till"

/** Namnen i en rad: knappar som öppnar eleven, och "+ 4 till" när de är många. */
function namnen(elever, oppna) {
  const knapp = (e) => h("button", { type: "button", class: "lu-knapp kl-namn", on: { click: () => oppna(e.id) } },
    h("span", { class: "lu-knapp-text" }, e.namn), e.info && h("span", { class: "lu-svag" }, e.info));
  const alla = h("div", { class: "kl-ut-namn" }, elever.slice(0, FLEST).map(knapp));
  const resten = elever.slice(FLEST);
  if (resten.length) {
    const mer = h("button", { type: "button", class: "lu-knapp kl-namn", on: { click: () => {
      const nya = resten.map(knapp);
      mer.replaceWith(...nya);
      nya[0].focus();
    } } }, h("span", { class: "lu-knapp-text" }, `Visa ${resten.length} till`));
    alla.append(mer);
  }
  return alla;
}

/** Raderna överst på sidan. oppna(id) visar eleven. */
export function oversikt(students, progress, oppna) {
  if (!students.length) return [];
  const u = stickerUt(students, progress);
  const info = `${u.aktiva} av ${u.antal} har spelat de senaste sju dagarna${u.svagast ? `. Svårast är ${u.svagast.label.toLowerCase()}, ${u.svagast.pct} % rätt` : ""}.`;
  return [
    avsnitt("Sticker ut i Plugga"),
    h("p", { class: "lu-svag kl-ut-info" }, info, !u.rader.length && " Inget särskilt sticker ut just nu."),
    u.rader.length > 0 && rader(...u.rader.map((r) => h("li", { class: "lu-rad kl-ut-rad" }, h("span", { class: "lu-radnamn" }, r.rubrik), namnen(r.elever, oppna)))),
  ].filter(Boolean);
}
