// ============================================================================
// Rummet i 3D (#1011): rumsnivån i appen. Sätter ihop scenen, möbleringen, lådan och
// sparningen. Laddas bara med import() från pages-varld.js.
//
//   const sida = oppnaRumSida({ lager, titel, vidFarg, avatar, stangOverst });
//     lager    elementet rummet visas i (#rum-lager)
//     titel    där rumsknapparna läggs
//     vidFarg(rum, paletteId)   väggfärgen ändrades (rum 1:s är också husets)
//     avatar() → { avatarId, avatarItems }   figuren som går i rummet
//     stangOverst() → bool      Escape: stäng verktygsmenyn eller panelen ovanpå rummet, om någon är öppen
//   sida.nyaKlader()            eleven bytte kläder
//   sida.stang() → Promise      sparar och städar. Går att anropa flera gånger
//
// Rummet stänger sig självt när det försvinner ur sidan, så att inget blir osparat när eleven
// går till shoppen eller loggar ut. Se rum-spara.js för vad som händer när det inte går att spara.
// ============================================================================

import { currentStudentId } from "../data.js";
import { flash } from "../ui.js";
import { createFullscreenButton } from "../helskarm.js";
import { laddaHusPokaler } from "../hitta-ratt/hr-pokal-rum.js";
import { skapaDjur } from "./djur-sida.js";
import { skapaEgnaBilder } from "./rum-djurbild.js";
import { kannPokaler } from "./recept/pokaler.js";
import { rumDorrar } from "./rum-dorrar.js";
import { skapaGang } from "./rum-ga.js";
import { skapaHud } from "./rum-hud.js";
import { harPlats } from "./rum-inne.js";
import { skapaLadaVy } from "./rum-lada-vy.js";
import { laddaRumScen, provaIgen, varLangsam } from "./rum-ladda.js";
import { vagFri } from "./rum-ledigt.js";
import { lasLjusval } from "./rum-ljusval.js";
import { skapaMarkor } from "./rum-markor.js";
import { skapaMoblering } from "./rum-mobler.js";
import { oppnaSparning } from "./rum-spara.js";
import { skapaStyr } from "./rum-styr.js";

const TOPP = 62; // px: knapparna högst upp
const OMSTART_MS = 1000; // efter att webbläsaren tappat grafiken
const IGEN_MS = 60000; // tappas den igen så här snart är det inget att försöka mer med
const TEXT = {
  valkommen: "Välkommen till ditt rum i 3D! Alla dina saker ligger i lådan. Dra ut dem och möblera som du vill.",
  hall: "Flytta med pilarna och vrid med R. Enter ställer ner. Escape avbryter.",
  dorr: "Det går inte att gå in genom dörren nu. Flytta en möbel om du vill kunna göra det.",
  fel: "Rummet gick inte att spara just nu. Inget försvinner. Vi försöker igen.",
  drojer: "Rummet är inte sparat än. Är du ansluten till nätet?",
  sparat: "Nu är rummet sparat.",
  kvar: "Det sista du ändrade i rummet är inte sparat än. Det sparas nästa gång du öppnar rummet här.",
  laddfel: "Rummet gick inte att öppna. Dina saker är kvar.",
  ingen3d: "Rummet i 3D går inte att visa på den här datorn. Dina saker är kvar.",
  langsam: "Datorn orkar inte visa rummet i 3D just nu. Dina saker är kvar.",
};

/** Tomt i alla rum: eleven har inte möblerat än. */
const forstaGangen = (rumLista) => rumLista.every((r) => !Object.keys(r.saker).length && !Object.keys(r.djur).length);

export function oppnaRumSida({ lager, titel, vidFarg = () => {}, avatar = () => ({}), stangOverst = () => false, laddaScen = laddaRumScen }) {
  const meId = currentStudentId();
  const lugnt = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rot = document.createElement("div");
  rot.className = "rum3d";
  rot.innerHTML = `<div class="rum3d-yta" tabindex="0" role="application"></div>`;
  const yta = rot.firstElementChild;
  lager.append(rot);

  let nyScen = null, tappades = -Infinity;
  let spar = null, m = null, scen = null, styr = null, markor = null, lada = null, hud = null, bilder = null;
  let stangd = false, funnits = false, bild = 0, forra = 0, varFri = true, osparat = false, visatRum = null;
  const ljus = lasLjusval(meId);
  const gang = skapaGang({
    rot, yta, titel, lugnt, ljus, avatar, stangOverst: () => djur.stangOverst() || stangOverst(),
    rummet: () => ({ scen, m, spar, hud }),
    vid: {
      in() {
        styr.stada();
        styr = null;
        lada.el.hidden = true;
        matt();
      },
      ut() {
        lada.el.hidden = false;
        styr = skapaStyr({ yta, scen, m, vid });
        visa();
        matt();
      },
      bytRum, visa, losa: () => djur.losa(),
    },
  });
  const djur = skapaDjur({ meId, lugnt, visa, rummet: () => ({ rot, scen, m, spar, hud, markor, gang, bilder }) });
  let tangenter = null; // saken som tangentbordet tog ur lådan, så att fokus hittar tillbaka
  const matare = new ResizeObserver(matt);

  /** Ritar om allt som kan ha ändrats. */
  function visa() {
    if (stangd || !m) return;
    const fokus = document.activeElement;
    const { rum, hall, vald } = m, { saker, fonster } = m.syns();
    if (scen) {
      const { index, paletteId, golv } = rum, nytt = [index, paletteId, golv].join();
      if (nytt !== visatRum) scen.visaRum({ ...rum, saker });
      else scen.visaSaker(saker);
      visatRum = nytt;
      djur.visa();
      scen.visaFonster(fonster);
      scen.visaDorrar(rumDorrar(rum));
      gang.inne?.satRum(rum);
      const nyckel = hall?.nyckel ?? vald;
      if (nyckel && (nyckel !== "fonster" || fonster)) markor.visa({ karta: saker, fonster, matt: rum.matt, nyckel, lage: hall ? (hall.ok ? "ja" : "nej") : "vald" });
      else markor.dolj();
    }
    if (!hall && !gang.inne) lada.rita();
    const drar = !!styr?.drar;
    hud.visa({ m, drar, tips: gang.inne ? "" : hall && !drar ? TEXT.hall : forstaGangen(m.rumLista) ? TEXT.valkommen : "" });
    // En knapp som försvann får inte ta tangentbordet med sig.
    if (rot.contains(fokus) && (fokus.disabled || fokus.hidden)) yta.focus();
  }

  /** Efter något eleven gjort: ett nej förklaras, och en stängd dörr nämns en gång. */
  function svar(s) {
    if (s && !s.ok && s.text) hud.sag(s.text);
    const fri = vagFri(m.rum);
    if (s?.ok && !fri && varFri) hud.sag(TEXT.dorr);
    varFri = fri;
  }
  const gor = (fn) => {
    svar(fn());
    visa();
  };

  function overLadan(y) {
    const over = lada.over(y);
    lada.markera(over ? "hit" : null);
    return over;
  }

  function farg(id) {
    gor(() => m.farg(id));
    vidFarg(m.rum.index, id);
  }

  function angra() {
    const fore = m.rumLista[0].paletteId;
    gor(m.angra);
    if (m.rumLista[0].paletteId !== fore) vidFarg(0, m.rumLista[0].paletteId);
  }

  function bytRum(i) {
    const fran = m.rum.index;
    if (gang.inne && m.rumLista[i] && !harPlats(m.rumLista[i])) return hud.sag(`Rum ${i + 1} är fullt, så det finns ingenstans att stå. Möblera om där först.`);
    if (!m.bytRum(i)) return;
    spar.nu();
    varFri = vagFri(m.rum);
    hud.sag(`Nu är du i rum ${i + 1}.`);
    if (gang.inne) gang.nyttRum(m.rum, fran);
    visa();
  }

  function kvall() {
    ljus.kvall = !ljus.kvall;
    ljus.spara();
    scen?.satKvall(ljus.kvall);
    hud.kvall(ljus.kvall);
  }

  const vid = {
    andrat: visa,
    svar,
    overLadan,
    klar() {
      lada.markera(null);
      visa();
      if (tangenter) lada.fokus(tangenter);
      tangenter = null;
    },
  };
  /** Från en knapp, när saken hålls i med tangentbordet. */
  function avsluta(fn) {
    const holl = !!m.hall;
    svar(fn());
    if (holl) vid.klar();
    else visa();
  }
  const ladVid = {
    laggUt: (id) => gor(() => m.laggUt(id)),
    draUr: (id, e) => styr?.draUr(id, e),
    tagUr(id) {
      if (!styr) return gor(() => m.laggUt(id));
      if (!styr.tagUr(id)) return;
      tangenter = id;
      yta.focus();
    },
    farg,
    golv: (id) => gor(() => m.golv(id)),
    fonster: (pa) => gor(() => m.fonster(pa)),
  };

  function vidLage(lage) {
    if (lage === "fel" || lage === "drojer") {
      // Har eleven redan lämnat rummet och servern inte svarar får hen veta det där hen är.
      if (stangd && lage === "drojer" && !osparat && currentStudentId() === meId) flash(TEXT.kvar, true);
      osparat = true;
      hud?.osparat(TEXT[lage]);
    } else if (lage === "sparat" && osparat) {
      osparat = false;
      hud?.osparat("");
      hud?.sag(TEXT.sparat);
    } else if (lage === "tugga") visa();
  }

  function vidTangent(e) {
    if (e.defaultPrevented || !styr || !m) return;
    const knapp = e.target.closest("button, a");
    if (knapp && ["Enter", " "].includes(e.key)) return; // knappens egna
    if (e.ctrlKey && e.key.toLowerCase() === "z" && !m.hall) angra();
    else if ((knapp && !m.hall && lada.el.contains(knapp) && !/^(r|delete|backspace)$/i.test(e.key)) || !styr.tangent(e)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function matt() {
    if (!scen) return;
    const { clientWidth: bredd, clientHeight: hojd } = rot;
    const lad = lada.el.offsetHeight;
    lada.matt();
    rot.style.setProperty("--rum3d-lada", `${lad}px`);
    if (bredd && hojd) scen.storlek({ bredd, hojd, topp: TOPP, lada: lad });
  }

  function slinga(nu) {
    if (stangd) return;
    if (rot.isConnected) funnits = true;
    else if (funnits) return void stang();
    bild = requestAnimationFrame(slinga);
    if (scen && rot.isConnected) {
      const dt = Math.min(0.1, (nu - forra) / 1000);
      djur.ruta(dt, nu);
      scen.ruta(dt, nu);
    }
    forra = nu;
  }

  function slappScen() {
    gang.avsluta();
    styr?.stada();
    markor?.slapp();
    djur.slappScen();
    scen?.stada();
    scen?.el.remove();
    scen = styr = markor = visatRum = null;
  }

  /**
   * Scenen, och det som bara finns så länge den gör det.
   * tappad = webbläsaren tappade grafiken. Det säger inget om hur snabb datorn är, så rummet byggs upp igen (#1013).
   */
  function startaScen(fastNiva = null) {
    try {
      scen = nyScen({ lugnt, fastNiva, tillReserv: ({ tappad }) => (tappad && performance.now() - tappades > IGEN_MS ? byggOm(fastNiva) : reserv(TEXT.langsam)) });
    } catch (err) {
      console.warn("Rummet i 3D: scenen gick inte att starta", err);
      return reserv(TEXT.ingen3d);
    }
    scen.satKvall(ljus.kvall);
    yta.append(scen.el);
    markor = skapaMarkor(scen);
    styr = skapaStyr({ yta, scen, m, vid });
    varFri = vagFri(m.rum);
    visa();
    matt();
  }
  function byggOm(fastNiva) {
    const gick = !!gang.inne;
    tappades = performance.now();
    m.avbryt();
    slappScen();
    rot.classList.add("rum3d-laddar");
    setTimeout(() => {
      rot.classList.remove("rum3d-laddar");
      if (stangd || !m) return;
      lada.el.hidden = false;
      startaScen(fastNiva);
      if (gick && scen) gang.gaIn();
    }, OMSTART_MS);
  }

  /** En vänlig ruta i stället för rummet. Lådan och allt sparat är kvar. */
  function reserv(text) {
    m?.avbryt();
    slappScen();
    hud?.stada();
    lada?.el.remove();
    hud = lada = null;
    m = null;
    if (stangd) return;
    spar?.stang();
    spar = null;
    const ruta = document.createElement("div");
    ruta.className = "rum3d-reserv";
    ruta.innerHTML = `<p></p><button type="button" class="varld-knapp">Försök igen</button>`;
    ruta.firstElementChild.textContent = text;
    ruta.lastElementChild.addEventListener("click", () => {
      ruta.remove();
      provaIgen();
      starta({ fastNiva: text === TEXT.langsam ? 0 : null });
    });
    rot.append(ruta);
  }

  async function starta({ fastNiva = null } = {}) {
    rot.classList.add("rum3d-laddar");
    const langsam = varLangsam(), oppnar = oppnaSparning({ meId, vidLage });
    let skapa;
    try {
      [skapa, spar] = await Promise.all([laddaScen(), oppnar]);
    } catch (err) {
      oppnar.then((s) => s.stang(), () => {}); // scenen gick inte att ladda, men sparningen är öppen
      console.warn("Rummet i 3D gick inte att öppna", err);
      rot.classList.remove("rum3d-laddar");
      return reserv(TEXT.laddfel);
    }
    rot.classList.remove("rum3d-laddar");
    if (stangd) return void spar.stang();
    if (!skapa) return reserv(langsam ? TEXT.langsam : TEXT.ingen3d);

    bilder = skapaEgnaBilder({ hamtaSd: () => spar?.sd, hamtaPokaler: () => spar?.pokaler });
    m = skapaMoblering({ spar, djuren: djur.gang });
    lada = skapaLadaVy({ m, spar, bilder, vid: ladVid });
    hud = skapaHud({
      titel, helskarm: createFullscreenButton(lager.closest(".varld-stage") ?? rot, { cls: "varld-knapp rum3d-vy-knapp" }),
      namn: bilder.namnPa,
      vid: {
        bytRum, angra, vrid: () => gor(m.vrid), iLadan: () => avsluta(m.iLadan), stallNer: () => avsluta(m.slapp), avbryt: () => avsluta(m.avbryt),
        snurra: (v) => scen?.snurra(v), zooma: (g) => scen?.zooma(g), hem: () => scen?.hem(), gaIn: gang.gaIn, kvall, skot: () => djur.skot(m.vald),
      },
    });
    rot.append(...hud.delar, djur.el, lada.el);
    hud.kvall(ljus.kvall);
    if (osparat) hud.osparat(TEXT.fel);
    nyScen = (o) => skapa({ bildFor: bilder.iScenen, slackta: ljus.slackta, ...o });
    startaScen(fastNiva);
    if (!scen) return;
    matare.observe(rot);
    matare.observe(lada.el);
    hamtaPokaler();
  }

  async function hamtaPokaler() {
    const mitt = spar;
    const res = await laddaHusPokaler({ uid: meId, schack: mitt.sd.schack }).catch(() => null);
    if (!res || stangd || spar !== mitt) return;
    mitt.pokaler = [...res.pokaler.values()];
    kannPokaler(mitt.pokaler);
    visa();
  }

  function stang() {
    if (stangd) return Promise.resolve();
    stangd = true;
    cancelAnimationFrame(bild);
    matare.disconnect();
    window.removeEventListener("hashchange", vidByte);
    rot.removeEventListener("keydown", vidTangent);
    m?.avbryt();
    slappScen();
    gang.stada();
    djur.stada();
    hud?.stada();
    rot.remove();
    if (!spar) return Promise.resolve();
    return spar.stang().then((allt) => { if (!allt && currentStudentId() === meId) flash(TEXT.kvar, true); });
  }

  /** Eleven går någon annanstans: spara direkt, också innan vyn hunnit bytas. */
  const vidByte = () => { spar?.nu(); };
  window.addEventListener("hashchange", vidByte);
  rot.addEventListener("keydown", vidTangent);
  bild = requestAnimationFrame(slinga);
  starta();

  return { stang, nyaKlader: gang.nyaKlader, get meId() { return meId; } };
}
