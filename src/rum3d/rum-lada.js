// ============================================================================
// Rummet i 3D (#1009): innehållet i lådan. Ren logik ur studentData.
//
//   ladan(sd, { pokaler }) → {
//     flikar: [{ id, namn, saker: [{ id, namn, antal, agda, steg }] }],   bara flikar med något i
//     djur:   [{ id, sort, art, namn }],                                  fliken Djur
//     djurUte: [{ id, sort, art, namn, rum }],                            framme i rummet med det numret
//     okanda: [{ id, antal, agda }],   katalogen saknar varan (konsten inte laddad än)
//   }
//   antal = kvar i lådan, agda = alla eleven äger, steg = uppätna tuggor på en maträtt (0–3).
//
// Lådan är allt eleven äger minus det som står i något av 3D-rummen (lasRum3d). Utan
// sparat 3D-rum ligger allt här. Kör loadCollectionArt() först: annars hamnar säsongs-,
// köks- och matvarorna i `okanda`. De får aldrig döljas utan att eleven får veta det.
// Fönstret är ingen ägd sak: se fonsterLage() i rum-data.js.
// ============================================================================

import { matSteg } from "../data-room.js";
import { MOBLER_UNDERGRUPPER, getItem, itemIdFromKey } from "../shop-items.js";
import { arPokalNyckel } from "../hitta-ratt/hr-pokal.js";
import { agdaDjur, agdaSaker } from "./rum-agda.js";
import { lasRum3d } from "./rum-data.js";

export const LADA_FLIKAR = [
  ...MOBLER_UNDERGRUPPER.map(({ id, rubrik }) => ({ id, namn: rubrik })),
  { id: "dekor", namn: "🖼️ Dekor" },
  { id: "sasong", namn: "🎄 Säsong" },
  { id: "pokaler", namn: "🏆 Pokaler" },
];

function flikFor(id) {
  if (arPokalNyckel(id)) return "pokaler";
  const vara = getItem(id);
  if (vara.collection) return "sasong";
  return vara.category === "mobler" ? vara.undergrupp || "forvaring" : "dekor";
}

export function ladan(sd, { pokaler = null } = {}) {
  const { rum } = lasRum3d(sd, { pokaler });
  const ute = new Map();
  for (const n of rum.flatMap((r) => Object.keys(r.saker))) ute.set(itemIdFromKey(n), (ute.get(itemIdFromKey(n)) || 0) + 1);
  const djurRum = new Map(rum.flatMap((r) => Object.keys(r.djur).map((id) => [id, r.index]))), djur = agdaDjur(sd);

  const flikar = LADA_FLIKAR.map((f) => ({ ...f, saker: [] }));
  const okanda = [];
  for (const { id, antal: agda, okand } of agdaSaker(sd, pokaler)) {
    const antal = agda - (ute.get(id) || 0);
    if (antal <= 0) continue;
    if (okand) {
      okanda.push({ id, antal, agda });
      continue;
    }
    const namn = getItem(id)?.name || pokaler.find((p) => p.nyckel === id).namn;
    flikar.find((f) => f.id === flikFor(id)).saker.push({ id, namn, antal, agda, steg: matSteg(sd, id) });
  }
  return {
    flikar: flikar.filter((f) => f.saker.length),
    djur: djur.filter((d) => !djurRum.has(d.id)),
    djurUte: djur.filter((d) => djurRum.has(d.id)).map((d) => ({ ...d, rum: djurRum.get(d.id) })),
    okanda,
  };
}
