// ============================================================================
// Hitta rätt! – "Mina områden" (src/hitta-ratt/larare/lhr-mina.js) · #634
// ----------------------------------------------------------------------------
// …&vy=mina. Katalogen hittaRattMeta/egnaPack (EN läsning, #231) delad på ägare
// (lhr-modell.js delaKatalog):
//   • Mina: en rad per område med karta, typ, frågor, klasser och topplista. Raden
//     öppnar formuläret; Provspela ligger på raden, Duplicera och Radera i ⋯ (frågan
//     med varningen om topplistan står under raden).
//   • Kollegors områden: läsa innehållet (1 läsning per område), provspela och
//     duplicera – inte redigera.
// ============================================================================

import { auth } from "../../firebase-config.js";
import { getClasses } from "../../data-classes.js";
import { avsnitt, bekrafta, h, rader, tomtLage } from "../../larare-ui/index.js";
import { errText } from "../../teacher-shared.js";
import { direktknapp, listrad, plats } from "../../larare-undervisning/rad.js";
import { besked, felText } from "../../larare-undervisning/vy.js";
import { TYPER, delaKatalog, geoNamn, klassText, raderaText } from "./lhr-modell.js";
import { hamtaKatalog, hamtaPack, raderaPack } from "./lhr-data.js";
import { omradesdel } from "./lhr-fardiga.js";

const HASH = "#/larare/material/spel?flik=hitta-ratt"; // Material → Hitta rätt! (#806)

export async function renderMina(ctx, host, { meddelande = "" } = {}) {
  if (!meddelande) host.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Laddar…"));
  let katalog, klasser;
  try {
    [katalog, klasser] = await Promise.all([hamtaKatalog(), getClasses().catch(() => [])]);
  } catch (err) {
    return host.replaceChildren(meddelande && h("p", { class: "lu-brod", role: "status" }, meddelande), felText(`Områdena gick inte att läsa. ${errText(err)}`));
  }
  const { mina, kollegor } = delaKatalog(katalog, auth.currentUser?.uid || "");
  const kvitto = besked();
  const go = (q) => ctx.go(`${HASH}&${q}`);

  function minRad(p) {
    const svar = plats(), id = encodeURIComponent(p.id), klass = klassText(p.classIds, klasser);
    return listrad({
      namn: p.title, forst: p.ikon || "🗺️", cls: "lhr-rad ma-bildrad", hash: `${HASH}&vy=ny&id=${id}`, plats: svar,
      under: [p.description, `${geoNamn(p.geo)} · ${(TYPER[p.type] || TYPER.point).namn} · ${p.antal} ${p.antal === 1 ? "fråga" : "frågor"}`].filter(Boolean).join(" · "),
      lage: `${klass || "Inte delad"} · Topplista ${p.leaderboard ? "på" : "av"}`,
      direkt: [direktknapp("Provspela", p.title, () => go(`prov=${id}&fran=mina`))],
      val: [
        { text: "Redigera", ikon: "pencil", onClick: () => go(`vy=ny&id=${id}`) },
        { text: "Duplicera", ikon: "copy", onClick: () => go(`vy=ny&kopia=${id}`) },
        { text: "Radera", ikon: "trash", tabort: true, onClick: () => bekrafta(svar, { text: raderaText(p), knapp: "Radera området", onJa: async () => {
          await raderaPack(p.id);
          await renderMina(ctx, host, { meddelande: `"${p.title}" är raderat.` });
        } }) },
      ],
    });
  }

  host.replaceChildren(
    kvitto.el,
    h("p", { class: "lu-svag lhr-ingress" }, "Egna kartor med orter, sevärdheter eller områden. Eleverna i klasserna du väljer hittar dem under \"Från din lärare\"."),
    mina.length ? rader(...mina.map(minRad))
      : tomtLage({ ikon: "pin", rubrik: "Inga egna områden ännu", text: "Skapa ett nytt område, eller duplicera ett av de färdiga och ändra det." }),
    ...(kollegor.length ? [h("section", { class: "uv-del" }, avsnitt("Kollegors områden", String(kollegor.length)),
      kollegor.map((p) => omradesdel(ctx, p, { info: p.ownerNamn || "Lärare", fran: "mina", kopiaText: "Duplicera", hamta: () => hamtaPack(p.id) })))] : []));
  if (meddelande) kvitto.visa(meddelande);
}
