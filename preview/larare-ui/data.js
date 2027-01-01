// Påhittade spel, områden och elever till preview/larare-ui.html (#993).
export const SPEL = [["📚", "Plugga"], ["📖", "Läsresan"], ["🛒", "Shoppen"], ["🗺️", "Hitta rätt!"], ["⚖️", "Ekvationsresan"], ["🐉", "Bråkresan"], ["♟️", "Schack"], ["⚽", "Matchdagen"]];
export const OVNINGAR = [["📖", "Läsförståelse"], ["🧩", "Para ihop"], ["❓", "Quiz"], ["⏳", "Tidsjakten"], ["⚡", "Kunskapsjakt"], ["🃏", "Memory"], ["🌊", "Havshoppet"]];
export const OMRADEN = ["Vikingatiden", "Bråk", "Skiljetecken", "Sveriges landskap"];
const NAMN = ["Alva Berg", "Omar Aziz", "Ines Lund", "Leo Ek", "Clara Holm", "Sam Nyström", "Ella Sand", "Noah Vik", "Maja Dahl", "Wilma Öberg", "Adam Ström", "Saga Åkesson", "Hugo Lind", "Freja Alm", "Liam Falk", "Signe Moberg"];
export const ELEVER = NAMN.map((namn, i) => ({ id: `e${i}`, namn, anv: `${namn.split(" ")[0].toLowerCase()}${10 + i}`, mynt: (i * 137) % 1200, stjarnor: (i * 23) % 90 }));
