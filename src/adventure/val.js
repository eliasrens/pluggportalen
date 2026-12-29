// ============================================================================
// Pluggporten – äventyrsmotorn: val.js  (#959)
// ----------------------------------------------------------------------------
// Det webbläsaren minns om 3D:
//   • elevens eget val, 3D eller vanliga kartan (localStorage)
//   • att datorn var för långsam för 3D, och nivån (sessionStorage: bara den här fliken,
//     så att en tillfälligt seg stund inte låser datorn för alltid)
// Ett automatiskt byte skriver aldrig över elevens val. Är lagringen spärrad gäller
// allt bara just nu – spelet startar ändå.
// ============================================================================

export const VAL_NYCKEL = "pp:aventyr:val";
export const LANGSAM_NYCKEL = "pp:aventyr:langsam";
export const NIVA_NYCKEL = "pp:aventyr:niva";

/** "localStorage" | "sessionStorage" → lagret, eller null när webbläsaren spärrar det. */
export function lager(namn) {
  try {
    return window[namn] || null;
  } catch {
    return null;
  }
}

function skriv(namn, nyckel, varde) {
  try {
    const l = lager(namn);
    if (varde === null) l.removeItem(nyckel);
    else l.setItem(nyckel, varde);
  } catch {
    /* spärrat eller fullt lager */
  }
}

function las(namn, nyckel) {
  try {
    return lager(namn).getItem(nyckel);
  } catch {
    return null;
  }
}

/** Ska "Starta!" öppna den vanliga kartan fast 3D finns? */
export const vill2d = () => las("localStorage", VAL_NYCKEL) === "2d" || las("sessionStorage", LANGSAM_NYCKEL) === "1";

export const valj2d = () => skriv("localStorage", VAL_NYCKEL, "2d");

/** Eleven vill ha 3D: glöm också att datorn var långsam, annars blir det 2D igen vid omspel. */
export function valj3d() {
  skriv("localStorage", VAL_NYCKEL, "3d");
  skriv("sessionStorage", LANGSAM_NYCKEL, null);
}

export const markeraLangsam = () => skriv("sessionStorage", LANGSAM_NYCKEL, "1");
