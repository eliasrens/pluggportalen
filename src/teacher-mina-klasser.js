// ============================================================================
// Pluggporten – lärarsidan: sidorna under Klassen (teacher-mina-klasser.js)
// ----------------------------------------------------------------------------
// #804, #994. Hur går det? | Elever | Vad eleverna ser | Schema och fokus |
// Klasscentret (KLASS_SIDOR i teacher-mina-val.js), var och en med sin adress. De
// visar de befintliga sektionerna ur CLASS_SECTIONS OFÖRÄNDRADE.
//
// Sidorna är en och samma vy: går man från en till en annan byts innehållet på
// plats, och klasser + elever läses EN gång per besök under Klassen (som förr).
// Biblioteket läses när en sektion behöver det, progress bara för vald klass i
// Hur går det?. Klassen väljs i menyn (onKlass i teacher-classes-store.js). Valet
// speglas i adressen (?klass=&del=): klassbyten ersätter den, ett klick på en
// underflik i Hur går det? blir ett eget steg för bakåtknappen.
// Laddas med import() från teacher-classes.js (#271).
// ============================================================================

import * as data from "./data.js";
import { el, esc, icon, teacherHead, teacherNav } from "./teacher-shared.js";
import { countLabel, createClassStore, klasserAndrade, loadLibraryFrom, onKlass, readSavedClass, saveClass, studentCount } from "./teacher-classes-store.js";
import { CLASS_SECTIONS, withLoading } from "./teacher-classes-sections.js";
import { filterClasses, myRole, studentsInClasses } from "./teacher-role.js";
import { lastStatsTab } from "./teacher-stats-av.js";
import { KLASSEN_BASE, klassHash, klassSida, laddningar, sidHjalp, sidSektioner, startVal } from "./teacher-mina-val.js";
import { hjalpRuta } from "./teacher-hjalptext.js";

const sektion = (key) => CLASS_SECTIONS.find((s) => s.key === key);
const lasAdress = () => {
  const [path, query] = window.location.hash.split("?");
  return { sida: path.slice(KLASSEN_BASE.length + 1), query: new URLSearchParams(query || "") };
};

const nyLaddning = laddningar();
let monterad = null; // { page, visa } så länge man är kvar under Klassen

/** Är en sida under Klassen redan öppen? Då byts innehållet på plats, utan nya läsningar. */
export function visaKlassen() {
  if (!monterad?.page.isConnected) return false;
  monterad.visa();
  return true;
}

/** Montera sidan i ctx.app (efter lärarspärren). */
export async function mountKlassen(ctx) {
  const galler = nyLaddning();
  if (!galler()) return;
  ctx.app.replaceChildren(el(`<div class="spinner">Laddar klasser…</div>`));
  let classes, students, role;
  try {
    [classes, students, role] = await Promise.all([data.getClasses(), data.getStudents(), myRole()]);
  } catch (err) {
    if (galler()) ctx.app.replaceChildren(el(`<div class="panel"><div class="msg error">Kunde inte ladda klasser: ${esc(err.message)}</div></div>`));
    return;
  }
  if (!galler()) return; // läraren hann vidare
  // Årskurskonto: bara kontots klasser och elever (§5.2). Admin: alla.
  if (!role.admin) {
    classes = filterClasses(classes, role);
    students = studentsInClasses(students, classes);
  }
  students = students.slice().sort((a, b) => String(a.namn || "").localeCompare(String(b.namn || ""), "sv"));

  const store = createClassStore({ classes, students, loadLibrary: () => loadLibraryFrom(data) });
  const nu = { sida: "hur", del: null, oppen: null, admin: !!role.admin };
  const page = el(`<div class="teacher-page teacher-dark mk-page"><div class="mk-topp"></div><section class="panel mk-klass" aria-label="Vald klass"></section></div>`);
  const topp = page.querySelector(".mk-topp");
  const panel = page.querySelector(".mk-klass");
  let visad = { id: undefined, sida: undefined };
  let head = null;

  const adress = () => klassHash(store.selectedId, nu.sida, nu);
  function persist({ steg = false } = {}) {
    if (window.location.hash.split("?")[0] !== `${KLASSEN_BASE}/${nu.sida}` || window.location.hash === adress()) return;
    history[steg ? "pushState" : "replaceState"](history.state, "", adress());
  }
  // Hur går det?: underfliken minns (lastStatsTab). Ett klick är ett steg för bakåtknappen, resten inte.
  let klickad = false;
  page.addEventListener("click", (e) => (klickad = !!e.target.closest(".stats-tab")), true);
  store.statsOpts = {
    get tab() { return nu.del; },
    onTab: (key) => {
      const steg = klickad && !!nu.del && key !== nu.del;
      klickad = false;
      nu.del = key;
      persist({ steg });
    },
    visaSer: () => ctx.go(klassHash(store.selectedId, "ser", { del: "spel" })),
  };

  function ritaKlass() {
    const cls = store.selected();
    if (!cls) {
      head = null;
      panel.replaceChildren(el(`<div class="cls-detail-empty"><p class="hint">${nu.admin
        ? `Det finns inga klasser än – <a href="#/larare/admin/klasser?vy=ny" class="stats-av-lank">skapa en under Admin → Klasser</a>.`
        : "Kontot har inga klasser än – admin väljer dem under Lärarkonton."}</p></div>`));
      return;
    }
    const sida = klassSida(nu.sida);
    const box = el(`<div class="mk-klass-inner">
      <header class="mk-head"><h2 class="mk-namn"></h2><span class="class-count mk-antal"></span></header>
      <div class="mk-flash"></div>
      <div class="mk-hjalp"></div>
      <div class="mk-innehall" id="mk-innehall"></div>
    </div>`);
    head = { namn: box.querySelector(".mk-namn"), antal: box.querySelector(".mk-antal") };
    ritaHuvud(cls);
    // Engångsbesked från Admin → Skapa klass (#805), t.ex. "✓ Klassen skapades".
    const flash = store.flashes.get(cls.id);
    if (flash) box.querySelector(".mk-flash").replaceChildren(el(`<div class="msg ok">${flash}</div>`));
    store.flashes.delete(cls.id);
    // Hjälptexten överst (DEL 8): hopfällbar, valet sparas per sida.
    box.querySelector(".mk-hjalp").replaceChildren(hjalpRuta(sida.hjalpNyckel || `mina-${sida.key}`, sidHjalp(sida, nu.admin), ctx));
    panel.replaceChildren(box);
    // Läsresan-milstolpar (#528): pokalerna delas ut när klassen öppnas – bara admin (ekonomi, §2.2).
    if (nu.admin) import("./klasscenter/kc-pokal-data.js").then((m) => m.delaUtLasresanMilstolpar(cls.id), () => {});
    ritaInnehall(ctx, cls, box.querySelector(".mk-innehall"), store, nu);
  }

  function ritaHuvud(cls) {
    if (!head) return;
    head.namn.textContent = cls.name || cls.id;
    head.antal.textContent = countLabel(studentCount(cls));
  }

  function update() {
    const cls = store.selected();
    const id = cls ? cls.id : null;
    if (id === visad.id && nu.sida === visad.sida) {
      if (cls) ritaHuvud(cls); // elevantal/fokusläge – innehållet rörs inte
    } else {
      visad = { id, sida: nu.sida };
      ritaKlass();
    }
    persist();
    // Menyn följer med: en ny klass, eller 🔒, 📅 och antalet elever i den som visas.
    if (id && id !== readSavedClass()) saveClass(id);
    else klasserAndrade();
  }

  /** Sidan, klassen och delen som adressen anger. */
  function visa() {
    const { sida, query } = lasAdress();
    const val = startVal(store.classes, { sida, query, statsSaved: lastStatsTab() });
    const nySida = sida !== visad.sida;
    const sammaKlass = val.id === visad.id;
    Object.assign(nu, { sida, del: val.del, oppen: val.oppen });
    store.selectedId = val.id;
    if (nySida) topp.replaceChildren(teacherNav(ctx, sida, { klasser: store.classes }), teacherHead(ctx, sida));
    update();
    if (nySida || !sammaKlass) return;
    // Samma sida och klass, en annan del: bakåtknappen eller en länk.
    if (sida !== "hur") return visaDel(panel, nu);
    // En del som klassen inte har ger den första underfliken, som när adressen öppnas direkt.
    const flik = panel.querySelector(`.stats-tab[data-tab="${CSS.escape(nu.del || "")}"]`) || panel.querySelector(".stats-tab");
    if (!flik) return; // statistiken laddas än, och läser delen när den ritas
    nu.del = flik.dataset.tab;
    if (!flik.classList.contains("active")) flik.click();
    persist();
  }

  const sluta = onKlass((id) => {
    if (!page.isConnected) return sluta();
    if (!id || id === store.selectedId || !store.get(id)) return;
    nu.oppen = null;
    store.select(id);
  });
  store.subscribe(update);
  ctx.app.replaceChildren(page);
  monterad = { page, visa };
  visa();
}

/** Delen i adressen → stället på sidan. */
const DELAR = {
  "ser:omraden": '[data-steg="omraden"]', "ser:spel": '[data-steg="synlighet"]',
  "klasscentret:pokaler": '[data-kc="pokaler"]', "klasscentret:kassa": '[data-kc="kassa"]', "klasscentret:rummet": '[data-kc="inredning"]',
};
function visaDel(host, nu) {
  if (nu.oppen) host.querySelector(`details[data-steg="${nu.oppen}"]`)?.setAttribute("open", "");
  const mal = nu.oppen ? `[data-steg="${nu.oppen}"]` : DELAR[`${nu.sida}:${nu.del}`];
  if (mal) host.querySelector(mal)?.scrollIntoView({ block: "start" });
}

/**
 * Sidans innehåll i en NY värd (en långsam sektion för förra klassen/sidan
 * skriver då i ett lösryckt element). Vad eleverna ser = tre numrerade steg.
 */
async function ritaInnehall(ctx, cls, host, store, nu) {
  const pekar = nu.oppen || (nu.del && nu.del !== "omraden");
  const klar = ritaSektioner(ctx, cls, host, store, nu);
  if (!pekar || nu.sida === "hur") return;
  await klar;
  // Har man redan börjat rulla får sidan inte hoppa.
  if (host.isConnected && window.scrollY < 40) visaDel(host, nu);
}

function ritaSektioner(ctx, cls, host, store, nu) {
  if (nu.sida === "ser") {
    return withLoading(host, "Vad eleverna ser", async () =>
      (await import("./teacher-mina-ser.js")).renderVadElevernaSer(ctx, cls, host, store, nu));
  }
  const keys = sidSektioner(klassSida(nu.sida), nu.admin);
  if (keys.length === 1) {
    const sec = sektion(keys[0]);
    return withLoading(host, sec.what, () => sec.render(ctx, cls, host, store));
  }
  // Flera sektioner staplade med var sin rubrik.
  const klara = [];
  host.replaceChildren(...keys.map((k) => {
    const sec = sektion(k);
    const block = el(`<section class="cls-block mk-block"><h3 class="subhead">${icon(sec.icon, 18)}<span>${esc(sec.label)}</span></h3><div></div></section>`);
    const inner = block.lastElementChild;
    klara.push(withLoading(inner, sec.what, () => sec.render(ctx, cls, inner, store)));
    return block;
  }));
  return Promise.all(klara);
}
