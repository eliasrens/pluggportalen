// ============================================================================
// Lärarsidans ram (#994), testarens kantfall: det som inte hade ett eget test.
//   * omdirigeringen landar alltid på en riktig sida (ingen slinga), och värden med
//     specialtecken överlever
//   * klassbytets adress: specialtecken i id:t, och en läxa som redigeras
//   * menygrupperna: bara en tom lista sparad, och flera besök i rad
//   * projektorvyerna saknar meny, men listorna de öppnas från har den
// Körs med: node --test
// ============================================================================

import { before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

let shared, adresser, grupper;
const lager = new Map();
before(async () => {
  installeraFirebaseStubbe();
  installeraWebbStubbe();
  globalThis.localStorage = { getItem: (k) => lager.get(k) ?? null, setItem: (k, v) => void lager.set(k, String(v)), removeItem: (k) => void lager.delete(k) };
  shared = await import("../src/teacher-shared.js");
  adresser = await import("../src/larare-ram/klassadress.js");
  grupper = await import("../src/larare-ram/grupper.js");
});
beforeEach(() => lager.clear());

describe("omdirigeringen", () => {
  it("varje gammal adress landar på en sida inom två steg, med varje känd parameter", () => {
    const fragor = ["", "klass=4b", "flik=ser", "flik=elever&klass=4b", "flik=schack", "sektion=lagen&klass=4b", "verktyg=skapa", "verktyg=dopom", "prov=x&fran=mina"];
    for (const gammal of Object.keys(shared.TEACHER_REDIRECTS)) for (const f of fragor) {
      // Två steg behövs bara för admin?klass=, som aldrig har varit en länk.
      let hash = `#${gammal}${f ? `?${f}` : ""}`;
      for (let i = 0; i < 2; i++) hash = shared.teacherRedirect(...hash.slice(1).split("?")) || hash;
      assert.equal(shared.teacherRedirect(...hash.slice(1).split("?")), null, `${gammal}?${f} → ${hash}`);
      assert.ok(shared.TEACHER_TABS.some((t) => t.hash === hash.split("?")[0]), `${gammal}?${f} → ${hash}`);
    }
  });
  it("specialtecken i klassen överlever", () => {
    const till = shared.teacherRedirect("/larare/mina-klasser", new URLSearchParams({ flik: "elever", klass: "4 Å&B=1" }).toString());
    const [path, query] = till.split("?");
    assert.equal(path, "#/larare/klassen/elever");
    assert.equal(new URLSearchParams(query).get("klass"), "4 Å&B=1");
  });
});

describe("klassbytets adress", () => {
  it("specialtecken i id:t kodas", () => {
    const till = adresser.adressForKlass("#/larare/laxor?vy=ny", "å&b=1");
    assert.equal(new URLSearchParams(till.split("?")[1]).get("klass"), "å&b=1");
    assert.equal(new URLSearchParams(till.split("?")[1]).get("vy"), "ny");
  });
  it("en läxa som redigeras eller kopieras lämnas aldrig för ett klassbyte", () => {
    for (const q of ["vy=ny&id=L1", "vy=ny&kopia=L1", "vy=ny&id=L1&klass=4a"]) assert.equal(adresser.adressForKlass(`#/larare/laxor?${q}`, "4b"), null, q);
  });
  it("rättningen, prov och Live byts på plats", () => {
    for (const a of ["prov/ratta?t=t1", "prov?vy=ny", "live", "fraga?vy=ny", "klassen/hur?klass=4a"]) assert.equal(adresser.adressForKlass(`#/larare/${a}`, "4b"), null, a);
  });
});

describe("menygrupperna", () => {
  it("har läraren stängt alla grupper är de stängda nästa gång", () => {
    lager.set(grupper.NYCKEL, "[]");
    const g = grupper.skapaGrupper({ arOmladdad: () => true });
    g.kom("hem", "hem");
    for (const k of ["klassen", "undervisning", "material", "admin"]) assert.equal(g.arOppen(k), false, k);
  });
  it("ett klassbyte på samma sida öppnar inte en stängd grupp igen", () => {
    const g = grupper.skapaGrupper({ arOmladdad: () => false });
    g.kom("laxor", "undervisning");
    g.vaxla("undervisning");
    assert.equal(g.kom("laxor", "undervisning"), false);
    assert.equal(g.arOppen("undervisning"), false);
  });
});

describe("vyer utan meny", () => {
  it("projektorerna saknar meny, listorna de öppnas från har den", () => {
    for (const a of ["/larare/laxor/visa?id=l1", "/larare/live?id=s1", "/larare/live?id=s1&skarm=elev", "/larare/fraga/projektor?id=f1"]) assert.equal(shared.harMeny(a), false, a);
    for (const a of ["/larare/laxor", "/larare/live", "/larare/live?vy=ny", "/larare/live?historik=s1", "/larare/fraga/resultat?id=f1", "/larare/prov/ratta?t=t1"]) assert.equal(shared.harMeny(a), true, a);
  });
});
