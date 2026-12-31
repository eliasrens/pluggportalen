// ============================================================================
// Pluggporten – Klassen: det här sparades inte (#995)
// ----------------------------------------------------------------------------
// En sparning kan misslyckas när läraren redan har gått till en annan sida. Då står det längst
// ned i fönstret vilket val det gällde, tills läraren stänger rutan. Den försvinner vid utloggning.
// ============================================================================

import { h, knapp } from "../larare-ui/index.js";
import { lasTema } from "../larare-ui/tema.js";
import { errText, isTeacher } from "../teacher-shared.js";

let ruta = null, fran = null; // fran = det som hade fokus före rutan

function stang() {
  const inne = ruta.contains(document.activeElement);
  ruta.remove();
  ruta = null;
  window.removeEventListener("hashchange", utloggad);
  if (inne && fran?.isConnected) fran.focus();
}
const utloggad = () => { if (!isTeacher()) stang(); };

/** Säg att `vad` inte sparades för klassen. Fler missar läggs i samma ruta. */
export function sagMissat(vad, cls, err) {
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
    window.addEventListener("hashchange", utloggad);
  }
  ruta.setAttribute("data-tema", lasTema());
  ruta.querySelector(".kl-missat-lista").append(h("p", {}, h("b", {}, `Sparades inte för ${cls.name || cls.id}: ${vad}.`), ` ${errText(err)}`));
}
