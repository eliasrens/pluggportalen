// ============================================================================
// Det webbläsaren minns om 3D: val.js  (#959, utbrutet ur äventyren i #966)
// ----------------------------------------------------------------------------
//   • elevens eget val, 3D eller 2D (localStorage)
//   • att datorn var för långsam för 3D, och nivån (sessionStorage: bara den här fliken,
//     så att en tillfälligt seg stund inte låser datorn för alltid)
// Ett automatiskt byte skriver aldrig över elevens val. Är lagringen spärrad gäller
// allt bara just nu – spelet startar ändå. Varje spel har sina egna nycklar, så att
// spelen inte skriver över varandras val.
// ============================================================================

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

/** ?2d=1, före eller efter # i adressen. */
export function tvingad2d({ search = "", hash = "" } = window.location) {
  return [search, hash.split("?")[1]].some((q) => new URLSearchParams(q || "").get("2d") === "1");
}

export const markeraLangsam = (langsamNyckel) => skriv("sessionStorage", langsamNyckel, "1");

/** @param {{valNyckel:string, langsamNyckel:string}} o  spelets egna nycklar */
export function skapaVal({ valNyckel, langsamNyckel }) {
  return {
    /** Ska spelet starta i 2D fast 3D finns? */
    vill2d: () => las("localStorage", valNyckel) === "2d" || las("sessionStorage", langsamNyckel) === "1",
    valj2d: () => skriv("localStorage", valNyckel, "2d"),
    /** Eleven vill ha 3D: glöm också att datorn var långsam, annars blir det 2D igen vid omspel. */
    valj3d() {
      skriv("localStorage", valNyckel, "3d");
      skriv("sessionStorage", langsamNyckel, null);
    },
  };
}
