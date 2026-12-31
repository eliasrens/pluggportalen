// ============================================================================
// Pluggporten – Klassen → Klasscentret, bara admin (#995)
// ----------------------------------------------------------------------------
// Tre flikar: Pokaler (visas först, val 2), Insamling och kassa, och Rummet. En flik läses
// när den öppnas och ligger sedan kvar, så att det som ändras av sig självt fortsätter att
// göra det och inget läses igen när man byter tillbaka. Lyssnarna stängs när sidan eller
// klassen byts. Läsresans milstolpar delas ut när sidan öppnas, oavsett flik
// (val 15, teacher-mina-klasser.js); Pokaler visar bara raden om dem.
// ============================================================================

import { flikar, h } from "../larare-ui/index.js";
import { auth } from "../firebase-config.js";
import { elevNamn } from "../klasscenter/kc-larare.js";
import { enkelSida, huvud } from "./sida.js";

const FLIKAR = [{ id: "pokaler", text: "Pokaler" }, { id: "kassa", text: "Insamling och kassa" }, { id: "rummet", text: "Rummet" }];

export async function sidan(vy) {
  const { cls, store, nu } = vy;
  const [{ klassensRum, klassensInsamling }, { klassensKassa }, { klassensPokaler }] = await Promise.all([
    import("../teacher-class-klasscenter.js"), import("../teacher-class-kassa.js"), import("../teacher-class-pokaler.js"),
  ]);
  const { students } = store.state, ids = new Set(cls.studentIds || []);
  const elever = students.filter((s) => ids.has(s.id)).sort((a, b) => elevNamn(a).localeCompare(elevNamn(b), "sv"));
  const perId = new Map(students.map((s) => [s.id, s]));
  const namnFor = (uid) =>
    uid === auth.currentUser?.uid ? "du (lärare)" : perId.has(uid) ? elevNamn(perId.get(uid)) : "lärare / tidigare elev";

  const stada = [];
  const med = (del) => { stada.push(del.stada); return del.el; };
  const delar = {
    pokaler: () => med(klassensPokaler(cls, vy.milstolpar)),
    kassa: () => {
      const kassa = klassensKassa(cls, elever, namnFor);
      return h("div", { class: "lu-spalter" }, med(kassa), med(klassensInsamling(cls, namnFor, { onFunds: kassa.funds })));
    },
    rummet: () => med(klassensRum(cls, elever, namnFor)),
  };
  const ritade = {};
  let urAdressen = false; // bakåtknappen eller en länk: adressen är redan rätt
  const val = flikar({
    namn: "Klasscentret", val: FLIKAR, vald: nu.del || "pokaler",
    rita: (id) => (ritade[id] ||= delar[id]()),
    farByta: () => vy.farLamna(val.panel),
    onByt: (id) => { if (!urAdressen) vy.bytDel(id); },
  });
  return {
    el: enkelSida(huvud(vy, { rubrik: "Klasscentret" }), val.el),
    visa() {
      urAdressen = true;
      val.byt(nu.del || "pokaler");
      urAdressen = false;
    },
    stada: () => stada.forEach((f) => f()),
  };
}
