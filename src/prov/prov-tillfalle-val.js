// ============================================================================
// Prov (#740, #996): vad läraren kan göra med ett provtillfälle. Listan Provtillfällen
// och översikten under provet visar samma val, bara på olika platser. Varje val är
// { text, ikon, onClick, tabort? } eller saknas när det inte går i tillfällets läge:
//   oppna       förberett → Öppna, stängt → Öppna igen (rutan, prov-tillfalle-rutor.js)
//   stang       öppet → Stäng
//   oversikt    vem som skriver och har lämnat in (öppet, stängt)
//   ratta       rättningen (#741); rattaAlla öppnar den och kör "Rätta alla" (#764, §6.0)
//   resultat    rättningsvyns flik Översikt (#742), när något har lämnats in
//   omprov      nytt tillfälle för valda elever (#748)
//   radera      frågar först
// ============================================================================

import { STATUS } from "./prov-modell.js";
import { omprovRuta } from "./prov-anpassningar-rutor.js";
import { oppnaRuta, raderaRuta, stangRuta } from "./prov-tillfalle-rutor.js";

export const LISTA = "#/larare/prov/tillfallen";
export const oversiktHash = (t) => `#/larare/prov/tillfalle?t=${encodeURIComponent(t)}`;
const rattaHash = (t) => `#/larare/prov/ratta?t=${encodeURIComponent(t)}`;

/** klar() körs när något har ändrats, raderad() när tillfället är borta. */
export function tillfalleVal(ctx, tf, { klar, raderad = klar }) {
  const kord = tf.status !== STATUS.FORBERETT; // har varit öppet
  const till = (hash) => () => ctx.go(hash);
  return {
    oppna: tf.status !== STATUS.OPPET && { text: kord ? "Öppna igen" : "Öppna", ikon: "bolt", onClick: () => oppnaRuta(tf, klar) },
    stang: tf.status === STATUS.OPPET && { text: "Stäng provet", ikon: "lock", onClick: () => stangRuta(tf, klar) },
    oversikt: kord && { text: "Översikt", ikon: "users", onClick: till(oversiktHash(tf.id)) },
    ratta: kord && { text: "Rätta", ikon: "pencil", onClick: till(rattaHash(tf.id)) },
    rattaAlla: kord && { text: "Rätta alla automatiska frågor", ikon: "check", onClick: till(`${rattaHash(tf.id)}&rattaAlla=1`) },
    resultat: kord && !!tf.rattStatus?.antal && { text: "Resultat", ikon: "chart", onClick: till(`${rattaHash(tf.id)}&lage=oversikt`) },
    omprov: kord && { text: "Omprov", ikon: "copy", onClick: () => omprovRuta(tf, (t, oppnat) => ctx.go(oppnat ? oversiktHash(t) : LISTA)) },
    radera: { text: "Radera", ikon: "trash", tabort: true, onClick: () => raderaRuta(tf, raderad) },
  };
}
