# Mitt rum i 3D: filerna, och hur man lägger till något

Hur rummet fungerar och hur man går tillbaka till 2D: [RUM-3D.md](../RUM-3D.md).

Allt ligger i `src/rum3d/` och laddas med `import()` från `pages-varld.js`, aldrig i bootgrafen.

| Fil | Gör |
| --- | --- |
| `rum-sida.js` | Öppnar och stänger rummet, kopplar ihop resten |
| `rum-mobler.js` | Möbleringen: vad som är valt, vad eleven håller i, ångra (40 steg). Ingen DOM |
| `rum-ledigt.js` | Får saken plats, var finns en ledig plats, går det att gå från dörren |
| `rum-styr.js` | Mus, finger och tangenter |
| `rum-lada-vy.js`, `rum-hud.js`, `rum-markor.js` | Lådan, knapparna och raderna, den gröna och röda plattan, konturen runt den valda saken |
| `rum-djurbild.js` | Bilder och namn på elevens egna djur |
| `djur-sida.js` | Kopplar ihop djuren med rummet. Den enda djurfilen som `rum-sida.js` anropar |
| `djur-data.js`, `djur-agg.js` | Storlek, skylt och bild för varje djur, och äggens former. Ren logik |
| `djur-gang.js` | Promenaderna: runt möblerna, till maten, vila. Ingen DOM |
| `djur-liv.js`, `djur-skylt.js`, `djur-lek.js`, `djur-matbitar.js` | Det som syns i scenen: djuren, namnen, klappandet och maten på golvet |
| `djur-vard.js`, `djur-kort.js`, `djur-panel.js` | "Sköt om": det eleven gör, det som står i panelen, och panelen |
| `djur-mat.js`, `djur-gard.js`, `djur-klack.js` | Registret över mat, gårdsdjuren, och äggen som kläcks |
| `rum-spara.js`, `rum-ko.js`, `rum-kvar.js` | Sparningen, se [RUM-3D.md](../RUM-3D.md#sparningen) |
| `rum-andra.js`, `rum-data.js`, `rum-lada.js`, `rum-agda.js` | Reglerna för datan (#1009) |
| `rum-ga.js` | Går in i rummet och ut igen, hämtar elevens figur och byter den när kläderna byts |
| `rum-inne.js` | Figuren, kameran, dörrarna och tipset "Tryck E" medan eleven går |
| `rum-figur.js` | Väljer om figuren visas i 3D eller platt, och laddar den. `rum-figur-3d.js` och `rum-figur-platt.js` är de två sorterna (#1029) |
| `rum-vila.js`, `rum-tacke.js` | Var figuren hamnar när den sitter och sover, och täcket och z:na (#1029) |
| `rum-nara.js` | Allt i rummet som eleven kan stå vid |
| `rum-ga-styr.js`, `rum-ga-hud.js` | Tangenter och finger, och knapparna på skärmen |
| `rum-golv.js`, `rum-dorrar.js`, `rum-skymt.js` | Var man får gå, var dörrarna sitter, vad som är i vägen för kameran. Ingen DOM |
| `rum-anvand.js` | Registret över vad som händer med E, se [nedan](#lägg-till-något-som-går-att-använda) |
| `rum-mat.js` | Äta maten med E, "Nom!" och ljudet (#1019) |
| `rum-pokaler.js` | Hämtar elevens pokaler, och beskedet om en ny (#1019) |
| `rum-fonster.js`, `rum-moln.js` | Utsikten i fönstret, julens lampor (#1016) och molnen som driver (#1019) |
| `rum-tips.js` | Raderna när rummet eller lådan är tom (#1019) |
| `rum-sparlage.js` | Raderna om att något inte är sparat |
| `rumstid-lage.js` | Rumstid (#1022): gäller läget? Går klockan eller står den still? Den enda Rumstid-filen som `rum-sida.js` anropar |
| `rumstid.js`, `rumstid-ruta.js`, `rumstid-djur.js` | Klockan, rutan med räkningen, och djuren när tiden är slut. Laddas bara när läget är på |
| `rumstid-rakna.js`, `rumstid-spara.js` | Vad som ger tid och hur mycket. Kvittot och sparningen |
| `rum-ljusval.js` | Dag eller kväll och släckta lampor, i den här fliken |
| `besok-sida.js`, `besok-djur.js` | Besöket hos en klasskamrat (#1020), se [RUM-3D.md](../RUM-3D.md#besöket-hos-en-klasskamrat) |
| `rum-scen.js` med `rum-kamera.js`, `rum-saker.js`, `recept/` med flera | Scenen (#1010) |

**Maten:** tuggsteget (0 till 3) kommer från `matSteg(sd, id)`. Scenen frågar `stegFor(id)` varje gång sakerna ritas och byter form
när steget är ett annat. En form hör till id och steg (`formNyckel` i `rum-bygg.js`), och den gamla släpps direkt.

Rutnätet är 0,5 meter. Saker utan recept visas som platta bilder.

## Lägg till något som går att använda

Djur, mat och nya saker lägger till en rad i registret. Inget annat behöver ändras:

```js
import { registrera } from "./rum-anvand.js";

registrera({
  id: "klappa",
  passar: (sak) => sak.nyckel.startsWith("djur:"),
  text: () => "klappa",                       // visas som "Tryck E: klappa". null = går inte just nu
  gor: (sak, v) => { v.sag("Mjau!"); },
});
```

Den som registreras sist frågas först, och samma `id` ersätter. Vad `sak` och `v` innehåller står överst i `rum-anvand.js`.
Ska något sparas går det genom `v.spar` (`rum-spara.js`), och sedan `v.visa()`. En möbel man kan sitta på, sova i eller tända behöver
bara `sitt`, `sov` eller `lyser` i sitt recept (`recept/delar.js`).

## Elevens figur

Figuren är den i 3D ([FIGURER-3D.md](../FIGURER-3D.md)). Saknas figuren eller ett enda plagg i `src/figur3d/register.js`, eller går
laddningen fel, visas hela figuren som platt bild. En ny figur eller ett nytt plagg i registret syns i rummet utan ändringar här.
Valen: [rum-3d/val/figur.md](val/figur.md). Titta på en figur i en möbel: `preview/rum-3d-figur.html?figur=fox&mobel=sang&lage=sova`.

## Lägg till en mat till djuren

All mat som går att ge ett djur står i ett register. En ny mat är en rad, och blir en knapp i djurets panel:

```js
import { registreraMat } from "./djur-mat.js";

registreraMat({
  id: "ho",
  passar: (djur) => djur.sort === "gard",
  mat: (sd) => [{ id: "ho", namn: "Hö", bild: "🌾", antal: 3 }],   // det eleven har. [] = ingen knapp
  tom: () => "Höet är slut.",                                       // raden som visas då
  ge: async ({ djur, mat, namn, meId }) => ({ ok: true, hjarta: true, text: `${namn} mumsar!` }),
});
```

`ge` anropar appens egen datafunktion. Raderna och valen: [rum-3d/val/djur.md](val/djur.md).

Gården är gömd med `GARDEN_SYNS` i `src/gard-syns.js` (#1027). Då äter hästen, kon och grisen hö: [rum-3d/val/garden.md](val/garden.md).
