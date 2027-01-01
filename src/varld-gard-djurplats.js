// ============================================================================
// Bondgårdsdjurens platser, för laggårdens Verktyg (varld-lada-verktyg.js, #359/#1011).
//
//   const ctl = mountDjurplats({ sd });
//     ctl.listFarmDjur()                    [{ id, name, location, room, artHtml }]
//     ctl.placeraFarmDjur(id, location)     false = inget ändrat, annars löftet om sparningen
//     ctl.farmBarnCap()                     platser i ladan
//
// Ett djur som flyttas in i huset ligger i 3D-rummets låda tills eleven ställer fram det (rum3d/rum-agda.js läser platsen).
// Laddas med gården, aldrig i bootgrafen.
// ============================================================================

import { setAnimalPlacement } from "./data-farm.js";
import { getRoomCount } from "./data-room.js";
import { farmFromData, placementFor, roomIndexOf, isRoomLocation, barnPlaceCountForLevel } from "./farm-core.js";
import { getItem } from "./shop-items.js";
import { itemSvg } from "./art-items.js";
import { flash } from "./ui.js";

export function mountDjurplats({ sd }) {
  const farm = farmFromData(sd), roomCount = getRoomCount(sd);
  const djur = farm.animals.map((a) => ({ id: a.uid, art: a.id, name: a.name, location: placementFor(farm, a.uid) }));
  const barnCap = () => barnPlaceCountForLevel(farm.barnLevel);

  /** Rummet djuret bor i (index), eller null om det är ute på gården. Ett rum som huset inte (längre) har → rum 1. */
  function roomOf(a) {
    const i = roomIndexOf(a.location);
    return i === null || i < roomCount ? i : 0;
  }

  /**
   * Flytta ett djur: "room" | "room:N" | "paddock" | "barn". Listan i minnet ändras direkt och
   * farm.placedAnimals sparas i bakgrunden. Gården läser platsen på nytt vid varje besök.
   * Är ladan full (#333, samma spärr finns i kärnans setPlacementIn) blir det false och inget ändras.
   * @returns {false|Promise} löftet kan awaitas av den som vill rita först när skrivningen landat (#359)
   */
  function setLocation(id, location) {
    const a = djur.find((x) => x.id === id);
    if (!a) return false;
    if (location === "barn" && a.location !== "barn" && djur.filter((x) => x.location === "barn").length >= barnCap()) return false;
    a.location = location;
    return setAnimalPlacement(id, location).catch(() => {});
  }

  return {
    listFarmDjur: () => djur.map((a) => ({
      id: a.id, name: a.name || (getItem(a.art)?.name ?? "Djuret"), location: a.location, room: roomOf(a),
      artHtml: itemSvg(a.art) || (getItem(a.art)?.emoji ?? "🐾"),
    })),
    placeraFarmDjur(id, location) {
      const sparat = setLocation(id, location);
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
    farmBarnCap: barnCap,
  };
}
