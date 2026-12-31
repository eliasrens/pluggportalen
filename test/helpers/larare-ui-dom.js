// ============================================================================
// Gemensam grund för testen av lärarsidans byggstenar (#993): mini-DOM:en, klick
// och tangenter. `lage.ui` är byggstenarna när testen körs, och `lage.smalt = true`
// betyder under 1 100 px. Används av larare-ui-delar och larare-ui-detaljyta.
// ============================================================================

import { after, before, beforeEach } from "node:test";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./firebase-stub-loader.js";
import { El, Handelse, installeraDom } from "./prov-mini-dom.js";

export const lage = { ui: null, doc: null, smalt: false };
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

/** Anropas en gång överst i testfilen. Varje test börjar med en tom sida där inget lyssnar. */
export function installera() {
  let dom;
  before(async () => {
    installeraFirebaseStubbe();
    dom = installeraDom();
    const doc = lage.doc = dom.doc;
    Object.defineProperty(El.prototype, "isConnected", { configurable: true, get() { return doc.body.contains(this); } });
    El.prototype.scrollIntoView = () => {};
    Object.assign(globalThis.window, { scrollY: 0, scrollTo() {} });
    Object.assign(globalThis, { matchMedia: () => ({ matches: lage.smalt }), innerHeight: 900 });
    installeraWebbStubbe();
    lage.ui = await import("../../src/larare-ui/index.js");
  });
  after(() => dom.avinstallera());
  beforeEach(() => { lage.smalt = false; lage.doc.body.replaceChildren(); lage.doc.activeElement = null; lage.doc._ls = {}; });
}
