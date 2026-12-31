// ============================================================================
// Bondgårdsdjurens platser, för laggårdens Verktyg (varld-lada-verktyg.js, #359/#1011).
//
//   const ctl = mountDjurplats({ sd });
//     ctl.listFarmDjur()                    [{ id, name, location, room, artHtml }]
//     ctl.placeraFarmDjur(id, location)     false = inget ändrat, annars löftet om sparningen
//     ctl.farmBarnCap()                     platser i ladan
//
// Fanns förut i 2D-rummets kontroller (varld-rum.js). Ett djur som flyttas in i huset ligger
// i 3D-rummets låda tills eleven ställer fram det (rum3d/rum-agda.js läser platsen).
// Laddas med gården, aldrig i bootgrafen.
// ============================================================================

import { getRoomCount } from "./data-room.js";
import { isRoomLocation } from "./farm-core.js";
import { getItem } from "./shop-items.js";
import { itemSvg } from "./art-items.js";
import { flash } from "./ui.js";
import { mountRumDjur } from "./varld-rum-djur.js";

export function mountDjurplats({ sd }) {
  const djur = mountRumDjur({ sd, roomCount: getRoomCount(sd) });
  return {
    listFarmDjur: () => djur.farmList().map((a) => ({
      id: a.id, name: djur.displayName(a), location: a.location, room: djur.roomOf(a),
      artHtml: itemSvg(a.art) || (getItem(a.art)?.emoji ?? "🐾"),
    })),
    placeraFarmDjur(id, location) {
      const sparat = djur.setLocation(id, location);
      if (!sparat) {
        // Ladan har ett tak per nivå (#333): eleven pekas mot uppgraderingen i shoppen.
        if (location === "barn") flash("Ladan är full! Uppgradera laggården i shoppen så får fler djur plats. 🏠", true);
        return false;
      }
      flash(isRoomLocation(location) ? "Djuret väntar nu i lådan i ditt rum! 🛏️"
        : location === "paddock" ? "Djuret går nu ute i hagen! 🌾"
        : "Djuret bor nu i ladan! 🏠");
      return sparat;
    },
    farmBarnCap: () => djur.barnCap(),
  };
}
