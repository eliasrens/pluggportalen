// ============================================================================
// Pluggporten – äventyrsmotorn: val.js  (#959)
// ----------------------------------------------------------------------------
// Äventyrens nycklar i webbläsaren: valet mellan 3D och vanliga kartan, att datorn var
// för långsam, nivån och skärpan. Hur de läses och sparas står i den delade src/tre/val.js.
// ============================================================================

import { skapaVal } from "../tre/val.js";

export const VAL_NYCKEL = "pp:aventyr:val";
export const LANGSAM_NYCKEL = "pp:aventyr:langsam";
export const NIVA_NYCKEL = "pp:aventyr:niva";
export const SKARP_NYCKEL = "pp:aventyr:skarpa";

export const { vill2d, valj2d, valj3d } = skapaVal({ valNyckel: VAL_NYCKEL, langsamNyckel: LANGSAM_NYCKEL });
