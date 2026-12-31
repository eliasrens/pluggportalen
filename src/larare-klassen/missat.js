// ============================================================================
// Pluggporten – Klassen: det här sparades inte (#995)
// ----------------------------------------------------------------------------
// En sparning kan misslyckas när läraren redan har gått till en annan sida. Då står det längst
// ned i fönstret vilket val det gällde, tills läraren stänger rutan. I rutan kan en elevs namn stå,
// så den visas bara för läraren som gjorde valet: den försvinner vid utloggning, och en sparning som
// misslyckas efteråt visas inte för den som sitter vid datorn då (#999).
//
// Hann allt inte sparas före utloggningen får läraren veta det när samma konto loggar in nästa gång
// i webbläsaren. Bara tiden sparas, under kontots uid: inget namn, och ingen annan lärare ser det.
// ============================================================================

import { h, knapp } from "../larare-ui/index.js";
import { lasTema } from "../larare-ui/tema.js";
import { errText, isTeacher } from "../teacher-shared.js";
import { onAuthChange } from "../auth.js";

let ruta = null, fran = null; // fran = det som hade fokus före rutan
let osparat = null; // lagringsnyckeln, när rutan säger att allt inte hann sparas sist
let missar = 0; // valen i rutan som inte sparades
let nr = 0; // räknas upp när någon annan, eller ingen, är inloggad

/** Vem som är inloggad nu. Spara svaret när valet görs, och ge det till sagMissat(). */
export const inloggning = () => nr;
onAuthChange(() => {
  nr++;
  if (ruta) stang();
});

function stang() {
  const inne = ruta.contains(document.activeElement);
  ruta.remove();
  ruta = null;
  osparat = null;
  missar = 0;
  if (inne && fran?.isConnected) fran.focus();
}

/** Läraren har läst rutan. */
function last() {
  if (osparat) try { localStorage.removeItem(osparat); } catch { /* ingen lagring */ }
  stang();
}

/** Står det i rutan att ett val inte sparades, och läraren har inte stängt den? */
export const harMissat = () => missar > 0;

function visa(...rad) {
  if (!ruta) {
    fran = null;
    ruta = h("div", { class: "larare-ui kl-missat", on: {
      focusin: (e) => { if (!ruta.contains(e.relatedTarget)) fran = e.relatedTarget; },
      keydown: (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        last();
      },
    } }, h("div", { class: "kl-missat-lista", role: "alert" }), knapp({ text: "Stäng", namn: "Stäng beskedet", onClick: last }));
    document.body.append(ruta);
  }
  ruta.setAttribute("data-tema", lasTema());
  ruta.querySelector(".kl-missat-lista").append(h("p", {}, ...rad));
}

const osparatNyckel = (uid) => `pp:larare:${uid}:osparat`;
/** Allt hann inte sparas innan kontot loggade ut. */
export function minnsOsparat(uid, nu = Date.now()) {
  try { localStorage.setItem(osparatNyckel(uid), String(nu)); } catch { /* ingen lagring */ }
}
/** Säg det när kontot är inloggat igen. Beskedet kommer tillbaka tills läraren har stängt det. */
export function sagOsparat(uid) {
  let nar = 0;
  try { nar = Number(localStorage.getItem(osparatNyckel(uid))); } catch { /* ingen lagring */ }
  if (!nar || osparat) return;
  visa(h("b", {}, "Allt hann inte sparas när du loggade ut."),
    ` Det var ${new Date(nar).toLocaleString("sv-SE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}. Kontrollera det du ändrade sist.`);
  osparat = osparatNyckel(uid);
}

/** Säg att `vad` inte sparades för klassen. Fler missar läggs i samma ruta. vem = inloggning() när valet gjordes. */
export function sagMissat(vad, cls, err, vem = nr) {
  if (vem !== nr || !isTeacher()) return;
  missar++;
  visa(h("b", {}, `Sparades inte för ${cls.name || cls.id}: ${vad}.`), ` ${errText(err)}`);
}
