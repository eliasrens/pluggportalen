// ============================================================================
// Pluggporten – lärarsidans vänstermeny: klassväljaren (#994)
// ----------------------------------------------------------------------------
// Ett val byter klass: en knapp per klass (högst MANGA_KLASSER), annars ett
// sökfält och en rullgardin. Rullgardinen finns också där knapparna inte får
// plats: i den smala menyn och i raden på en liten skärm (ram.css väljer).
// Lås = fokusläge på, kalender = veckoschemat är aktiverat (låset går före). En rullgardin
// kan inte visa linje-ikoner: där står läget med ord, och den valda klassens ikoner bredvid.
// Läser ingenting: ram.js ger klasserna, och ritar om var 15:e sekund så att låset släcks i tid.
// ============================================================================

import { h, ikon } from "../larare-ui/grund.js";
import { activeLock } from "../class-lock.js";
import { serverNow } from "../data-class-lock.js";
import { countLabel, filtreraKlasser, studentCount } from "../teacher-classes-store.js";

/** Fler klasser än så här → sökfält och rullgardin i stället för knappar. */
export const MANGA_KLASSER = 8;

const namn = (c) => c.name || c.id;
const schemaPa = (c) => c?.schema?.pa === true;
/** Det som visas efter klassens namn. Bilderna har en text för skärmläsare. */
function marken(c, nu) {
  const marke = (bild, text) => h("span", { class: "lm-marke", title: text }, bild, h("span", { class: "lm-dold" }, `, ${text.toLowerCase()}`));
  return [
    activeLock(c, nu) && marke(ikon("lock", 14), "Fokusläge på"),
    schemaPa(c) && marke(ikon("calendar", 14), "Veckoschemat är aktiverat"),
  ].filter(Boolean);
}

/** Det som står i rullgardinen: "4A (7 elever) · Fokusläge på". */
const valtext = (c, nu) => [`${namn(c)} (${countLabel(studentCount(c))})`, activeLock(c, nu) && "Fokusläge på", schemaPa(c) && "Veckoschema"].filter(Boolean).join(" · ");

/** Rullgardinen. Svarar { el, visa(ja), rita({ klasser, vald, sok }) }. */
export function klassRullgardin({ valj }) {
  const lage = h("span", { class: "lm-rullmarken" });
  const falt = h("select", { class: "lu-inmatning lm-rullfalt", name: "klass", "aria-label": "Välj klass", on: { change: () => { if (falt.value) valj(falt.value); } } });
  const el = h("div", { class: "lm-klassrulle" }, lage, falt);
  let ritad = "";
  return {
    el,
    visa(ja) { el.hidden = falt.hidden = !ja; },
    rita({ klasser, vald, sok = "" }) {
      const nu = serverNow(), traffar = filtreraKlasser(klasser, sok);
      const val = traffar.map((c) => [c.id, valtext(c, nu)]);
      const valdKlass = traffar.find((c) => c.id === vald);
      const besked = valdKlass ? "" : traffar.length ? `${traffar.length} klasser matchar – välj` : "Ingen klass matchar";
      const nytt = JSON.stringify([val, besked, vald]);
      if (nytt !== ritad) {
        ritad = nytt; // en öppen lista ritas bara om när den har ändrats
        lage.replaceChildren(...(valdKlass ? marken(valdKlass, nu) : []));
        falt.replaceChildren(...(besked ? [h("option", { value: "", disabled: true }, besked)] : []), ...val.map(([id, text]) => h("option", { value: id }, text)));
      }
      falt.value = besked ? "" : vald;
    },
  };
}

/** Klassraden i menyn. Svarar { el, rita({ klasser, vald }) }. */
export function klassval({ valj }) {
  let lage = { klasser: [], vald: null }, ritad = "";
  const rulle = klassRullgardin({ valj });
  const falt = h("input", { type: "search", name: "sok-klass", class: "lu-inmatning lm-klassfilter", placeholder: "Sök klass…", "aria-label": "Sök klass", autocomplete: "off", on: {
    input: () => ritaRulle(),
    keydown: (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const forsta = filtreraKlasser(lage.klasser, falt.value)[0];
      if (forsta) valj(forsta.id);
    },
  } });
  const knappar = h("div", { class: "lm-klassknappar", role: "group", "aria-label": "Välj klass" });
  const tom = h("span", { class: "lu-svag" }, "Inga klasser än");
  const el = h("div", { class: "lm-klass" }, falt, knappar, rulle.el, tom);
  const ritaRulle = () => rulle.rita({ ...lage, sok: falt.hidden ? "" : falt.value });

  function rita(nytt) {
    if (nytt.vald !== lage.vald) falt.value = ""; // sökningen är klar när en klass är vald
    lage = nytt;
    const { klasser, vald } = lage, nu = serverNow(), manga = klasser.length > MANGA_KLASSER;
    el.classList.toggle("lm-manga", manga);
    falt.hidden = !manga;
    tom.hidden = !!klasser.length;
    rulle.visa(klasser.length > 0);
    ritaRulle();
    const bild = JSON.stringify([vald, klasser.map((k) => [k.id, namn(k), !!activeLock(k, nu), schemaPa(k), studentCount(k)])]);
    if (bild === ritad) return;
    ritad = bild;
    // Fokus stannar på samma klass när knapparna ritas om.
    const fokus = knappar.contains(document.activeElement) ? document.activeElement.dataset.klass : null;
    knappar.replaceChildren(...(manga ? [] : klasser.map((k) => h("button", { type: "button", class: "lm-klassknapp", "data-klass": k.id, "aria-pressed": String(k.id === vald),
      title: `${namn(k)} – ${countLabel(studentCount(k))}`, on: { click: () => valj(k.id) } }, h("span", { class: "lm-klassnamn" }, namn(k)), marken(k, nu)))));
    if (fokus) knappar.querySelector(`[data-klass="${CSS.escape(fokus)}"]`)?.focus();
  }
  return { el, rita };
}
