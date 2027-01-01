// ============================================================================
// Rummet i 3D (#1010): laddar three, scenen och konsten. Bara med import(), så att inget av det
// hamnar i bootgrafen (#271).
//
//   const skapa = await laddaRumScen();   null = datorn saknar WebGL, eller var för långsam nyss
//   const scen = skapa({ lugnt, tillReserv });   se rum-scen.js
// ============================================================================

import { loadCollectionArt } from "../art-items.js";
import { harWebGL, laddaThree } from "../tre/tre-ladda.js";
import { skapaVal } from "../tre/val.js";

export const NIVA_NYCKEL = "pp:rum3d:niva";
export const SKARP_NYCKEL = "pp:rum3d:skarpa";
export const LANGSAM_NYCKEL = "pp:rum3d:langsam";
const { vill2d, valj3d } = skapaVal({ valNyckel: "pp:rum3d:val", langsamNyckel: LANGSAM_NYCKEL });

/** Var datorn för långsam för 3D nyss, i den här fliken? */
export const varLangsam = vill2d;
/** Eleven vill försöka igen: glöm att datorn var långsam. */
export const provaIgen = valj3d;

/** Laddningarna går att byta ut i testerna. Går något fel att ladda avvisas löftet. */
export async function laddaRumScen({ webgl = harWebGL, three = laddaThree, scen = () => import("./rum-scen.js"), konst = loadCollectionArt } = {}) {
  if (vill2d() || !webgl()) return null;
  const [T, { skapaRumScen }] = await Promise.all([three(), scen(), konst()]);
  return (o) => skapaRumScen({ T, ...o });
}
