// ============================================================================
// Pluggporten – lärarsidan: sidorna under Klassen (teacher-mina-klasser.js)
// ----------------------------------------------------------------------------
// #804, #994, #995. Hur går det? | Elever | Vad eleverna ser | Schema och fokus |
// Klasscentret (KLASS_SIDOR i teacher-mina-val.js), var och en med sin adress. Varje
// sida byggs av sin fil i src/larare-klassen/ (kontraktet står i sida.js där).
//
// Sidorna är en och samma vy: går man från en till en annan byts innehållet på
// plats, och klasser + elever läses EN gång per besök under Klassen (som förr).
// Biblioteket läses när en sida behöver det, progress bara för vald klass i
// Hur går det?. Klassen väljs i menyn (onKlass i teacher-classes-store.js). Valet
// speglas i adressen (?klass=&del=&oppen=&elev=): klassbyten ersätter den, ett klick
// på en del eller en detalj blir ett eget steg för bakåtknappen.
// Laddas med import() från teacher-classes.js (#271).
// ============================================================================

import * as data from "./data.js";
import { el, errText, esc, icon, teacherNav, wireHashLinks } from "./teacher-shared.js";
import { createClassStore, klasserAndrade, loadLibraryFrom, onKlass, readSavedClass, saveClass } from "./teacher-classes-store.js";
import { CLASS_SECTIONS, withLoading } from "./teacher-classes-sections.js";
import { filterClasses, myRole, studentsInClasses } from "./teacher-role.js";
import { lastStatsTab } from "./teacher-stats-av.js";
import { KLASSEN_BASE, klassHash, klassSida, laddningar, sidHjalp, sidSektioner, startVal } from "./teacher-mina-val.js";
import { enkelSida, huvud, laddaStil } from "./larare-klassen/sida.js";
import { farLamna, vaktaSidan } from "./larare-klassen/vakt.js";
import { lasTema } from "./larare-ui/tema.js";

/** Sidan → modulen som bygger den. */
const SIDOR = {
  elever: () => import("./larare-klassen/elever.js"),
};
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
    [classes, students, role] = await Promise.all([data.getClasses(), data.getStudents(), myRole(), laddaStil()]);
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
  const nu = { sida: "hur", del: null, oppen: null, elev: null, admin: !!role.admin };
  const page = el(`<div class="teacher-page teacher-dark larare-ui mk-page" data-tema="${lasTema()}"><div class="mk-topp"></div><div class="mk-sida"></div></div>`);
  const topp = page.querySelector(".mk-topp");
  const panel = page.querySelector(".mk-sida");
  let visad = { id: undefined, sida: undefined };
  let oppnadSida = null; // { el, visa?, stada? } ur SIDOR
  let ritar = 0;

  const adress = () => klassHash(store.selectedId, nu.sida, nu);
  function persist({ steg = false } = {}) {
    if (window.location.hash.split("?")[0] !== `${KLASSEN_BASE}/${nu.sida}` || window.location.hash === adress()) return;
    history[steg ? "pushState" : "replaceState"](history.state, "", adress());
  }
  /**
   * En detalj öppnades på sidan ({ elev: id } eller { oppen: nyckel }) eller stängdes (null). Den
   * första blir ett eget steg, så att bakåtknappen stänger den. Stänger man den med knappen går
   * man samma steg tillbaka.
   */
  function oppnad(detalj) {
    const fran = nu.elev || nu.oppen;
    const till = { elev: null, oppen: null, ...detalj };
    if (nu.elev === till.elev && nu.oppen === till.oppen) return;
    Object.assign(nu, till);
    if (!detalj && history.state?.ppDetalj === adress()) return history.back();
    persist({ steg: !!detalj && !fran });
    if (detalj && !fran) history.replaceState({ ...history.state, ppDetalj: klassHash(store.selectedId, nu.sida, { del: nu.del }) }, "");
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
    const jag = ++ritar;
    oppnadSida?.stada?.();
    oppnadSida = null;
    const cls = store.selected();
    if (!cls) return panel.replaceChildren(ingaKlasser(ctx, nu.admin));
    const sida = klassSida(nu.sida);
    const flash = store.flashes.get(cls.id); // engångsbesked från Admin → Skapa klass (#805)
    store.flashes.delete(cls.id);
    // Läsresan-milstolpar (#528): pokalerna delas ut när klassen öppnas – bara admin (ekonomi, §2.2).
    if (nu.admin) import("./klasscenter/kc-pokal-data.js").then((m) => m.delaUtLasresanMilstolpar(cls.id), () => {});
    const vy = { ctx, cls, store, admin: nu.admin, nu, flash, oppnad, farLamna, hjalp: sidHjalp(sida, nu.admin) };
    if (!SIDOR[nu.sida]) return gammalSida(vy, panel);
    panel.replaceChildren(enkelSida(el(`<p class="lu-svag" role="status">Laddar ${esc(sida.key === "elever" ? "elever" : "sidan")}…</p>`)));
    SIDOR[nu.sida]().then((m) => m.sidan(vy)).then((ny) => {
      if (jag !== ritar || !page.isConnected) return ny.stada?.(); // läraren hann vidare
      oppnadSida = ny;
      panel.replaceChildren(ny.el);
      ny.visa?.(); // detaljen i adressen, när listan ligger på plats
    }, (err) => {
      console.error("Sidan kunde inte ritas:", err);
      if (jag === ritar) panel.replaceChildren(enkelSida(el(`<p class="lu-fel" role="alert">Sidan kunde inte laddas – ladda om den om en stund. (${esc(errText(err))})</p>`)));
    });
  }

  function update() {
    const cls = store.selected();
    const id = cls ? cls.id : null;
    if (id !== visad.id || nu.sida !== visad.sida) {
      visad = { id, sida: nu.sida };
      ritaKlass();
    }
    persist();
    // Menyn följer med: en ny klass, eller 🔒, 📅 och antalet elever i den som visas.
    if (id && id !== readSavedClass()) saveClass(id);
    else klasserAndrade();
  }

  /** Sidan, klassen, delen och detaljen som adressen anger. */
  function visa() {
    const { sida, query } = lasAdress();
    const val = startVal(store.classes, { sida, query, statsSaved: lastStatsTab() });
    const nySida = sida !== visad.sida;
    const sammaKlass = val.id === visad.id;
    Object.assign(nu, { sida, del: val.del, oppen: val.oppen, elev: val.elev || null });
    store.selectedId = val.id;
    if (nySida) topp.replaceChildren(teacherNav(ctx, sida, { klasser: store.classes }));
    update();
    if (nySida || !sammaKlass) return;
    // Samma sida och klass, en annan del eller detalj: bakåtknappen eller en länk.
    if (SIDOR[sida]) return oppnadSida?.visa?.();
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
    nu.oppen = nu.elev = null;
    store.select(id);
  });
  store.subscribe(update);
  ctx.app.replaceChildren(page);
  vaktaSidan(page);
  monterad = { page, visa };
  visa();
}

/** Kontot har inga klasser: vad man gör då. */
function ingaKlasser(ctx, admin) {
  const ruta = el(`<p class="lu-svag">${admin
    ? `Det finns inga klasser än – <a href="#/larare/admin/klasser?vy=ny" data-hash="#/larare/admin/klasser?vy=ny">skapa en under Admin → Klasser</a>.`
    : "Kontot har inga klasser än – admin väljer dem under Lärarkonton."}</p>`);
  wireHashLinks(ctx, ruta);
  return enkelSida(ruta);
}

/** En sida som inte är ombyggd än: de gamla sektionerna under det nya sidhuvudet. */
function gammalSida(vy, panel) {
  const host = el(`<div class="mk-innehall" id="mk-innehall"></div>`);
  panel.replaceChildren(enkelSida(huvud(vy, { rubrik: { hur: "Hur går det?", ser: "Vad eleverna ser", schema: "Schema och fokus", klasscentret: "Klasscentret" }[vy.nu.sida] }), host));
  ritaInnehall(vy.ctx, vy.cls, host, vy.store, vy.nu);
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
