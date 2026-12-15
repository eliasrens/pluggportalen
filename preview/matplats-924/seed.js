// Startdata för preview-matplats-924-app.html (#924): #908:s by (vinter-908/seed.js,
// hämtad med ?bas så att importmappen inte pekar tillbaka hit) där elev1 har en
// dukad matplats: långbord med löpare, bänk bakom, köksstolar på kortsidorna och
// framför (redan vridna mot bordet, rot 1/3/2), barnstol vid kortänden och ett
// bord för två med två stolar. Runt matbord och barstol ägs inte – köp dem i
// butiken (Möbler & prylar → Matplats) och placera. Ritordning = nyckelordning:
// det som står BAKOM bordet ligger före bordet i placements.
import { SEED as BAS } from "/preview/vinter-908/seed.js?bas";

export const SEED = structuredClone(BAS);
const elev = SEED["studentData/elev1"];
elev.coins = 2000;
elev.ownedItems = ["matbank", "langbord", "bordslopare", "koksstol", "barnstol", "cafebord", "matta", "kylskap"];
elev.ownedCounts = { koksstol: 6 };
elev.room = {
  paletteId: "persika",
  placements: {
    matta: { x: 36, y: 84 },
    kylskap: { x: 96, y: 60 },
    matbank: { x: 36, y: 72 },
    langbord: { x: 36, y: 80 },
    bordslopare: { x: 33, y: 76 },
    koksstol: { x: 25, y: 82, rot: 1 },
    "koksstol#2": { x: 48, y: 82, rot: 3 },
    "koksstol#3": { x: 31, y: 91, rot: 2 },
    "koksstol#4": { x: 41, y: 91, rot: 2 },
    barnstol: { x: 53, y: 76, rot: 3 },
    "koksstol#5": { x: 75, y: 84, rot: 1 },
    "koksstol#6": { x: 89, y: 84, rot: 3 },
    cafebord: { x: 82, y: 84 },
  },
};
