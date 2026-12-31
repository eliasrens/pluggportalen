// Klassens sparningar i tur och ordning (#995). Listorna på klassdokumentet skrivs hela, så två
// snabba klick får inte skriva över varandra.

const senaste = new Map(); // klassens id → den sparning som ligger sist i kön

/** Kör spara när klassens tidigare sparningar är klara, också om någon av dem gick fel. */
export function iTur(cls, spara) {
  const nasta = (senaste.get(cls.id) || Promise.resolve()).then(spara, spara);
  senaste.set(cls.id, nasta);
  return nasta;
}
