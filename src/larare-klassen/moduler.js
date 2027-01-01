// ============================================================================
// Pluggporten – Klassen: slå på och av en del för klassen (#995)
// ----------------------------------------------------------------------------
// Vad eleverna ser och Hur går det? (Slå på) sparar en del i taget: en skrivning per
// ändring, med hela klassens lista som i data.setClassHiddenModules. Delar som är av som
// standard står i enabledModules, de andra i hiddenModules (#412, #605). Snabba klick
// sparas i tur och ordning, så att ingen ändring skriver över en annan.
// ============================================================================

import * as data from "../data.js";
import { TOGGLABLE_MODULES, normalizeEnabledModules, normalizeHiddenModules } from "../gamemode-visibility.js";
import { iTur } from "./tur.js";

const utan = (lista, id) => lista.filter((x) => x !== id);

/** Är delen på för klassen? */
export function modulPa(cls, m) {
  const dold = normalizeHiddenModules(cls.hiddenModules).includes(m.id);
  return !dold && (!m.optIn || normalizeEnabledModules(cls.enabledModules).includes(m.id));
}

/** Klassens nya { hidden, enabled } när delarna i andringar ({ id: true | false }) slås på eller av. Resten är orörd. */
export function nyaModuler(cls, andringar) {
  let hidden = normalizeHiddenModules(cls.hiddenModules), enabled = normalizeEnabledModules(cls.enabledModules);
  for (const m of TOGGLABLE_MODULES) {
    if (!Object.hasOwn(andringar, m.id)) continue;
    const pa = andringar[m.id];
    if (m.optIn) enabled = pa ? [...utan(enabled, m.id), m.id] : utan(enabled, m.id);
    if (pa) hidden = utan(hidden, m.id);
    else if (!m.optIn) hidden = [...utan(hidden, m.id), m.id];
  }
  return { hidden, enabled };
}

/** Spara ändringarna för klassen (en skrivning) och uppdatera cls. vid = det läraren tryckte på (iTur). */
export function sattModuler(cls, andringar, vid) {
  const vad = TOGGLABLE_MODULES.filter((m) => Object.hasOwn(andringar, m.id)).map((m) => `${m.label} ${andringar[m.id] ? "på" : "av"}`).join(", ");
  return iTur(cls, async () => {
    const { hidden, enabled } = nyaModuler(cls, andringar);
    cls.hiddenModules = await data.setClassHiddenModules(cls.id, hidden, enabled);
    cls.enabledModules = enabled;
  }, { vad, vid });
}
