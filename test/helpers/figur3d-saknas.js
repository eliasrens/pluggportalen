// Figurerna och plaggen som ännu saknar 3D (#1032). figur3d-register.test.js kräver att listan stämmer exakt: ta bort
// id:t när receptet finns i src/figur3d/register.js, och lägg till ett nytt id när en katalog får en ny figur eller ett
// nytt plagg utan 3D. Ett id per rad, så att två ärenden kan ändra samtidigt.

export const SAKNAS = {
  figurer: [],
  hatt: [
  ],
  ansikte: [
  ],
  hals: [
  ],
  hand: [
  ],
  rygg: [
    "cape",
    "myst-fevingar",
    "myst-fjarilsvingar",
    "myst-drakvingar",
    "myst-anglavingar",
    "hw-fladdervingar",
    "hw-vampyrmantel",
    "jul-tomtesack",
    "jul-snoangelvingar",
  ],
};
