// ============================================================================
// Figurerna i 3D (#1032): registret. Vad som finns, och var receptet ligger. Laddar varken three eller något recept.
//
//   saknasI3d(avatarId, avatarItems) → [id, …]   det som inte finns i 3D. Tom lista = allt finns.
//   figurLaddare(avatarId, evo)      → () => löfte { recept }   utseendet för evo = { stage, branch }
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
    owl: () => import("./figurer/owl.js"),
    sheep: () => import("./figurer/sheep.js"),
    hedgehog: () => import("./figurer/hedgehog.js"),
    turtle: () => import("./figurer/turtle.js"),
    bee: () => import("./figurer/bee.js"),
    robot: () => import("./figurer/robot.js"),
    // Säsongens köpbara figurer
    "hw-av-spoke": () => import("./figurer/hw-av-spoke.js"),
    "hw-av-fladdermus": () => import("./figurer/hw-av-fladdermus.js"),
    "hw-av-pumpgubbe": () => import("./figurer/hw-av-pumpgubbe.js"),
    "hw-av-mumie": () => import("./figurer/hw-av-mumie.js"),
    "hw-av-haxkatt": () => import("./figurer/hw-av-haxkatt.js"),
    "hw-av-vampyr": () => import("./figurer/hw-av-vampyr.js"),
    "jul-av-pepparkaksgubbe": () => import("./figurer/jul-av-pepparkaksgubbe.js"),
    "jul-av-snogubbe": () => import("./figurer/jul-av-snogubbe.js"),
    "jul-av-ren": () => import("./figurer/jul-av-ren.js"),
    "jul-av-pingvin": () => import("./figurer/jul-av-pingvin.js"),
    "jul-av-isbjorn": () => import("./figurer/jul-av-isbjorn.js"),
    "jul-av-tomtenisse": () => import("./figurer/jul-av-tomtenisse.js"),
  },
  // Senare utseenden: steg 2, och grenarna i steg 3. Samma nycklar som i ROBOT_EVOLUTION (art-characters-robot.js).
  utveckling: {
    robot: {
      2: () => import("./figurer/robot.js").then((m) => ({ recept: m.steg[2] })),
      kraft: () => import("./figurer/robot.js").then((m) => ({ recept: m.steg.kraft })),
      vass: () => import("./figurer/robot.js").then((m) => ({ recept: m.steg.vass })),
      blixt: () => import("./figurer/robot.js").then((m) => ({ recept: m.steg.blixt })),
    },
  },
  plagg: {
    // Hatt
    keps: () => import("./plagg/keps.js"),
    partyhatt: () => import("./plagg/partyhatt.js"),
    krona: () => import("./plagg/krona.js"),
    tomtemossa: () => import("./plagg/tomtemossa.js"),
    trollkarlshatt: () => import("./plagg/trollkarlshatt.js"),
    vintermossa: () => import("./plagg/vintermossa.js"),
    strahatt: () => import("./plagg/strahatt.js"),
    cowboyhatt: () => import("./plagg/cowboyhatt.js"),
    kockmossa: () => import("./plagg/kockmossa.js"),
    vikinghjalm: () => import("./plagg/vikinghjalm.js"),
    riddarhjalm: () => import("./plagg/riddarhjalm.js"),
    djuroron: () => import("./plagg/djuroron.js"),
    "myst-blomkrans": () => import("./plagg/myst-blomkrans.js"),
    "myst-manhatt": () => import("./plagg/myst-manhatt.js"),
    "myst-stjarnkrona": () => import("./plagg/myst-stjarnkrona.js"),
    "hw-kattoron": () => import("./plagg/hw-kattoron.js"),
    "hw-monsterhorn": () => import("./plagg/hw-monsterhorn.js"),
    "hw-haxhatt": () => import("./plagg/hw-haxhatt.js"),
    "hw-pumpahuvud": () => import("./plagg/hw-pumpahuvud.js"),
    "jul-tomteluva": () => import("./plagg/jul-tomteluva.js"),
    "jul-renhorn": () => import("./plagg/jul-renhorn.js"),
    "jul-oronmuffar": () => import("./plagg/jul-oronmuffar.js"),
    "jul-luciakrona": () => import("./plagg/jul-luciakrona.js"),
    // Ansikte
    glasogon: () => import("./plagg/glasogon.js"),
    "glad-mask": () => import("./plagg/glad-mask.js"),
    pilotglasogon: () => import("./plagg/pilotglasogon.js"),
    ogonlapp: () => import("./plagg/ogonlapp.js"),
    mustasch: () => import("./plagg/mustasch.js"),
    monokel: () => import("./plagg/monokel.js"),
    hjartglasogon: () => import("./plagg/hjartglasogon.js"),
    snorkelmask: () => import("./plagg/snorkelmask.js"),
    "myst-stjarnglas": () => import("./plagg/myst-stjarnglas.js"),
    "hw-mumiebandage": () => import("./plagg/hw-mumiebandage.js"),
    "hw-spokmask": () => import("./plagg/hw-spokmask.js"),
    "jul-rosiga-kinder": () => import("./plagg/jul-rosiga-kinder.js"),
    "jul-tomteskagg": () => import("./plagg/jul-tomteskagg.js"),
    // Hals
    parlhalsband: () => import("./plagg/parlhalsband.js"),
    halsduk: () => import("./plagg/halsduk.js"),
    medalj: () => import("./plagg/medalj.js"),
    fluga: () => import("./plagg/fluga.js"),
    slips: () => import("./plagg/slips.js"),
    fjaderboa: () => import("./plagg/fjaderboa.js"),
    amulett: () => import("./plagg/amulett.js"),
    "myst-prickscarf": () => import("./plagg/myst-prickscarf.js"),
    "hw-vampyrkrage": () => import("./plagg/hw-vampyrkrage.js"),
    "jul-stickad-halsduk": () => import("./plagg/jul-stickad-halsduk.js"),
    // Hand
    ballong: () => import("./plagg/ballong.js"),
    trollstav: () => import("./plagg/trollstav.js"),
    svard: () => import("./plagg/svard.js"),
    blomma: () => import("./plagg/blomma.js"),
    glasstrut: () => import("./plagg/glasstrut.js"),
    bok: () => import("./plagg/bok.js"),
    paraply: () => import("./plagg/paraply.js"),
    gitarr: () => import("./plagg/gitarr.js"),
    fiskespo: () => import("./plagg/fiskespo.js"),
    godisklubba: () => import("./plagg/godisklubba.js"),
    "myst-trollspo": () => import("./plagg/myst-trollspo.js"),
    "hw-godispase": () => import("./plagg/hw-godispase.js"),
    "hw-haxstav": () => import("./plagg/hw-haxstav.js"),
    "jul-paket": () => import("./plagg/jul-paket.js"),
    "jul-polkagrisstav": () => import("./plagg/jul-polkagrisstav.js"),
    // Rygg
    cape: () => import("./plagg/cape.js"),
    "myst-fevingar": () => import("./plagg/myst-fevingar.js"),
    "myst-fjarilsvingar": () => import("./plagg/myst-fjarilsvingar.js"),
    "myst-drakvingar": () => import("./plagg/myst-drakvingar.js"),
    "myst-anglavingar": () => import("./plagg/myst-anglavingar.js"),
    "hw-fladdervingar": () => import("./plagg/hw-fladdervingar.js"),
    "hw-vampyrmantel": () => import("./plagg/hw-vampyrmantel.js"),
    "jul-tomtesack": () => import("./plagg/jul-tomtesack.js"),
    "jul-snoangelvingar": () => import("./plagg/jul-snoangelvingar.js"),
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

/**
 * Receptets laddare i det steg som gäller. Samma val som characterSvg(id, evo) i art-characters.js: utan evo är det
 * steg 1, och steg 3 utan vald gren ser ut som steg 2.
 */
export function figurLaddare(id, evo, register = REGISTER) {
  const senare = register.utveckling?.[id], steg = Math.round(Number(evo?.stage) || 1);
  if (!senare || steg < 2) return register.figurer[id];
  return senare[steg > 2 && Object.hasOwn(senare, evo.branch ?? "") ? evo.branch : 2];
}
