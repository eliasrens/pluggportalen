// ============================================================================
// Rummet i 3D (#1020): hälsa på hos en klasskamrat. Besökaren går i kamratens rum och tittar. Laddas bara med import()
// från pages-klasskamrat.js.
//
//   const besok = oppnaBesok({ lager, titel, hem, avatar })
//     lager    elementet rummet visas i, titel = där rumsknapparna läggs
//     hem      { sd, namn, hamtaPokaler }   allt om den som bor där. Filen läser inget själv
//              sd = studentData, redan läst    namn = ren text, inte HTML
//              hamtaPokaler() → listan ur rum-pokaler.js, eller null. Anropas en gång, när rummet syns
//     avatar   { avatarId, avatarItems }   besökarens egen figur
//   besok.stang()        går att anropa flera gånger. Besöket stänger sig självt när det försvinner ur sidan
//
// INGET SKRIVS. Filen är sidan rum-sida.js utan allt som ändrar något: den använder varken rum-spara.js, lådan,
// djurens skötsel, kläckningen eller maten. Scenen, golvet, dörrarna, promenaden och djurens gång är desamma.
// `spar` nedan nekar allt, också det som en ny rad i E-registret skulle försöka spara.
// test/rum3d-besok.test.js räknar skrivningarna och bevakar vilka filer besöket laddar.
// ============================================================================

import { matSteg } from "../data-room.js";
import { createFullscreenButton } from "../helskarm.js";
import { possessiv } from "../text-format.js";
import { skapaBesokDjur } from "./besok-djur.js";
import { kannPokaler } from "./recept/pokaler.js";
import { skapaEgnaBilder } from "./rum-djurbild.js";
import { rumDorrar } from "./rum-dorrar.js";
import { skapaGang } from "./rum-ga.js";
import { skapaHud } from "./rum-hud.js";
import { harPlats } from "./rum-inne.js";
import { laddaRumScen, provaIgen, varLangsam } from "./rum-ladda.js";
import { skapaMoblering } from "./rum-mobler.js";

const TOPP = 62; // px: knapparna högst upp, som i rum-sida.js
const OMSTART_MS = 1000, IGEN_MS = 60000; // när webbläsaren tappat grafiken, som i rum-sida.js
const YTA = "Rummet. Gå med pilarna, använd saker med E och hoppa med mellanslag.";
const TEXT = {
  bara: "Du hälsar på. Titta dig omkring! Du kan inte ändra något här.",
  tangenter: "Gå med pilarna eller WASD.",
  finger: "Dra fingret dit du vill gå.",
  trangt: "Det är trångt här.",
  fullt: "Rummet är fullt av saker, så det går inte att gå in. Du kan titta härifrån.",
  laddfel: "Rummet gick inte att öppna.",
  ingen3d: "Rummet i 3D går inte att visa på den här datorn.",
  langsam: "Datorn orkar inte visa rummet i 3D just nu.",
};

const arTomt = (rum) => !Object.keys(rum.saker).length && !Object.keys(rum.djur).length;

/** Raden som står kvar medan rummet är tomt, annars "". */
export function tomtHosKamrat(m, namn) {
  if (!arTomt(m.rum)) return "";
  if (m.rumLista.every(arTomt)) return `${namn} har inte möblerat i 3D än. Titta in en annan gång! 🙂`;
  return `Rum ${m.rum.index + 1} är fortfarande tomt. 🕸️`;
}

/** Det som annars är rum-spara.js. Här går inget att ändra. `pokaler: []`: en pokal visas först när listan säger att kamraten har den. */
export const baraTitta = (sd) => ({
  sd, pokaler: [],
  andra: () => ({ ok: false, text: "Du kan bara titta här." }),
  vagg: () => ({ ok: false, text: "Du kan bara titta här." }),
  nu: async () => true,
});

export function oppnaBesok({ lager, titel, hem: { sd, namn, hamtaPokaler }, avatar, laddaScen = laddaRumScen }) {
  const lugnt = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rot = document.createElement("div");
  rot.className = "rum3d rum3d-besok";
  rot.innerHTML = `<div class="rum3d-yta" tabindex="0" role="application"></div>`;
  const yta = rot.firstElementChild;
  lager.append(rot);

  const spar = baraTitta(sd);
  // Lampor och kväll gäller bara det här besöket. Besökarens eget val (rum-ljusval.js) rörs inte.
  const ljus = { kvall: false, slackta: new Set(), spara() {} };
  const bilder = skapaEgnaBilder({ hamtaSd: () => sd, hamtaPokaler: () => spar.pokaler });
  let nyScen = null, scen = null, hud = null, tappades = -Infinity;
  let stangd = false, bild = 0, forra = 0, visatRum = null, halsat = false, tittaIn = false;

  const djur = skapaBesokDjur({ sd, lugnt, rummet: () => ({ scen, m, gang, bilder }) });
  const m = skapaMoblering({ spar, djuren: djur.gang });

  /** rum-ga.js och rum-inne.js talar till den som äger rummet. Besökaren har varken låda eller Möblera. */
  const sag = (text) => hud?.sag(/låda/.test(text) ? TEXT.fullt : /Möblera/.test(text) ? TEXT.trangt : text);
  const gang = skapaGang({
    rot, yta, titel, lugnt, ljus, avatar: () => avatar,
    stangOverst: () => true, // Escape: det finns ingen möblering att gå ut till
    rummet: () => ({ scen, m, spar, hud: hud && { ...hud, sag } }),
    vid: { in: matt, ut: matt, bytRum, visa, losa: () => [] },
  });
  yta.setAttribute("aria-label", YTA);
  const matare = new ResizeObserver(matt);

  function visa() {
    if (stangd || !scen) return;
    const { rum } = m, { saker, fonster } = m.syns();
    if (rum.index !== visatRum) scen.visaRum({ ...rum, saker });
    else scen.visaSaker(saker);
    visatRum = rum.index;
    djur.visa();
    scen.visaFonster(fonster);
    scen.visaDorrar(rumDorrar(rum));
    gang.inne?.satRum(rum);
    hud.visa({ m, drar: false, tips: tomtHosKamrat(m, namn) });
  }

  function matt() {
    const { clientWidth: bredd, clientHeight: hojd } = rot;
    if (scen && bredd && hojd) scen.storlek({ bredd, hojd, topp: TOPP, lada: 0 });
  }

  async function gaIn() {
    if (!scen || gang.inne) return;
    if (!harPlats(m.rum)) return sag(TEXT.fullt);
    await gang.gaIn();
    if (!gang.inne) return; // rum-ga.js har sagt varför
    rot.querySelector(".rum3d-mobleraknapp")?.remove();
    yta.setAttribute("aria-label", YTA);
    if (halsat) return;
    halsat = true;
    // I ett tomt rum är raden om det viktigare än hur man går.
    sag(tomtHosKamrat(m, namn) || `${TEXT.bara} ${rot.classList.contains("rum3d-finger") ? TEXT.finger : TEXT.tangenter}`);
  }

  function bytRum(i) {
    const fran = m.rum.index;
    if (!m.bytRum(i)) return;
    sag(`Nu är du i rum ${i + 1}.`);
    if (!gang.inne) {
      visa();
      return void gaIn();
    }
    // Går det inte att stå i rummet får besökaren se det uppifrån. Figuren tas bort i nästa bildruta: hen kan vara mitt i ett steg.
    if (!harPlats(m.rum)) return void (tittaIn = true);
    gang.nyttRum(m.rum, fran);
    visa();
  }

  function kvall() {
    ljus.kvall = !ljus.kvall;
    scen?.satKvall(ljus.kvall);
    hud.kvall(ljus.kvall);
  }

  function slinga(nu) {
    if (stangd) return;
    if (!rot.isConnected) return stang(); // eleven har gått till en annan sida
    bild = requestAnimationFrame(slinga);
    if (scen) {
      if (tittaIn) {
        tittaIn = false;
        gang.avsluta();
        visa();
        sag(TEXT.fullt);
      }
      const dt = Math.min(0.1, (nu - forra) / 1000);
      djur.ruta(dt, nu);
      scen.ruta(dt, nu);
    }
    forra = nu;
  }

  function slappScen() {
    gang.avsluta();
    djur.slappScen();
    scen?.stada();
    scen?.el.remove();
    scen = visatRum = null;
    tittaIn = false;
  }

  function startaScen(fastNiva = null) {
    try {
      scen = nyScen({ lugnt, fastNiva, tillReserv: ({ tappad }) => (tappad && performance.now() - tappades > IGEN_MS ? byggOm(fastNiva) : reserv(TEXT.langsam)) });
    } catch (err) {
      console.warn("Besöket i 3D: scenen gick inte att starta", err);
      return reserv(TEXT.ingen3d);
    }
    scen.satKvall(ljus.kvall);
    yta.append(scen.el);
    visa();
    matt();
    gaIn();
  }
  function byggOm(fastNiva) {
    tappades = performance.now();
    slappScen();
    rot.classList.add("rum3d-laddar");
    setTimeout(() => {
      rot.classList.remove("rum3d-laddar");
      if (!stangd) startaScen(fastNiva);
    }, OMSTART_MS);
  }

  function slappHud() {
    hud?.stada();
    hud = null;
  }

  /** En vänlig ruta i stället för rummet. */
  function reserv(text) {
    slappScen();
    slappHud();
    if (stangd) return;
    const ruta = document.createElement("div");
    ruta.className = "rum3d-reserv";
    ruta.innerHTML = `<p></p><button type="button" class="varld-knapp">Försök igen</button>`;
    ruta.querySelector("p").textContent = text;
    ruta.querySelector("button").addEventListener("click", () => {
      ruta.remove();
      provaIgen();
      starta({ fastNiva: text === TEXT.langsam ? 0 : null });
    });
    rot.append(ruta);
  }

  async function starta({ fastNiva = null } = {}) {
    rot.classList.add("rum3d-laddar");
    const langsam = varLangsam();
    let skapa;
    try {
      skapa = await laddaScen();
    } catch (err) {
      console.warn("Besöket i 3D gick inte att öppna", err);
      skapa = undefined;
    }
    rot.classList.remove("rum3d-laddar");
    if (stangd) return;
    if (!skapa) return reserv(skapa === undefined ? TEXT.laddfel : langsam ? TEXT.langsam : TEXT.ingen3d);

    const enda = m.antalRum === 1;
    hud = skapaHud({
      titel: enda ? document.createElement("div") : titel, // "Mitt rum" och länken till shoppen är ägarens
      helskarm: createFullscreenButton(lager.closest(".varld-stage") ?? rot, { cls: "varld-knapp rum3d-vy-knapp" }),
      namn: () => "",
      vid: { bytRum, snurra: (v) => scen?.snurra(v), zooma: (g) => scen?.zooma(g), hem: () => scen?.hem(), gaIn, kvall },
    });
    if (enda) {
      const rad = document.createElement("span");
      rad.textContent = `${possessiv(namn)} rum 🛏️`;
      titel.replaceChildren(rad);
    }
    const gaInKnapp = hud.delar[1].querySelector(".rum3d-gain"); // av verktygen: när rummet syns uppifrån
    hud.delar[1].replaceChildren(gaInKnapp);
    rot.append(...hud.delar);
    hud.kvall(ljus.kvall);
    nyScen = (o) => skapa({ bildFor: bilder.iScenen, stegFor: (id) => matSteg(sd, id), slackta: ljus.slackta, ...o });
    matare.observe(rot);
    startaScen(fastNiva);
    if (scen) laddaPokaler();
  }

  async function laddaPokaler() {
    const pokaler = await hamtaPokaler();
    if (!pokaler || stangd) return;
    spar.pokaler = pokaler;
    kannPokaler(pokaler);
    visa();
  }

  function stang() {
    if (stangd) return;
    stangd = true;
    cancelAnimationFrame(bild);
    matare.disconnect();
    slappScen();
    gang.stada();
    slappHud();
    rot.remove();
  }

  bild = requestAnimationFrame(slinga);
  starta();
  return { stang };
}
