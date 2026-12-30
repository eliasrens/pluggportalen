// ============================================================================
// Pluggporten – AVATARENS BAKSIDA (#956, epic #953, uppdraget §7.1–7.3)
// ----------------------------------------------------------------------------
// Spegelbilden av avatars.js: samma markup-form (.avatar-figure med slot-boxar,
// styles/08-avatar-klader.css), men sedd bakifrån. 3D-äventyren ritar den som
// figurens baktextur.
//
// Laddas BARA med import() – aldrig i bootgrafen (#271).
// Vänta på avatarKonstKlar() (avatars.js) först: annars blir säsongsfigurer en
// grå siluett och säsongsplagg saknas.
//
// Lagren vänds bakifrån (§7.2), nedifrån och upp:
//   figuren → halssak → hatt → handsak (speglad till vänster) → ryggsak
//   Ansiktssaker ritas inte.
//
// Figurer: handritad baksida (bak-figurer.js), annars automatisk (bak-auto.js).
// Plagg: egen baksida (bak-plagg.js), annars framsidan – spegelvänd på plats, så
// att t.ex. tomteluvans tofs hänger åt samma håll när figuren vänder sig om.
// ============================================================================

import { STYLE } from "../art-style.js";
import { utanforAttr } from "../art-utanfor.js";
import { getItem } from "../shop-items.js";
import { WEARABLES, wearableAnchor } from "../art-wearables.js";
import { AVATARS, CHARACTERS, DEFAULT_AVATAR, avatarName, avatarSvg, isBuyableAvatar } from "../avatars.js";
import { autoBaksida, spegla } from "./bak-auto.js";
import { BAK_FIGURER, BAK_HUVUD } from "./bak-figurer.js";
import { BAK_PLAGG, SAMMA_BAK } from "./bak-plagg.js";

/** Slottarna i ritordning bakifrån. Ansiktet saknas med flit. */
const LAGER = ["hals", "hatt", "hand", "rygg"];

const svg = (viewBox, par, namn, art, konst) =>
  `<svg viewBox="${viewBox}" role="img" aria-label="${namn}" ` +
  `preserveAspectRatio="${par} meet"${utanforAttr(konst)} xmlns="http://www.w3.org/2000/svg">${art}</svg>`;

/** Hur figurens baksida är gjord: "egen" (handritad) eller "auto". */
export function figurBakSort(id) {
  return BAK_FIGURER[id] ? "egen" : "auto";
}

/** Fristående SVG av figuren bakifrån, utan kläder. Okänt id → standardavataren. */
export function avatarBakSvg(avatarId) {
  const id = AVATARS[avatarId] || isBuyableAvatar(avatarId) ? avatarId : DEFAULT_AVATAR;
  // Konsten är inte laddad än: siluetten, som är likadan bakifrån. Utan
  // data-av-vantar – annars byts den ut mot FRAMSIDAN när konsten kommer.
  if (!CHARACTERS[id]) return avatarSvg(id).replace(/ data-av-vantar="[^"]*"/, "");
  const art = BAK_FIGURER[id] || autoBaksida(CHARACTERS[id].art, { huvud: BAK_HUVUD[id] });
  return svg(STYLE.viewBox, "xMidYMid", `${avatarName(id)} bakifrån`, art, CHARACTERS[id]);
}

/**
 * Hur plagget ritas bakifrån:
 *   "egen"    handritad baksida
 *   "samma"   ser likadant ut som framifrån
 *   "speglad" framsidan spegelvänd
 *   null      syns inte bakifrån (ansiktssaker) eller är inget känt plagg
 */
export function plaggBakSort(id) {
  const it = getItem(id);
  if (!it || it.category !== "klader" || !LAGER.includes(it.slot)) return null;
  if (BAK_PLAGG[id]) return "egen";
  return SAMMA_BAK.has(id) ? "samma" : "speglad";
}

/** Fristående SVG av plagget bakifrån, eller null (syns inte / saknar konst). */
export function plaggBakSvg(id) {
  const sort = plaggBakSort(id);
  const w = BAK_PLAGG[id] || WEARABLES[id];
  if (!sort || !w) return null;
  const art = sort === "speglad" ? spegla(w.art, w.viewBox.split(" ")[2]) : w.art;
  return svg(w.viewBox, w.par, getItem(id).name, art, w);
}

/**
 * Slot-boxens ändring bakifrån (inline, så att styles.css inte växer):
 *   hand – speglad: 100 − 65 − 32 = 3 % från vänster
 *   rygg – hänger från axlarna. Framifrån döljer huvudet plaggets överkant,
 *          men här ligger det överst och måste börja nedanför nacken. Vingar och
 *          säck har egna boxar (ankare) som redan sitter rätt.
 */
function boxStil(it, ankare) {
  if (it.slot === "hand") return ` style="left:3%"`;
  if (it.slot === "rygg" && !ankare) return ` style="top:39%"`;
  return "";
}

function plaggSpan(it) {
  const ankare = wearableAnchor(it.id);
  const cls = `af-wear af-${it.slot}${ankare ? ` af-anchor-${ankare}` : ""}`;
  return `<span class="${cls}"${boxStil(it, ankare)}>${plaggBakSvg(it.id) || it.emoji}</span>`;
}

/**
 * HTML för avataren bakifrån med burna kläder – samma argument som avatarMarkup.
 * @param {string} avatarId
 * @param {string[]} [equipped] id:n på burna klädsaker (studentData.avatarItems)
 */
export function avatarBakMarkup(avatarId, equipped = []) {
  const burna = (equipped || []).filter(plaggBakSort).map(getItem);
  const lager = LAGER.map((slot) => burna.filter((it) => it.slot === slot).map(plaggSpan).join("")).join("");
  return `<span class="avatar-figure avatar-bak"><span class="af-base">${avatarBakSvg(avatarId)}</span>${lager}</span>`;
}
