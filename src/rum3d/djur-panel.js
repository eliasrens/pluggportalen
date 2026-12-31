// ============================================================================
// Rummet i 3D (#1018): panelen där eleven sköter om sitt djur. Samma när hen möblerar och när hen går i rummet.
//
//   const panel = skapaDjurpanel({ vid })
//     vid { klappa(), ge(nyckel), plocka(), dop(text), bytNamn(), gava(), lada(), stang(), tangent(e) }
//   panel.el                    läggs i rummet, dold tills den visas
//   panel.visa(kort)            kortet ur djurKort. Ritar bara om det som är ändrat, och rör aldrig det eleven skriver
//   panel.oppna(namn, { skriv })   ett nytt djur: tömmer namnfältet. skriv = ställ markören i fältet
//   panel.upptagen(pa)          knapparna väntar på servern
//   panel.stang()
// ============================================================================

import { NAME_MAX_LEN } from "../data-pet.js";

/** h("button", { klass, text, gor, …attribut }, …barn) */
export function h(tagg, { klass, text, gor, ...attribut } = {}, ...barn) {
  const el = document.createElement(tagg);
  if (klass) el.className = klass;
  if (text !== undefined) el.textContent = text;
  if (gor) el.addEventListener("click", gor);
  for (const [n, v] of Object.entries(attribut)) if (v !== null && v !== false) el.setAttribute(n, v === true ? "" : v);
  el.append(...barn.filter(Boolean));
  return el;
}
const knapp = (id, text, gor, klass = "", mer = {}) => h("button", { type: "button", klass: `varld-knapp ${klass}`, "data-gor": id, text, gor, ...mer });

export function skapaDjurpanel({ vid }) {
  let ritat = "", vantar = false;
  const titel = h("h3", { id: "rum3d-djur-titel" });
  const kryss = h("button", { type: "button", klass: "rum3d-djur-stang", "aria-label": "Stäng", text: "✕", gor: () => vid.stang() });
  const om = h("div"), skotsel = h("div");
  const fraga = h("label", { for: "rum3d-djur-namn" });
  const falt = h("input", { id: "rum3d-djur-namn", type: "text", maxlength: NAME_MAX_LEN, placeholder: "Skriv ett namn …", autocomplete: "off" });
  const form = h("form", { klass: "rum3d-djur-form" }, fraga, falt, h("button", { type: "submit", klass: "varld-knapp rum3d-djur-ja", text: "Spara namn" }));
  const el = h("section", { klass: "rum3d-djur", tabindex: "-1", "aria-labelledby": "rum3d-djur-titel" }, titel, kryss, om, form, skotsel);
  el.hidden = true;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!vantar) vid.dop(falt.value);
  });
  el.addEventListener("keydown", (e) => vid.tangent(e));

  function stapel({ andel, text }) {
    const fylld = h("i");
    fylld.style.width = `${Math.round(andel * 100)}%`;
    return h("div", { klass: "rum3d-djur-matare" }, fylld, h("span", { text }));
  }
  const rad = (text) => h("p", { text });

  function ritaOm(k) {
    om.replaceChildren(...[
      k.steg && h("ol", { klass: "rum3d-djur-steg" }, ...k.steg.map(({ namn, lage }, i) =>
        h("li", { klass: lage && `rum3d-djur-${lage}`, "aria-current": lage === "nu" && "step" }, `Steg ${i + 1}`, h("small", { text: namn })))),
      k.matare && stapel(k.matare),
      ...k.rader.map(rad),
    ].filter(Boolean));
    skotsel.replaceChildren(...[
      k.gava && knapp("gava", k.gava, () => vid.gava(), "rum3d-djur-ja"),
      k.mat.length && h("div", { klass: "rum3d-djur-mat", role: "group", "aria-label": "Mata" }, ...k.mat.map((m) =>
        knapp(m.nyckel, `${m.bild} ${m.namn}${m.antal == null ? "" : ` (${m.antal})`}${m.favorit ? " ⭐" : ""}`, () => vid.ge(m.nyckel), "", { title: m.favorit ? "Favoritmaten!" : null }))),
      ...k.matRader.map(rad),
      h("div", { klass: "rum3d-djur-rad" },
        k.kan.klappa && knapp("klappa", "💚 Klappa", () => vid.klappa()),
        k.plocka > 0 && knapp("plocka", `Plocka upp maten (${k.plocka})`, () => vid.plocka()),
        k.kan.dopa && knapp("namn", "✏️ Byt namn", () => vid.bytNamn()),
        k.kan.lada && knapp("lada", "📦 Lägg i lådan", () => vid.lada())),
    ].filter(Boolean));
  }
  const las = () => { for (const b of el.querySelectorAll("button")) if (b !== kryss) b.disabled = vantar; };

  return {
    el,
    visa(kort) {
      el.hidden = false;
      const nytt = JSON.stringify(kort);
      if (nytt === ritat) return;
      ritat = nytt;
      const fokus = el.contains(document.activeElement) ? document.activeElement : null, id = fokus?.dataset?.gor;
      titel.textContent = kort.titel;
      form.hidden = !kort.fraga;
      if (kort.fraga) fraga.textContent = kort.fraga;
      ritaOm(kort);
      las();
      // Knappen som hade tangentbordet är ny, eller borta.
      if (fokus && ((id && fokus !== kryss) || (form.hidden && form.contains(fokus)))) ([...el.querySelectorAll("button")].find((b) => id && b.dataset.gor === id && !b.disabled) ?? el).focus();
    },
    oppna(namn, { skriv = false } = {}) {
      ritat = "";
      falt.value = namn ?? "";
      if (skriv) falt.focus();
    },
    skriv() { falt.focus(); },
    upptagen(pa) {
      const { activeElement: fokus } = document, har = pa && el.contains(fokus);
      vantar = pa;
      las();
      if (har && fokus.disabled) el.focus(); // en stängd knapp tappar tangentbordet
    },
    stang() {
      el.hidden = true;
      ritat = "";
    },
  };
}
