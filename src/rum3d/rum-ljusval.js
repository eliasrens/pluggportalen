// ============================================================================
// Rummet i 3D (#1012): dag eller kväll, och vilka lampor och TV-apparater som är släckta.
//
//   const ljus = lasLjusval(meId)    { kvall, slackta: Set med nycklar }
//   ljus.spara()
//
// Det är ett läge, inget eleven äger: det finns i den här fliken och skrivs aldrig till servern. Det överlever en
// omladdning, och varje elev har sitt på en delad dator.
// ============================================================================

import { lager } from "../tre/val.js";

export function lasLjusval(meId) {
  const nyckel = `pp:rum3d:ljus:${meId}`;
  let sparat = null;
  try {
    sparat = JSON.parse(lager("sessionStorage").getItem(nyckel));
  } catch { /* spärrat lager eller trasigt värde: dag, och allt är tänt */ }
  const ljus = {
    kvall: sparat?.kvall === true,
    slackta: new Set(Array.isArray(sparat?.slackta) ? sparat.slackta : []),
    spara() {
      try {
        lager("sessionStorage").setItem(nyckel, JSON.stringify({ kvall: ljus.kvall, slackta: [...ljus.slackta] }));
      } catch { /* spärrat eller fullt */ }
    },
  };
  return ljus;
}
