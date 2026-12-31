// ============================================================================
// Pluggporten – lärarsidan: Klasskassan per klass (teacher-class-kassa.js)
// ----------------------------------------------------------------------------
// Issue #526. Klasscentret → Insamling och kassa:
//   • Saldo i realtid + "Lägg från klasskassan" (välj föremål + belopp) –
//     läraren får alltid, oavsett kassörer.
//   • Klasskassörer: kryssrutor (samma mönster som "Vem får inreda?") →
//     classCenters/{id}.kassorer. Klassen röstar fram dem IRL; läraren kan
//     byta när som helst. Utan kassör kan bara läraren lägga från kassan.
//   • Historiken: in (Live-match) och ut (föremål, av vem, när).
//
// Laddas med import() från larare-klassen/klasscentret.js – aldrig i den statiska
// bootgrafen (#271). Rena delar: klasscenter/kc-larare.js, kc-kassa-plan.js.
// ============================================================================

import { errText } from "./teacher-shared.js";
import * as api from "./klasscenter/kc-kassa-data.js";
import { KC_SHOP_ITEMS, kcShopItem } from "./klasscenter/kc-shop-items.js";
import { kassorerHtml, elevNamn } from "./klasscenter/kc-larare.js";
import { narText } from "./klasscenter/kc-rum-historik.js";
import { avsnitt, h, knapp, sparat } from "./larare-ui/index.js";
import { kryssform } from "./larare-klassen/kryss.js";
import { hamtaTill } from "./larare-klassen/sida.js";
import { egetFormular } from "./larare-klassen/vakt.js";

const tal = (n) => Math.max(0, Math.floor(Number(n) || 0)).toLocaleString("sv-SE");

/** Händelserna, nyast först: in från en Live-match, ut till ett föremål. */
function historik(poster, namnFor) {
  if (!poster.length) return h("p", { class: "lu-svag" }, "Inga händelser än. Kassan fylls när klassen vinner en Live-match med mynt-pris.");
  return h("ul", { class: "lu-rader" }, poster.map((p) => {
    const it = kcShopItem(p.itemId), ut = p.typ !== "in";
    return h("li", { class: "kl-kcrad" },
      h("span", { class: "lu-vaxer" }, h("b", { class: ut ? "lu-tal" : "lu-tal kl-in" }, `${ut ? "−" : "+"}${tal(p.belopp)}`), " ",
        ut ? `${it ? `${it.emoji} ${it.namn}` : p.itemId} · av ${namnFor(p.uid)}` : `Live-match: ${p.titel || p.sessionId}`),
      h("span", { class: "lu-svag" }, narText(p.at)));
  }));
}

/**
 * Klasskassan: { el, funds(f), stada }. funds() får insamlingens mätare, som avgör vad som går att välja.
 * @param {object} cls       klassdokumentet
 * @param {object[]} elever  klassens elever (sorterade)
 * @param {(uid:string)=>string} namnFor
 */
export function klassensKassa(cls, elever, namnFor) {
  let saldo = 0, funds = null, borta = false, upptagen = false;
  const saldot = h("p", { class: "kl-saldo", role: "status" }, "…"), fel = h("p", { class: "lu-fel", role: "alert" }), kvitto = sparat();
  const foremal = h("select", { class: "lu-inmatning", "aria-label": "Föremål" });
  const belopp = h("input", { class: "lu-inmatning kl-belopp", type: "number", min: "1", step: "1", inputmode: "numeric", placeholder: "Belopp", "aria-label": "Belopp" });

  function ritaVal() {
    const fore = foremal.value;
    const kvar = KC_SHOP_ITEMS.filter((it) => !funds?.[it.id]?.isUnlocked);
    foremal.replaceChildren(...(kvar.length ? kvar.map((it) => {
      const f = funds?.[it.id];
      const saknas = (f?.targetPrice || it.targetPrice) - (f?.fundedAmount || 0);
      return h("option", { value: it.id }, `${it.emoji} ${it.namn} – ${tal(saknas)} mynt saknas`);
    }) : [h("option", { value: "" }, "Allt är redan köpt")]));
    if (kvar.some((it) => it.id === fore)) foremal.value = fore;
    lagg.disabled = upptagen || !kvar.length || saldo < 1;
  }
  const lagg = knapp({ text: "Lägg från klasskassan", typ: "huvud", onClick: async () => {
    const itemId = foremal.value, antal = Math.floor(Number(belopp.value));
    fel.textContent = "";
    kvitto.rensa();
    if (!itemId || !(antal >= 1)) {
      fel.textContent = "Välj föremål och ett belopp på minst 1 mynt.";
      return belopp.focus();
    }
    upptagen = lagg.disabled = true;
    const r = await api.laggFranKassan(cls.id, itemId, antal);
    upptagen = false;
    const namn = kcShopItem(itemId)?.namn || itemId;
    if (r.ok) {
      belopp.value = "";
      koll();
      kvitto.visa(r.isUnlocked ? `${namn} är köpt! ${tal(r.amount)} mynt ur kassan` : `${tal(r.amount)} mynt lades på ${namn}${r.cappat ? ", mer behövdes inte" : ""}`);
    } else fel.textContent = r.error || "Det gick inte.";
    ritaVal();
  } });
  ritaVal();
  const rensa = knapp({ text: "Rensa", typ: "tyst", onClick: () => { belopp.value = ""; koll(); belopp.focus(); } });
  const kassan = h("section", {}, avsnitt("Klasskassan"), saldot, h("div", { class: "kl-falt" }, foremal, belopp, lagg, rensa, kvitto.el), fel);
  const koll = egetFormular(kassan, { osparat: () => belopp.value || belopp.validity?.badInput, knapp: lagg, rensa, fel,
    text: "Lägg mynten från klasskassan eller rensa beloppet innan du går vidare." });

  const handelser = h("div", {}, h("p", { class: "lu-svag" }, "Laddar historiken…"));
  const sluta = [
    api.subscribeKassa(cls.id, (s) => {
      saldo = s;
      saldot.textContent = `${tal(s)} mynt`;
      belopp.setAttribute("max", String(s));
      ritaVal();
    }, (err) => (saldot.textContent = `Kunde inte läsa kassan: ${errText(err)}`)),
    api.subscribeKassaHistorik(cls.id, (poster) => handelser.replaceChildren(historik(poster, namnFor)),
      (err) => handelser.replaceChildren(h("p", { class: "lu-fel", role: "alert" }, `Kunde inte läsa historiken: ${errText(err)}`))),
  ];

  const kassorer = h("div");
  hamtaTill(kassorer, "kassörerna", async () => {
    const lista = h("div"), lage = h("p", { class: "lu-brod", role: "status" });
    const rita = (ids) => {
      const namn = elever.filter((s) => ids.includes(s.id)).map(elevNamn);
      lage.textContent = namn.length ? `${namn.length === 1 ? "Kassör" : "Kassörer"}: ${namn.join(", ")}.` : "Ingen kassör. Bara du kan lägga från kassan.";
    };
    const nu = await api.getKassorer(cls.id);
    lista.innerHTML = kassorerHtml(elever, nu);
    rita(nu);
    const form = kryssform(lista, { spara: async () =>
      rita(await api.setKassorer(cls.id, [...lista.querySelectorAll("input[data-kc-kassor]")].filter((c) => c.checked).map((c) => c.dataset.kcKassor))) });
    return [lage, lista, form.el];
  }, () => !borta);

  return {
    el: h("div", {},
      kassan,
      h("section", {}, avsnitt("Klasskassörer"), h("p", { class: "lu-svag" }, "Klassen röstar fram dem på klassrådet. Bara de och du kan lägga mynt från kassan."), kassorer),
      h("section", {}, avsnitt("Kassans historik"), handelser)),
    funds: (f) => { funds = f; ritaVal(); },
    stada: () => { borta = true; sluta.forEach((f) => f()); },
  };
}
