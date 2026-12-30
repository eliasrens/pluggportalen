// Loader-krok (#981): konstfiler som dröjer, går fel eller aldrig svarar, som på ett dåligt nät.
//   senKonst({ "jul/": 400, "halloween/hw-konst.js": "fel", "halloween/hw-avatarer.js": "aldrig" })
// Nyckeln är början på sökvägen under src/. Anropas före första import() av filerna.
import { register } from "node:module";

export function senKonst(regler) {
  const src = new URL("../../src/", import.meta.url).href;
  const krok = `
const REGLER = ${JSON.stringify(Object.entries(regler))};
export async function load(url, ctx, next) {
  const regel = (REGLER.find(([bit]) => url.startsWith(${JSON.stringify(src)} + bit)) || [])[1];
  if (regel === "aldrig") await new Promise(() => {});
  if (regel === "fel") throw new Error("nätfel (testet)");
  if (regel) await new Promise((los) => setTimeout(los, regel));
  return next(url, ctx);
}`;
  register(`data:text/javascript,${encodeURIComponent(krok)}`);
}
