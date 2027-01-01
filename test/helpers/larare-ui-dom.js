// ============================================================================
// Gemensam grund för testen av lärarsidans byggstenar (#993): mini-DOM:en, klick
// och tangenter. `lage.smalt = true` betyder under 1 100 px.
// Används av larare-ui-delar.test.js och larare-ui-detaljyta.test.js.
// ============================================================================

import { after, beforeEach } from "node:test";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./firebase-stub-loader.js";
import { El, Handelse, installeraDom } from "./prov-mini-dom.js";

export const lage = { doc: null, smalt: false };
export const klick = (el, detail = 1) => el.dispatchEvent(new Handelse("click", { detail }));
/** Tangenten når först elementet och sedan dokumentet, som i webbläsaren. */
export const tryck = (key, el = lage.doc.activeElement) => {
  const e = new Handelse("keydown", { key });
  el.dispatchEvent(e);
  for (const fn of [...(lage.doc._ls.keydown || [])]) fn(e);
  return e;
};
export const lugn = () => new Promise((r) => setTimeout(r, 0));
export const paSidan = (el) => { lage.doc.body.replaceChildren(el); return el; };

/** Anropas en gång överst i testfilen och svarar { ui, doc }. Varje test börjar med en tom sida där inget lyssnar. */
export async function installera() {
  installeraFirebaseStubbe();
  const dom = installeraDom(), doc = lage.doc = dom.doc;
  Object.defineProperty(El.prototype, "isConnected", { configurable: true, get() { return doc.body.contains(this); } });
  El.prototype.scrollIntoView = () => {};
  Object.assign(globalThis.window, { scrollY: 0, scrollTo() {} });
  Object.assign(globalThis, { matchMedia: () => ({ matches: lage.smalt }), innerHeight: 900, getComputedStyle: () => ({ getPropertyValue: () => "" }) });
  doc.body.style.setProperty = () => {};
  installeraWebbStubbe();
  after(() => dom.avinstallera());
  beforeEach(() => { lage.smalt = false; doc.body.replaceChildren(); doc.activeElement = null; doc._ls = {}; });
  return { ui: await import("../../src/larare-ui/index.js"), doc };
}
