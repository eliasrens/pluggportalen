// ============================================================================
// Lärarsidan, förslag (#986): alla spel som finns i dag. Listan LÄSES ur appens
// egna register (src/gamemode-visibility.js), den är inte avskriven. Havshoppet
// läggs till för hand bara så länge epic #965 inte är släppt i den här grenen;
// när raden finns i registret används den i stället.
// ============================================================================

import { GAMEMODES, ALL_MODES, TOGGLABLE_MODULES } from "../../src/gamemode-visibility.js";
import { klassOmraden } from "./data.js";

const HAVSHOPPET = { id: "havshoppet", name: "Havshoppet", emoji: "🌊", sub: "Hoppa på rätt svar och ta dig ut på havet" };

const MODULTEXT = {
  plugga: "Klassens områden och spelen i dem", lasresan: "Läsning på elevens nivå, 1–10", shop: "Kläder, möbler och djur för mynt",
  hittaratt: "Hitta platser på kartan", ekvationsresan: "Ekvationer steg för steg", brakresan: "Bråk i äventyrsform",
  schack: "Lektioner, pussel och partier", matchdagen: "Fotboll där rätt svar ger mål",
};
/** Delarna i elevernas meny. optIn = av tills läraren slår på dem. */
export const DELAR = TOGGLABLE_MODULES.map((m) => ({ id: m.id, namn: m.label, ikon: m.ikon, text: MODULTEXT[m.id] || "", optIn: !!m.optIn }));

const lagen = ALL_MODES.some((m) => m.id === HAVSHOPPET.id) ? ALL_MODES
  : [...GAMEMODES.flatMap((m) => (m.id === "rakna" ? [m, HAVSHOPPET] : [m])), ...ALL_MODES.filter((m) => !GAMEMODES.includes(m))];
/** Spelen inne i Plugga: övningarna och äventyren. */
export const SPEL = lagen.map((m) => ({
  id: m.id, ikon: m.emoji, spel: true, text: m.sub,
  namn: m.name.replace(/^Äventyr: /, ""), aventyr: m.id.startsWith("aventyr:"),
})).map((m) => (m.aventyr ? { ...m, text: "Äventyr med områdets frågor" } : m));

export const ALLA = [...DELAR, ...SPEL];
export const hittaSpel = (id) => ALLA.find((x) => x.id === id) || null;

const KRAV = { rakna: "tal", tidsjakt: "tidslinje", amneslasning: "texter" };
/** Klassens områden som har innehåll för spelet (samma idé som availableGamemodes). */
export const spelOmraden = (klassId, spel) => klassOmraden(klassId).filter((o) => !KRAV[spel.id] || o.har.includes(KRAV[spel.id]));

/** Det som är påslaget från början i varje klass, utöver det som alltid är på. */
const PASLAGET = { "4A": ["schack", "hittaratt"], "4B": ["schack", "ekvationsresan"], "5A": ["ekvationsresan", "matchdagen"], "5B": ["hittaratt"] };
const DOLT = { "4B": ["memory", "aventyr:spokjakten"], "5A": ["memory"] };

export function arPa(S, id, klassId = S.klass) {
  const x = hittaSpel(id);
  if (x.spel) return spelOmraden(klassId, x).some((o) => syns(S, id, o.id, klassId));
  return S.av[`${klassId}/${id}`] ?? (!x.optIn || PASLAGET[klassId].includes(id));
}
/** Syns spelet på ett visst område? */
export const syns = (S, id, omr, klassId = S.klass) => S.av[`${klassId}/${id}/${omr}`] ?? !(DOLT[klassId] || []).includes(id);

/** Kort läge till raden för spelen i Plugga: "3 områden", "2 av 3 områden" eller "Dolt". Delarna i menyn har bara på/av. */
export function lage(S, x) {
  if (!x.spel) return "";
  const o = spelOmraden(S.klass, x), n = o.filter((a) => syns(S, x.id, a.id)).length;
  if (!n) return "Dolt";
  return n < o.length ? `${n} av ${o.length} områden` : n === 1 ? "1 område" : `${n} områden`;
}

/** Live-spelen startas under Live och har inget på/av per klass (src/live/formats/index.js). */
export const LIVESPEL = ["Klassmatchen", "Snilleblixten", "Guldrushen", "Datakuppen", "Meteorstormen", "Kurragömma"];
