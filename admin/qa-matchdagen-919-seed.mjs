// ============================================================================
// QA-seed för Matchdagen namne-spelare i 4B (#919, Tester) – BARA mot emulatorn. Körs efter
// admin/qa-matchdagen-867-preview.sh (som skapar klassen 4b "4B" med Ebba, Fadi, Gry). Lägger till
// elever ur listan i 4B med klubbar (byggda med de riktiga modulerna), Elsa med fulla reserver,
// Hiyab utan klubb, och slår på Matchdagen för hela 4B. Sedan körs admin/md-namne-spelare-4b.mjs.
// Elever 4b11 Bahja … 4b16 Hiyab, lösenord lilla123.
//   FIRESTORE_EMULATOR_HOST=… FIREBASE_AUTH_EMULATOR_HOST=… node admin/qa-matchdagen-919-seed.mjs
// ============================================================================
import admin from "firebase-admin";
import { auth, db, isEmulator, usernameToEmail } from "./_shared.mjs";
import { matchKlar, nyKarriar } from "../src/matchdagen/delat/md-sasong.js";
import { skapaPrng } from "../src/matchdagen/delat/md-prng.js";
import { marknadTillDok } from "../src/matchdagen/delat/md-trupp.js";
import { pokalerTillDok } from "../src/matchdagen/delat/md-sasong.js";
if (!isEmulator) { console.error("emulator only"); process.exit(1); }

const STAT = { skott: 5, skottPaMal: 3, pass: 12, passOk: 9, tacklingar: 6, vunnaBollar: 4, raddningar: 2, horner: 1, derasSkott: 3,
  fragor: 28, ratt: 20, perKalla: { "tabell:7": { fragor: 28, ratt: 20 } }, sekunder: 420 };
const NU = Date.now() - 86400000;
function klubb(fro, namn, over = {}) {
  const r = skapaPrng(`qa-919-${fro}`).tal;
  let K = nyKarriar({ namn, farg: "#e8473f", rng: r });
  K = matchKlar(K, { res: { oss: 2, dem: 1, utfall: "vinst", mal: [], stat: STAT }, rng: r, nu: NU, matchId: `${fro}m0` }).K;
  K = { ...K, ...over };
  return { ...K, marknad: marknadTillDok(K.marknad), pokaler: pokalerTillDok(K.pokaler), senast: new Date() };
}
async function elev(username, namn) {
  let u;
  try { u = await auth.getUserByEmail(usernameToEmail(username)); } catch { u = await auth.createUser({ email: usernameToEmail(username), password: "lilla123" }); }
  await db.doc(`students/${u.uid}`).set({ namn, username, avatarId: "fox", classIds: ["4b"] });
  await db.doc(`studentData/${u.uid}`).set({ progress: {}, avatarId: "fox", coins: 0 }, { merge: true });
  return u.uid;
}
const kopt = (i) => ({ id: `kk${i}`, namn: `Köpt Spelare${i}`, pos: "FÖR", nr: 40 + i, st: 2, xp: 0 });
const E = [["4b11", "Bahja Ali"], ["4b12", "Cindy Berg"], ["4b13", "David Ek"], ["4b14", "Salihom Abdi"], ["4b15", "Elsa Lund"], ["4b16", "Hiyab Tesfaye"]];
const uid = {};
for (const [u, n] of E) uid[u] = await elev(u, n);
await db.doc("classes/4b").set({ studentIds: admin.firestore.FieldValue.arrayUnion(...Object.values(uid)), enabledModules: admin.firestore.FieldValue.arrayUnion("matchdagen") }, { merge: true });
await db.doc(`matchdagen/${uid["4b11"]}`).set(klubb("bahja", "Bahjas Blixtar"));
await db.doc(`matchdagen/${uid["4b12"]}`).set(klubb("cindy", "Cindy City", { kassa: 9000, reserver: [1, 2, 3, 4].map(kopt) }));
await db.doc(`matchdagen/${uid["4b13"]}`).set(klubb("david", "David FC"));
await db.doc(`matchdagen/${uid["4b14"]}`).set(klubb("salihom", "Salihom United"));
await db.doc(`matchdagen/${uid["4b15"]}`).set(klubb("elsa", "Elsa IF", { reserver: [1, 2, 3, 4, 5].map(kopt) }));
console.log("✓ 4B: 4b11 Bahja, 4b12 Cindy (4 reserver, 9000 kr), 4b13 David, 4b14 Salihom, 4b15 Elsa (fulla), 4b16 Hiyab (ingen klubb) – lilla123");
console.log(JSON.stringify(uid));
process.exit(0);
