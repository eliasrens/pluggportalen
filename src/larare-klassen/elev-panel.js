// ============================================================================
// Pluggporten – Klassen → Elever: elevens detaljer till höger (#995)
// ----------------------------------------------------------------------------
// Inloggning (och mynt för admin), nivåerna i resorna (nivaer.js), Matchdagen
// (matchdagen/larare/md-anpassningar-panel.js) och Bråkresans rekommendationer (ihopfällda,
// läses när de öppnas). Menyn ⋯ har samma val som på raden, och formulären öppnas överst här.
// klassPanel() är "Hela klassen": Matchdagen för klassen.
// ============================================================================

import { fakta, fallbar, h, meny } from "../larare-ui/index.js";
import { avatarEmoji } from "../avatars.js";
import { hamtaLosen, hamtaMynt, visaKnapp, visaVarde } from "../teacher-elever-tabell.js";
import { coinIcon } from "../icons.js";
import { renderPanel } from "../matchdagen/larare/md-anpassningar-panel.js";
import { nivaer } from "./nivaer.js";
import { del, hamtaTill } from "./sida.js";

/** Matchdagens inställningar för en elev, eller för klassen (elev null). */
function matchdagen({ ctx, cls, store }, elev, andrat) {
  const el = h("div", { class: "mda-panel" }), avbryt = { aborted: false };
  renderPanel(ctx, { cls, elev, host: el, avbryt, loadLibrary: () => store.loadLibrary(), onSaved: andrat });
  return { el, synkaPa: () => avbryt.synkaPa?.(), stada: () => { avbryt.spola?.(); avbryt.aborted = true; } };
}

export function klassPanel(vy, { andrat }) {
  const md = matchdagen(vy, null, andrat);
  return { rubrik: "Hela klassen", under: `Matchdagen för klass ${vy.cls.name || vy.cls.id}`, innehall: md.el, synkaPa: md.synkaPa, stada: md.stada };
}

export function elevPanel(vy, s, { tabell, andrat }) {
  const { cls, admin } = vy;
  const namn = () => s.namn || s.username || s.id;
  const ruta = h("div", { class: "kl-formular", hidden: true });
  const stang = () => {
    ruta.replaceChildren();
    ruta.hidden = true;
    mer.querySelector("button").focus();
  };
  const gor = (val) => {
    tabell.gorVal(s, val, ruta, stang);
    if (val !== "losen") ruta.scrollIntoView({ block: "nearest" });
  };
  const mer = meny({ namn: `Fler val för ${namn()}`, val: tabell.val.map((v) => ({ text: admin && v.adminLabel ? v.adminLabel : v.label, ikon: v.icon, tabort: v.farlig, onClick: () => gor(v.key) })) });

  const anvandarnamn = h("span", { class: "et-kod" }), losen = h("span", { class: "et-varde" }), mynt = h("span", { class: "et-varde" });
  const rita = () => {
    anvandarnamn.textContent = s.username || "–";
    visaKnapp(losen, "lösenord", namn(), () => hamtaLosen(s));
  };
  rita();
  if (admin) visaKnapp(mynt, "mynt", namn(), () => hamtaMynt(s));
  losen.addEventListener("click", (e) => { if (e.target.closest(".et-satt-nytt")) gor("losen"); });

  const niva = nivaer(cls, s);
  const md = matchdagen(vy, s, andrat);
  const rekHost = h("div", { class: "kl-rek" });
  let lasta = false, oppen = true;
  const rek = fallbar({ rubrik: "Rekommendera i Bråkresan", innehall: rekHost, onVaxla: (ut) => {
    if (!ut || lasta) return;
    lasta = true;
    hamtaTill(rekHost, "rekommendationerna", async () => {
      const [{ ritaRekommendationer }, { API }, { laddaLarareCss }] = await Promise.all(
        [import("../brakresan/larare/rek-vy.js"), import("../brakresan/larare/data-larare.js"), import("../brakresan/larare/vy-delat.js")]);
      await laddaLarareCss();
      const plats = h("div");
      await ritaRekommendationer(plats, { cls, students: [s], api: API, student: s });
      return plats;
    }, () => oppen);
  } });

  const innehall = [
    ruta,
    del("Inloggning", fakta([["Användarnamn", anvandarnamn], ["Lösenord", losen], ...(admin ? [["Mynt", mynt]] : [])])),
    del("Nivåer", niva.el),
    del("Anpassningar", md.el),
    rek,
  ];
  return {
    rubrik: h("span", {}, namn()), bild: avatarEmoji(s.avatarId), efter: mer, innehall,
    synkaPa: md.synkaPa,
    /** Namn, avatar, inloggning eller mynt har ändrats, på raden eller här. */
    andrad(elev, nytt) {
      if (elev !== s) return;
      if (nytt?.mynt !== undefined) return visaVarde(mynt, `${nytt.mynt} ${coinIcon("1em")}`);
      const rubrik = ruta.closest(".lu-detalj")?.querySelector(".lu-detaljrubrik");
      if (rubrik) {
        rubrik.firstElementChild.textContent = `${avatarEmoji(s.avatarId)} `;
        rubrik.lastElementChild.textContent = namn();
      }
      rita();
    },
    stada() {
      oppen = false;
      niva.stada();
      md.stada();
    },
  };
}
