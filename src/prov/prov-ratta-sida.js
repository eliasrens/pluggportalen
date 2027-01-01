// ============================================================================
// Prov (#741, spec §6–§7): rättningsvyn #/larare/prov/ratta?t=<tillfälle>
// med två lägen (flikar):
//   Per fråga (standard, §6.1)  en fråga i taget: facit + bedömningsstöd
//                               överst, alla elevers svar under – identiska
//                               kortsvar/luckor som EN grupp ("Birka – 12 elever")
//   Per elev (§6.2)             en elev med hela provet, totalen, nivån,
//                               helhetskommentaren, Lämna tillbaka / Ångra
// Läser EN gång när vyn öppnas (tillfället, facit, alla svar, alla
// rättningar – inga lyssnare, §6.3) och sparar automatiskt (prov-sparning.js
// med lärarens tak). Förslagen sparas med auto: true direkt.
// "Rätta alla automatiska frågor" (#764, §6.0) överst i alla flikar
// (prov-ratta-alla-vy.js); &rattaAlla=1 (knappen i tillfällets översikt) kör den direkt.
// Tangenterna: prov-ratta-tangenter.js. Rutan "Lämna tillbaka": prov-ratta-lamna.js.
// Läget och fråga/elev står i hashen (&lage=elev&e=<uid>, &f=<fråga>) men byts
// med replaceState – vyn laddas inte om. Laddas DYNAMISKT (#271). CSS:
// prov-ratta.css (.provl-r-) + prov-resultat.css (svaren).
// ============================================================================

import { errText, isTeacher, lamnad, renderGate, teacherNav } from "../teacher-shared.js";
import { getClasses } from "../data-classes.js";
import { onKlass } from "../teacher-classes-store.js";
import { getStudentsByIds } from "../data-content.js";
import { formatKlockslag } from "../class-lock.js";
import { knapp, sidhuvud, tomtLage } from "../larare-ui/index.js";
import { enkelYta, felText, oppnaYta, tillbaka } from "../larare-undervisning/vy.js";
import { STATUS, STATUS_NAMN, fragaNummer } from "./prov-modell.js";
import { aterlamnaPlan, rattFragor, rattStatusText } from "./prov-rattning-logik.js";
import { laddaRattning } from "./prov-rattning-data.js";
import { skapaRattningsLager } from "./prov-ratta-lager.js";
import { perElev, perFraga } from "./prov-ratta-lagen.js";
import { rattaAllaVy } from "./prov-ratta-alla-vy.js";
import { elevStatVy, oversiktVy } from "./prov-stat-vy.js";
import { granserFor } from "./prov-statistik.js";
import { granserKontroll } from "./prov-granser-kontroll.js";
import { sparaGranser } from "./prov-rattning-data.js";
import { lamnaRuta, myntBesked } from "./prov-ratta-lamna.js";
import { rattaTangenter } from "./prov-ratta-tangenter.js";
import { gallerElev, tillfalleNamn } from "./prov-anpassningar.js";
import { lamnadeText } from "./prov-helskarm.js";
import { LISTA, oversiktHash } from "./prov-tillfalle-val.js";
import { blanda } from "./typer/delat.js";
import { h, laddaCss } from "./prov-vy.js";

export const rattaHash = (t, extra = "") => `#/larare/prov/ratta?t=${encodeURIComponent(t)}${extra}`;
const DOLJ_NYCKEL = "pp:prov:doljNamn";
const SPARTEXT = {
  fel: "Kunde inte spara – kontrollera internet. Rättningen finns kvar här och sparas igen.",
  nekad: "Rättningen kunde inte sparas (behörighet). Ladda om sidan.",
  sparar: "Sparar…",
};

/** Route-handler: #/larare/prov/ratta?t=… */
export async function pageProvRatta(ctx) {
  const route = window.location.hash;
  const q = new URLSearchParams(route.split("?")[1] || "");
  const t = q.get("t") || "";
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  teacherNav(ctx, "provtillfallen");
  const rot = await oppnaYta(ctx, { cls: "provl-sida provl-r-sida", laddar: "Laddar rättningen…", stilar: ["former.css", "prov.css"] });
  await Promise.all(["prov-elev.css", "prov-resultat.css", "prov-statistik.css", "prov-ratta.css"].map(laddaCss));

  let data;
  let elever;
  try {
    data = t ? await laddaRattning(t) : null;
    if (!data) throw new Error("Provtillfället finns inte (det kan ha raderats).");
    if (data.tf.status === STATUS.FORBERETT) throw new Error("Provet har inte öppnats än – det finns inget att rätta.");
    const klass = (await getClasses()).find((c) => c.id === data.tf.classId);
    // Ett omprov (#748): bara de valda eleverna (och den som ändå har ett svar).
    const ids = [...new Set([...(klass?.studentIds || []).filter((id) => gallerElev(data.tf, id)), ...Object.keys(data.svar)])];
    // Elevernas namn – en gång (§9.2: en klass i taget).
    const namn = Object.fromEntries((await getStudentsByIds(ids)).map((e) => [e.id, e.namn || e.username || e.id]));
    elever = ids.map((id) => ({ id, namn: namn[id] || "Okänd elev" })).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
    data.tf.klassNamn = klass?.name || data.tf.classId;
  } catch (err) {
    rot.replaceChildren(enkelYta(tillbaka("Provtillfällen", LISTA), sidhuvud({ rubrik: "Rätta prov" }), felText(errText(err))));
    return;
  }
  if (lamnad(ctx) || window.location.hash !== route) return;
  rattningsVy(ctx, rot, data, elever, q);
}

function rattningsVy(ctx, rot, data, elever, q) {
  const { tf, svar } = data;
  const t = tf.id;
  const fragor = tf.fragor || [];
  const rf = rattFragor(fragor);
  const poangsatt = tf.installningar?.poang !== false;
  // Bara inlämnade prov rättas; de som skriver kommer med när vyn laddas om.
  const med = elever.filter((e) => svar[e.id]?.inlamnad === true).map((e) => e.id);
  const skriver = elever.filter((e) => svar[e.id] && !svar[e.id].inlamnad).length;
  const ejBorjat = elever.filter((e) => !svar[e.id]).length;
  const namn = Object.fromEntries(elever.map((e) => [e.id, e.namn]));
  // "Dölj namn" (§6.1): Elev 1, Elev 2 … i en ordning som inte följer alfabetet.
  const anonym = Object.fromEntries(blanda(med, `dolj:${t}`).map((uid, i) => [uid, `Elev ${i + 1}`]));
  let doljNamn = localStorage.getItem(DOLJ_NYCKEL) === "1";

  const sparStatus = h("span", { class: "provl-r-spar", role: "status", "aria-live": "polite" });
  const lager = skapaRattningsLager({
    data, med,
    onStatus: (s) => {
      sparStatus.textContent = SPARTEXT[s.lage] || (s.tid ? `Sparat ${formatKlockslag(s.tid)}` : "");
      sparStatus.dataset.lage = s.lage;
    },
  });

  let lage = ["elev", "oversikt"].includes(q.get("lage")) ? q.get("lage") : "fraga";
  // Översikten (#742): en elev i elevvyn (&e=) eller hela klassen; svaret att visa efter klick på en cell.
  let statElev = lage === "oversikt" && med.includes(q.get("e")) ? q.get("e") : null;
  let fokusFraga = lage === "elev" ? q.get("f") : null;
  const index = { fraga: Math.max(0, rf.findIndex((f) => f.id === q.get("f"))), elev: Math.max(0, med.indexOf(q.get("e"))) };
  let aktiv = null; // { el, uppdatera } för läget som visas

  // --- skalet -------------------------------------------------------------------
  const statusRad = h("span", { class: "provl-r-raknare" });
  const allaKnapp = knapp({ text: "Lämna tillbaka till alla rättade", typ: "huvud", onClick: () => lamnaAlla() });
  // #764: "Rätta alla automatiska frågor" + sammanfattningen (länken går till Per fråga).
  const auto = rattaAllaVy({
    lager, fragor,
    oppnaFraga: (fid) => v.oppnaFraga(fid),
    onKlar: () => ritaInnehall(),
  });
  const doljRuta = h("input", { type: "checkbox", checked: doljNamn });
  doljRuta.addEventListener("change", () => {
    doljNamn = doljRuta.checked;
    try { localStorage.setItem(DOLJ_NYCKEL, doljNamn ? "1" : "0"); } catch {}
    ritaInnehall();
  });
  const FLIKAR = { fraga: "Per fråga", elev: "Per elev", oversikt: "Översikt" };
  const flikar = Object.keys(FLIKAR).map((id) => h("button", {
    type: "button", role: "tab", class: "lu-flik provl-r-flik", "data-lage": id, text: FLIKAR[id],
    on: { click: () => { lage = id; statElev = null; ritaInnehall(); } },
  }));
  const innehall = h("div", { class: "provl-r-innehall" });
  // #796: färggränserna – samma kontroll i alla lägen, ändras när som helst (även stängt/tillbakalämnat).
  const granser = granserKontroll({
    granser: granserFor(tf.installningar),
    // Direkt i alla vyer (ritas om), sedan tillfället – den enda källan (klassens Prov-flik läser den också).
    onForhandsvisa: (g) => { tf.installningar = { ...tf.installningar, granser: g }; ritaInnehall(); },
    onSpara: (g) => sparaGranser(t, g),
  });
  const vy = h("div", { class: "teacher-dark uv-form provl-r" },
    h("p", { class: "hint provl-fakta", text: [
      STATUS_NAMN[tf.status] || tf.status, `${rf.length} frågor`, `${med.length} inlämnade prov`,
      skriver ? `${skriver} skriver fortfarande` : "", ejBorjat ? `${ejBorjat} har inte skrivit` : "",
      poangsatt ? "" : "utan poäng",
    ].filter(Boolean).join(" · ") }),
    tf.status === STATUS.OPPET ? h("p", { class: "msg provl-r-oppet", text: "Provet är fortfarande öppet. Du rättar de inlämnade proven – ladda om sidan när fler har lämnat in." }) : null,
    h("div", { class: "provl-r-verktyg" }, statusRad, sparStatus, auto.knapp,
      h("a", { class: "btn ghost", href: oversiktHash(t), text: "Till provtillfället" })),
    granser.el,
    auto.panel,
    h("div", { class: "provl-r-flikrad" },
      h("div", { class: "lu-flikar provl-r-flikar", role: "tablist", "aria-label": "Rättningsläge" }, flikar),
      h("label", { class: "provl-kryss provl-r-dolj" }, doljRuta, " Dölj namn")),
    innehall);
  rot.replaceChildren(enkelYta(tillbaka("Provtillfällen", LISTA),
    sidhuvud({ rubrik: tillfalleNamn(tf), klass: tf.klassNamn, knappar: [allaKnapp] }), vy));

  function ritaStatus() {
    statusRad.textContent = rattStatusText(lager.status());
    const klara = aterlamnaPlan(med, lager.rattningar, fragor).klara.length;
    allaKnapp.disabled = !klara;
    allaKnapp.title = klara ? "" : "Ingen elev är färdigrättad än";
    aktiv?.uppdatera();
  }

  if (!med.length) {
    innehall.replaceChildren(tomtLage({
      ikon: "inbox",
      rubrik: "Inga inlämnade prov än",
      text: skriver ? `${skriver} elever skriver fortfarande. Ladda om sidan när de har lämnat in, eller stäng provet.` : "Ingen elev har skrivit provet.",
    }));
    [...flikar, allaKnapp, auto.knapp, doljRuta].forEach((x) => (x.disabled = true));
    granser.el.hidden = true;
    statusRad.textContent = "";
    return;
  }

  // Vyernas kontext (prov-ratta-lagen.js).
  const v = {
    lager, tf, fragor, rf, nr: fragaNummer(fragor), facit: data.facit, bedomningsstod: data.bedomningsstod, kriterier: data.kriterier, med,
    poangsatt, nivaer: tf.installningar?.nivaer === true, index,
    svarAv: (uid, fid) => svar[uid]?.svar?.[fid],
    // #748/#810: "Lämnade provet 2 gånger (10:42 bytte flik, …)" – diskret, bara information.
    flikbyteText: (uid) => lamnadeText(svar[uid]),
    visNamn: (uid) => (doljNamn ? anonym[uid] : namn[uid]),
    // CSV och utskrift (#747) har alltid det riktiga namnet – de är lärarens egna papper.
    riktigtNamn: (uid) => namn[uid] || "Okänd elev",
    ga({ fraga, elev, fokus = false }) {
      if (fraga != null) index.fraga = Math.min(rf.length - 1, Math.max(0, fraga));
      if (elev != null) index.elev = Math.min(med.length - 1, Math.max(0, elev));
      ritaInnehall({ fokus });
    },
    andrat(uids) {
      lager.andrat(uids);
      ritaStatus();
    },
    lamnaTillbaka: (uids) => lamna(uids, 0),
    // Facit i efterhand (#764): sparas i privat/facit, används nästa gång "Rätta alla" körs.
    async godkannAven(f, g) {
      try {
        const ok = await lager.godkannAven(f, g.text, g.lucka);
        sparStatus.textContent = ok ? `”${g.text}” är godkänt i facit. Tryck ”Rätta alla automatiska frågor” för att rätta om.` : `”${g.text}” finns redan i facit.`;
        sparStatus.dataset.lage = "sparat";
        return true;
      } catch (err) {
        sparStatus.textContent = `Kunde inte spara i facit: ${errText(err)}`;
        sparStatus.dataset.lage = "fel";
        return null;
      }
    },
    // Översikten och elevvyn (#742, prov-stat-vy.js).
    stat: { sort: "namn" },
    granser: () => granserFor(tf.installningar),
    oppnaElev: (uid) => { lage = "oversikt"; statElev = uid; ritaInnehall({ topp: true }); },
    tillKlassen: () => { lage = "oversikt"; statElev = null; ritaInnehall({ topp: true }); },
    oppnaSvar(uid, fid) {
      lage = "elev";
      index.elev = Math.max(0, med.indexOf(uid));
      fokusFraga = fid;
      ritaInnehall({ topp: !fid });
    },
    oppnaFraga(fid) {
      lage = "fraga";
      index.fraga = Math.max(0, rf.findIndex((f) => f.id === fid));
      ritaInnehall({ topp: true });
    },
    angra: async (uid) => {
      try {
        await lager.angra(uid);
        ritaInnehall();
      } catch (err) {
        sparStatus.textContent = `Kunde inte ångra: ${errText(err)}`;
        sparStatus.dataset.lage = "fel";
      }
    },
  };

  let route = window.location.hash;
  function ritaInnehall({ fokus = false, topp = false } = {}) {
    flikar.forEach((f) => {
      const valt = f.dataset.lage === lage;
      f.setAttribute("aria-selected", valt ? "true" : "false");
      f.classList.toggle("provl-r-flik-vald", valt);
    });
    const lista = rot.querySelector(".lu-lista"); // rullar själv på en dator, annars rullar sidan
    const scroll = [window.scrollY, lista.scrollTop];
    aktiv = lage === "fraga" ? perFraga(v) : lage === "elev" ? perElev(v) : statElev ? elevStatVy(v, statElev) : oversiktVy(v);
    innehall.replaceChildren(aktiv.el);
    const extra = lage === "elev" ? `&lage=elev&e=${encodeURIComponent(med[index.elev])}`
      : lage === "oversikt" ? `&lage=oversikt${statElev ? `&e=${encodeURIComponent(statElev)}` : ""}`
        : `&f=${encodeURIComponent(rf[index.fraga]?.id || "")}`;
    route = rattaHash(t, extra);
    if (window.location.hash !== route) history.replaceState(null, "", route);
    ritaStatus();
    // Klick på en cell i översikten (#742): just det svaret i Per elev.
    const malKort = fokusFraga && lage === "elev" ? innehall.querySelector(`.provl-r-kort[data-f="${CSS.escape(fokusFraga)}"]`) : null;
    fokusFraga = null;
    if (malKort) {
      malKort.focus({ preventScroll: true });
      malKort.scrollIntoView({ block: "center" });
    } else if (fokus) {
      innehall.querySelector(".provl-r-kort")?.focus({ preventScroll: true });
      innehall.scrollIntoView({ block: "start", behavior: "smooth" });
    } else if (topp) innehall.scrollIntoView({ block: "start" });
    else {
      window.scrollTo?.(0, scroll[0]);
      lista.scrollTop = scroll[1];
    }
  }

  // --- Lämna tillbaka (§7) -------------------------------------------------------
  function lamnaAlla() {
    const plan = aterlamnaPlan(med, lager.rattningar, fragor);
    lamna(plan.klara, plan.ejKlara.length);
  }

  const lamna = (uids, ejKlara) => lamnaRuta(uids, ejKlara, {
    tf, lager, poangsatt, visNamn: v.visNamn,
    klar: (ut) => { visaMynt(ut); ritaInnehall(); },
  });

  // Pluggmyntens utfall (#746) i sparraden.
  function visaMynt(ut) {
    const b = myntBesked(ut);
    if (!b) return;
    sparStatus.textContent = b.text;
    sparStatus.dataset.lage = b.lage;
  }

  const tangent = rattaTangenter({ vy, innehall, nasta: () => {
    if (lage !== "fraga" || index.fraga >= rf.length - 1) return false;
    v.ga({ fraga: index.fraga + 1, fokus: true });
    return true;
  } });
  document.addEventListener("keydown", tangent);

  // Lämnar läraren vyn eller fliken, eller byter klass i menyn, sparas det direkt.
  const spola = () => lager.spola();
  const synlighet = () => { if (document.hidden) spola(); };
  const slutaFoljaKlass = onKlass(spola);
  const bort = () => {
    if (window.location.hash === route) return;
    spola();
    slutaFoljaKlass();
    document.removeEventListener("keydown", tangent);
    window.removeEventListener("hashchange", bort);
    window.removeEventListener("pagehide", spola);
    document.removeEventListener("visibilitychange", synlighet);
  };
  window.addEventListener("hashchange", bort);
  window.addEventListener("pagehide", spola);
  document.addEventListener("visibilitychange", synlighet);

  ritaInnehall();
  // Översiktens knapp (#764): &rattaAlla=1 → kör direkt (hashen skrivs om utan den).
  if (q.get("rattaAlla") === "1") auto.kor();
  // Mynt som inte hann betalas ut förra gången (avbrott, nekad) – som Live-historiken.
  lager.betalaKvar().then((ut) => { if (ut.length && vy.isConnected) { visaMynt(ut); aktiv?.uppdatera(); } });
}
