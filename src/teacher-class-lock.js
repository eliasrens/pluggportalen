// ============================================================================
// Pluggporten – lärarsidan: fokusläge / klass-lås (teacher-class-lock.js)
// ----------------------------------------------------------------------------
// Issue #436: läraren LÅSER klassen till ETT mål (ett pluggområde ELLER en
// låsbar modul – Läsresan, Ekvationsresan, Hitta rätt!, Mattematchen …) fram
// till ett klockslag. Under låset ser/når eleverna bara målet
// (+ med "Dölj allt annat" försvinner även shop/värld/profil). När klockslaget
// passerar – eller läraren trycker "Lås upp nu" – återgår eleverna automatiskt
// (class-lock-watch.js lyssnar live på klass-dokumentet).
//
// Målen: klassens TILLDELADE områden
// (hela biblioteket om klassen saknar tilldelning, som elevens Plugga-lista)
// med spelbart innehåll + registrets låsbara moduler (STUDENT_MODULES, #734).
// En modul som klassen inte kan nå (opt-in ej påslagen, Mattematchen utan aktiv
// period) visas men går inte att välja. Persistens: data-class-lock.js.
//
// Överst på Klassen → Schema och fokus (larare-klassen/schema.js, #995): först läget
// just nu, sedan formuläret. Laddas med import() – aldrig i bootgrafen (#271).
// ============================================================================

import { visibleGamemodesForClassArea, normalizeEnabledModules, normalizeHiddenModules } from "./gamemode-visibility.js";
import { GARDEN_SYNS } from "./gard-syns.js";
import { errText } from "./teacher-shared.js";
import {
  activeLock,
  areaKey,
  buildLock,
  EFTER,
  formatKlockslag,
  formatKvar,
  lockLabel,
  lockTargetModule,
  LOCK_TARGET_TYPES,
  tillFromKlockslag,
} from "./class-lock.js";
import { setClassLock, clearClassLock, serverNow, syncServerClock } from "./data-class-lock.js";
import { avsnitt, h, ikon, knapp, sparat } from "./larare-ui/index.js";
import { inloggning, sagMissat } from "./larare-klassen/missat.js";
import { hjalp } from "./larare-ui/hjalp.js";
import { folj, syns } from "./larare-klassen/tur.js";

const SNABBVAL_MIN = [15, 30, 45, 60]; // "+N min"-knapparna (bonus till klockslaget)
const HJALP = "Så länge klassen är låst går inget annat att öppna, inte ens med en direktlänk. När tiden är ute, eller när du låser upp, får eleverna tillbaka allt utan att ladda om sidan.";
/** Vad en elev som har lämnat in provet får göra (väljs när provet körs i klassen, #788). */
const EFTER_TEXT = { [EFTER.OVNING]: "bara övning", [EFTER.KLASS]: "klassens vanliga läge", [EFTER.EGNA]: "delarna du valde när du startade provet" };

/** Klassens relevanta områden som { id:"subj/area", namn, grupp } (som elevens lista). */
function malOmraden(cls, library) {
  const tilldelade = Array.isArray(cls.assignedAreas) ? cls.assignedAreas : [];
  const bara = tilldelade.length
    ? new Set(tilldelade.map((a) => areaKey(a.subjectId, a.areaId)))
    : null;
  const ut = [];
  for (const subj of library) {
    for (const a of subj.areas || []) {
      const id = areaKey(subj.id, a.id);
      if (bara && !bara.has(id)) continue;
      if (visibleGamemodesForClassArea(a, cls).length === 0) continue;
      ut.push({ id, namn: a.name || a.id, emoji: a.coverEmoji || "📖", grupp: subj.name || subj.id });
    }
  }
  return ut;
}

// Registrets `villkor` → kan klassen nå modulen just nu? (lärarsidan, EN läsning
// per öppnad sida). Fel → inte valbar. Villkor utan rad här = alltid valbar.
const MAL_VILLKOR = {
  mattematchen: {
    skal: "ingen aktiv period",
    ok: async (cls) => {
      const [mm, core] = await Promise.all([
        import("./tavling/mm-teacher-data.js"),
        import("./tavling/mm-core.js"),
      ]);
      return !!core.activeCompetitionFor(await mm.competitionsForClass(cls.id), [cls.id], serverNow());
    },
  },
};

/**
 * Registrets låsbara moduler (utom område-modulen) som { typ, namn, ikon, grupp,
 * skal } – `skal` = varför målet inte går att välja just nu (annars null).
 */
async function malModuler(cls) {
  const pa = new Set(normalizeEnabledModules(cls.enabledModules));
  const dolda = new Set(normalizeHiddenModules(cls.hiddenModules)); // #735
  // Prov (lockId, #740) låses till ett tillfälle från "Kör i klass" – inte härifrån.
  const moduler = LOCK_TARGET_TYPES.map(lockTargetModule).filter((m) => !m.lockAreas && !m.lockId);
  return Promise.all(moduler.map(async (m) => {
    const villkor = MAL_VILLKOR[m.villkor];
    let skal = null;
    if (m.optIn && !pa.has(m.id)) skal = "inte påslagen för klassen";
    else if (dolda.has(m.id)) skal = "dold för klassen";
    else if (villkor && !(await villkor.ok(cls).catch(() => false))) skal = villkor.skal;
    return { typ: m.id, namn: m.label, ikon: m.ikon, grupp: m.lockGrupp || "Moduler", skal };
  }));
}

/** "HH:MM" för `now` + `min` minuter, avrundat uppåt till närmaste 5 min. */
function klockslagOm(min) {
  const d = new Date(serverNow() + min * 60_000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  return formatKlockslag(d.getTime());
}

/** Raderna per grupp, i den ordning de kommer. */
const perGrupp = (lista) => {
  const ut = new Map();
  lista.forEach((x) => ut.set(x.grupp, [...(ut.get(x.grupp) || []), x]));
  return [...ut];
};

/**
 * Fokusläget för klassen `cls`: { el, stada }.
 * @param {object} cls     klassdokumentet (muteras: cls.lock vid spar)
 * @param {Array} library  ämnen med sina område-dokument (loadLibrary)
 * @param {{onChange?:Function}} [opts] onChange anropas efter sparat lås/upplåsning
 *   (klassvalet i menyn visar låset direkt, #449 F1)
 */
export async function klassensFokuslage(cls, library, { onChange } = {}) {
  await syncServerClock().catch(() => 0);
  const omraden = malOmraden(cls, library);
  const moduler = await malModuler(cls);
  const start = activeLock(cls, serverNow());

  // Målen: Plugga-områden per ämne, sedan Läsning och Moduler (registrets lockGrupp).
  // Ett mål klassen inte når är gråat – utom det som redan är låst, så läraren kan
  // flytta sluttiden.
  const valbar = (m) => !m.skal || start?.mal.typ === m.typ;
  const val = (value, text, disabled = false) => h("option", { value, disabled }, text);
  // Låst till ett provtillfälle (#740): målet går inte att välja här, men det
  // aktiva låset ska kunna flyttas (sluttid) utan att tappa sitt tillfälle.
  const tillfalleMal = start && lockTargetModule(start.mal.typ)?.lockId ? start.mal : null;
  const provet = tillfalleMal && lockTargetModule(tillfalleMal.typ);
  const malEl = h("select", { class: "lu-inmatning kl-mal", "aria-label": "Lås klassen till" },
    provet && h("optgroup", { label: provet.label }, val(tillfalleMal.typ, `${provet.ikon} ${lockLabel(start)}`)),
    perGrupp(omraden).map(([grupp, lista]) => h("optgroup", { label: `Plugga · ${grupp}` }, lista.map((o) => val(`omrade:${o.id}`, `${o.emoji} ${o.namn}`)))),
    perGrupp(moduler).map(([grupp, lista]) => h("optgroup", { label: grupp }, lista.map((m) => val(m.typ, `${m.ikon} ${m.namn}${m.skal ? ` (${m.skal})` : ""}`, !valbar(m))))));
  const tillEl = h("input", { type: "time", step: "60", class: "lu-inmatning", "aria-label": "Till klockan" });
  const doljEl = h("input", { type: "checkbox", class: "lu-kryss" });

  // --- Läget just nu --------------------------------------------------------------
  const rubriken = h("p", { class: "kl-nu-text" }), under = h("p", { class: "lu-svag" });
  const lasUpp = knapp({ text: "Lås upp nu", onClick: () => gor(lasUpp, { klart: "Klassen är upplåst", vad: "Lås upp nu, i fokusläget" }, async () => {
    await clearClassLock(cls.id);
    delete cls.lock;
  }) });
  const nu = h("div", { class: "kl-nu" }, ikon("lock", 24), h("div", { class: "lu-vaxer" }, rubriken, under), lasUpp);
  const skriv = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const ritaNu = () => {
    const lock = activeLock(cls, serverNow());
    nu.classList.toggle("kl-nu-last", !!lock);
    lasUpp.hidden = !lock;
    skriv(las.querySelector(".lu-knapp-text"), lock ? "Uppdatera låset" : "Lås klassen");
    skriv(rubriken, lock ? `Låst till ${lockLabel(lock)} till ${formatKlockslag(lock.till)}` : "Klassen är inte låst");
    skriv(under, lock
      ? [`${formatKvar(lock.till - serverNow())} kvar`, lock.doljOvrigt && "allt annat är dolt", EFTER_TEXT[lock.efter?.lage] && `efter inlämnat prov: ${EFTER_TEXT[lock.efter.lage]}`].filter(Boolean).join(" · ")
      : "Eleverna ser alla sina områden.");
  };

  // --- Formuläret -------------------------------------------------------------------
  const kvitto = sparat(), fel = h("p", { class: "lu-fel", role: "alert" });
  const varden = () => [malEl.value, tillEl.value, doljEl.checked];
  let gallande;
  const andrat = () => {
    const ja = varden().some((v, i) => v !== gallande[i]);
    angra.hidden = !ja;
    if (ja) form.setAttribute("data-osparat", "Lås klassen eller ångra ändringarna innan du går vidare.");
    else form.removeAttribute("data-osparat");
  };
  const satt = (v) => { [malEl.value, tillEl.value, doljEl.checked] = v; fel.textContent = ""; andrat(); };
  /**
   * Skriv låset. Går det fel står felet vid knapparna och formuläret är orört. Har läraren gått till en
   * annan sida säger missat.js att `vad` inte gick.
   */
  async function gor(b, { klart, vad }, fn) {
    const vem = inloggning();
    b.disabled = true;
    fel.textContent = "";
    kvitto.rensa();
    try {
      await folj(fn());
      onChange?.();
      kvitto.visa(klart);
    } catch (err) {
      fel.textContent = err.besked || `Det gick inte att spara. ${errText(err)}`;
      if (!err.besked && !syns(form)) sagMissat(vad, cls, err, vem);
    }
    b.disabled = false;
    ritaNu();
    if (b.hidden && syns(form)) las.focus();
  }
  const nej = (besked) => Object.assign(new Error(besked), { besked });
  const las = knapp({ text: "Lås klassen", typ: "huvud", onClick: () => gor(las, { klart: "Klassen är låst", vad: "Lås klassen, i fokusläget" }, async () => {
    const till = tillFromKlockslag(tillEl.value, serverNow());
    if (!till) throw nej(`Välj ett klockslag senare idag, till exempel ${klockslagOm(30)}.`);
    const valt = malEl.value, doljOvrigt = doljEl.checked;
    const omrade = valt.startsWith("omrade:") ? omraden.find((o) => `omrade:${o.id}` === valt) : null;
    const modul = moduler.find((m) => m.typ === valt && valbar(m));
    const lock = buildLock(
      omrade
        ? { typ: "omrade", id: omrade.id, namn: omrade.namn, till, doljOvrigt }
        : tillfalleMal && valt === tillfalleMal.typ
        ? { ...tillfalleMal, till, doljOvrigt, efter: start.efter } // efter-valet (#788) följer med
        : { typ: modul?.typ, till, doljOvrigt }
    );
    if (!lock) throw nej("Välj vad klassen ska låsas till.");
    cls.lock = await setClassLock(cls.id, lock);
    gallande = varden();
    andrat();
  }) });
  const angra = knapp({ text: "Ångra", typ: "tyst", onClick: () => { satt(gallande); las.focus(); } });

  const form = h("div", { class: "kl-lasform", on: { input: () => andrat() } },
    h("div", { class: "kl-falt" },
      h("label", { class: "lu-falt" }, h("span", {}, "Lås till"), malEl),
      h("label", { class: "lu-falt" }, h("span", {}, "Till klockan"), tillEl),
      h("div", { class: "lu-knappar", role: "group", "aria-label": "Snabbval för sluttiden" }, SNABBVAL_MIN.map((m) =>
        knapp({ text: `+${m} min`, typ: "lank", onClick: () => { tillEl.value = klockslagOm(m); andrat(); } })))),
    h("label", { class: "kl-kryss" }, doljEl, h("span", { class: "kl-kryssnamn" }, "Dölj allt annat",
      h("span", { class: "lu-hjalp" }, `Döljer också shoppen, huset${GARDEN_SYNS ? ", gården" : ""} och rummet. Annars döljs bara de andra områdena och delarna.`))),
    h("div", { class: "lu-knappar" }, las, angra, kvitto.el), fel);

  // Förifyllt med det aktiva låset, annars första målet om 45 min.
  if (start) malEl.value = start.mal.typ === "omrade" ? `omrade:${start.mal.id}` : start.mal.typ;
  else malEl.value = [...malEl.querySelectorAll("option")].find((o) => !o.disabled)?.value || "";
  tillEl.value = start ? formatKlockslag(start.till) : klockslagOm(45);
  doljEl.checked = !!start?.doljOvrigt;
  gallande = varden();
  andrat();
  ritaNu();
  const tick = setInterval(ritaNu, 1000); // tiden kvar

  const rubrik = avsnitt("Fokusläge"), fraga = hjalp(HJALP, null, "Hjälp om fokusläge");
  rubrik.append(fraga.knapp);
  return { el: h("section", { class: "kl-fokus" }, rubrik, fraga.text, nu, form), stada: () => clearInterval(tick) };
}
