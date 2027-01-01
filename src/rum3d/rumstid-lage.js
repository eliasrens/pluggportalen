// ============================================================================
// Rumstid (#1022): gäller läget för eleven? Då laddas klockan (rumstid.js), annars händer ingenting.
//
//   const tid = foljRumstid({ meId, lager, rot, titel, rummet, pausa })     se rumstid.js
//   tid.ruta(sek)          en bildruta, sek sekunder efter den förra
//   tid.stang() → Promise  sparar tiden. Rummet stängs
//
// Klasserna kommer från fokuslägets lyssnare (class-lock-watch.js), som redan följer elevens klassdokument. Därför märks
// lärarens ändring direkt, och inget läses extra.
//
// Klockan står still när fliken är dold och när en ruta eller panel är öppen. Fortsätter eleven i rummet med en av husets
// paneler öppen går klockan ändå. Djurets panel stängs av sig själv när eleven gör något annat.
// ============================================================================

import { foljKlasser } from "../class-lock-watch.js";
import { innanUtloggning } from "../laxor/elev/lxe-lamna.js";
import { rumstidPa } from "./rumstid-rakna.js";

const STEG = 0.5; // sekunder mellan stegen
const GLAPP = 2; // längre än så mellan två bilder: fliken var dold eller datorn sov
const IGEN = 30; // sekunder till nästa försök när koden inte gick att ladda

const syns = (el, valjare) => [...el.querySelectorAll(valjare)].some((e) => !e.hidden);

export function foljRumstid({ meId, lager, rot, titel, rummet, pausa, ladda = () => import("./rumstid.js") }) {
  let pa = false, tid = null, laddar = false, stangd = false, igen = 0, gatt = 0, panel = false, rort = false; // rort = eleven har gjort något i rummet sedan panelen öppnades

  async function starta() {
    if (tid || laddar) return;
    laddar = true;
    try {
      const { skapaRumstid } = await ladda();
      if (pa && !stangd) tid = skapaRumstid({ meId, rot, titel, rummet, pausa });
    } catch (err) {
      console.warn("Rumstid: klockan gick inte att ladda, vi försöker igen", err);
      igen = IGEN;
    } finally {
      laddar = false;
    }
  }
  function satt(klasser) {
    const ny = rumstidPa(klasser);
    if (ny === pa) return;
    pa = ny;
    if (pa) return void starta();
    tid?.stada({ rummetKvar: true }); // läget är av: inget mer skrivs
    tid = null;
  }

  const dold = () => document.visibilityState === "hidden";
  function star() {
    const fore = panel;
    panel = syns(lager.closest(".varld-stage") ?? rot, ".varld-panel, .varld-verktyg-meny");
    if (panel && !fore) rort = false; // den öppnades nyss
    return dold() || syns(rot, ".rum3d-djur") || !!document.body.querySelector("dialog[open]") || (panel && !rort);
  }
  const vidRort = () => { rort = true; };
  const vidSynlig = () => {
    if (dold()) tid?.spara();
    else tid?.hamta();
  };
  for (const typ of ["pointerdown", "keydown"]) rot.addEventListener(typ, vidRort);
  document.addEventListener("visibilitychange", vidSynlig);
  const slutaVanta = innanUtloggning(() => tid?.spara());
  const slutaFolja = foljKlasser(meId, satt);

  return {
    ruta(sek) {
      if (!pa || !(sek > 0) || sek > GLAPP) return;
      if (!tid && !laddar && (igen -= sek) <= 0) starta();
      gatt += sek;
      if (gatt < STEG) return;
      tid?.steg(gatt, star());
      gatt = 0;
    },
    stang() {
      stangd = true;
      for (const typ of ["pointerdown", "keydown"]) rot.removeEventListener(typ, vidRort);
      document.removeEventListener("visibilitychange", vidSynlig);
      slutaVanta();
      slutaFolja();
      const klart = tid?.spara() ?? Promise.resolve();
      tid?.stada({ rummetKvar: false });
      tid = null;
      return klart;
    },
  };
}
