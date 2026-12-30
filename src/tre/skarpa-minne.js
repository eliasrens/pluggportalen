// ============================================================================
// Det fliken minns om skärpan: skarpa-minne.js  (#976, #980, utbrutet ur skarpa.js)
// ----------------------------------------------------------------------------
// { punkter, takt }      bildpunkter som är klarade (0 = grunden), och takten då
// { last, krasch }       stegen är låsta, och fliken eller WebGL försvann mitt i ett försök
// { missar }             sänkningar hittills, så att försöken blir glesare också i nästa omgång
// { fina, finaMissar }   samma sak för FINARE
// Ligger i sessionStorage. Är den spärrad gäller allt bara spelomgången.
// ============================================================================

import { lager } from "./val.js";

const TOMT = Object.freeze({ punkter: 0, takt: 0, last: false, krasch: false, missar: 0, fina: 0, finaMissar: 0 });

export function lasMinne(nyckel) {
  try {
    const { punkter, takt, last, krasch, missar, fina, finaMissar } = JSON.parse(lager("sessionStorage").getItem(nyckel));
    if (punkter >= 0 && takt >= 0) {
      return {
        punkter: Number(punkter), takt: Number(takt), last: last === true, krasch: krasch === true,
        missar: Number(missar) || 0, fina: Number(fina) || 0, finaMissar: Number(finaMissar) || 0,
      };
    }
  } catch {
    /* tomt, trasigt eller spärrat */
  }
  return TOMT;
}

/** Det som är tomt skrivs inte. */
export function skrivMinne(nyckel, { punkter, takt, last, krasch, missar, fina, finaMissar }) {
  try {
    lager("sessionStorage").setItem(nyckel, JSON.stringify({
      punkter, takt, last, krasch: krasch || undefined,
      missar: missar || undefined, fina: fina || undefined, finaMissar: finaMissar || undefined,
    }));
  } catch {
    /* spärrat eller fullt lager */
  }
}
