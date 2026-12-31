// ============================================================================
// Pluggporten – lärarsidan: synliga byar per klass (teacher-class-villages.js)
// ----------------------------------------------------------------------------
// #391: vilka ANDRA klassers byar klassen ser i världens områdesvy (varld-omrade.js),
// till exempel för att dölja specgrupper. Ikryssat = synligt, urbockat sparas i
// classes/{id}.hiddenVillages. Tomt = allt synligt (bakåtkompatibelt). Den egna byn
// syns alltid och listas inte.
//
// Under listan döljs eller visas klassens EGEN by för alla andra klasser på en gång:
// data.setVillageHiddenForAll skriver hiddenVillages på varje annan klass i en batch.
//
// Ligger hopfälld under Vad eleverna ser → Spel och delar (larare-klassen/ser-spel.js, #995),
// bara för admin. Laddas med import() (#271).
// ============================================================================

import * as data from "./data.js";
import { normalizeHiddenVillages, visar } from "./gamemode-visibility.js";
import { h, knapp, knapprad, sparat } from "./larare-ui/index.js";
import { kryss, kryssform } from "./larare-klassen/kryss.js";
import { iTur } from "./larare-klassen/tur.js";
import { errText } from "./teacher-shared.js";
import { possessiv } from "./text-format.js";

/** Genitiv för klassnamn: förkortningar/siffror får kolon ("4A:s"), annars "Specgrupps". */
function klassGenitiv(namn) {
  return /[0-9A-ZÅÄÖ]$/.test(String(namn).trim()) ? `${namn}:s` : possessiv(namn);
}

/**
 * Innehållet i "Byar" för klassen `cls`.
 * @param {object} cls        klassdokumentet (muteras: cls.hiddenVillages vid spar)
 * @param {object[]} classes  ALLA klasser (lärarens klasslista)
 * Svarar elementet, med synka(): det som är sparat för klassen har ändrats.
 */
export function klassensByar(cls, classes) {
  const others = (Array.isArray(classes) ? classes : []).filter((c) => c.id !== cls.id);
  const namn = cls.name || cls.id;
  if (!others.length) return h("p", { class: "lu-svag" }, "När det finns fler klasser kan du välja vilka av deras byar den här klassen ser.");

  const hidden = new Set(normalizeHiddenVillages(cls.hiddenVillages));
  const lista = h("div", { class: "kl-kryssrutnat" }, others.map((c) => {
    const antal = Array.isArray(c.studentIds) ? c.studentIds.length : 0;
    return kryss({ namn: c.name || c.id, under: `${c.by ? `${c.by} · ` : ""}${antal} hus`, vald: !hidden.has(c.id), data: { "data-village": c.id } });
  }));
  const form = kryssform(lista, {
    async spara() {
      const picked = [...lista.querySelectorAll("input")].filter((r) => !r.checked).map((r) => r.getAttribute("data-village"));
      await iTur(cls, async () => {
        cls.hiddenVillages = await data.setClassHiddenVillages(cls.id, picked);
      }, { vad: "Byar som klassen ser", vid: lista });
    },
  });

  // --- Den här klassens by, dold eller synlig för ALLA andra klasser -------
  const status = h("p", { class: "lu-hjalp", role: "status" }), kvitto = sparat(), fel = h("p", { class: "lu-fel", role: "alert" });
  const visarStatus = () => {
    const dolda = others.filter((c) => normalizeHiddenVillages(c.hiddenVillages).includes(cls.id));
    status.textContent = dolda.length === 0 ? `Syns för alla ${others.length} andra klasser.`
      : dolda.length === others.length ? "Dold för alla andra klasser."
      : `Dold för ${dolda.length} av ${others.length} andra klasser (${dolda.map((c) => c.name || c.id).join(", ")}).`;
  };
  visarStatus();
  const ownAll = (hide) => async () => {
    knappar.forEach((b) => (b.disabled = true));
    fel.textContent = "";
    try {
      await data.setVillageHiddenForAll(cls.id, hide, others.map((c) => c.id));
      // Spegla skrivningen lokalt, så att de andra klassernas sidor stämmer direkt.
      for (const c of others) {
        const list = normalizeHiddenVillages(c.hiddenVillages).filter((id) => id !== cls.id);
        c.hiddenVillages = hide ? [...list, cls.id] : list;
      }
      visarStatus();
      kvitto.visa();
    } catch (err) {
      fel.textContent = `Det gick inte att spara. ${errText(err)}`;
    }
    knappar.forEach((b) => (b.disabled = false));
  };
  const knappar = [knapp({ text: "Dölj för alla andra klasser", onClick: ownAll(true) }), knapp({ text: "Visa för alla", onClick: ownAll(false) })];

  const synka = () => { const nu = new Set(normalizeHiddenVillages(cls.hiddenVillages)); form.synka((r) => !nu.has(r.getAttribute("data-village"))); };
  return Object.assign(h("div", { class: "kl-byar" },
    h("div", { class: "kl-lagesrad" }, h("p", { class: "lu-svag" }, `Byarna som ${namn} ser i världen. Den egna byn syns alltid.`),
      knapp({ text: "Visa alla", typ: "lank", onClick: () => form.satt(true) })),
    !visar("grannbyar") && h("p", { class: "lu-hjalp" }, "Just nu ser eleverna bara sin egen by. Valet här gäller när andra klassers byar visas igen."),
    lista, form.el,
    h("div", { class: "kl-egen-by" }, h("h4", { class: "lu-underrubrik" }, `${klassGenitiv(namn)} egen by`), status, knapprad(...knappar, kvitto.el), fel)), { synka });
}
