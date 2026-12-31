// ============================================================================
// Pluggporten – lärarsidans Hem: raderna och detaljerna (#996, skissen M2)
// ----------------------------------------------------------------------------
// Bara utseende: sidan (teacher-hem.js) äger läsningarna och vad knapparna gör.
//   snabbval()                de fem knapparna överst
//   komIgang()                stegen för nya årskurslärare
//   attGoraRad(), klassRad()  en rad i listan: klassen först, sedan vad det gäller
//   attGoraDetalj(), klassDetalj()  det som visas i detaljytan
// ============================================================================

import { fakta, h, ikon, knapp, knapprad, meny } from "../larare-ui/index.js";

export const klassSida = (sida, classId) => `#/larare/${sida}?${new URLSearchParams({ klass: classId })}`;

export const snabbval = (val, ga) => h("div", { class: "lu-knappar hem-snabbval", role: "group", "aria-label": "Snabbval" },
  val.map((s) => knapp({ text: s.titel, ikon: s.icon, onClick: () => ga(s.hash) })));

/** En stapel: hur stor del av klassen. Talet står alltid som text bredvid. */
export const stapel = (n, av) => h("span", { class: "uv-stapel", "aria-hidden": "true" },
  h("span", { style: `width:${av ? Math.round((100 * n) / av) : 0}%` }));

export function komIgang(steg, { ga, dolj }) {
  const klara = steg.filter((s) => s.klar).length;
  return h("section", { class: "uv-del", "aria-labelledby": "hem-kom" },
    h("div", { class: "hem-delhuvud" },
      h("h2", { class: "lu-avsnitt", id: "hem-kom" }, "Kom igång", h("span", { class: "lu-svag" }, `${klara} av ${steg.length} klart`)),
      knapp({ text: "Dölj", typ: "tyst", namn: "Dölj Kom igång", onClick: dolj })),
    h("ol", { class: "lu-rader" }, steg.map((s) => h("li", { class: `lu-rad hem-steg ${s.klar ? "hem-stegklar" : ""}`.trim() },
      h("span", { class: "hem-bock", "aria-hidden": "true" }, s.klar && ikon("check", 14)),
      h("span", { class: "lu-vaxer" }, s.text, s.klar && h("span", { class: "uv-dold" }, " (klart)")),
      !s.klar && knapp({ text: "Gör det nu", namn: `Gör det nu: ${s.text}`, onClick: () => ga(s.hash) })))));
}

const listrad = (id, klass, delar, efter, cls = "") => h("li", { class: `lu-rad hem-rad ${cls}`.trim() },
  h("button", { type: "button", class: "lu-radknapp hem-radknapp", "data-lu-valj": id },
    h("span", { class: "lu-radnamn hem-klass" }, klass), delar, ikon("chev", 18, "lu-pil")), efter);

/** Knappen gör saken direkt, utan att detaljerna öppnas. `gor(rad, li)` kommer från sidan. */
const attKnapp = (r, gor) => knapp({ text: r.knapp, namn: `${r.knapp}: ${r.titel}, ${r.text}`, onClick: (e) => gor(r, e.currentTarget) });

/** Pågår det just nu? Då står det i gult, som bara betyder "kräver uppmärksamhet". */
const PAGAR = new Set(["oppet", "live"]);
const pagar = (r) => PAGAR.has(r.typ) && h("span", { class: "lu-pagar" }, "Pågår nu");

export const attGoraRad = (r, gor) => listrad(r.id, r.klass, [
  h("span", { class: "hem-vad" }, h("span", { class: "lu-radnamn" }, r.kort), pagar(r)),
  h("span", { class: "lu-svag hem-extra" }, r.detalj || r.text),
], h("span", { class: "hem-atgard" }, attKnapp(r, gor)));

const ovatText = (k) => (k.ovat ? `${k.ovat.ovat} av ${k.ovat.av} har övat` : `${k.elever} elev${k.elever === 1 ? "" : "er"}`);
export const jobbarMed = (k) => (k.omraden.length ? k.omraden.join(", ") : "Alla områden");

/** k = klassKort() + { dold }. `vaxla` finns bara för admin: dölj eller visa klassen på Hem. */
export const klassRad = (k, { ga, vaxla }) => listrad(`klass:${k.id}`, k.namn, [
  h("span", { class: "hem-vad" }, k.ovat && stapel(k.ovat.ovat, k.ovat.av), h("span", { class: "lu-tal" }, ovatText(k)),
    k.fokus && h("span", { class: "hem-fokus" }, ikon("lock", 14), `Fokusläge till ${k.fokus.sluttid}`),
    k.dold && h("span", { class: "lu-svag" }, "Dold")),
  h("span", { class: "lu-svag hem-extra" }, k.omraden.length ? `Jobbar med: ${jobbarMed(k)}` : jobbarMed(k)),
], h("span", { class: "hem-atgard" },
  knapp({ text: "Hur går det?", namn: `Hur går det för ${k.namn}?`, onClick: () => ga(k.hash) }),
  vaxla && meny({ namn: `Fler val för ${k.namn}`, val: [{ text: k.dold ? "Visa igen" : "Dölj den här", ikon: k.dold ? "eye" : "x", onClick: () => vaxla(k.id) }] })),
k.dold ? "hem-dold" : "");

// --- Detaljerna ----------------------------------------------------------------------
const del = (rubrik, ...barn) => h("section", {}, h("h3", { class: "lu-underrubrik" }, rubrik), ...barn);

const klassFakta = (k, medOvat) => fakta([
  medOvat && k.ovat && ["Övat den här veckan", `${k.ovat.ovat} av ${k.ovat.av}`],
  ["Elever", String(k.elever)],
  ["Jobbar med", jobbarMed(k)],
  ["Fokusläge", k.fokus ? `${k.fokus.mal} till ${k.fokus.sluttid}` : "Av"],
  ["Veckoschema", k.schema ? "På" : "Av"],
].filter(Boolean));

const SIDOR = [["klassen/hur", "Hur går det?"], ["klassen/elever", "Elever"], ["klassen/ser", "Vad eleverna ser"], ["laxor", "Läxor"]];
const oppnaFor = (k, ga) => knapprad(...SIDOR.map(([sida, namn]) => knapp({ text: namn, namn: `${namn} ${k.namn}`, onClick: () => ga(klassSida(sida, k.id)) })));

export function klassDetalj(k, rader, { ga, gor, vaxla }) {
  return {
    rubrik: k.namn,
    under: `${ovatText(k)}${k.ovat ? " den här veckan" : ""}`,
    innehall: h("div", { class: "hem-detalj" },
      k.ovat && stapel(k.ovat.ovat, k.ovat.av),
      klassFakta(k, false),
      del(`Att göra i ${k.namn}`, rader.length
        ? h("ul", { class: "lu-rader" }, rader.map((r) => h("li", { class: "lu-rad" }, h("span", { class: "lu-vaxer" }, r.kort), attKnapp(r, gor))))
        : h("p", { class: "lu-svag lu-brod" }, "Inget just nu.")),
      del(`Öppna för ${k.namn}`, oppnaFor(k, ga)),
      vaxla && h("div", {}, knapp({ text: k.dold ? "Visa klassen på Hem igen" : "Dölj klassen på Hem", typ: "tyst", onClick: () => vaxla(k.id) }))),
  };
}

export function attGoraDetalj(r, k, { ga, gor }) {
  return {
    rubrik: r.kort,
    under: [r.klass, r.typ === "inaktiva" ? "" : r.detalj || r.text].filter(Boolean).join(" · "),
    innehall: h("div", { class: "hem-detalj" },
      r.typ === "inaktiva"
        ? del("Eleverna", h("ul", { class: "lu-rader" }, r.elever.map((e) => h("li", { class: "lu-rad" }, e.namn))), attKnapp({ ...r, knapp: "Visa i Elever" }, gor))
        : h("div", {}, attKnapp(r, gor)),
      k && del(`Om ${k.namn}`, klassFakta(k, true), oppnaFor(k, ga))),
  };
}
