// ============================================================================
// Matchdagen: namne-spelare i 4B (#919) – den rena kärnan admin/md-namne-spelare-4b-core.mjs.
//   hittaKlass: exakt EN klass "4B" (namn eller id, stora/små bokstäver lika), annars fel
//   matchaElever: förnamnet ur students.namn, en träff / ingen / flera
//   planeraSpelare: 1★ ANF, unikt id och nr, grundpelare, sist i reserverna; fulla / ingen klubb / har redan
//   spelaren fungerar med de riktiga funktionerna: bytIn, lagerResultat, kopInfo/kop (släpps aldrig)
// Körs med: node --test test/md-namne-spelare-4b.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  NAMN, fornamnAv, hittaKlass, ledigtNummer, matchaElever, nyttId, planeraSpelare,
} from "../admin/md-namne-spelare-4b-core.mjs";
import { matchKlar, nyKarriar } from "../src/matchdagen/delat/md-sasong.js";
import { bytIn, kop, kopInfo, lagerNyckel, lagerResultat, marknadFranDok, marknadTillDok, nyMarknad } from "../src/matchdagen/delat/md-trupp.js";
import { skapaPrng } from "../src/matchdagen/delat/md-prng.js";

const STAT = { skott: 5, skottPaMal: 3, pass: 12, passOk: 9, tacklingar: 6, vunnaBollar: 4, raddningar: 2, horner: 1, derasSkott: 3,
  fragor: 28, ratt: 20, perKalla: { "tabell:7": { fragor: 28, ratt: 20 } }, sekunder: 420 };
const STAT_RES = { oss: 2, dem: 1, utfall: "vinst", mal: [], stat: STAT };
const r = skapaPrng("namne-919").tal;
const K0 = nyKarriar({ namn: "Blixtarna IF", farg: "#e8473f", rng: r });
const K1 = matchKlar(K0, { res: STAT_RES, rng: r, nu: Date.UTC(2026, 10, 20, 9), matchId: "m0" }).K;
/** Som i Firestore: marknaden som rader. */
const dok = (K) => ({ ...structuredClone(K), marknad: marknadTillDok(K.marknad) });
const app = (D) => ({ ...structuredClone(D), marknad: marknadFranDok(D.marknad) });
const kopt = (i, pos = "MIT") => ({ id: `kk${i}`, namn: `Köpt ${i}`, pos, nr: 40 + i, st: 2, xp: 0 });

describe("hittaKlass", () => {
  it("exakt en klass 4B – namnet eller id:t, stora/små bokstäver lika", () => {
    assert.equal(hittaKlass([{ id: "a", name: "4A" }, { id: "b", name: " 4b " }]).klass.id, "b");
    assert.equal(hittaKlass([{ id: "4b" }, { id: "x", name: "5A" }]).klass.id, "4b");
  });
  it("ingen eller flera → fel (skriptet stoppar)", () => {
    assert.match(hittaKlass([{ id: "a", name: "4A" }]).fel, /ingen klass/);
    assert.match(hittaKlass([{ id: "a", name: "4B" }, { id: "b", name: "4b" }]).fel, /2 klasser/);
    assert.match(hittaKlass([{ id: "4b", name: "Gamla" }, { id: "n", name: "4B" }]).fel, /2 klasser/);
  });
});

describe("matchaElever", () => {
  it("förnamnet är första ordet, stora/små bokstäver lika", () => {
    assert.equal(fornamnAv("  Bahja  Ali "), "Bahja");
    const m = matchaElever([{ uid: "u1", namn: "bahja Ali" }, { uid: "u2", namn: "Davidsson Erik" }, { uid: "u3", namn: "David" }]);
    assert.deepEqual(m.find((x) => x.fornamn === "Bahja"), { fornamn: "Bahja", uid: "u1", elevNamn: "bahja Ali", status: "hittad", traffar: [{ uid: "u1", namn: "bahja Ali" }] });
    assert.equal(m.find((x) => x.fornamn === "David").uid, "u3", "Davidsson är inte David");
    assert.equal(m.find((x) => x.fornamn === "Cindy").status, "saknas");
    assert.equal(m.length, 12);
  });
  it("två med samma förnamn → flera, ingen får spelaren", () => {
    const m = matchaElever([{ uid: "a", namn: "Penny A" }, { uid: "b", namn: "PENNY B" }], ["Penny"]);
    assert.equal(m[0].status, "flera");
    assert.equal(m[0].uid, undefined);
    assert.equal(m[0].traffar.length, 2);
  });
  it("listan är de tolv namnen", () => {
    assert.deepEqual(NAMN, ["Bahja", "Cindy", "David", "Elsa", "Hiyab", "Idris", "Kayden", "Mayar", "Munasar", "Penny", "Rivan", "Salihom"]);
  });
});

describe("planeraSpelare", () => {
  it("1★ anfallare med förnamnet, grundpelare, sist i reserverna – inget annat ändras", () => {
    const D = dok(K1);
    const p = planeraSpelare(D, "Kayden");
    assert.equal(p.status, "laggTill");
    assert.deepEqual(Object.keys(p.patch), ["reserver"]);
    const s = p.spelare;
    assert.deepEqual({ ...s, id: "x", nr: 0 }, { id: "x", namn: "Kayden", pos: "ANF", nr: 0, st: 1, xp: 0, grundpelare: true, kapten: false });
    assert.match(s.id, /^k[0-9a-z]{1,6}$/);
    const nr = [...D.trupp, ...app(D).marknad].map((x) => x.nr);
    assert.ok(s.nr >= 1 && s.nr <= 99 && !nr.includes(s.nr), `nr ${s.nr} ledigt`);
    assert.ok(![...D.trupp, ...app(D).marknad].some((x) => x.id === s.id));
    assert.deepEqual(p.patch.reserver, [s]);
  });
  it("befintliga reserver står kvar, spelaren sist", () => {
    const D = { ...dok(K1), reserver: [kopt(1), kopt(2)] };
    const p = planeraSpelare(D, "Idris");
    assert.deepEqual(p.patch.reserver.slice(0, 2), [kopt(1), kopt(2)]);
    assert.equal(p.patch.reserver[2].namn, "Idris");
  });
  it("ett äldre dokument utan reserver och marknad", () => {
    const { reserver, marknad, ...D } = dok(K0);
    void reserver; void marknad;
    assert.equal(planeraSpelare(D, "Mayar").patch.reserver.length, 1);
  });
  it("har redan: exakt förnamnet i truppen eller reserverna – inte 'Salihom Berg'", () => {
    const D = dok(K1);
    D.trupp[1] = { ...D.trupp[1], namn: "Salihom Berg" };
    assert.equal(planeraSpelare(D, "Salihom").status, "laggTill");
    const efter = { ...D, ...planeraSpelare(D, "Salihom").patch };
    assert.equal(planeraSpelare(efter, "Salihom").status, "harRedan");
    // Inbytt i truppen och tränat: fortfarande "har redan".
    const inne = bytIn(app(efter), efter.reserver[0].id, efter.trupp[5].id);
    inne.trupp[5] = { ...inne.trupp[5], st: 2, xp: 30 };
    assert.equal(planeraSpelare(dok(inne), "Salihom").status, "harRedan");
    assert.equal(planeraSpelare(dok(inne), "salihom").status, "harRedan");
  });
  it("fulla reserver (5) → fulla, inget ersätts; ingen klubb → ingenKlubb", () => {
    const D = { ...dok(K1), reserver: [1, 2, 3, 4, 5].map((i) => kopt(i)) };
    assert.deepEqual(planeraSpelare(D, "Elsa"), { status: "fulla" });
    assert.deepEqual(planeraSpelare(null, "Hiyab"), { status: "ingenKlubb" });
    assert.deepEqual(planeraSpelare({ klubb: {} }, "Hiyab"), { status: "ingenKlubb" });
  });
  it("id:t och numret krockar inte med truppen, reserverna eller marknaden", () => {
    let n = 0;
    const slump = () => [5, 5, 5, 7][n++]; // 5 är taget två gånger, sedan 7
    assert.equal(nyttId(new Set(["k5"]), slump), "k7");
    assert.equal(ledigtNummer(new Set([11, 12, 14])), 13);
    assert.equal(ledigtNummer(new Set([...Array(89)].map((_, i) => 11 + i))), 1);
    const D = { ...dok(K1), marknad: ["k5|Ali Berg|ANF|11|3"] };
    let m = 0;
    const p = planeraSpelare(D, "Bahja", () => [5, 9][m++]);
    assert.equal(p.spelare.id, "k9");
    assert.notEqual(p.spelare.nr, 11);
  });
});

describe("spelaren i spelet (de riktiga modulerna)", () => {
  const D = dok(K1);
  const K = app({ ...D, ...planeraSpelare(D, "Rivan").patch });
  const namne = K.reserver[0];
  it("byts in för en anfallare och tränas i lägret", () => {
    const anf = K.trupp.find((p) => p.pos === "ANF");
    const inne = bytIn(K, namne.id, anf.id);
    assert.equal(inne.trupp[5].namn, "Rivan");
    assert.equal(inne.reserver[0].id, anf.id);
    const ut = lagerResultat(inne, { nyckel: lagerNyckel(inne), spelareId: namne.id, svar: Array(8).fill({ ratt: true }), nu: Date.UTC(2026, 10, 20, 10) });
    assert.equal(ut.spelare.st, 2);
    assert.equal(ut.spelare.xp, 46); // 96 poäng: 50 till 2★, 46 kvar
    assert.equal(ut.spelare.grundpelare, true);
  });
  it("kan aldrig släppas: fulla reserver → bara köpta reserver är släppbara", () => {
    const full = { ...structuredClone(K), kassa: 9000, reserver: [kopt(1), kopt(2), kopt(3), kopt(4), namne] };
    full.marknad = [{ id: "k77", namn: "Ny Anfallare", pos: "ANF", nr: 77, st: 3, xp: 0 }];
    const i = kopInfo(full, "k77");
    assert.equal(i.kan, true);
    assert.equal(i.masteSlappa, true);
    assert.ok(!i.slappbara.some((p) => p.id === namne.id));
    assert.throws(() => kop(full, "k77", { slapp: namne.id }), /släppa/);
    const efter = kop(full, "k77", { slapp: "kk1" }).K;
    assert.ok(efter.reserver.some((p) => p.id === namne.id));
  });
  it("nyMarknad ger aldrig spelarens id", () => {
    for (let i = 0; i < 20; i++) assert.ok(!nyMarknad(K, r).some((p) => p.id === namne.id));
  });
});
