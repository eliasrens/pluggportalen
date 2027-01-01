// ============================================================================
// Pluggporten – lärarsidan: klassens pokaler (#528), Klasscentret → Pokaler.
// ----------------------------------------------------------------------------
//   • Läsresan: hur många godkända texter klassen läst + nästa milstolpe.
//     Saknade milstolpar delas ut när sidan öppnas (bara lärare får, reglerna).
//   • Dela ut en egen pokal: motiv + titel + text → trophies/larare-<id>.
//   • Klassens pokaler i realtid; lärarens egna går att ta bort.
// Laddas med import() från larare-klassen/klasscentret.js (#271). Rena delar:
// klasscenter/kc-larare-pokal.js. Stil: larare-klassen/klasscentret.css.
// ============================================================================

import { bevakaPokaler, delaUtLararPokal, taBortLararPokal } from "./klasscenter/kc-pokal-data.js";
import { formularHtml, lasresanRad, pokalListaHtml } from "./klasscenter/kc-larare-pokal.js";
import { avsnitt, bekrafta, h, sparat } from "./larare-ui/index.js";
import { errText } from "./teacher-shared.js";

/**
 * Pokalerna för klassen: { el, stada }.
 * @param {object} cls  klassdokumentet
 * @param {Promise<{antal:number, nya:number[]}>} milstolpar  utdelningen som gjordes när sidan öppnades
 */
export function klassensPokaler(cls, milstolpar) {
  const lasresan = h("p", { class: "lu-brod kl-lasresan", role: "status" }, "Räknar texterna i Läsresan…");
  Promise.resolve(milstolpar).then((svar) => {
    if (!svar) return (lasresan.textContent = "Det gick inte att räkna texterna i Läsresan just nu.");
    lasresan.textContent = lasresanRad(svar.antal).text + (svar.nya.length ? ` Ny pokal: ${svar.nya.join(", ")} texter!` : "");
  });

  // --- Listan, som följer med av sig själv ------------------------------------------
  const lista = h("div", { class: "kl-pokaler", on: { click: (e) => {
    const knappen = e.target.closest("[data-kc-ta-bort]");
    if (!knappen) return;
    const rad = knappen.closest("li"), plats = h("div", { class: "kl-pokalfraga" });
    lista.querySelectorAll(".kl-pokalfraga").forEach((p) => p.remove()); // en fråga i taget
    rad.append(plats);
    bekrafta(plats, { text: `Ta bort "${rad.querySelector("b").textContent}" från klassens pokaler?`, knapp: "Ja, ta bort", onJa: async () => {
      const r = await taBortLararPokal(cls.id, knappen.dataset.kcTaBort);
      if (!r.ok) throw new Error(r.error);
    } });
  } } }, h("p", { class: "lu-svag", role: "status" }, "Laddar pokalerna…"));
  const sluta = bevakaPokaler(cls.id, (pokaler) => (lista.innerHTML = pokalListaHtml(pokaler)),
    (err) => lista.replaceChildren(h("p", { class: "lu-fel", role: "alert" }, `Kunde inte läsa pokalerna: ${errText(err)}`)));

  // --- Dela ut en egen pokal -------------------------------------------------------------
  const vard = h("div");
  vard.innerHTML = formularHtml();
  const form = vard.querySelector("form"), { titel, text } = form.elements;
  const fel = form.querySelector(".lu-fel"), kvitto = sparat();
  const dela = form.querySelector('[type="submit"]'), rensa = form.querySelector('[type="reset"]');
  dela.after(rensa, kvitto.el);
  const andrat = () => {
    const ja = !!(titel.value || text.value);
    rensa.hidden = !ja;
    if (ja) form.setAttribute("data-osparat", "Dela ut pokalen eller rensa formuläret innan du går vidare.");
    else form.removeAttribute("data-osparat");
  };
  form.addEventListener("input", andrat);
  form.addEventListener("reset", () => { fel.textContent = ""; setTimeout(() => { andrat(); titel.focus(); }); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    dela.disabled = true;
    fel.textContent = "";
    kvitto.rensa();
    const r = await delaUtLararPokal(cls.id, { motiv: form.querySelector('input[name="kclp-motiv"]:checked')?.value, titel: titel.value, text: text.value });
    dela.disabled = false;
    if (!r.ok) return (fel.textContent = r.error);
    titel.value = text.value = "";
    andrat();
    kvitto.visa("Pokalen står i Klasscentret");
  });
  andrat();

  return {
    el: h("div", {}, lasresan, h("div", { class: "lu-spalter" },
      h("section", {}, avsnitt("Dela ut en pokal"), vard),
      h("section", {}, avsnitt("Klassens pokaler"), h("p", { class: "lu-svag" }, "Pokalerna för Mattematchen, Live och Läsresan delas ut av sig själva."), lista))),
    stada: () => sluta(),
  };
}
