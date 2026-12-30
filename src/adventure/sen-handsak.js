// ============================================================================
// Pluggporten – äventyrsmotorn: sen-handsak.js  (#964)
// ----------------------------------------------------------------------------
// Säsongssakernas teckningar laddas i efterhand. Ritas figuren innan dess saknas saken
// i handen på vanliga kartan. Därför väntar starten, men bara i teman med ett verktyg
// och bara när eleven bär en sak som kan höra till handen. Katalogen är liten och
// säger om den gör det. Först då väntar starten också på teckningen.
// ============================================================================

import { getItem } from "../shop-items.js";
import { loadCollectionArt } from "../art-items.js";

const LANGST_MS = 3000; // katalogen och teckningen tillsammans

const laddaKatalog = async () => {
  const [hw, jul] = await Promise.all([import("../halloween/hw-kostymer.js"), import("../jul/jul-kostymer.js")]);
  return [...hw.HW_KOSTYMER_KATALOG, ...jul.JUL_KOSTYMER_KATALOG];
};

/**
 * @param {object} o
 * @param {object} o.theme
 * @param {string[]} o.avatarItems  burna klädsaker
 * @param {HTMLElement} o.mount     får en laddtext under väntan
 * @returns {Promise<boolean>|null}  null = inget att vänta på. Annars löses den alltid, senast efter 3 s:
 *   true = starta (med eller utan teckningen), false = eleven har lämnat sidan
 */
export function vantaPaHandsak({ theme, avatarItems, mount, katalog = laddaKatalog, konst = loadCollectionArt }) {
  if (!theme.handTool) return null;
  const okanda = avatarItems.filter((id) => !getItem(id));
  // En sak per plats: är en känd sak redan i handen hör de okända till andra platser.
  if (!okanda.length || avatarItems.some((id) => getItem(id)?.slot === "hand")) return null;

  const laddar = document.createElement("div");
  laddar.className = "spinner";
  laddar.setAttribute("role", "status");
  laddar.textContent = `Laddar ${theme.namn || "äventyret"} …`;
  mount.replaceChildren(laddar);

  const ladda = async () => {
    const iHanden = (await katalog()).some((it) => it.slot === "hand" && okanda.includes(it.id));
    if (iHanden) await konst();
  };
  let klocka;
  const grans = new Promise((los) => { klocka = setTimeout(los, LANGST_MS); });
  return Promise.race([ladda(), grans])
    .catch((err) => console.warn("Äventyret: saken i handen kunde inte laddas", err))
    .then(() => { clearTimeout(klocka); return mount.isConnected; });
}
