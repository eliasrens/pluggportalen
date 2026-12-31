// ============================================================================
// Rumstid (#1022): klockan i elevens rum. Laddas med import() från rumstid-lage.js, bara när läraren har läget på.
//
//   const tid = skapaRumstid({ meId, rot, titel, rummet, pausa })
//     rummet() → { scen, spar, hud, visa }   scen = null när rummet laddas eller 3D inte går att visa
//     pausa(pa)                       stannar rummet, och startar det igen
//   tid.steg(sek, star)    sek sekunder har gått. star = klockan står still just nu
//   tid.hamta()            läs dagens kvitto igen (eleven kan ha pluggat i en annan flik)
//   tid.spara() → Promise
//   tid.stada({ rummetKvar })   klockan och rutan försvinner. Är rummet kvar går det igen
//
// Går kvittot inte att läsa räknas det som senast lästes. Har det aldrig gått att läsa i dag får eleven starttiden från
// det att rummet öppnades, så att ett fel aldrig stänger ute någon. Den extra tiden sparas inte som använd.
// ============================================================================

import { getStudentData } from "../data.js";
import { serverNow } from "../data-class-lock.js";
import { myntDag } from "../mynt-dag.js";
import { renderTopbar } from "../ui.js";
import { h } from "./djur-panel.js";
import { MAX, START, klocktext, paSvar, tillgang } from "./rumstid-rakna.js";
import { attSkota, skotOm } from "./rumstid-djur.js";
import { skapaTidsruta } from "./rumstid-ruta.js";
import { lasKvitto, tidSparning } from "./rumstid-spara.js";

const SPARA_MS = 60000; // högst en skrivning i minuten
const IGEN = 30; // sekunder till nästa försök att läsa kvittot
const VANTA = 3; // så länge väntar klockan som mest på det första svaret
const ROD = 30, SNART = 60;

/** Finns det en läxa? Samma bevakning som menyn, så den läser inget extra. */
const harLaxor = async (meId) => !!(await (await import("../laxor/elev/laxor-watch.js")).laxorMenyFor(meId));

export function skapaRumstid({ meId, rot, titel, rummet, pausa }) {
  const s = tidSparning(meId);
  const klocka = h("div", { klass: "rum3d-tid", role: "timer", "aria-label": "Rumstid" });
  let dag = null, ruta = null, stangd = false, sagt = false, gomda = [];
  let laser = false, svarat = false, vantat = 0, igen = Infinity, reserv = 0;

  async function hamta() {
    if (laser || stangd) return;
    const denna = dag;
    let gick = true;
    laser = true;
    igen = Infinity;
    try {
      const mynt = await lasKvitto(meId, denna);
      if (denna === dag) s.satt(denna, { mynt: Math.max(mynt, s.las(denna).mynt ?? 0) });
    } catch (err) {
      console.warn("Rumstid: dagens kvitto gick inte att läsa, vi försöker igen", err);
      gick = false;
    }
    laser = false;
    if (denna !== dag) return hamta(); // det blev midnatt under tiden: svaret gäller i går
    svarat = true;
    if (!gick) igen = IGEN;
  }

  /** Byter dag om det har blivit midnatt, och läser då den nya dagens kvitto. → byttes den? */
  function bytDag() {
    const ny = myntDag(serverNow());
    if (ny === dag) return false;
    dag = ny;
    svarat = sagt = false;
    vantat = 0;
    s.franServern(dag, rummet().spar.sd.rumstid);
    if (!s.las(dag).skrivet) s.satt(dag, { skrivet: serverNow() }); // den första skrivningen kommer efter en minut
    const { anvant } = s.las(dag);
    reserv = anvant < MAX ? Math.min(START, anvant) : 0;
    hamta();
    return true;
  }

  /** Tiden som är kvar. reserv gäller bara tills kvittot har gått att läsa en gång. */
  function kvar(t = s.las(dag)) {
    const sek = Math.max(0, tillgang(t) - t.anvant) + (t.mynt === null ? reserv : 0);
    return sek < 0.01 ? 0 : sek;
  }

  function rakna(sek) {
    const t = s.las(dag), nu = serverNow(), sedan = (nu - t.senast) / 1000;
    const gatt = sedan >= 0 && sedan < sek ? sedan : sek; // en annan flik har redan räknat en del av tiden
    const vanlig = Math.min(gatt, Math.max(0, tillgang(t) - t.anvant));
    if (t.mynt === null) reserv = Math.max(0, reserv - (gatt - vanlig));
    s.satt(dag, { anvant: t.anvant + vanlig, senast: nu });
  }

  function sparaIbland() {
    const { skrivet } = s.las(dag), nu = serverNow();
    if (Math.abs(nu - skrivet) >= SPARA_MS && s.osparat(dag)) spara();
  }
  function spara() {
    if (dag === null) return Promise.resolve();
    if (s.osparat(dag)) s.satt(dag, { skrivet: serverNow() });
    return s.spara(dag);
  }

  /** Allt i rummet utom klockan och rutan går inte att nå medan rutan är framme. */
  function gom(pa) {
    if (pa) gomda = [titel, ...rot.children].filter((e) => e !== klocka && e !== ruta.el && !e.inert);
    for (const e of gomda) e.inert = pa;
    if (!pa) gomda = [];
  }
  function oppna() {
    pausa(true);
    ruta = skapaTidsruta({ vid: { tillbaka, ratt, skot, harLaxor: () => harLaxor(meId) } });
    rot.append(ruta.el);
    gom(true);
    ruta.el.focus();
    sparaIbland(); // resten skrivs av steg() inom en minut, eller när eleven lämnar
    hamta();
  }
  function stang() {
    if (!ruta) return false;
    gom(false);
    ruta.stada();
    ruta = null;
    return true;
  }
  function tillbaka() {
    if (!(kvar() > 0) || !stang()) return;
    sagt = false;
    sparaIbland();
    pausa(false);
    rita();
  }
  function ratt() {
    const t = s.las(dag);
    s.satt(dag, { snabb: t.snabb + paSvar(t) });
    rita();
  }
  async function skot() {
    const { spar } = rummet();
    try {
      return await skotOm(spar.sd, meId);
    } finally {
      renderTopbar().catch(() => {}); // mynten i sidomenyn
      const sd = await getStudentData(meId).catch(() => null);
      if (sd && !stangd && rummet().spar === spar) {
        spar.farsk(sd);
        rummet().visa();
        if (ruta) rita();
      }
    }
  }

  function rita() {
    const t = s.las(dag), sek = kvar(t), text = `⏳ ${klocktext(sek)}`;
    if (klocka.textContent !== text) klocka.textContent = text;
    klocka.classList.toggle("rum3d-tid-rod", sek <= ROD);
    klocka.hidden = !!ruta;
    ruta?.visa({ kvar: sek, ger: paSvar(t), djur: attSkota(rummet().spar.sd).length > 0 });
  }

  return {
    hamta() { if (dag !== null && rummet().spar && !bytDag()) hamta(); },
    spara,
    steg(sek, star) {
      const { scen, spar, hud } = rummet();
      if (!scen || !spar) { // rummet laddas, eller så står rutan för datorer utan 3D här
        stang();
        klocka.remove();
        rot.classList.remove("rum3d-med-tid");
        return;
      }
      bytDag();
      igen -= sek;
      if (igen <= 0) hamta();
      vantat += sek;
      if (!svarat && !ruta && vantat < VANTA) return;
      if (klocka.parentNode !== rot) {
        rot.append(klocka);
        rot.classList.add("rum3d-med-tid");
      }
      if (!ruta && !star) rakna(sek);
      sparaIbland();
      const sekKvar = kvar();
      if (sekKvar > SNART) sagt = false;
      if (!ruta && sekKvar <= 0) oppna();
      else if (!ruta && !sagt && sekKvar <= SNART) {
        sagt = true;
        hud.sag("Snart är rumstiden slut. Allt du gör sparas.");
      }
      rita();
    },
    stada({ rummetKvar }) {
      stangd = true;
      if (stang() && rummetKvar) pausa(false);
      klocka.remove();
      rot.classList.remove("rum3d-med-tid");
    },
  };
}
