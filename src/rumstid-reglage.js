// ============================================================================
// Lärarens reglage för Rumstid (#1023). Fristående: vet inget om sidan det ligger på.
//
//   import { rumstidReglage } from "./rumstid-reglage.js";
//   box.append(rumstidReglage(klass));      klass = { id, name, rumstid? }, klassdokumentet
//
// Sparas direkt när läraren trycker. klass.rumstid ändras först när servern har svarat, så ett
// nytt reglage för samma klass visar alltid det som gäller. Går det inte att spara frågar vi
// servern vad som gäller, för svaret kan ha kommit bort. Går inte det heller hoppar reglaget
// tillbaka, och raden under säger att läraren kan ladda om sidan. Bara exakt true är på.
// Utseendet: src/styles/66-rumstid-reglage.css. Flytten till en ny sida: docs/RUM-3D.md.
// ============================================================================

import { lasRumstid, sparaRumstid } from "./data-class-rumstid.js";

const MINUTER = { start: 5, hogst: 20 }; // samma som RUMSTID i rum3d/rum-tal.js, testet jämför
const DROJER_MS = 8000;
const paVag = new Map(); // klass-id → { pa, klart }: sparas just nu, också om läraren byter flik eller sida under tiden
let nr = 0;

function ny(tag, klass, text = "") {
  const e = document.createElement(tag);
  e.className = klass;
  if (text) e.textContent = text;
  return e;
}

const ord = (pa) => (pa ? "på" : "av");

/** Sparar → { rumstid: läget servern har, eller null om det inte går att veta, nekad } */
async function sparaOchKolla(classId, pa, spara, las) {
  try {
    await spara(classId, pa);
    return { rumstid: pa };
  } catch (err) {
    console.warn("Rumstid gick inte att spara", err);
    if (/permission-denied/.test(err?.code)) return { rumstid: null, nekad: true };
    try {
      return { rumstid: await las(classId) };
    } catch (lasfel) {
      console.warn("Rumstid gick inte att läsa om", lasfel);
      return { rumstid: null };
    }
  }
}

/** Reglaget med rubrik och förklaring för en klass → elementet. */
export function rumstidReglage(klass, { spara = sparaRumstid, las = lasRumstid, drojerMs = DROJER_MS } = {}) {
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
    const { rumstid, nekad } = await klart;
    clearTimeout(klocka);
    if (rumstid !== null) klass.rumstid = rumstid; // varje reglage har sitt eget klassobjekt
    visa(klass.rumstid === true);
    if (rumstid === pa) sag(`Sparat. Rumstid är ${ord(pa)}.`, "ok");
    else if (rumstid !== null) sag(`Det gick inte att spara. Rumstid är fortfarande ${ord(rumstid)}. Försök igen.`, "fel");
    else if (nekad) sag("Det gick inte att spara. Kontot får inte ändra den här klassen.", "fel");
    else sag("Det gick inte att bekräfta att ändringen sparades. Kolla nätet och ladda om sidan, så ser du vad som gäller.", "fel");
  }

  val.addEventListener("change", () => {
    const vantar = paVag.get(klass.id);
    if (vantar) return visa(vantar.pa); // en ändring i taget
    const pa = val.checked;
    const klart = sparaOchKolla(klass.id, pa, spara, las).finally(() => paVag.delete(klass.id));
    paVag.set(klass.id, { pa, klart });
    folj({ pa, klart });
  });

  visa(klass.rumstid === true);
  if (paVag.has(klass.id)) folj(paVag.get(klass.id));
  return rot;
}
