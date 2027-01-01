// ============================================================================
// Rigg för äventyrsmotorn (#954): kör src/adventure/engine.js på riktigt i node.
// Bygger vidare på prov-mini-dom.js med det scenerna rör: innerHTML (enkel
// tolkning), #id-väljare, isConnected och scenmått. Bildrutorna drivs för hand
// med ruta(), tangenter och pekningar skickas med tangent()/pek().
//   const rig = await skapaRigg();  … rig.starta({ theme });  … rig.stada();
// ============================================================================

import { El, Handelse } from "./prov-mini-dom.js";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./firebase-stub-loader.js";

/** MutationObserver för childList, med svaret i en mikrouppgift som i webbläsaren. */
function skapaObserver(doc) {
  const alla = new Set();
  doc._andrad = (nod) => alla.forEach((o) => o._andrad(nod));
  return class {
    constructor(fn) { this.fn = fn; this.mal = []; this.vantar = false; }
    observe(nod, { subtree = false } = {}) { this.mal.push({ nod, subtree }); alla.add(this); }
    disconnect() { this.mal = []; alla.delete(this); }
    _andrad(nod) {
      if (this.vantar || !this.mal.some((m) => m.nod === nod || (m.subtree && m.nod.contains(nod)))) return;
      this.vantar = true;
      queueMicrotask(() => { this.vantar = false; if (this.mal.length) this.fn([]); });
    }
  };
}

const TOMMA = new Set(["br", "img", "hr", "input", "path", "rect", "circle", "ellipse", "line", "use", "stop"]);

class SpelEl extends El {
  constructor(doc, tag) {
    super(doc, tag);
    this.style = { setProperty: (k, v) => { this.style[k] = v; }, removeProperty: (k) => { delete this.style[k]; } };
    this.clientWidth = 800;
    this.clientHeight = 600;
    this.offsetTop = 0;
    this.offsetHeight = 60;
    this.dataset = new Proxy({}, {
      get: (_, k) => this.getAttribute(`data-${k}`) ?? undefined,
      set: (_, k, v) => { this.setAttribute(`data-${k}`, v); return true; },
    });
  }
  get content() { return this; } // <template>, för el() i ui.js
  get firstElementChild() { return this.children[0] || null; }
  get isConnected() { return this.ownerDocument.body.contains(this); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; }
  querySelectorAll(sel) {
    if (!sel.startsWith("#")) return super.querySelectorAll(sel);
    const ut = [];
    const ga = (n) => n.children.forEach((c) => { if (c.getAttribute("id") === sel.slice(1)) ut.push(c); ga(c); });
    ga(this);
    return ut;
  }
  get innerHTML() { return this._html || ""; }
  set innerHTML(html) {
    this._html = String(html);
    this.replaceChildren();
    const stack = [this];
    for (const m of this._html.matchAll(/<(\/?)([a-z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/gi)) {
      const topp = stack[stack.length - 1];
      if (m[5] !== undefined) { topp.append(m[5]); continue; }
      if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
      const barn = new SpelEl(this.ownerDocument, m[2]);
      for (const a of m[3].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) {
        if (a[1] === "hidden") barn.hidden = true;
        else if (a[1] === "style") a[2].split(";").forEach((d) => { const [k, v] = d.split(":"); if (v) barn.style[k.trim()] = v.trim(); });
        else barn.setAttribute(a[1], a[2] ?? "");
      }
      topp.append(barn);
      if (!m[4] && !TOMMA.has(m[2].toLowerCase())) stack.push(barn);
    }
  }
}

export async function skapaRigg({ engine = "../../src/adventure/engine.js" } = {}) {
  installeraFirebaseStubbe();
  installeraWebbStubbe();
  const { startAdventure } = await import(engine);

  const namn = ["document", "window", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "getComputedStyle"];
  const forr = namn.map((n) => globalThis[n]);
  const doc = Object.assign(new El(null, "document"), { createElement: (t) => new SpelEl(doc, t), activeElement: null });
  doc.body = new SpelEl(doc, "body");
  const fonster = new SpelEl(doc, "window");
  fonster.setTimeout = () => 0;
  fonster.location = { hash: "" };
  let ko = new Map();
  let nr = 0;
  let nu = 1000;
  globalThis.document = doc;
  globalThis.MutationObserver = skapaObserver(doc);
  globalThis.window = fonster;
  globalThis.getComputedStyle = (el) => ({ getPropertyValue: (namn) => el.style[namn] || "" }); // ingen css i testerna
  globalThis.requestAnimationFrame = (fn) => { ko.set(++nr, fn); return nr; };
  globalThis.cancelAnimationFrame = (id) => ko.delete(id);

  const rig = {
    doc,
    fonster,
    mount: null,
    /** Starta ett äventyr. rig.svara(res) svarar på den öppna frågan. */
    starta(o) {
      rig.mount = doc.createElement("div");
      doc.body.replaceChildren(rig.mount);
      const questions = { askNext: () => new Promise((los) => { rig.los = los; }) };
      rig.spel = startAdventure({ mount: rig.mount, questions, player: { avatarHtml: "<i>figur</i>" }, ...o });
      return rig.spel;
    },
    tryckStarta: () => rig.mount.querySelector("#adv-go").click(),
    los: null,
    steg: 40, // ms per bildruta
    async svara(res) {
      rig.los(res);
      rig.los = null;
      await new Promise((r) => setImmediate(r));
    },
    ruta(n = 1) {
      for (let i = 0; i < n; i++) {
        const nuvarande = [...ko.values()];
        ko = new Map();
        nu += rig.steg;
        nuvarande.forEach((fn) => fn(nu));
      }
    },
    vantandeRutor: () => ko.size,
    tangent: (key, typ = "keydown") => fonster.dispatchEvent(new Handelse(typ, { key })),
    pek: (mal, typ, x, y) => mal.dispatchEvent(new Handelse(typ, { pointerId: 1, clientX: x, clientY: y })),
    lyssnare: (el) => Object.values(el._ls).reduce((s, l) => s + l.length, 0),
    stada() { namn.forEach((n, i) => { globalThis[n] = forr[i]; }); },
  };
  return rig;
}
