// ============================================================================
// Pluggporten – lärarsidan: ett annat konto i samma flik (src/larare-ram/kontobyte.js, #999)
// ----------------------------------------------------------------------------
// En lärare loggar ut och nästa loggar in utan att sidan laddas om. Då får inget från den förra
// finnas kvar. Sidorna byts ut av routern. Här stängs rutorna som ligger ovanpå dem, och det som är
// läst om klasserna glöms. Moduler som minns något om elever, klasser eller formulär glömmer det själva
// med onAuthChange (auth.js): gör likadant i en ny modul som sparar något i minnet.
// Laddas av ram.js, som alla lärarsidor har.
// ============================================================================

import { onAuthChange } from "../auth.js";
import { clearClassCache } from "../data-classes.js";
import { glomAttRatta } from "../prov/prov-raknare.js";

const RUTOR = ["[role=dialog]", "dialog", ".uv-ruta", ".cx-modal-overlay"].map((v) => `body > ${v}`).join(", ");

onAuthChange(() => {
  document.querySelectorAll(RUTOR).forEach((ruta) => ruta.remove());
  clearClassCache();
  glomAttRatta();
});
