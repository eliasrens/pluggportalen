// ============================================================================
// Rigg för läxans gångertabell (#969): elevens vy (lxe-bilagor.js → lxe-tabell.js),
// sparningen, mynten och bevakningen på riktigt i node, mot minnes-Firestore.
// Bara Firebase Auth och själva Havshoppet är attrapper:
//   rig.spel            det senast startade spelet: svara(ratt), sluta(), stadat
//   rig.loggaIn(uid)    byter elev i Auth, som på en delad dator
//   rig.setDoc = fn     körs före varje setDoc (kasta ett fel, vänta …)
//   rig.starta = fn     körs före spelets start (kasta ett fel, vänta …)
// ============================================================================

import { register } from "node:module";
import { Handelse } from "./prov-mini-dom.js";
import { skapaRigg } from "./aventyr-rig.js";
import { installeraMinnesFirestore } from "./minnes-firestore-loader.js";

const CDN = "https://www.gstatic.com/firebasejs/10.12.2/";
const MINNE = new URL("../../preview/mina-klasser-stubs/fb-firestore.js", import.meta.url).href;
const modul = (kod) => `data:text/javascript,${encodeURIComponent(kod)}`;

const FIRESTORE = modul(`export * from ${JSON.stringify(MINNE)};
import { setDoc as skriv } from ${JSON.stringify(MINNE)};
export async function setDoc(...a) { await globalThis.__laxRig.setDoc?.(...a); return skriv(...a); }`);
const AUTH = modul(`const ingenting = () => {};
export const getAuth = () => globalThis.__laxRig.auth;
export const onAuthStateChanged = (a, cb) => { a.cb = cb; };
export async function signOut(a) { a.currentUser = null; await a.cb(null); }
export { ingenting as setPersistence, ingenting as signInWithEmailAndPassword, ingenting as createUserWithEmailAndPassword };
export const browserLocalPersistence = 0, browserSessionPersistence = 0, indexedDBLocalPersistence = 0;`);
const SPEL = modul("export const startaHavshoppet = (o) => globalThis.__laxRig.startaHavshoppet(o);");

export async function skapaLaxRigg() {
  const fs = await installeraMinnesFirestore();
  fs.Timestamp.prototype.valueOf = function () { return this.toMillis(); }; // bevakningens frågor jämför tider, som i SDK:t
  globalThis.__laxRig = { auth: { currentUser: null } };
  register(modul(`
export async function resolve(spec, ctx, next) {
  if (spec === ${JSON.stringify(`${CDN}firebase-firestore.js`)}) return { shortCircuit: true, url: ${JSON.stringify(FIRESTORE)} };
  if (spec === ${JSON.stringify(`${CDN}firebase-auth.js`)}) return { shortCircuit: true, url: ${JSON.stringify(AUTH)} };
  if (spec.endsWith("/hopp/hopp-spel.js")) return { shortCircuit: true, url: ${JSON.stringify(SPEL)} };
  return next(spec, ctx);
}`));
  const dom = await skapaRigg(); // laddar auth.js, därför efter kroken
  Object.assign(dom.doc, { getElementById: () => null, head: dom.doc.createElement("head") });
  dom.doc.head.appendChild = (lank) => setImmediate(() => lank.dispatchEvent(new Handelse("load")));

  const rig = Object.assign(globalThis.__laxRig, {
    fs, dom, spel: null, setDoc: null, starta: null,
    async startaHavshoppet(o) {
      const vantar = dom.doc.createElement("div");
      o.mount.replaceChildren(vantar);
      await rig.starta?.(o);
      if (vantar.parentNode !== o.mount) return null; // som hopp-spel.js: något annat har tagit platsen
      const s = { ratt: 0, langst: 0, rekord: 7 };
      const yta = dom.doc.createElement("div");
      yta.className = "adventure-stage hopp";
      const spel = {
        o, stadat: false, spel: s,
        stada() { spel.stadat = true; yta.remove(); },
        svara(ratt) {
          if (spel.stadat) return;
          if (ratt) { s.ratt++; s.langst++; s.rekord = Math.max(s.rekord, s.langst); }
          o.paSvar({ ratt, fraga: {}, spel: s });
        },
        sluta() { spel.stada(); o.paSluta(s); },
      };
      o.mount.replaceChildren(yta);
      return (rig.spel = spel);
    },
    async loggaIn(uid) {
      rig.auth.currentUser = uid && { uid, getIdTokenResult: async () => ({ claims: {} }) };
      await rig.auth.cb(rig.auth.currentUser);
    },
    /** Vänta in minnes-Firestore och löften: varv i händelseslingan, inte tid, så att en upptagen dator inte stör. */
    async vanta(varv = 25) {
      for (let i = 0; i < varv; i++) await new Promise((klar) => setTimeout(klar, 2));
    },
  });
  return rig;
}
