// ============================================================================
// Prov (#740, spec §5.1–§5.2, ny design #996): fliken Provtillfällen
//   #/larare/prov/tillfallen        det som pågår och väntar överst, avslutade hopfällda.
//                                   Klick på raden öppnar detaljerna (ur det som är läst)
//   … ?oppen=avslutade              samma lista med de avslutade framme (från sökningen, #998)
//   #/larare/prov/tillfalle?t=<id>  översikten under provet: prov-tillfalle-sida.js
//   korIKlass(ctx, prov)            rutan "Kör i klass" (§5.2, prov-tillfalle-rutor.js)
//                                   – B:s knapp i "Mina prov" (#739) anropar den
// Läraren ser bara sina egna klasser (filterClasses). Laddas DYNAMISKT (#271).
// ============================================================================

import { errText, esc, isTeacher, renderGate, teacherNav } from "../teacher-shared.js";
import { getClasses } from "../data-classes.js";
import { getParams } from "../ui.js";
import { formatKlockslag } from "../class-lock.js";
import { syncServerClock } from "../data-class-lock.js";
import { filterClasses, myRole } from "../teacher-role.js";
import { countLabel } from "../teacher-classes-store.js";
import { avsnitt, detaljyta, fakta, fallbar, h, knapp, rader, sidhuvud, tomtLage } from "../larare-ui/index.js";
import { enkelYta, felText, oppnaYta } from "../larare-undervisning/vy.js";
import { detaljknappar, direktknapp, listrad } from "../larare-undervisning/rad.js";
import { ruta } from "../larare-undervisning/ruta.js";
import { arFraga } from "./prov-fragetyper.js";
import { STATUS, STATUS_NAMN } from "./prov-modell.js";
import { arOmprov, tillfalleNamn } from "./prov-anpassningar.js";
import { helskarmPa } from "./prov-helskarm.js";
import { attRattaAntal } from "./prov-raknare.js";
import { rattStatusText } from "./prov-rattning-logik.js";
import { listaProv, listaTillfallen, uppgraderaRaknare } from "./prov-tillfalle-data.js";
import { avslutadeText, tillMs } from "./prov-tillfalle-logik.js";
import { korIKlass } from "./prov-tillfalle-rutor.js";
import { LISTA, oversiktHash, tillfalleVal } from "./prov-tillfalle-val.js";

// "Kör i klass"-rutan bor i prov-tillfalle-rutor.js; re-exporteras för B (#739).
export { korIKlass };
export { pageProvTillfalle } from "./prov-tillfalle-sida.js";

const antalFragor = (fragor) => (fragor || []).filter(arFraga).length;
const datum = (ms) => (ms ? new Date(ms).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }) : "");
const skapad = (tf) => tillMs(tf.skapad) ?? 0;

/** Route-handler (TEACHER_TABS "provtillfallen"). */
export async function pageProvTillfallen(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const flikar = teacherNav(ctx, "provtillfallen");
  const rot = await oppnaYta(ctx, { cls: "provl-sida provl-tillfallen", laddar: "Laddar provtillfällena…", stilar: ["former.css", "prov.css"] });
  const kvar = () => rot.isConnected && window.location.hash.split("?")[0] === LISTA;
  if (!kvar()) return;

  let mina = [], tillfallen = [];
  const las = async () => {
    tillfallen = mina.length ? await listaTillfallen(mina.map((c) => c.id)) : [];
    uppgraderaRaknare(tillfallen); // #807 F2: äldre tillfällen syns sedan i märket och Att rätta
  };
  const kor = knapp({ text: "Kör ett prov i klass", ikon: "plus", typ: "huvud", onClick: () => valjProv(ctx, laddaOm) });
  const huvud = [sidhuvud({ rubrik: "Prov", knappar: [kor] }), flikar];
  try {
    await syncServerClock();
    const [role, klasser] = await Promise.all([myRole(), getClasses()]);
    mina = filterClasses(klasser, role);
    await las();
  } catch (err) {
    return rot.replaceChildren(enkelYta(...huvud, felText(`Kunde inte ladda provtillfällena: ${errText(err)}`)));
  }
  if (!kvar()) return;

  const fel = h("div", {}), lista = h("div", {});
  const st = { avslutadeOppen: getParams().oppen === "avslutade" || null };
  const yta = detaljyta({ lista: h("div", {}, huvud, fel, lista), sidnamn: "Provtillfällen", visa: (id) => {
    const tf = tillfallen.find((x) => x.id === id);
    return tf ? detalj(tf) : null;
  } });
  async function laddaOm() {
    try {
      await las();
      fel.replaceChildren();
    } catch (err) {
      fel.replaceChildren(felText(`Kunde inte ladda provtillfällena: ${errText(err)}`));
    }
    if (kvar()) rita();
  }
  const klassFor = (tf) => mina.find((c) => c.id === tf.classId);
  const klassnamn = (tf) => klassFor(tf)?.name || tf.classId;
  // Ett omprov (#748) gäller bara sina elever: "Vikingaprovet – omprov (3 elever)".
  const antalElever = (tf) => (arOmprov(tf) ? tf.elevIds : klassFor(tf)?.studentIds || []).length;
  const oppnat = (tf) => tillMs(tf.oppnad);
  /** Knapparna i den ordning som passar läget. De första ligger direkt på raden. */
  function knappar(tf) {
    const v = tillfalleVal(ctx, tf, { klar: laddaOm });
    const vantar = attRattaAntal(tf) > 0;
    const direkt = tf.status === STATUS.FORBERETT ? [v.oppna] : tf.status === STATUS.OPPET ? [v.oversikt, v.ratta, v.stang]
      : vantar ? [v.ratta, v.oversikt] : [v.resultat, v.ratta, v.oversikt];
    const d = direkt.filter(Boolean);
    return { direkt: d, mer: [v.resultat, v.oppna, v.omprov, v.radera].filter((x) => x && !d.includes(x)) };
  }

  function rad(tf) {
    const { direkt, mer } = knappar(tf), namn = tillfalleNamn(tf), antal = attRattaAntal(tf);
    const extra = tf.tidsgransMin ? Object.keys(tf.extraTid || {}).length : 0;
    return listrad({
      id: tf.id, namn, data: { "data-tillfalle": tf.id }, val: mer,
      under: [klassnamn(tf), countLabel(antalElever(tf)), tf.tidsgransMin && `${tf.tidsgransMin} min${extra ? ` (${extra} med extra tid)` : ""}`, datum(oppnat(tf) ?? skapad(tf))].filter(Boolean).join(" · "),
      lage: antal && tf.status === STATUS.STANGT ? h("span", { class: "lu-pagar" }, `${antal} att rätta`)
        : tf.rattStatus?.antal ? rattStatusText(tf.rattStatus) : tf.status === STATUS.OPPET && oppnat(tf) ? `Öppet sedan ${formatKlockslag(oppnat(tf))}` : "",
      direkt: direkt.map((k) => direktknapp(k.text, `${namn}, ${klassnamn(tf)}`, k.onClick)),
    });
  }
  function detalj(tf) {
    const { direkt, mer } = knappar(tf);
    return {
      rubrik: tillfalleNamn(tf), under: `${klassnamn(tf)} · ${STATUS_NAMN[tf.status] || tf.status}`,
      innehall: [
        detaljknappar(direkt.map((k) => knapp(k)), mer, tillfalleNamn(tf)),
        fakta([
          ["Elever", String(antalElever(tf))],
          tf.status !== STATUS.FORBERETT && ["Frågor", String(antalFragor(tf.fragor))],
          ["Tidsgräns", tf.tidsgransMin ? `${tf.tidsgransMin} minuter` : "Ingen"],
          tf.tidsgransMin && Object.keys(tf.extraTid || {}).length > 0 && ["Extra tid", countLabel(Object.keys(tf.extraTid).length)],
          ["Helskärm", helskarmPa(tf) ? "På" : "Av"],
          oppnat(tf) ? ["Öppnat", `${datum(oppnat(tf))} ${formatKlockslag(oppnat(tf))}`] : ["Skapat", datum(skapad(tf))],
          tf.rattStatus?.antal > 0 && ["Rättning", rattStatusText(tf.rattStatus)],
        ].filter(Boolean)),
      ],
    };
  }

  function rita() {
    const per = { pagar: [], ratta: [], forberedda: [], avslutade: [] };
    for (const tf of [...tillfallen].sort((a, b) => skapad(b) - skapad(a))) {
      per[tf.status === STATUS.OPPET ? "pagar" : tf.status === STATUS.FORBERETT ? "forberedda" : attRattaAntal(tf) > 0 ? "ratta" : "avslutade"].push(tf);
    }
    const nu = per.pagar.length + per.ratta.length + per.forberedda.length;
    const del = (rubrik, info, tf) => tf.length > 0 && h("section", { class: "uv-del" }, avsnitt(rubrik, info), rader(...tf.map(rad)));
    lista.replaceChildren(...[
      del("Pågår", "eleverna kan skriva nu", per.pagar),
      del("Att rätta", "stängda prov som väntar på dig", per.ratta),
      del("Förberedda", "eleverna ser dem inte än", per.forberedda),
      per.avslutade.length > 0 && h("div", { class: "uv-del" }, fallbar({
        rubrik: "Avslutade", info: avslutadeText(per.avslutade.length), niva: 2, oppen: st.avslutadeOppen ?? !nu, // finns inget nytt är det gamla framme (val 11)
        innehall: rader(...per.avslutade.map(rad)), onVaxla: (ny) => {
          st.avslutadeOppen = ny;
          history.replaceState(history.state, "", ny ? `${LISTA}?oppen=avslutade` : LISTA); // så att sökningen kan öppna dem igen (#998)
        },
      })),
      !tillfallen.length && tomtLage({ ikon: "inbox", rubrik: "Inga provtillfällen än",
        text: mina.length ? "Välj ett prov och kör det i en klass, så hamnar det här." : "Du har inga klasser än." }),
    ].filter(Boolean));
    yta.uppdatera();
  }
  rita();
  rot.replaceChildren(yta.el);
}

/** Utan "Mina prov" (B) i närheten: välj ett prov i en lista och kör det. */
async function valjProv(ctx, klar) {
  let prov;
  try {
    prov = (await listaProv()).sort((a, b) => String(a.namn).localeCompare(String(b.namn), "sv"));
  } catch (err) {
    return ruta(`<div class="msg error">Kunde inte läsa proven: ${esc(errText(err))}</div>
      <div class="provl-tf-knappar"><button class="btn ghost" data-avbryt>Stäng</button></div>`, { etikett: "Fel" });
  }
  const { box, stang } = ruta(`
    <h2 class="provl-ruta-rubrik">Vilket prov?</h2>
    ${prov.length ? `<label class="provl-tf-falt">Prov
      <select class="select" data-f="prov" autofocus>${prov.map((p) =>
        `<option value="${esc(p.id)}">${esc(p.namn)} (${antalFragor(p.fragor)} frågor)</option>`).join("")}</select></label>`
      : `<p class="hint">Det finns inga prov än – skapa ett under Mina prov.</p>`}
    <div class="provl-tf-knappar">
      <button class="btn uv-huvud" data-act="vidare" ${prov.length ? "" : "disabled"}>Vidare</button>
      <button class="btn ghost" data-avbryt>Avbryt</button>
    </div>`, { etikett: "Välj prov" });
  box.querySelector('[data-act="vidare"]').addEventListener("click", () => {
    const valt = prov.find((p) => p.id === box.querySelector('[data-f="prov"]').value);
    stang();
    if (valt) korIKlass(ctx, valt, { onKlar: (t, oppnat) => (oppnat ? ctx.go(oversiktHash(t)) : klar()) });
  });
}
