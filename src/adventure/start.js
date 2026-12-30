// ============================================================================
// Pluggporten – äventyrsmotorn: start.js  (#959)
// ----------------------------------------------------------------------------
// Väljer 3D eller den vanliga kartan och laddar 3D-delen (three, scenen och elevens
// avatarbilder) INNAN motorn startar. Teman utan fältet `tre` går rakt till motorn.
//
//   ?2d=1 i adressen           → 2D, sparar ingenting
//   ingen WebGL, laddningsfel  → 2D, utan felmeddelande
//   eleven valde vanliga kartan, eller datorn var för långsam nyss
//                              → 2D, med länken "Spela i 3D"
//   annars                     → 3D, med länken "Spela på vanliga kartan"
// ============================================================================

import { startAdventure } from "./engine.js";
import { valj2d, valj3d, vill2d } from "./val.js";

/** ?2d=1, före eller efter # i adressen. */
export function tvingad2d({ search = "", hash = "" } = window.location) {
  return [search, hash.split("?")[1]].some((q) => new URLSearchParams(q || "").get("2d") === "1");
}

async function kan3d() {
  try {
    return (await import("../tre/tre-ladda.js")).harWebGL();
  } catch {
    return false;
  }
}

/**
 * Samma argument som startAdventure, plus elevens avatar för 3D-figuren.
 * @param {object} o
 * @param {string} [o.avatarId]
 * @param {string[]} [o.avatarItems]
 * @returns {Promise<object|null>}  motorns controller, eller null om sidan lämnades under laddningen
 */
export async function startaAventyr(o) {
  const { avatarId, avatarItems, ...spel } = o;
  const { mount, theme } = spel;
  if (!theme.tre || tvingad2d()) return startAdventure(spel);

  const laddar = document.createElement("div");
  laddar.className = "spinner";
  laddar.setAttribute("role", "status");
  laddar.textContent = `Laddar ${theme.namn || "äventyret"} …`;
  mount.replaceChildren(laddar);

  if (!(await kan3d())) return mount.isConnected ? startAdventure(spel) : null;
  if (vill2d()) {
    if (!mount.isConnected) return null;
    return startAdventure({ ...spel, onValj3d: () => { valj3d(); startaAventyr(o); } });
  }

  let createScene;
  try {
    createScene = await (await theme.tre()).laddaScen({ avatarId, avatarItems });
  } catch (err) {
    console.warn("Äventyret: 3D kunde inte laddas, den vanliga kartan används", err);
  }
  if (!mount.isConnected) return null; // eleven gick vidare medan det laddades
  return startAdventure(createScene ? { ...spel, createScene, onValj2d: valj2d } : spel);
}
