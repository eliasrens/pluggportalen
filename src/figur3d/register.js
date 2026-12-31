// ============================================================================
// Figurerna i 3D (#1032): registret. Vad som finns, och var receptet ligger. Laddar varken three eller något recept.
//
//   saknasI3d(avatarId, avatarItems) → [id, …]   det som inte finns i 3D. Tom lista = allt finns.
//
// Saknas något visar anroparen HELA figuren som platt bild (avatarMarkup). Ett plagg får aldrig tyst försvinna.
//
// En ny figur eller ett nytt plagg: en egen fil i figurer/ eller plagg/ och en rad här. Id:t är samma som i avatars.js
// och shop-items.js. Raden är ett import(), så att en figur inte drar in de andra. Se docs/FIGURER-3D.md.
// ============================================================================

export const REGISTER = {
  figurer: {
    fox: () => import("./figurer/fox.js"),
    cat: () => import("./figurer/cat.js"),
    penguin: () => import("./figurer/penguin.js"),
    dog: () => import("./figurer/dog.js"),
    panda: () => import("./figurer/panda.js"),
    frog: () => import("./figurer/frog.js"),
    unicorn: () => import("./figurer/unicorn.js"),
    dragon: () => import("./figurer/dragon.js"),
    lion: () => import("./figurer/lion.js"),
    koala: () => import("./figurer/koala.js"),
    bjorn: () => import("./figurer/bjorn.js"),
    tiger: () => import("./figurer/tiger.js"),
    rabbit: () => import("./figurer/rabbit.js"),
    pig: () => import("./figurer/pig.js"),
    cow: () => import("./figurer/cow.js"),
    monkey: () => import("./figurer/monkey.js"),
    hamster: () => import("./figurer/hamster.js"),
    mouse: () => import("./figurer/mouse.js"),
    chick: () => import("./figurer/chick.js"),
    wolf: () => import("./figurer/wolf.js"),
    deer: () => import("./figurer/deer.js"),
    raccoon: () => import("./figurer/raccoon.js"),
    elephant: () => import("./figurer/elephant.js"),
    goat: () => import("./figurer/goat.js"),
  },
  plagg: {
    // Hatt
    keps: () => import("./plagg/keps.js"),
    // Ansikte
    // Hals
    parlhalsband: () => import("./plagg/parlhalsband.js"),
    // Hand
    // Rygg
  },
};

/** Figuren när eleven inte har valt någon. Samma som DEFAULT_AVATAR i avatars.js. */
export const STANDARD = "fox";

/** Allt som saknas, också ett id som ingen katalog känner till: då avgör den platta bilden vad som visas. */
export function saknasI3d(avatarId, avatarItems = [], register = REGISTER) {
  const id = avatarId || STANDARD;
  return [
    ...(Object.hasOwn(register.figurer, id) ? [] : [id]),
    ...new Set((avatarItems ?? []).filter((plagg) => !Object.hasOwn(register.plagg, plagg))),
  ];
}
