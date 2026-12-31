// Provappens tal (#1022): samma som i appen, men adressen kan korta rumstiden. Importmappen i preview-rum-3d-app.html
// byter bara filen här, så i den riktiga appen går det inte. ?org gör att originalet inte byts mot den här filen.
//   ?tid=45      börja med 45 sekunder i stället för 5 minuter
//   ?snabb=30    högst 30 sekunder genom att räkna, i stället för 5 minuter
//   ?tak=60      högst 60 sekunder per dag, i stället för 20 minuter
import { RUMSTID as APPENS } from "../../src/rum3d/rum-tal.js?org";

export * from "../../src/rum3d/rum-tal.js?org";

const fraga = new URLSearchParams(location.search);
const min = (namn, annars) => (Number(fraga.get(namn)) > 0 ? Number(fraga.get(namn)) / 60 : annars);
export const RUMSTID = { ...APPENS, startMin: min("tid", APPENS.startMin), snabbMaxMin: min("snabb", APPENS.snabbMaxMin), maxMin: min("tak", APPENS.maxMin) };
