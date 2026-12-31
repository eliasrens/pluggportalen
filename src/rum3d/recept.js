// ============================================================================
// Rummet i 3D (#1010): registret över recepten i recept/. Ren data.
//
//   receptFor(id) → { yta: [b, d], hojd, sort, bord?, rundSkiva?, lyser?, sitt?, delar? }   aldrig null
//   harRecept(id) → false när saken visas som en platt bild
//   GRUPPER       → { gruppens namn: { id: recept } }
//
// En ny sak läggs i gruppens fil. Här behöver inget ändras.
// ============================================================================

import { arPokalNyckel } from "../hitta-ratt/hr-pokal.js";
import { AGG } from "./recept/agg.js";
import { BADRUM } from "./recept/badrum.js";
import { DEKOR } from "./recept/dekor.js";
import { KOK } from "./recept/kok.js";
import { MAT } from "./recept/mat.js";
import { MATPLATS } from "./recept/matplats.js";
import { MYSTERY } from "./recept/mystery.js";
import { POKALER, pokalRecept } from "./recept/pokaler.js";
import { RUMMET } from "./recept/rummet.js";
import { SASONG } from "./recept/sasong.js";
import { SOVRUM } from "./recept/sovrum.js";
import { VARDAGSRUM } from "./recept/vardagsrum.js";

export const GRUPPER = {
  vardagsrum: VARDAGSRUM, sovrum: SOVRUM, dekor: DEKOR, kok: KOK, matplats: MATPLATS, badrum: BADRUM,
  mat: MAT, sasong: SASONG, mystery: MYSTERY, pokaler: POKALER, agg: AGG, rummet: RUMMET,
};

/** En sak som koden inte känner till: en liten bild på golvet. */
const OKAND = { yta: [0.5, 0.5], hojd: 0.8, sort: "golv" };

const ALLA = new Map(Object.values(GRUPPER).flatMap((g) => Object.entries(g)).map(([id, r]) => [id, { sort: "golv", ...r }]));

/** Djuren står stilla som platta bilder (#1011). Nyckeln i scenen är `djur:<id>`. */
const DJUR = { yta: [1, 1], hojd: 0.75, sort: "golv" };

const uppslag = (id) => (!arPokalNyckel(id) ? id : id.startsWith("hrpokal-schack-") ? "hrpokal-schack" : "hrpokal");

/** Har saken mått i någon gruppfil? */
export const arKand = (id) => ALLA.has(uppslag(id));
/** En pokal ser ut efter sin karta, och kan få ett nytt recept när listan över pokalerna har laddats. */
export const receptFor = (id) => id.startsWith("djur:") ? DJUR : arPokalNyckel(id) ? pokalRecept(id) : ALLA.get(id) ?? OKAND;
export const harRecept = (id) => !!receptFor(id).delar;
