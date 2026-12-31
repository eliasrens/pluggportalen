// ============================================================================
// Pluggporten – Klassen: det här sparades inte (#995)
// ----------------------------------------------------------------------------
// En sparning kan misslyckas när läraren redan har gått till en annan sida. Då står det längst
// ned i fönstret vilket val det gällde, tills läraren stänger rutan. I rutan kan en elevs namn stå,
// så den visas bara för läraren som gjorde valet: den försvinner vid utloggning, och en sparning som
// misslyckas efteråt visas inte för den som sitter vid datorn då (#999).
// ============================================================================

import { h, knapp } from "../larare-ui/index.js";
import { lasTema } from "../larare-ui/tema.js";
import { errText, isTeacher } from "../teacher-shared.js";
import { onAuthChange } from "../auth.js";

let ruta = null, fran = null; // fran = det som hade fokus före rutan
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
  if (inne && fran?.isConnected) fran.focus();
}

/** Säg att `vad` inte sparades för klassen. Fler missar läggs i samma ruta. vem = inloggning() när valet gjordes. */
export function sagMissat(vad, cls, err, vem = nr) {
  if (vem !== nr || !isTeacher()) return;
  if (!ruta) {
    fran = null;
    ruta = h("div", { class: "larare-ui kl-missat", on: {
      focusin: (e) => { if (!ruta.contains(e.relatedTarget)) fran = e.relatedTarget; },
      keydown: (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        stang();
      },
    } }, h("div", { class: "kl-missat-lista", role: "alert" }), knapp({ text: "Stäng", namn: "Stäng beskedet", onClick: stang }));
    document.body.append(ruta);
  }
  ruta.setAttribute("data-tema", lasTema());
  ruta.querySelector(".kl-missat-lista").append(h("p", {}, h("b", {}, `Sparades inte för ${cls.name || cls.id}: ${vad}.`), ` ${errText(err)}`));
}
