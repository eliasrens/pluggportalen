// Rummen som mäts (#1013): 40 eller 60 saker, minst tio av dem platta bilder, och fem djur. Möbleras som eleven gör när
// hen klickar i lådan: varje sak hamnar på en ledig plats, och vägen från dörren hålls fri så länge det går.
// Samma rum används av mätningen (admin/qa-rum3d-matning.mjs) och av testet som bevakar ritanropen.
//
// Rummet beror inte på vilka riktiga saker som saknar recept. Får en sak i PLATTA ett recept står den kvar, och en
// påhittad sak tar en annan möbels plats. Appen känner inte till den, och visar den som ett paket: en platt bild.
//
//   matRum({ antal, litet, djur, paket })   ett rum ur lasRum3d, för tester. paket: false = bara riktiga saker
//   paketId(i)                       id på en påhittad sak
//   husetsRum({ antal, litet, rum, rad })   alla rum i huset. rad: möblerna i RADEN står längs väggen, med en fri gång framför (#1045)
//   lager({ antal, litet, rum, rad, besok })   databasen i webbläsarens minne: en elev som har `rum` stycken sådana rum. Figuren har
//                                    KLADER på sig. besok: det är kamraten Dana (elev4) som har rummen, och Alva hälsar på
import { SEED } from "../../preview/rum-3d-app/seed.js";
import { loadCollectionArt } from "../../src/art-items.js";
import { itemIdFromKey } from "../../src/shop-items.js";
import { skapaGolv } from "../../src/rum3d/rum-golv.js";
import { ledigPlats } from "../../src/rum3d/rum-ledigt.js";
import { harRecept } from "../../src/rum3d/recept.js";
import { RUM_MATT } from "../../src/rum3d/rum-tal.js";

await loadCollectionArt(); // köks-, mat- och säsongssakerna läggs i katalogen här

const MOBLER = [
  "sang", "soffa", "matbord", "skrivbord", "bokhylla", "tv", "fatolj", "byra", "kylskap", "matta", "lampa", "nattduksbord", "stol", "stol",
  "sittpuff", "krukvaxt", "lampa", "nattduksbord", "krukvaxt", "stol", "lampa", "dator", "akvarium", "lavalampa", "nallebjorn", "tavla", "poster-varld", "vaggklocka",
];
const PLATTA = ["garderob", "cafebord", "teleskop", "spegel", "barstol", "ballonger", "tvattkorg", "kaktus", "mat-tarta", "girlang", "regnbage", "discokula"];
/** Den här möbeln får ge plats åt ett paket, i samma ordning som PLATTA. Alla finns i MOBLER och står på golvet, så golvet blir
 *  aldrig fullare. Tre som lyser blir kvar till kvällen, lika många som scenen tänder. */
const GER_PLATS = ["stol", "lampa", "nattduksbord", "krukvaxt", "stol", "kylskap", "sittpuff", "krukvaxt", "nattduksbord", "stol", "fatolj", "byra"];
const TILL_60 = [
  "bokhylla", "krukvaxt", "stol", "tavla", "vaggklocka", "nallebjorn", "lavalampa", "nattduksbord", "krukvaxt", "tavla",
  "mat-pizza", "mat-kakor", "barstol", "kaktus", "pokal", "stjarnor", "jul-ljusslinga", "myst-svamplykta", "koksstol", "hw-ljusstake",
];
// Ett litet rum rymmer inte de stora möblerna: då fylls det på med fler små, tills det är lika många saker.
const SMA = ["nattduksbord", "lavalampa", "stol", "nallebjorn", "krukvaxt", "tavla", "barstol", "vaggklocka", "kaktus", "lampa", "discokula"];
const DJUR = [["hund#1", "katt#1", "katt#2", "kanin#1", "brakdraken"], ["p1", "p2"]];

/** Ett plagg på var och en av figurens fem platser: hatt, ansikte, hals, hand och rygg. */
export const KLADER = ["jul-luciakrona", "myst-stjarnglas", "medalj", "ballong", "jul-tomtesack"];
// Möblerna längs väggen, och gången framför dem. Där drar figuren in armen med ballongen (src/rum3d/rum-intill.js).
const RADEN = [["bokhylla", -2.75], ["byra", -0.75], ["tv", 0.75], ["garderob", 2.75]]; // två luckor på 0,75 m: där svänger armen ut och in
export const GANGEN = [{ x: 3, z: -2 }, { x: -3, z: -2 }];

export const paketId = (i) => `pahittad-sak-${i + 1}`;

/** De första 40 sakerna i den ordning de ställs in. */
function grunden(paket) {
  const lista = [...PLATTA.slice(0, 3), ...MOBLER, ...PLATTA.slice(3)];
  PLATTA.forEach((id, i) => {
    if (paket && harRecept(id)) lista[lista.lastIndexOf(GER_PLATS[i])] = paketId(i);
  });
  return lista;
}

/** Ställer in sakerna. `raknare` ger varje exemplar en egen nyckel i hela huset. */
function moblera(rum, antal, raknare, paket = true, rad = false) {
  const nyckelFor = (id) => {
    raknare[id] = (raknare[id] ?? 0) + 1;
    return raknare[id] > 1 ? `${id}#${raknare[id]}` : id;
  };
  if (rad) for (const [id, x] of RADEN) rum.saker[nyckelFor(id)] = { x, z: -2.5, r: 0 };
  const gangenFri = () => {
    const golv = skapaGolv(rum);
    for (let x = GANGEN[1].x; x <= GANGEN[0].x; x += 0.25) if (!golv.fri(x, GANGEN[0].z)) return false;
    return true;
  };
  const lista = [...grunden(paket), ...(antal > 40 ? TILL_60 : [])];
  for (let i = 0; i < 200; i++) lista.push(SMA[i % SMA.length]);
  for (const id of lista) {
    if (Object.keys(rum.saker).length >= antal) break;
    const plats = ledigPlats(rum, id);
    if (!plats) continue;
    const nyckel = nyckelFor(id);
    rum.saker[nyckel] = plats;
    if (rad && !gangenFri()) {
      delete rum.saker[nyckel];
      if (!--raknare[id]) delete raknare[id];
    }
  }
  if (Object.keys(rum.saker).length !== antal) throw new Error(`bara ${Object.keys(rum.saker).length} av ${antal} saker fick plats`);
}

function stallDjur(rum, ids) {
  ids.forEach((id, i) => { // är golvet fullt står de på rad i gången
    const plats = ledigPlats(rum, `djur:${id.replaceAll("#", "~")}`) ?? { x: i * 0.75 - 1.5, z: 1 };
    rum.djur[id] = { x: plats.x, z: plats.z };
  });
}

const tomt = (litet, index, antalRum) => ({ index, antalRum, storlek: litet ? "litet" : "normal", matt: RUM_MATT[litet ? "litet" : "normal"], paletteId: "persika", golv: "tragolv", fonster: null, fonster2d: null, saker: {}, djur: {} });

export function matRum({ antal = 40, litet = false, djur = 5, paket = true } = {}) {
  const rum = tomt(litet, 0, 1);
  moblera(rum, antal, {}, paket);
  stallDjur(rum, DJUR[0].slice(0, djur));
  return rum;
}

export const utanRecept = (rum) => Object.keys(rum.saker).filter((n) => !harRecept(itemIdFromKey(n))).length;

/** Alla rum i elevens hus. Ett litet rum är alltid rum 2 eller senare, så då finns ett tomt rum 1 före. */
export function husetsRum({ antal = 40, litet = false, rum: antalRum = 1, rad = false } = {}) {
  const raknare = {}, totalt = litet ? 2 : antalRum;
  const rummen = Array.from({ length: totalt }, (_, i) => tomt(litet && i > 0, i, totalt));
  rummen.forEach((rum, i) => {
    if (litet && i === 0) return;
    moblera(rum, antal, raknare, true, rad);
    stallDjur(rum, DJUR[litet ? 0 : i] ?? []);
  });
  return { rummen, raknare };
}

export function lager(o = {}) {
  const ut = structuredClone(SEED), jag = ut["studentData/elev1"], elev = o.besok ? ut["studentData/elev4"] : jag, { rummen, raknare } = husetsRum(o);
  const kop = o.litet ? ["rum-litet-1"] : ["rum-2", "rum-3"].slice(0, rummen.length - 1);
  jag.avatarItems = [...KLADER];
  const tre = ({ saker, djur, golv }) => ({ v: 1, saker, djur, golv });
  Object.assign(elev, {
    ownedItems: [...kop, ...Object.keys(raknare), ...(o.besok ? [] : KLADER)], ownedCounts: raknare,
    room: { paletteId: "persika", placements: {}, tre: tre(rummen[0]) },
    pets: SEED["studentData/elev1"].pets.filter((p) => DJUR.flat().includes(p.id)), // inget ägg som kläcks mitt i mätningen
    ...(o.besok ? { roomAnimals: SEED["studentData/elev1"].roomAnimals, brakdrake: SEED["studentData/elev1"].brakdrake } : {}), // kamraten har samma djur
    extraRooms: Object.fromEntries(rummen.slice(1).map((r, i) => [i, { paletteId: "mint", placements: {}, tre: tre(r) }])),
  });
  return ut;
}
