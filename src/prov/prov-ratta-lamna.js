// ============================================================================
// Prov (#741, spec §7): rutan "Lämna tillbaka" i rättningen och raden om
// Pluggmynten efteråt (#746). Själva sparandet och utbetalningen gör lagret
// (prov-ratta-lager.js). Laddas av prov-ratta-sida.js.
// ============================================================================

import { errText, esc } from "../teacher-shared.js";
import { ruta } from "../larare-undervisning/ruta.js";
import { ejKlaraText } from "./prov-rattning-logik.js";
import { harMynt, myntRegelText } from "./prov-mynt.js";

/**
 * @param {string[]} uids     eleverna som får tillbaka provet
 * @param {number} ejKlara    hur många som inte är färdigrättade
 * @param {{ tf: object, lager: object, visNamn: (uid: string) => string, poangsatt: boolean, klar: (ut: object[]) => void }} o
 */
export function lamnaRuta(uids, ejKlara, { tf, lager, visNamn, poangsatt, klar }) {
  if (!uids.length) return;
  const en = uids.length === 1;
  const { box, stang } = ruta(`
    <h2 class="provl-ruta-rubrik">Lämna tillbaka till ${en ? esc(visNamn(uids[0])) : `${uids.length} elever`}?</h2>
    <p>${en ? "Eleven" : "Eleverna"} ser rättningen och dina kommentarer${poangsatt ? " och poängen" : ""} direkt under Prov.</p>
    ${ejKlara ? `<p class="msg warn provl-r-ejklara">${esc(ejKlaraText(ejKlara))}</p>` : ""}
    ${harMynt(tf.installningar) ? `<p>Pluggmynt: ${esc(myntRegelText(tf.installningar.mynt))}. Har ${en ? "eleven" : "en elev"} redan fått mynt för provet betalas bara skillnaden ut.</p>` : ""}
    <label class="provl-kryss"><input type="checkbox" data-f="facit" ${tf.installningar?.visaFacit !== false ? "checked" : ""} /> Visa facit för ${en ? "eleven" : "eleverna"}</label>
    <p class="hint">Förvalt enligt provets inställning. Du kan ångra tillbakalämningen för en elev i taget under Per elev.</p>
    <div class="provl-tf-knappar">
      <button class="btn uv-huvud" data-act="ok">Lämna tillbaka</button>
      <button class="btn ghost" data-avbryt>Avbryt</button>
    </div>
    <p class="msg error provl-tf-fel" hidden></p>`, { etikett: "Lämna tillbaka" });
  const ok = box.querySelector('[data-act="ok"]');
  ok.addEventListener("click", async () => {
    ok.disabled = true;
    ok.textContent = "Lämnar tillbaka…";
    try {
      const ut = await lager.lamnaTillbaka(uids, box.querySelector('[data-f="facit"]').checked);
      stang();
      klar(ut);
    } catch (err) {
      ok.disabled = false;
      ok.textContent = "Lämna tillbaka";
      const fel = box.querySelector(".provl-tf-fel");
      fel.hidden = false;
      fel.textContent = `Kunde inte lämna tillbaka: ${errText(err)}`;
    }
  });
}

/** Pluggmyntens utfall (#746) i sparraden – nekade betalas nästa gång vyn öppnas. null = inget att säga. */
export function myntBesked(ut) {
  const nekade = ut.filter((b) => b.status === "nekad").length;
  const betalda = ut.filter((b) => b.status === "betald").length;
  if (!nekade && !betalda) return null;
  return nekade
    ? { lage: "fel", text: `Pluggmynten kunde inte betalas ut till ${nekade} ${nekade === 1 ? "elev" : "elever"} – det görs nästa gång du öppnar rättningen.` }
    : { lage: "sparat", text: `Pluggmynt utbetalda till ${betalda} ${betalda === 1 ? "elev" : "elever"}.` };
}
