// ============================================================================
// Rummet i 3D (#1011, #1019): elevens pokaler, och beskedet om en ny pokal: en gång per pokal, elev och sidladdning.
//
//   await hamtaPokaler(spar, meId) → listan, eller null när den inte gick att läsa: då ändras inget
//   pokalBesked({ sd, pokaler }, meId) → text eller null (inget nytt i lådan)
//
// En kartpokal kan tas över av någon annan. Schackpokalen är vunnen för alltid och får en egen text.
// ============================================================================

import { laddaHusPokaler } from "../hitta-ratt/hr-pokal-rum.js";
import { ladan } from "./rum-lada.js";

const sagda = new Set();

/** Utan `rum`: annars tar laddaHusPokaler bort tappade pokaler ur 2D-rummets placeringar. */
export async function hamtaPokaler({ sd }, meId) {
  const res = await laddaHusPokaler({ uid: meId, schack: sd.schack }).catch(() => null);
  return res && [...res.pokaler.values()];
}

export function pokalBesked({ sd, pokaler }, meId) {
  const iLadan = ladan(sd, { pokaler }).flikar.find((f) => f.id === "pokaler")?.saker ?? [];
  const nya = iLadan.filter(({ id }) => !sagda.has(`${meId} ${id}`));
  for (const { id } of nya) sagda.add(`${meId} ${id}`);
  if (!nya.length) return null;
  const typ = (id) => pokaler.find((p) => p.nyckel === id)?.typ;
  if (nya.some(({ id }) => typ(id) !== "schack")) return "🏆 Du leder topplistan! Din pokal ligger i lådan, under Pokaler.";
  return `🏆 Din pokal ${nya[0].namn} ligger i lådan, under Pokaler.`;
}
