// ============================================================================
// Rummet i 3D (#1016): pokalerna går att skilja åt på kortet i lådan, och skärmläsaren får hela namnet.
// Kör: node --test test/rum3d-pokalnamn.test.js
// ============================================================================
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { skapaRumRigg } from "./helpers/rum3d-scen.js";
import { minaPokaler, schackPokaler } from "../src/hitta-ratt/hr-pokal.js";
import { kortNamn } from "../src/rum3d/rum-pokalnamn.js";
import { SCHACK_POKALER } from "../src/schack/schack-mynt-delat.js";

installeraFirebaseStubbe();
let rigg, skapaLadaVy, skapaMoblering;
before(async () => {
  rigg = await skapaRumRigg();
  ({ skapaLadaVy } = await import("../src/rum3d/rum-lada-vy.js"));
  ({ skapaMoblering } = await import("../src/rum3d/rum-mobler.js"));
});
after(() => rigg.stada());

const packs = JSON.parse(readFileSync(new URL("../src/hitta-ratt/content/packs/index.json", import.meta.url), "utf8"));
const EGEN = { id: "e-abc", title: "Björkby med omnejd och alla skolor", type: "point" };
const ledare = (lista) => ({ packs: Object.fromEntries(lista.map((p) => [p.id, { uids: ["elev"], titel: p.title, typ: p.type }])) });
const schack = { pokaler: Object.fromEntries(Object.keys(SCHACK_POKALER).map((id) => [id, 1])) };
const vara = [...minaPokaler(ledare(packs), "elev"), ...schackPokaler(schack, SCHACK_POKALER)];

// Mätt i webbläsaren: kortet är 76 px brett invändigt, och där ryms 12 vanliga tecken.
const RAD = 12, ORD = 11;
const rader = (text) => text.split(" ").reduce((r, ord) => {
  if (r.length && `${r.at(-1)} ${ord}`.length <= RAD) r[r.length - 1] += ` ${ord}`;
  else r.push(ord);
  return r;
}, []);

test("våra kartor och schackpokalerna har var sin text, och den ryms på två rader", () => {
  assert.ok(packs.length >= 12 && vara.length > packs.length);
  const texter = vara.map((p) => kortNamn(p.nyckel, vara));
  assert.equal(new Set(texter).size, vara.length, texter.join(", "));
  for (const text of texter) {
    assert.ok(rader(text).length <= 2, `${text}: ${rader(text).length} rader`);
    for (const ord of text.split(" ")) assert.ok(ord.length <= ORD, `${ord} kan brytas mitt i`);
  }
  for (const p of packs) assert.match(kortNamn(`hrpokal-${p.id}`, vara), /^(Sverige|Europa|Världen): /, `${p.id} saknar kort namn`);
});

test("en lärares karta visar sin titel, och andra saker har inget kort namn", () => {
  const egna = minaPokaler(ledare([EGEN]), "elev");
  assert.equal(kortNamn("hrpokal-e-abc", egna), EGEN.title);
  assert.equal(kortNamn("soffa", egna), null);
  assert.equal(kortNamn("hrpokal-e-borta", null), null);
});

test("kortet visar det korta namnet, och skärmläsaren får hela namnet och antalet", () => {
  const pokaler = minaPokaler(ledare([...packs, EGEN]), "elev");
  const spar = { sd: { ownedItems: [], ownedCounts: {}, room: {} }, pokaler };
  const vy = skapaLadaVy({ m: skapaMoblering({ spar }), spar, bilder: { iScenen: () => null, namn: () => "", iLadan: () => "" }, vid: {} });
  vy.rita();
  const html = vy.el.children[2].innerHTML;
  for (const { nyckel, namn } of pokaler) {
    const knapp = html.split("<button").find((k) => k.includes(`data-sak="${nyckel}"`));
    assert.ok(knapp.includes(`title="${namn}"`), nyckel);
    assert.ok(knapp.includes(`<span class="rum3d-namn" aria-hidden="true">${kortNamn(nyckel, pokaler)}</span><span class="rum3d-lasbar">${namn}</span>`), knapp);
    assert.ok(knapp.includes(", kvar i lådan: </span>1</span>"), knapp);
  }
});
