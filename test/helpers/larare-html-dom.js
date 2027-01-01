// ============================================================================
// Mini-DOM:en med HTML (#997): lärarsidornas formulär är skrivna som HTML-strängar
// (el() i teacher-shared.js), och dem kan prov-mini-dom.js inte läsa. Här läggs till
// innerHTML, <template>, checked och value ur HTML:en, och väljare med #id, :checked,
// :not([…]) och mellanslag. Räcker för formulären i Säsong och Lärarkonton, inte mer.
// Används i stället för larare-ui-dom.js: const { ui, doc } = await installeraHtml();
// ============================================================================

import { installera } from "./larare-ui-dom.js";
import { El } from "./prov-mini-dom.js";

const TOMMA = new Set(["input", "br", "img", "path", "circle", "ellipse", "rect", "line"]);
const TECKEN = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&nbsp;": " " };
const avkoda = (s) => s.replace(/&(?:amp|lt|gt|quot|nbsp);/g, (t) => TECKEN[t]);

function tolka(html, rot) {
  const vag = [rot];
  for (const [bit, slut, tag, attr, sjalv] of html.matchAll(/<(\/?)([a-z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|[^<]+/gi)) {
    if (!tag) vag.at(-1).append(avkoda(bit));
    else if (slut) vag.pop();
    else {
      const e = rot.ownerDocument.createElement(tag);
      for (const [, k, v = ""] of attr.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) e.setAttribute(k, avkoda(v));
      vag.at(-1).append(e);
      if (!sjalv && !TOMMA.has(tag.toLowerCase())) vag.push(e);
    }
  }
}

/** En del av en väljare, utan mellanslag. */
function passar(el, del) {
  const inte = [...del.matchAll(/:not\(([^)]*)\)/g)].map((m) => m[1]);
  let s = del.replace(/:not\([^)]*\)/g, "");
  if (s.includes(":checked") && !el.checked) return false;
  s = s.replace(":checked", "").replace(/#([\w-]+)/g, '[id="$1"]');
  if (inte.some((n) => (n === "[hidden]" ? el.hidden : passar(el, n)))) return false;
  const tag = /^[a-z][\w-]*/i.exec(s)?.[0];
  if (tag && el.tagName !== tag.toUpperCase()) return false;
  const rest = s.replace(/\[[^\]]*\]/g, "");
  if ([...rest.matchAll(/\.([\w-]+)/g)].some(([, k]) => !el.classList.contains(k))) return false;
  return [...s.matchAll(/\[([\w-]+)(?:="?([^"\]]*)"?)?\]/g)].every(([, k, v]) => el.hasAttribute(k) && (v === undefined || el.getAttribute(k) === v));
}
const matchar = (el, valjare) => valjare.split(",").some((s) => {
  const delar = s.trim().split(/\s+/);
  if (!passar(el, delar.pop())) return false;
  let x = el.parentNode;
  while (delar.length) {
    while (x instanceof El && !passar(x, delar.at(-1))) x = x.parentNode;
    if (!(x instanceof El)) return false;
    delar.pop();
    x = x.parentNode;
  }
  return true;
});

/** Anropas en gång överst i testfilen, som installera(). */
export async function installeraHtml() {
  const satt = El.prototype.setAttribute;
  Object.assign(El.prototype, {
    setAttribute(k, v) {
      satt.call(this, k, v);
      if (k === "value" || k === "type") this[k] = String(v);
      if (k === "checked" || k === "hidden" || k === "disabled") this[k] = true;
    },
    querySelectorAll(sel) {
      const ut = [];
      const ga = (n) => { for (const c of n.children) { if (matchar(c, sel)) ut.push(c); ga(c); } };
      ga(this);
      return ut;
    },
    matches(sel) { return matchar(this, sel); },
    closest(sel) { for (let x = this; x instanceof El; x = x.parentNode) if (matchar(x, sel)) return x; return null; },
    select() {},
  });
  Object.defineProperty(El.prototype, "innerHTML", { configurable: true, set(v) { this.replaceChildren(); tolka(String(v), this); } });
  Object.defineProperty(El.prototype, "content", { configurable: true, get() { return this; } }); // <template>
  Object.defineProperty(El.prototype, "firstElementChild", { configurable: true, get() { return this.children[0] || null; } });
  Object.defineProperty(El.prototype, "firstChild", { configurable: true, get() { return this.childNodes[0] || null; } });
  return installera();
}
