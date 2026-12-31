// ============================================================================
// Material och Admin (#997): vakten, frågorna och kvittona.
//   * Väntar en fråga på svar hamnar fokus på Avbryt när läraren försöker gå vidare,
//     så att Enter aldrig svarar ja (Säsong byter annars årstid för alla elever).
//   * En ändring som servern har sagt ja till visas som gjord, även när listan inte
//     går att läsa om. Ett nytt lösenord går inte att få fram igen.
//   * En vy som ritas om medan sidan lämnas städas.
// Ren Node: node --test test/larare-material-vakt.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { installeraHtml } from "./helpers/larare-html-dom.js";
import { klick, lugn, paSidan } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { ui, doc } = await installeraHtml();
const { egetFormular, farLamna } = await import("../src/larare-material/vakt.js");
const { bytbarVy } = await import("../src/larare-material/sida.js");
const { sasongsform } = await import("../src/teacher-season.js");
const { listfel, visaLista } = await import("../src/teacher-accounts.js");
const { accountErrorMessage } = await import("../src/data-teacher-accounts.js");

const fokus = () => doc.activeElement?.textContent;
const skicka = (el, typ) => el.dispatchEvent(new Handelse(typ));
const knappMed = (rot, text) => rot.querySelectorAll("button").find((k) => k.textContent.trim() === text);

describe("vakten när en fråga väntar på svar", () => {
  it("ett eget formulär: fokus på Avbryt, inte på Spara eller Ja", () => {
    const spara = ui.knapp({ text: "Spara" }), plats = ui.h("div", {}), form = ui.h("form", {}, spara, plats);
    egetFormular(form, { osparat: () => true, text: "Spara först.", knapp: spara });
    paSidan(ui.h("div", {}, form));
    assert.equal(farLamna(form), false);
    assert.equal(fokus(), "Spara", "utan fråga: knappen som sparar");
    ui.bekrafta(plats, { text: "Radera?", knapp: "Radera", onJa() { assert.fail("ingen har sagt ja"); } });
    spara.focus();
    assert.equal(farLamna(form), false);
    assert.equal(fokus(), "Avbryt");
  });
  it("raden om osparat: fokus på frågans Avbryt", () => {
    const o = ui.osparat({ onSpara() {}, onAngra() {} }), plats = ui.h("div", {}), rot = paSidan(ui.h("div", {}, plats, o.el));
    o.andrat(true);
    ui.bekrafta(plats, { text: "Stänga av?", knapp: "Stäng av", onJa() { assert.fail("ingen har sagt ja"); } });
    doc.activeElement = null;
    assert.equal(farLamna(rot), false);
    assert.equal(fokus(), "Avbryt");
  });
  it("inget osparat: frågan hindrar ingen från att gå", () => {
    const plats = ui.h("div", {}), rot = paSidan(ui.h("div", {}, plats));
    ui.bekrafta(plats, { text: "Radera?", knapp: "Radera", onJa() {} });
    assert.equal(farLamna(rot), true);
  });
});

describe("Säsong", () => {
  const NU = Date.parse("2026-11-02T09:00:00Z");
  function oppna() {
    const sparade = [];
    const f = sasongsform({ getSeason: () => ({ season: "host" }), saveSeason: async (s) => { sparade.push(s); } }, () => NU);
    paSidan(f.el);
    const form = f.el.querySelector("form"), vinter = form.querySelector('input[name="ts-season"][value="vinter"]');
    skicka(vinter, "change");
    return { form, sparade, fraga: () => form.querySelector(".lu-bekrafta") };
  }
  it("frågan öppnas med fokus på Avbryt, även när Enter trycks igen i ett fält", () => {
    const { form, sparade, fraga } = oppna();
    skicka(form, "submit");
    assert.equal(fokus(), "Avbryt");
    form.querySelector('input[name="ts-season"]').focus();
    skicka(form, "submit");
    assert.equal(fokus(), "Avbryt");
    assert.ok(fraga());
    assert.deepEqual(sparade, []);
  });
  it("att försöka lämna sidan med frågan öppen flyttar fokus till Avbryt och sparar inget", async () => {
    const { form, sparade } = oppna();
    skicka(form, "submit");
    doc.activeElement = null;
    assert.equal(farLamna(form), false);
    assert.equal(fokus(), "Avbryt");
    klick(doc.activeElement); // Enter på knappen som har fokus
    await lugn();
    assert.deepEqual(sparade, []);
  });
  it("ändras valet försvinner frågan, och först Ja sparar", async () => {
    const { form, sparade, fraga } = oppna();
    skicka(form, "submit");
    skicka(form.querySelector('input[name="ts-season"][value="sommar"]'), "change");
    assert.equal(fraga(), null);
    skicka(form, "submit");
    klick(knappMed(fraga(), "Ja, ändra för alla"));
    await lugn();
    assert.equal(sparade.length, 1);
    assert.equal(sparade[0].season, "sommar");
  });
});

describe("Lärarkonton: ändringen är gjord även när listan inte går att läsa om", () => {
  const KONTO = { uid: "u4", displayName: "Årskurs 4", username: "arskurs4", role: "arskurs", classIds: [], active: true };
  /** Listan går att läsa första gången och aldrig mer. */
  async function oppna(api, fel = new Error("Nätet är borta.")) {
    let forsta = true;
    const rot = paSidan(ui.h("div", {}));
    await visaLista({ go() {} }, rot, { ...api, listTeacherAccounts: async () => {
      if (!forsta) throw fel;
      forsta = false;
      return [{ ...KONTO }];
    } }, { me: "jag", oppen: "u4" });
    return rot;
  }
  const kvitto = (rot) => rot.querySelector(".uv-besked").textContent;

  it("det nya lösenordet visas, och felet sägs för sig", async () => {
    const byten = [], rot = await oppna({ setTeacherPassword: async (...a) => { byten.push(a); } });
    const falt = rot.querySelector("#tah-pw");
    falt.value = "tiger-panda-482";
    skicka(falt.closest("form"), "submit");
    await lugn();
    assert.deepEqual(byten, [["u4", "tiger-panda-482"]]);
    assert.match(kvitto(rot), /Nytt lösenord för arskurs4: tiger-panda-482/);
    assert.match(kvitto(rot), /Ändringen är gjord, men listan kunde inte läsas om: Nätet är borta/);
  });
  it("tjänstens \"Försök igen – inget ändrades\" sägs aldrig om listan: ändringen är ju gjord", async () => {
    for (const code of ["unavailable", "deadline-exceeded"]) {
      const rot = await oppna({ setTeacherPassword: async () => {} }, new Error(accountErrorMessage({ code })));
      const falt = rot.querySelector("#tah-pw");
      falt.value = "tiger-panda-482";
      skicka(falt.closest("form"), "submit");
      await lugn();
      assert.match(kvitto(rot), /Ändringen är gjord, men listan kunde inte läsas om: Kontotjänsten svarar inte\./, code);
      assert.doesNotMatch(kvitto(rot), /inget ändrades|försök igen/i, code);
    }
  });
  it("ett nytt lösenord: läraren ska skriva upp det innan sidan laddas om", async () => {
    const rot = await oppna({ setTeacherPassword: async () => {}, updateTeacher: async () => {} });
    const falt = rot.querySelector("#tah-pw");
    falt.value = "tiger-panda-482";
    skicka(falt.closest("form"), "submit");
    await lugn();
    assert.match(kvitto(rot), /tiger-panda-482.*Skriv upp lösenordet ovanför först\. Det försvinner när du laddar om sidan\. Ändringen är gjord.*Ladda om sidan/);
    const nytt = listfel(new Error("Nätet är borta."), { losen: true });
    assert.match(nytt, /^Skriv upp lösenordet ovanför först\..*Kunde inte ladda lärarkontona: Nätet är borta\. Ladda om sidan/);
  });
  it("utan nytt lösenord nämns inget lösenord", async () => {
    const rot = await oppna({ updateTeacher: async () => {} });
    const falt = rot.querySelector("#tah-namn");
    falt.value = "Fyrorna";
    skicka(falt, "input");
    klick(knappMed(rot, "Spara"));
    await lugn();
    assert.match(kvitto(rot), /Ändringen är gjord, men listan kunde inte läsas om/);
    assert.doesNotMatch(kvitto(rot) + listfel(new Error("x")), /lösenord/i);
  });
  it("lösenordet visas innan listan har lästs om", async () => {
    let gang = 0;
    const rot = paSidan(ui.h("div", {}));
    await visaLista({ go() {} }, rot, { setTeacherPassword: async () => {}, listTeacherAccounts: () => (gang++ ? new Promise(() => {}) : Promise.resolve([{ ...KONTO }])) }, { me: "jag", oppen: "u4" });
    const falt = rot.querySelector("#tah-pw");
    falt.value = "zebra-komet-111";
    skicka(falt.closest("form"), "submit");
    await lugn();
    assert.match(kvitto(rot), /zebra-komet-111/);
  });
  it("nytt namn: sparat, och det nya namnet står i listan", async () => {
    const rot = await oppna({ updateTeacher: async () => {} });
    const falt = rot.querySelector("#tah-namn");
    falt.value = "Fyrorna";
    skicka(falt, "input");
    klick(knappMed(rot, "Spara"));
    await lugn();
    assert.match(kvitto(rot), /Fyrorna är sparat/);
    assert.equal(rot.querySelector(".lu-radnamn").textContent, "Fyrorna");
    assert.equal(rot.querySelector("#tah-namn").value, "Fyrorna");
  });
  it("nekar servern visas felet och inget kvitto", async () => {
    const rot = await oppna({ setTeacherActive: async () => { throw new Error("Nej."); } });
    klick(knappMed(rot, "Stäng av kontot"));
    assert.equal(fokus(), "Avbryt");
    klick(rot.querySelector(".lu-bekrafta").querySelector("button"));
    await lugn();
    assert.match(rot.querySelector(".lu-bekrafta").textContent, /Det gick inte\. Nej\./);
    assert.equal(kvitto(rot), "");
  });
});

describe("en vy som ritas om av sig själv", () => {
  const vy = (namn, stadade) => ({ destroy: () => stadade.push(namn) });
  it("byt() städar den förra, och destroy() den som visas", async () => {
    const stadade = [], v = bytbarVy(() => stadade.push("första"));
    await v.byt(async () => vy("andra", stadade));
    assert.deepEqual(stadade, ["första"]);
    v.destroy();
    assert.ok(stadade.includes("andra"));
  });
  it("lämnas sidan medan nästa ritas städas nästa direkt när den är klar", async () => {
    const stadade = [], v = bytbarVy(() => {});
    let klar;
    const byte = v.byt(() => new Promise((r) => { klar = r; }));
    v.destroy();
    assert.deepEqual(stadade, []);
    klar(vy("andra", stadade));
    await byte;
    assert.deepEqual(stadade, ["andra"]);
  });
});
