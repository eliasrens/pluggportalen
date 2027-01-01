// ============================================================================
// Hitta rätt! – lärarens provspel (src/hitta-ratt/larare/lhr-provspel.js) · #634
// ----------------------------------------------------------------------------
// …&prov=<packId>[&fran=<vy>]. Kör elevens hr-spel.js med
// lokala deps (lhr-modell.js provData): rättningen sker i klienten med samma
// raknaOmgang som servern, inget försök skapas, inget sparas, inga coins.
// Officiella pack läses ur repot, egna (också kollegors) ur hittaRattPacks –
// utan klasskontroll, läraren får provspela alla.
// ============================================================================

import { lamnad, teacherNav } from "../../teacher-shared.js";
import { enkelYta, felText, tillbaka } from "../../larare-undervisning/vy.js";
import { huvud, oppnaSida } from "../../larare-material/sida.js";
import { arEget } from "../hr-egna.js";
import { provData } from "./lhr-modell.js";
import { hamtaOfficielltPack, hamtaPack, laddaOmraden } from "./lhr-data.js";

export async function provspela(ctx, packId, hem) {
  const visaFel = async (text) => {
    if (lamnad(ctx)) return;
    teacherNav(ctx, "spel");
    const rot = await oppnaSida(ctx, { laddar: "" });
    rot?.replaceChildren(enkelYta(tillbaka("Hitta rätt!", hem), huvud(ctx, { rubrik: "Provspelet gick inte att starta" }), felText(text)));
  };
  let pack, omradesIds = [];
  try {
    pack = arEget(packId) ? await hamtaPack(packId) : await hamtaOfficielltPack(packId);
    if (!pack) return visaFel("Kartan finns inte längre.");
    if (pack.type === "area") omradesIds = Object.values((await laddaOmraden(pack.geo)).nycklar);
  } catch (err) {
    return visaFel(err?.message || "Kontrollera uppkopplingen och försök igen.");
  }
  const { spelaPack } = await import("../hr-spel.js");
  if (lamnad(ctx)) return;
  // Elevens spelvy saknar lärarsidans ram – centrera den så länge provspelet pågår.
  ctx.app.classList.add("lhr-prov");
  const lamna = () => {
    if (/[?&]prov=/.test(location.hash)) return;
    ctx.app.classList.remove("lhr-prov");
    window.removeEventListener("hashchange", lamna);
  };
  window.addEventListener("hashchange", lamna);
  await spelaPack({ id: pack.id }, { pack, data: provData(pack, omradesIds), prov: true, hem, galler: ctx.galler });
}
