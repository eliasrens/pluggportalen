// ============================================================================
// Sidorna under Undervisning (#996): det som gick sönder i första testrundan.
//   • Avslutade prov kallas inte rättade
//   • projektorvyn för läxor har stil på alla sina delar
//   • "Rätt svar" på det ljusa pappret i rättningen klarar AA
//   • Ändra nämnare säger till när dialogen stängs, så att knappen får fokus
//   • förhandsvisningens Firestore sparar ett Date som en Timestamp
// Ren Node: node --test test/undervisning-996.test.js
// ============================================================================

import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { avslutadeText } from "../src/prov/prov-tillfalle-logik.js";

const las = (fil) => readFileSync(new URL(`../${fil}`, import.meta.url), "utf8");

it("Avslutade: antalet stängda prov, även de som aldrig har rättats", () => {
  assert.equal(avslutadeText(1), "1 stängt prov");
  assert.equal(avslutadeText(2), "2 stängda prov");
});

it("projektorvyn för läxor: varje klass i koden har en regel", () => {
  const css = las("src/styles/59-laxor-larare.css");
  const klasser = new Set([...las("src/laxor/larare/laxl-visa.js").matchAll(/class="([^"$]+)"/g)].flatMap((m) => m[1].split(" ")).filter((k) => k.startsWith("lxl-")));
  assert.ok(klasser.has("lxl-knappar"));
  for (const k of klasser) if (k !== "lxl-plugga-namn") assert.match(css, new RegExp(`\\.${k}(?![\\w-])`), `.${k} saknar stil`); // namnet fylls bara i av koden
});

it("Rätt svar i rättningen: kontrasten är minst 4,5", () => {
  const varde = (fil, namn) => las(fil).match(new RegExp(`${namn}: #([0-9a-f]{6});`))[1].match(/../g).map((x) => parseInt(x, 16));
  const gron = varde("src/prov/prov-elev.css", "--provv-klar"), text = varde("src/prov/prov-elev.css", "--provv-text"), platta = varde("src/prov/prov-resultat.css", "--provv-ok-bg");
  const andel = Number(las("src/prov/prov-ratta.css").match(/--provv-ok: color-mix\(in srgb, var\(--provv-klar\) (\d+)%, var\(--provv-text\)\)/)[1]) / 100;
  const ljus = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const kontrast = (ljus(platta) + 0.05) / (ljus(gron.map((v, i) => v * andel + text[i] * (1 - andel))) + 0.05);
  assert.ok(kontrast >= 4.5, `kontrasten är ${kontrast.toFixed(2)}`);
});

it("Ändra nämnare: Escape stänger och säger till en gång", async (t) => {
  installeraFirebaseStubbe();
  const { openDivisorDialog } = await import("../src/live/live-divisor-dialog.js");
  const lyssnare = new Map(), borta = [];
  const del = () => ({ addEventListener() {}, focus() {}, querySelectorAll: () => [] });
  const fore = globalThis.document;
  globalThis.document = {
    createElement: () => ({ dataset: {}, addEventListener() {}, querySelector: del, remove: () => borta.push(1) }),
    addEventListener: (typ, fn) => lyssnare.set(typ, fn), removeEventListener: (typ) => lyssnare.delete(typ),
  };
  t.after(() => { globalThis.document = fore; });
  let stangd = 0;
  openDivisorDialog({ appendChild() {} }, { session: { status: "lobby", participatingClassIds: ["4a"], classDivisors: { "4a": 7 } }, save() {}, vidStangd: () => stangd++ });
  lyssnare.get("keydown")({ key: "a" });
  assert.equal(stangd, 0);
  lyssnare.get("keydown")({ key: "Escape", stopPropagation() {} });
  assert.deepEqual([stangd, borta.length, lyssnare.size], [1, 1, 0]);
});

it("förhandsvisningens Firestore: ett Date blir en Timestamp, som i den riktiga", async () => {
  globalThis.window ??= globalThis;
  const fs = await import("../preview/larare-klasser/fb-firestore.js");
  const ref = fs.doc(fs.getFirestore(), "laxor", "prov-996"), nar = new Date(2027, 0, 8, 8);
  await fs.setDoc(ref, { klarTill: nar, djupt: { nar } });
  const d = (await fs.getDoc(ref)).data();
  assert.equal(d.klarTill.toMillis(), nar.getTime());
  assert.equal(d.djupt.nar.toMillis(), nar.getTime());
});
