// ============================================================================
// Pluggporten – lärarsidan: Hem (teacher-hem.js, #807, ny design #996)
// ----------------------------------------------------------------------------
// #/larare/hem. Svarar på "vad behöver jag göra, och hur går det?":
//   * Snabbval: en rad knappar till de öppna formulären
//   * Kom igång (bara årskurslärare): fyra steg som bockas av automatiskt,
//     "Gör det nu" per steg, "Dölj" sparas i localStorage
//   * Att göra: prov att rätta, öppna prov, fokusläge på (Stäng av), Live som
//     pågår (Öppna), elever som inte övat på 2 veckor (Visa, namnen i raden)
//   * Klasserna den här veckan; admin kan dölja klasser (localStorage per lärare)
// En rad öppnar detaljytan. Knappen på raden gör saken direkt. Detaljerna visar
// det som redan är läst: inget nytt läses när de öppnas.
// Logiken: teacher-hem-logik.js. Läsningarna: teacher-hem-data.js (högst en per
// klass, docs/LARARSIDAN_HEM_LASNINGAR.md). Raderna: larare-undervisning/hem-delar.js.
// Laddas med import() ur TEACHER_TABS – aldrig i den statiska bootgrafen (#271).
// ============================================================================

import * as data from "./data.js";
import { errText, isTeacher, lamnad, renderGate, teacherNav } from "./teacher-shared.js";
import { filterClasses, myRole } from "./teacher-role.js";
import { activeLock, formatKlockslag, lockLabel } from "./class-lock.js";
import { clearClassLock, serverNow } from "./data-class-lock.js";
import { klasserAndrade } from "./teacher-classes-store.js";
import {
  LAGRING, SNABBVAL, attGoraRader, harOmraden, inaktiva, klassKort, komIgangSteg, matchensKlasser, synligaKlasser, visaKomIgang,
} from "./teacher-hem-logik.js";
import { doldaKlasser, lasHem, lasLokalt, sparaDoldaKlasser, sparaLokalt, FIRESTORE } from "./teacher-hem-data.js";
import { avsnitt, detaljyta, h, knapp, rader, sidhuvud } from "./larare-ui/index.js";
import { fokusNara, harFokus } from "./larare-ui/grund.js";
import { felText, oppnaYta } from "./larare-undervisning/vy.js";
import * as delar from "./larare-undervisning/hem-delar.js";

const klassNamn = (c) => c.name || c.id;
const idag = () => {
  const s = new Date().toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" });
  return s[0].toLocaleUpperCase("sv") + s.slice(1);
};

export async function pageLarareHem(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const startHash = window.location.hash;
  const oppnar = oppnaYta(ctx, { cls: "hem-sida", laddar: "Laddar Hem…", stilar: ["hem.css"] });

  let classes = [];
  let role;
  try {
    [classes, role] = await Promise.all([data.getClasses(), myRole()]);
  } catch (err) {
    const rot = await oppnar;
    if (window.location.hash === startHash) rot.querySelector(".lu-lista").replaceChildren(felText(`Kunde inte ladda klasser: ${err.message}`));
    return;
  }
  if (lamnad(ctx) || window.location.hash !== startHash) return;
  classes = filterClasses(classes, role);
  const uid = role.uid;
  const ga = (hash) => ctx.go(hash);

  // Kom igång (2.1): stegen som redan räknats klara läses inte om.
  const sparat = lasLokalt(LAGRING.komIgangKlart(uid), {}) || {};
  const klart = { kort: !!lasLokalt(LAGRING.kortUtskrivna(uid)), omraden: harOmraden(classes), prov: !!sparat.prov, live: !!sparat.live };
  const komDold = !!lasLokalt(LAGRING.komIgangDold(uid));
  const komMojlig = visaKomIgang({ admin: role.admin, dold: komDold, steg: komIgangSteg(klart) });
  const fraga = komMojlig ? { prov: !klart.prov, live: !klart.live } : {};

  // Admin: dolda klasser (testklasser) på Hem – "Visa alla" visar dem igen.
  const st = { dolda: role.admin ? doldaKlasser(uid) : new Set(), visaAlla: false, live: [] };
  const synliga = () => (role.admin ? synligaKlasser(classes, st.dolda, st.visaAlla) : classes);

  const las = await lasHem({ classes, synliga: synliga(), role, fraga });
  const rot = await oppnar;
  if (lamnad(ctx) || window.location.hash !== startHash) return;
  const members = las.members;
  const markeraKlart = (key) => {
    if (klart[key]) return;
    klart[key] = true;
    sparaLokalt(LAGRING.komIgangKlart(uid), { prov: klart.prov, live: klart.live });
  };
  if (las.egetProv) markeraKlart("prov");
  if (las.egenLive) markeraKlart("live");

  // --- Det som visas, ur det som redan är läst ------------------------------------
  const namnPa = (id) => { const c = classes.find((k) => k.id === id); return c ? klassNamn(c) : id; };
  const namnKarta = lasLokalt(LAGRING.omradesNamn, {}) || {};
  const attRader = () => {
    const now = serverNow(), visas = synliga(), syns = new Set(visas.map((c) => c.id));
    return attGoraRader({
      // #807 F3: admin – dolda klasser syns inte här heller (märket följer samma val).
      attRatta: las.attRatta.filter((r) => syns.has(r.classId)),
      oppnaProv: las.oppnaProv.filter((tf) => syns.has(tf.classId)).map((tf) => ({ id: tf.id, namn: tf.provNamn || "Prov", klass: namnPa(tf.classId), classId: tf.classId })),
      fokus: visas.flatMap((c) => {
        const lock = activeLock(c, now);
        return lock ? [{ classId: c.id, klass: klassNamn(c), mal: lockLabel(lock), sluttid: formatKlockslag(lock.till) }] : [];
      }),
      live: st.live.map((s) => {
        const ids = s.participatingClassIds || [];
        return { id: s.id, namn: s.name || "Live-match", lobby: s.status === "lobby", classId: ids.length === 1 ? ids[0] : null, klass: matchensKlasser(s, classes) };
      }),
      inaktiva: visas.map((c) => ({ classId: c.id, klass: klassNamn(c), elever: members.get(c.id) ? inaktiva(members.get(c.id), c.studentIds) : [] })),
    });
  };
  const klassVy = (c) => {
    const lock = activeLock(c, serverNow());
    const k = klassKort(c, { lock, members: members.get(c.id) || null, namnKarta, sluttid: lock ? formatKlockslag(lock.till) : "" });
    return { ...k, fokus: k.fokus && { ...k.fokus, mal: lockLabel(lock) }, schema: c.schema?.pa === true, dold: st.dolda.has(c.id) };
  };

  // --- Vad knapparna gör ---------------------------------------------------------------
  /** Knappen på en rad i Att göra: gå dit, eller stäng av fokusläget direkt. */
  async function gor(r, b) {
    if (r.hash) return ga(r.hash);
    b.disabled = true;
    try {
      await clearClassLock(r.classId);
      const c = classes.find((k) => k.id === r.classId);
      if (c) delete c.lock;
      klasserAndrade();
      rita();
    } catch (err) {
      b.disabled = false;
      b.closest("li, .hem-detalj > div")?.append(felText(`Kunde inte stänga av: ${errText(err)}`));
    }
  }
  const vaxla = role.admin && ((id) => {
    if (!st.dolda.delete(id)) st.dolda.add(id);
    sparaDoldaKlasser(uid, st.dolda);
    rita();
  });
  async function visaAlla() {
    st.visaAlla = !st.visaAlla;
    rita();
    // De dolda klassernas projektioner läses först nu (en läsning per klass).
    const saknas = synliga().filter((c) => !members.has(c.id));
    if (!saknas.length) return;
    const vals = await Promise.all(saknas.map((c) => FIRESTORE.projektion(c.id).catch(() => null)));
    saknas.forEach((c, i) => members.set(c.id, vals[i]));
    if (rot.isConnected) rita();
  }

  // --- Sidan ------------------------------------------------------------------------------
  const kom = h("div"), att = h("div"), klasser = h("div");
  const huvud = sidhuvud({ rubrik: `Hej ${role.name}!` });
  huvud.append(h("p", { class: "lu-svag lu-brod" }, idag()));
  const lista = h("div", {}, teacherNav(ctx, "hem", { klasser: classes }), huvud, delar.snabbval(SNABBVAL, ga), kom,
    h("section", { class: "uv-del" }, avsnitt("Att göra"), att),
    h("section", { class: "uv-del" }, avsnitt("Klasserna", "den här veckan"), klasser));
  const bredast = Math.max(3, ...classes.map((c) => klassNamn(c).length));
  lista.style.setProperty("--hem-klass", `${Math.min(9, bredast) + 1}ch`);

  const yta = detaljyta({ lista, sidnamn: "Hem", visa: (id) => {
    const rad = attRader();
    if (id.startsWith("klass:")) {
      const c = synliga().find((k) => `klass:${k.id}` === id);
      return c ? delar.klassDetalj(klassVy(c), rad.filter((r) => r.classId === c.id), { ga, gor, vaxla }) : null;
    }
    const r = rad.find((x) => x.id === id), c = r && classes.find((k) => k.id === r.classId);
    return r ? delar.attGoraDetalj(r, c && klassVy(c), { ga, gor }) : null;
  } });

  function ritaKom() {
    const steg = komIgangSteg(klart);
    if (!visaKomIgang({ admin: role.admin, dold: !!lasLokalt(LAGRING.komIgangDold(uid)), steg })) return kom.replaceChildren();
    kom.replaceChildren(delar.komIgang(steg, { ga, dolj: () => {
      sparaLokalt(LAGRING.komIgangDold(uid), true);
      kom.replaceChildren();
      fokusNara([lista]);
    } }));
  }

  const tomKlasser = () => (!role.admin ? "Kontot har inga klasser än – admin väljer dem under Lärarkonton."
    : classes.length ? "Alla klasser är dolda." : "Inga klasser än – skapa dem under Admin → Klasser.");
  let bild = "";
  /** Raderna ritas bara om när något har ändrats, så att fokus och en öppen meny får vara i fred. */
  function rita() {
    const rad = attRader(), visas = synliga().map(klassVy), dolda = role.admin ? classes.filter((c) => st.dolda.has(c.id)).length : 0;
    const ny = JSON.stringify([rad, visas, dolda, st.visaAlla]);
    if (ny === bild) return;
    bild = ny;
    const hade = lista.contains(document.activeElement) ? radNyckel(document.activeElement) : null;
    att.replaceChildren(rad.length ? rader(...rad.map((r) => delar.attGoraRad(r, gor))) : h("p", { class: "lu-svag hem-tom" }, "Inget att göra just nu 👍"));
    klasser.replaceChildren(...[
      visas.length ? rader(...visas.map((k) => delar.klassRad(k, { ga, vaxla }))) : h("p", { class: "lu-svag hem-tom" }, tomKlasser()),
      dolda > 0 && h("p", { class: "lu-svag hem-dolda" }, `${dolda} ${dolda === 1 ? "klass är dold" : "klasser är dolda"}`,
        knapp({ text: st.visaAlla ? "Dölj dem igen" : "Visa alla", typ: "lank", onClick: visaAlla })),
    ].filter(Boolean));
    if (hade && !harFokus()) ([...lista.querySelectorAll("button")].find((b) => radNyckel(b) === hade) || { focus: () => fokusNara([lista]) }).focus();
    yta.uppdatera();
  }

  ritaKom();
  rita();
  rot.replaceChildren(yta.el);

  // Live i realtid (samma lyssnare som översikten hade); stängs när sidan lämnas.
  const mine = (s) => role.admin || (s.participatingClassIds || []).some((id) => role.classIds.has(id));
  let unsub = () => {};
  try {
    const { watchActiveSessions } = await import("./live/live-data.js");
    unsub = watchActiveSessions((list) => {
      if (!rot.isConnected) return;
      st.live = list.filter(mine);
      if (st.live.some((s) => s.createdBy === uid) && !klart.live) (markeraKlart("live"), ritaKom());
      rita();
    }, () => {});
  } catch { /* Live-raden visas inte */ }
  const tick = setInterval(() => {
    if (!rot.isConnected) return void (clearInterval(tick), unsub());
    rita(); // ett passerat klockslag släcker fokusläget
  }, 15000);
}

/** Samma knapp efter en omritning: radens id och knappens namn. */
const radNyckel = (b) => `${b.closest("li")?.querySelector("[data-lu-valj]")?.getAttribute("data-lu-valj") || ""}|${b.getAttribute("aria-label") || b.textContent}`;
