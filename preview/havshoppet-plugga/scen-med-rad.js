// Havshoppets 3D-scen i preview-havshoppet-plugga.html (#980): samma scen, men den går att nå utifrån, så att
// raden längst ner kan visa faktorn. Sidans importmap byter hit. "?" gör att originalet inte byts en gång till.
import { skapaTreScen as skapa } from "../../src/hopp/hopp-scen-tre.js?original";

export const skapaTreScen = (o) => (window.havshoppet3d = skapa(o));
