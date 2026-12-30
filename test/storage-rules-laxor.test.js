// ============================================================================
// Storage-regler: Läxornas filer (#937, epic #936, spec
// docs/UTVECKLINGSUPPDRAG_LAXOR.md §7.2). Testnyckel LS i docs/BEHORIGHETER.md.
// ----------------------------------------------------------------------------
// storage.rules mot Storage-emulatorn; rollerna och klasserna läses ur
// Firestore-emulatorn (firestore.get i reglerna), så båda körs:
//   npm run test:rules:storage   (emulators:exec --only firestore,storage)
// Rollerna som i test/helpers/roller-env.js: admin1 (admin), ak4 (årskurskonto
// 4a/4b), ak5 (5a), ak4av (avstängt), gammal (övergången = admin); eleverna
// e4a (4a), e4b (4b), e5a (5a).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { seedRoller } from "./helpers/roller-env.js";

const MB = 1024 * 1024;
const DAG = 24 * 60 * 60 * 1000;
const ts = (ms) => Timestamp.fromMillis(Date.now() + ms);
const PDF = { contentType: "application/pdf" };

let testEnv;
const ctx = {
  admin: () => testEnv.authenticatedContext("admin1", { teacher: true, admin: true }),
  ak4: () => testEnv.authenticatedContext("ak4", { teacher: true, role: "arskurs" }),
  ak5: () => testEnv.authenticatedContext("ak5", { teacher: true, role: "arskurs" }),
  ak4av: () => testEnv.authenticatedContext("ak4av", { teacher: true, role: "arskurs" }),
  gammal: () => testEnv.authenticatedContext("gammal", { teacher: true }),
  elev: (uid) => testEnv.authenticatedContext(uid),
  ingen: () => testEnv.unauthenticatedContext(),
};
const fil = (c, path) => c.storage().ref(path);
const bytes = (n = 1000) => new Uint8Array(n).fill(37);
const ladda = (c, path, meta = PDF, n = 1000) => fil(c, path).put(bytes(n), meta).then((s) => s.metadata);
const las = (c, path) => fil(c, path).getMetadata();

before(async () => {
  testEnv = await initializeTestEnvironment({
    // Storage-emulatorns firestore.get() läser emulatorns EGET projekt (.firebaserc,
    // singleProjectMode) – inte testmiljöns. Därför samma projectId här, och
    // därför körs filen i ett eget skript (test:rules:storage), inte i test:rules.
    projectId: "pluggportalen-so-2026",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
    storage: { rules: readFileSync(new URL("../storage.rules", import.meta.url), "utf8") },
  });
});
after(async () => { if (testEnv) await testEnv.cleanup(); });

const laxa = (classId, over = {}) => ({
  classId, createdBy: "admin1", titel: "Läsläxa", bilagor: [{ id: "b1", typ: "text", text: "Läs" }],
  synligFran: ts(-DAG), klarTill: ts(3 * DAG), arkiverad: false, myntPa: true, ...over,
});

// Läxor: L1 (4a, synlig), Lfram (4a, syns om en dag), Lark (4a, arkiverad), L5 (5a).
// Filer: en PDF i var och en av dem (+ L4b i 4b).
beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();
  const env = { seed: (fn) => testEnv.withSecurityRulesDisabled((c) => fn(c.firestore())) };
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "laxor", "L1"), laxa("4a"));
    await setDoc(doc(db, "laxor", "Lfram"), laxa("4a", { synligFran: ts(DAG) }));
    await setDoc(doc(db, "laxor", "Lark"), laxa("4a", { arkiverad: true }));
    await setDoc(doc(db, "laxor", "L4b"), laxa("4b"));
    await setDoc(doc(db, "laxor", "L5"), laxa("5a"));
  });
  await testEnv.withSecurityRulesDisabled(async (c) => {
    for (const [klass, l] of [["4a", "L1"], ["4a", "Lfram"], ["4a", "Lark"], ["4b", "L4b"], ["5a", "L5"]]) {
      await c.storage().ref(`laxor/${klass}/${l}/f1.pdf`).put(bytes(), PDF);
    }
  });
});

describe("läsa en fil", () => {
  it("eleven i klassen läser filen i en synlig läxa", async () => {
    await assertSucceeds(las(ctx.elev("e4a"), "laxor/4a/L1/f1.pdf"));
    await assertSucceeds(fil(ctx.elev("e4a"), "laxor/4a/L1/f1.pdf").getDownloadURL());
  });
  it("elev i annan klass nekas filen", async () => {
    await assertFails(las(ctx.elev("e4b"), "laxor/4a/L1/f1.pdf"));
    await assertFails(las(ctx.elev("e5a"), "laxor/4a/L1/f1.pdf"));
    await assertFails(fil(ctx.elev("e5a"), "laxor/4a/L1/f1.pdf").getDownloadURL());
  });
  it("eleven ser inte en läxas fil före synligFran, och inte i en arkiverad läxa", async () => {
    await assertFails(las(ctx.elev("e4a"), "laxor/4a/Lfram/f1.pdf"));
    await assertFails(las(ctx.elev("e4a"), "laxor/4a/Lark/f1.pdf"));
  });
  it("ett konto utan elevdokument, som ingen klass har i sin elevlista, nekas läsa och ladda upp", async () => {
    // Elevlistan (studentIds) skrivs bara av admin: den är kontokravet här.
    const konto = ctx.elev("utan-dokument");
    await assertFails(las(konto, "laxor/4a/L1/f1.pdf"));
    await assertFails(fil(konto, "laxor/4a/L1/f1.pdf").getDownloadURL());
    await assertFails(fil(konto, "laxor/4a/L1").listAll());
    await assertFails(ladda(konto, "laxor/4a/L1/f2.pdf"));
  });
  it("en fil vars läxa hör till en annan klass än sökvägen nekas eleven", async () => {
    // L5 är 5a:s läxa – en kopia under 4a:s mapp ger inte 4a-eleven tillgång.
    await testEnv.withSecurityRulesDisabled((c) => c.storage().ref("laxor/4a/L5/f1.pdf").put(bytes(), PDF));
    await assertFails(las(ctx.elev("e4a"), "laxor/4a/L5/f1.pdf"));
  });
  it("läraren med klassen läser (även före synligFran); årskurskonto utan klassen nekas", async () => {
    await assertSucceeds(las(ctx.ak4(), "laxor/4a/L1/f1.pdf"));
    await assertSucceeds(las(ctx.ak4(), "laxor/4a/Lfram/f1.pdf"));
    await assertSucceeds(las(ctx.ak4(), "laxor/4b/L4b/f1.pdf"));
    await assertFails(las(ctx.ak5(), "laxor/4a/L1/f1.pdf"));
    await assertFails(las(ctx.ak4(), "laxor/5a/L5/f1.pdf"));
    await assertFails(las(ctx.ak4av(), "laxor/4a/L1/f1.pdf"), "avstängt konto");
  });
  it("admin och övergångsläraren läser alla klasser; inloggning krävs", async () => {
    await assertSucceeds(las(ctx.admin(), "laxor/5a/L5/f1.pdf"));
    await assertSucceeds(las(ctx.gammal(), "laxor/5a/L5/f1.pdf"));
    await assertFails(las(ctx.ingen(), "laxor/4a/L1/f1.pdf"));
  });
});

describe("ladda upp en fil", () => {
  it("läraren med klassen laddar upp PDF, JPG, PNG och WebP", async () => {
    await assertSucceeds(ladda(ctx.ak4(), "laxor/4a/N1/f1.pdf"));
    for (const [ext, contentType] of [["jpg", "image/jpeg"], ["png", "image/png"], ["webp", "image/webp"]]) {
      await assertSucceeds(ladda(ctx.ak4(), `laxor/4b/N1/f1.${ext}`, { contentType }));
    }
    await assertSucceeds(ladda(ctx.admin(), "laxor/5a/N1/f1.pdf"));
  });
  it("eleven kan inte ladda upp – inte ens i sin egen klass", async () => {
    await assertFails(ladda(ctx.elev("e4a"), "laxor/4a/L1/f2.pdf"));
    await assertFails(ladda(ctx.elev("e4a"), "laxor/4a/L1/f1.pdf"), "skriva över lärarens fil");
    await assertFails(ladda(ctx.ingen(), "laxor/4a/L1/f2.pdf"));
  });
  it("årskurskonto utan klassen nekas; avstängt konto nekas", async () => {
    await assertFails(ladda(ctx.ak5(), "laxor/4a/N1/f1.pdf"));
    await assertFails(ladda(ctx.ak4(), "laxor/5a/N1/f1.pdf"));
    await assertFails(ladda(ctx.ak4av(), "laxor/4a/N1/f1.pdf"));
  });
  it("för stor fil nekas (gränsen: under 15 MB)", async () => {
    await assertSucceeds(ladda(ctx.ak4(), "laxor/4a/N1/stor.pdf", PDF, 15 * MB - 1));
    await assertFails(ladda(ctx.ak4(), "laxor/4a/N1/for-stor.pdf", PDF, 15 * MB));
  });
  it("fel filtyp nekas – också en .exe som påstår sig vara PDF via filnamnet", async () => {
    await assertFails(ladda(ctx.ak4(), "laxor/4a/N1/las.pdf", { contentType: "application/x-msdownload" }));
    await assertFails(ladda(ctx.ak4(), "laxor/4a/N1/las.pdf", { contentType: "application/octet-stream" }));
    await assertFails(ladda(ctx.ak4(), "laxor/4a/N1/bild.gif", { contentType: "image/gif" }));
    await assertFails(ladda(ctx.ak4(), "laxor/4a/N1/sida.html", { contentType: "text/html" }));
    await assertFails(ladda(ctx.ak4(), "laxor/4a/N1/x.pdf", { contentType: "application/pdfx" }), "hela typen måste stämma");
  });
  it("utanför laxor/{klass}/{läxa}/{fil} nekas allt", async () => {
    await assertFails(ladda(ctx.admin(), "annat/f1.pdf"));
    await assertFails(ladda(ctx.admin(), "laxor/4a/f1.pdf"));
    await assertFails(ladda(ctx.admin(), "laxor/4a/N1/mapp/f1.pdf"));
    await assertFails(las(ctx.admin(), "annat/f1.pdf"));
  });
});

describe("radera en fil", () => {
  it("läraren med klassen raderar; eleven och andra lärare nekas", async () => {
    await assertFails(fil(ctx.elev("e4a"), "laxor/4a/L1/f1.pdf").delete());
    await assertFails(fil(ctx.ak5(), "laxor/4a/L1/f1.pdf").delete());
    await assertSucceeds(fil(ctx.ak4(), "laxor/4a/L1/f1.pdf").delete());
    await assertSucceeds(fil(ctx.admin(), "laxor/5a/L5/f1.pdf").delete());
  });
});
