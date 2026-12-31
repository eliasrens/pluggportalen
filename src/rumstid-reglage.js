// ============================================================================
// Lärarens reglage för Rumstid (#1023). Fristående: vet inget om sidan det ligger på.
//
//   import { rumstidReglage } from "./rumstid-reglage.js";
//   box.append(rumstidReglage(klass));      klass = { id, name, rumstid? }, klassdokumentet
//
// Sparas direkt när läraren trycker. klass.rumstid ändras först när servern har svarat, så ett
// nytt reglage för samma klass visar alltid det som gäller. Går det inte att spara hoppar
// reglaget tillbaka och raden under säger det. Bara exakt true är på.
// Utseendet: src/styles/66-rumstid-reglage.css. Flytten till en ny sida: docs/RUM-3D.md.
// ============================================================================

import { sparaRumstid } from "./data-class-rumstid.js";

const MINUTER = { start: 5, hogst: 20 }; // samma som RUMSTID i rum3d/rum-tal.js, testet jämför
const DROJER_MS = 8000;
const paVag = new Map(); // klass-id → { pa, klart }: sparas just nu, också om läraren byter flik under tiden
let nr = 0;

function ny(tag, klass, text = "") {
  const e = document.createElement(tag);
  e.className = klass;
  if (text) e.textContent = text;
  return e;
}

const orsak = (err) =>
  /permission-denied/.test(err?.code) ? "Kontot får inte ändra den här klassen." : "Kolla nätet och försök igen.";

/** Reglaget med rubrik och förklaring för en klass → elementet. */
export function rumstidReglage(klass, { spara = sparaRumstid, drojerMs = DROJER_MS } = {}) {
  const id = `rumstid-reglage-${++nr}`;
  const rot = ny("section", "rumstid-reglage");
  const rad = ny("label", "rumstid-rad");
  const val = ny("input", "rumstid-val");
  val.type = "checkbox";
  val.setAttribute("role", "switch");
  val.setAttribute("aria-describedby", id);
  const lage = ny("span", "rumstid-lage");
  lage.setAttribute("aria-hidden", "true"); // skärmläsaren säger redan på eller av
  rad.append(val, ny("span", "rumstid-namn", "Rumstid"), lage);
  const besked = ny("p", "rumstid-besked");
  besked.setAttribute("role", "status");
  const hjalp = ny("div", "rumstid-hjalp");
  hjalp.id = id;
  hjalp.append(
    ny("p", "", `Eleverna får en klocka i sitt rum i 3D: ${MINUTER.start} minuter per dag, och mer när de pluggar, högst ${MINUTER.hogst} minuter. När tiden är slut får de plugga mer, eller räkna ihop lite extra tid direkt i rummet.`),
    ny("p", "", "Av från början. Eleverna märker ändringen direkt. Går en elev i flera klasser gäller klockan bara om alla klasserna har den på."),
  );
  rot.append(ny("h3", "rumstid-rubrik", "Mitt rum"), rad, besked, hjalp);

  const visa = (pa) => {
    val.checked = pa;
    lage.textContent = pa ? "På" : "Av";
  };
  const sag = (text, sort = "") => {
    besked.className = `rumstid-besked ${sort}`.trim();
    besked.textContent = text;
  };

  async function folj({ pa, klart }) {
    visa(pa);
    sag("Sparar…");
    const klocka = setTimeout(() => sag("Det dröjer. Är nätet borta?"), drojerMs);
    try {
      await klart;
      sag(pa ? "Sparat. Rumstid är på." : "Sparat. Rumstid är av.", "ok");
    } catch (err) {
      sag(`Det gick inte att spara. Rumstid är fortfarande ${klass.rumstid === true ? "på" : "av"}. ${orsak(err)}`, "fel");
    } finally {
      clearTimeout(klocka);
      visa(klass.rumstid === true);
    }
  }

  val.addEventListener("change", () => {
    const vantar = paVag.get(klass.id);
    if (vantar) return visa(vantar.pa); // en ändring i taget
    const pa = val.checked;
    const klart = (async () => {
      try {
        await spara(klass.id, pa);
        klass.rumstid = pa;
      } catch (err) {
        console.warn("Rumstid gick inte att spara", err);
        throw err;
      } finally {
        paVag.delete(klass.id);
      }
    })();
    paVag.set(klass.id, { pa, klart });
    folj({ pa, klart });
  });

  visa(klass.rumstid === true);
  if (paVag.has(klass.id)) folj(paVag.get(klass.id));
  return rot;
}
