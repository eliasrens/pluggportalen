// ============================================================================
// Pluggporten – Vad eleverna ser → Områden (#995)
// ----------------------------------------------------------------------------
// omradesval:  vilka områden klassen jobbar med nu (classes/{id}.assignedAreas). Inga
//              kryss = eleverna ser alla.
// lagen:       vilka övningslägen och äventyr klassen ser i ett område, även Havshoppet
//              (classes/{id}.areaModes[område].hiddenModes, #298/#299). Bara lägen som
//              området har innehåll för visas. Områdets egen synlighet gäller alla klasser.
// ============================================================================

import * as data from "../data.js";
import { availableGamemodes, classAreaHiddenModes } from "../game-shared.js";
import { avsnitt, h, knapp, tomtLage } from "../larare-ui/index.js";
import { kryss, kryssform } from "./kryss.js";
import { iTur } from "./tur.js";

const MATERIAL = "#/larare/material/plugga";
const klassNamn = (cls) => cls.name || cls.id;
const valda = (cls) => new Set((Array.isArray(cls.assignedAreas) ? cls.assignedAreas : []).map((a) => `${a.subjectId}/${a.areaId}`));
const antalText = (n, ett, flera) => `${n} ${n === 1 ? ett : flera}`;
const laggIn = (ctx) => knapp({ text: "Lägg in innehåll", ikon: "plus", onClick: () => ctx.go(MATERIAL) });

/** Områdena att kryssa i, per ämne. sparat() anropas när valet har sparats. Har synka(): det som är sparat har ändrats. */
export function omradesval({ ctx, cls }, library, { sparat = () => {} } = {}) {
  const amnen = (library || []).filter((amne) => amne.areas.length);
  if (!amnen.length) {
    return h("div", {}, tomtLage({ ikon: "book", rubrik: "Inga områden än", text: "Lägg in innehåll först, så kan du välja vad klassen ska jobba med.", knapp: laggIn(ctx) }));
  }
  const forr = valda(cls);
  const lista = h("div", {}, amnen.map((amne) => h("section", {},
    avsnitt(amne.name || amne.id),
    h("div", { class: "kl-kryssrutnat" }, amne.areas.map((a) => kryss({
      namn: a.name || a.id, bild: a.coverEmoji || "📖", vald: forr.has(`${amne.id}/${a.id}`), data: { "data-subj": amne.id, "data-area": a.id },
    }))))));
  const ikryssade = () => [...lista.querySelectorAll("input")].filter((r) => r.checked);
  const lage = h("p", { class: "lu-brod", role: "status" });
  const rensa = knapp({ text: "Rensa (visa allt)", typ: "lank", onClick: () => form.satt(false) });
  const rita = () => {
    const n = ikryssade().length;
    lage.textContent = n ? `Eleverna i ${klassNamn(cls)} ser bara ${n === 1 ? "området" : `de ${n} områden`} du har kryssat för.` : `Eleverna i ${klassNamn(cls)} ser alla områden. Kryssa för de områden ni jobbar med nu, så ser de bara dem.`;
    rensa.hidden = !n;
  };
  const form = kryssform(lista, {
    andrat: rita,
    async spara() {
      const picked = ikryssade().map((r) => ({ subjectId: r.getAttribute("data-subj"), areaId: r.getAttribute("data-area") }));
      await iTur(cls, async () => {
        await data.setClassAssignments(cls.id, picked);
        cls.assignedAreas = picked;
      }, { vad: "Områden", vid: lista });
      sparat();
    },
  });
  rita();
  const synka = () => { const nu = valda(cls); form.synka((r) => nu.has(`${r.getAttribute("data-subj")}/${r.getAttribute("data-area")}`)); };
  return Object.assign(h("div", {}, h("div", { class: "kl-lagesrad" }, lage, rensa), lista, form.el), { synka });
}

/** Områdena som gäller för klassen: de valda, annars alla. Ämnen utan områden hoppas över. */
export function klassensOmraden(cls, library) {
  const bara = valda(cls);
  return (library || [])
    .map((amne) => ({ amne, omraden: amne.areas.filter((a) => !bara.size || bara.has(`${amne.id}/${a.id}`)) }))
    .filter((g) => g.omraden.length);
}

/** Hur många lägen som är dolda i klassens områden. */
export const antalDolda = (cls, library) => klassensOmraden(cls, library)
  .reduce((n, g) => n + g.omraden.reduce((m, a) => m + classAreaHiddenModes(cls, a.id).length, 0), 0);

/** Övningslägena att visa eller dölja, område för område. sparat() anropas när valet har sparats. */
export function lagen({ ctx, cls }, library, { sparat = () => {} } = {}) {
  const grupper = klassensOmraden(cls, library);
  if (!grupper.length) {
    return h("div", {}, h("p", { class: "lu-svag" }, valda(cls).size ? "Klassens områden har inget att spela än." : "Lägg in innehåll eller välj områden först, så kan du välja lägen här."), laggIn(ctx));
  }
  const lista = h("div", {}, grupper.map(({ amne, omraden }) => h("section", {},
    grupper.length > 1 && h("h4", { class: "lu-underrubrik" }, amne.name || amne.id),
    omraden.map((a) => {
      const har = availableGamemodes(a), dolda = new Set(classAreaHiddenModes(cls, a.id));
      return h("div", { class: "kl-lagen", role: "group", "aria-label": a.name || a.id, "data-area": a.id },
        h("span", { class: "kl-lagen-omrade" }, h("span", { class: "lu-radikon", "aria-hidden": "true" }, a.coverEmoji || "📖"), h("span", {}, a.name || a.id)),
        h("div", { class: "kl-lagen-val" }, har.length
          ? har.map((m) => kryss({ namn: m.name, bild: m.emoji, vald: !dolda.has(m.id), data: { "data-mode": m.id } }))
          : h("span", { class: "lu-svag" }, "Inget att spela än.")));
    }))));
  const form = kryssform(lista, {
    async spara() {
      // Alla områden som visas skrivs, även de utan dolda lägen: annars kan ett läge inte visas igen.
      const map = {};
      for (const omrade of lista.querySelectorAll(".kl-lagen")) {
        map[omrade.getAttribute("data-area")] = { hiddenModes: [...omrade.querySelectorAll("input")].filter((r) => !r.checked).map((r) => r.getAttribute("data-mode")) };
      }
      await iTur(cls, async () => {
        const sparade = await data.setClassAreaModes(cls.id, map);
        cls.areaModes = { ...(cls.areaModes || {}), ...sparade };
      }, { vad: "Övningslägen", vid: lista });
      sparat();
    },
  });
  const ut = h("div", {},
    h("div", { class: "kl-lagesrad" }, h("p", { class: "lu-svag" }, `Det du bockar ur döljs för ${klassNamn(cls)}, bara i det området.`),
      knapp({ text: "Visa alla", typ: "lank", onClick: () => form.satt(true) })),
    lista, form.el);
  return Object.assign(ut, { osparat: form.osparat });
}

/** "3 lägen dolda", till raden Dölj övningslägen. */
export const doldaText = (cls, library) => {
  const n = antalDolda(cls, library);
  return n ? `${antalText(n, "läge dolt", "lägen dolda")}` : "";
};
