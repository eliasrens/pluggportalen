// ============================================================================
// Pluggporten – lärarsidans vänstermeny: vad ett klassbyte gör med adressen (#994)
// ----------------------------------------------------------------------------
// Man byter klass utan att lämna sidan. Sidorna under Klassen, Live och Fråga
// klassen lyssnar på valet (onKlass i teacher-classes-store.js) och byter på
// plats. Läxor har klassen i adressen, och en ny läxa kan ha osparade ändringar:
// då byts adressen, så att sidans vanliga varning frågar först.
// ============================================================================

const dela = (adress) => {
  const [path, query] = String(adress).replace(/^#/, "").split("?");
  return [path, new URLSearchParams(query || "")];
};

/** Adressen (med #) att gå till när klassen byts, eller null när sidan byter på plats. */
export function adressForKlass(adress, id) {
  const [path, q] = dela(adress);
  if (path !== "/larare/laxor") return null;
  if (q.get("id") || q.get("kopia")) return null; // en sparad läxa hör till sin klass, och en kopia väljer sin i formuläret
  q.set("klass", id);
  return `#${path}?${q}`;
}

/**
 * Samma adress med den nya klassen, för en sida under Klassen som redan har en ?klass= (annars null).
 * Skrivs utan att sidan ritas om. Andra sidors adress rörs inte: de jämför den med adressen de
 * öppnades med för att veta om man är kvar.
 */
export function adressPaPlats(adress, id) {
  const [path, q] = dela(adress);
  if (!path.startsWith("/larare/klassen/") || !q.has("klass") || q.get("klass") === id) return null;
  q.set("klass", id);
  for (const n of ["elev", "oppen"]) q.delete(n); // en öppen detalj hör till klassen man lämnar
  return `#${path}?${q}`;
}
