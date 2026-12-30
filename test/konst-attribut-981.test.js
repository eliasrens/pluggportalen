// ============================================================================
// Tester: konsten är giltig SVG (#981)
// Spelen läser figuren som strikt SVG. Står ett attribut två gånger på samma
// element går den inte att läsa, och figuren ritas utan några kläder alls.
// Dubbletten syns sällan i källan: LINE och THIN (art-style.js) har redan stroke,
// så `stroke="#fff" ${THIN}` ger två. Därför kollas konsten på två sätt:
//   1. färdig: allt som går att köpa, bära och vara, fram och bak, och all konst
//      som ligger färdig i konstfilernas exporter
//   2. källan: varje tagg i alla filer under src/, med konstanterna insatta. Tar
//      konsten som byggs av funktioner (äventyr, världar, pokaler …)
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CATEGORIES, SHOP_ITEMS } from "../src/shop-items.js";
import { wearableSvg } from "../src/art-wearables.js";
import { categorySvg, itemSvg, loadCollectionArt } from "../src/art-items.js";
import { AVATARS, CHARACTERS, avatarKonstKlar, avatarMarkup, avatarSvg, buyableAvatars } from "../src/avatars.js";
import { EVOLUTIONS, characterSvg } from "../src/art-characters.js";
import { avatarBakMarkup, avatarBakSvg, plaggBakSvg } from "../src/avatar-bak/avatar-bak.js";

const SRC = new URL("../src/", import.meta.url);
const jsFiler = readdirSync(SRC, { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => f.endsWith(".js")).sort();

/** Namnen som står mer än en gång i listan. */
const dubbla = (namn) => [...new Set(namn.filter((n, i) => namn.indexOf(n) !== i))];

/** Fel i färdig SVG/HTML: "<path> stroke: <hela taggen>". */
function felIMarkup(markup) {
  const fel = [];
  for (const [tagg, namn, attr] of markup.matchAll(/<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g)) {
    const bara = attr.replace(/"[^"]*"|'[^']*'/g, '""');
    const tva = dubbla([...bara.matchAll(/([\w:-]+)\s*=/g)].map((m) => m[1]));
    if (tva.length) fel.push(`<${namn}> ${tva.join(", ")}: ${tagg}`);
  }
  return fel;
}

// --- Källan -------------------------------------------------------------------

/** Slutet på ett ${…} som börjar i i (efter "${"). */
function uttryckSlut(s, i) {
  for (let djup = 1; i < s.length; i++) {
    if (s[i] === "{") djup++;
    else if (s[i] === "}" && --djup === 0) return i;
  }
  return s.length;
}

/** Konstanterna i en fil som bara är attribut: `const LINE = \`stroke="…" …\``. */
const attributKonstanter = (kod) =>
  new Map([...kod.matchAll(/\b(?:const|let)\s+([\w$]+)\s*=\s*`(\s*[a-z][\w-]*="[^`]*)`/g)].map((m) => [m[1], m[2]]));

const attributNamn = (text) => [...text.replace(/\$\{[^}]*\}/g, "").replace(/"[^"]*"/g, '""').matchAll(/([\w:-]+)=""/g)].map((m) => m[1]);

/** Attributen i ett ${…} mellan attributen: en konstant, eller strängar i ett villkor (högst en gren gäller). */
function uttryckNamn(uttryck, konstanter) {
  const u = uttryck.trim();
  if (konstanter.has(u)) return attributNamn(konstanter.get(u));
  const grenar = [...u.matchAll(/`([^`]*)`|'([^']*)'/g)].map((m) => attributNamn(m[1] ?? m[2]));
  const namngivna = [...u.matchAll(/[\w$]+/g)].filter((m) => konstanter.has(m[0])).map((m) => attributNamn(konstanter.get(m[0])));
  return [...new Set([...grenar, ...namngivna].flat())];
}

/** Fel i källkod: varje `<tagg …>` med konstanterna insatta. */
function felIKalla(kod, delade) {
  const konstanter = new Map([...delade, ...attributKonstanter(kod)]);
  const s = kod.replace(/([`'"])\s*\+\s*(?:\/\/[^\n]*\n\s*)?\1/g, ""); // "<rect …" + "…/>" är en tagg
  const fel = [];
  for (const m of s.matchAll(/<([a-zA-Z][\w-]*)(?=[\s$])/g)) {
    const namn = [];
    let i = m.index + m[0].length, ord = "", iVarde = false, klar = false;
    for (; i < s.length && i < m.index + 6000; i++) {
      if (s[i] === "$" && s[i + 1] === "{") {
        const slut = uttryckSlut(s, i + 2);
        if (!iVarde) namn.push(...uttryckNamn(s.slice(i + 2, slut), konstanter));
        i = slut;
        ord = "";
      } else if (s[i] === '"') {
        if (!iVarde && ord.endsWith("=")) namn.push(ord.slice(0, -1));
        iVarde = !iVarde;
        ord = "";
      } else if (iVarde) continue;
      else if (s[i] === ">") { klar = true; break; }
      else if (s[i] === "`" || s[i] === ";") break; // inte en hel tagg
      else ord = /[\w:=-]/.test(s[i]) ? ord + s[i] : "";
    }
    const tva = klar ? dubbla(namn) : [];
    if (tva.length) fel.push(`<${m[1]}> ${tva.join(", ")}: ${s.slice(m.index, i + 1)}`);
  }
  return fel;
}

const las = (f) => readFileSync(new URL(f, SRC), "utf8");
/** De exporterade konstanterna (LINE, THIN …): de sätts in i andra filers taggar. */
const DELADE = new Map(jsFiler.flatMap((f) => {
  const kod = las(f);
  return [...attributKonstanter(kod)].filter(([namn]) => new RegExp(`export const ${namn}\\b`).test(kod));
}));

// --- Testerna -------------------------------------------------------------------

test("kollen hittar dubbletter, både i färdig SVG och i källan", () => {
  assert.equal(felIMarkup('<path d="M0 0" stroke="#fff" stroke="#000" stroke-width="2"/>').length, 1);
  assert.deepEqual(felIMarkup('<path d="M0 0" stroke="#fff" stroke-width="2"/><g fill="a"><path fill="b"/></g>'), []);
  assert.ok(DELADE.has("LINE") && DELADE.has("THIN"));
  assert.equal(felIKalla('`<path d="M${x} 0" stroke="#fff" ${THIN}/>`', DELADE).length, 1, "konstanten");
  assert.equal(felIKalla('`<rect x="1" ` +\n `fill="a" ${b ? `fill="c"` : ""}/>`', DELADE).length, 1, "delad sträng och villkor");
  assert.deepEqual(felIKalla('`<path d="M${x} 0" fill="${a ? "b" : "c"}" ${THIN}/>`', DELADE), []);
  assert.deepEqual(felIKalla("`<g ${a ? 'class=\"b\"' : 'class=\"c\"'}>`", DELADE), [], "bara en gren gäller");
});

test("allt som går att köpa, bära och vara: inget element har samma attribut två gånger", async () => {
  await Promise.all([avatarKonstKlar(), loadCollectionArt()]);
  const allt = new Map();
  for (const { id, category } of SHOP_ITEMS) {
    allt.set(`${id}, plagg`, wearableSvg(id));
    allt.set(`${id}, plagg bakifrån`, plaggBakSvg(id));
    if (category === "klader") {
      allt.set(`${id}, på figur`, avatarMarkup("fox", [id]));
      allt.set(`${id}, på figur bakifrån`, avatarBakMarkup("fox", [id]));
    }
    for (let i = 0; i < 4; i++) {
      allt.set(`${id}, riktning ${i}`, itemSvg(id, { rot: i }));
      allt.set(`${id}, steg ${i}`, itemSvg(id, { steg: i }));
    }
  }
  const figurer = [...Object.keys(AVATARS), ...buyableAvatars().map((a) => a.id)];
  for (const id of figurer) {
    assert.ok(CHARACTERS[id], `${id}: konsten är laddad`);
    allt.set(`${id}, figur`, avatarSvg(id));
    allt.set(`${id}, figur bakifrån`, avatarBakSvg(id));
  }
  for (const [id, { maxStage, branches }] of Object.entries(EVOLUTIONS)) {
    for (let stage = 1; stage <= maxStage; stage++) {
      for (const branch of [null, ...(Array.isArray(branches) ? branches.map((b) => b.id ?? b) : Object.keys(branches || {}))]) {
        allt.set(`${id}, steg ${stage} ${branch}`, characterSvg(id, { stage, branch }));
      }
    }
  }
  for (const { id } of CATEGORIES) allt.set(`kategorin ${id}`, categorySvg(id));

  const ritade = [...allt].filter(([, svg]) => svg);
  assert.ok(ritade.length > 500, `bara ${ritade.length} bilder: konsten laddades inte`);
  const fel = ritade.flatMap(([namn, svg]) => felIMarkup(svg).map((f) => `${namn}: ${f}`));
  assert.deepEqual(fel, []);
});

test("konstfilernas färdiga konst: inget element har samma attribut två gånger", async () => {
  const filer = jsFiler.filter((f) => /^(art-|jul\/|halloween\/|avatar-bak\/)/.test(f));
  const fel = [];
  let antal = 0;
  for (const f of filer) {
    const sedda = new Set();
    (function ga(varde, namn) {
      if (typeof varde === "string") {
        if (!varde.includes("<")) return;
        antal++;
        fel.push(...felIMarkup(varde).map((x) => `${f} ${namn}: ${x}`));
      } else if (varde && typeof varde === "object" && !sedda.has(varde)) {
        sedda.add(varde);
        for (const [k, v] of Object.entries(varde)) ga(v, `${namn}.${k}`);
      }
    })({ ...(await import(new URL(f, SRC))) }, "");
  }
  assert.ok(antal > 500, `bara ${antal} teckningar`);
  assert.deepEqual(fel, []);
});

test("källan i src/: ingen tagg får samma attribut två gånger", () => {
  const fel = jsFiler.flatMap((f) => felIKalla(las(f), DELADE).map((x) => `${f}: ${x}`));
  assert.deepEqual(fel, []);
});
