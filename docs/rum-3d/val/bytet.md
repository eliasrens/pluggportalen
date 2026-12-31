# Bytet från 2D till 3D (#1021): val på vägen

Mitt rum är bara 3D-rummet. 2D-rummets kod är borta ur appen och finns i git. Hur man går tillbaka: [RUM-3D.md](../../RUM-3D.md), "Vägen tillbaka".

## Det eleven märker

| Skillnad mot 2D-rummet | Varför |
| --- | --- |
| Saker går inte att spegelvända (F) | En 3D-sak vrids i stället |
| Dörrarna går inte att flytta | De sitter fast i väggen, så att figuren kan gå mellan rummen |
| Ett djur byter rum genom lådan | Dra ner det i lådan, byt rum, dra ut det |
| Mysterymat hamnar vid djuret | Eleven väljer djur först, i "Sköt om" |
| Bråkdraken blinkar och andas inte, och djurens miner efter mat och lek ser annorlunda ut | Rummet ritas inte om när inget händer. Mer: [djur.md](djur.md) |
| Hagen och ladan väljs bara på gården | Gården är gömd (#1027) |
| Hos en klasskamrat syns 3D-rummet, också på besök från en grannby | Eleverna har ett rum. Den som inte möblerat i 3D har ett tomt rum |

## Utan 3D

Saknar datorn WebGL, eller orkar den inte, står en ruta med **Försök igen**, **Till shoppen** och **Till byn** i stället för rummet.
Mer än rutan byggs inte. Det bestämde epic-leaden.

| Går inte utan 3D | Fungerar som vanligt |
| --- | --- |
| Möblera, och titta på rummet | Shoppen, byn, huset, trädgården på framsidan |
| Mata, klappa och döpa djur | Byta kläder och figur |
| Hämta gåvor från hästen, kon och grisen | Måla om huset, låsa huset |
| Äta maten | Ägg som är klara kläcks när eleven öppnar huset |

**Inget djur far illa av att inte få mat.** Mysterydjuren kan inte dö, de slutar bara växa. Hunden, katten och de andra vanliga djuren behöver ingen
mat. Hästen, kon och grisen tappar 10 trivsel om dagen, ner till 0. Under 60 ger de ingen gåva den dagen. Trivseln stiger igen när de får mat.
Bråkdraken matas aldrig, dess nivå följer stjärnorna i Bråkresan.

## Det som ligger kvar i databasen

- Inget raderas och inget flyttas. 2D-rummets fält (`placements`, `window`, `doors`, `pos`, `stowed`) står orörda hos varje elev.
- **Gamla platser för pokaler blir kvar i `placements`**, också för en pokal som eleven har förlorat. 2D-koden städade dem när rummet öppnades.
  Den gör det igen om den kommer tillbaka. 3D-rummet visar aldrig en förlorad pokal.
- Reglerna för 2D-fälten är kvar, så att den gamla koden får skriva om den kommer tillbaka.

## Sådant som rör koden

| Val | Varför |
| --- | --- |
| Vägen tillbaka är `git revert` av mergen, inte att hämta filer från taggen | Main har fått annat sedan dess. Att hämta hela `src` från taggen hade tagit bort det också |
| Rutan ligger i `src/ui-grund.js` | Den behövs också när rummets egen kod inte går att ladda. Ingen ny fil i bootgrafen |
| "Försök igen" laddar om sidan när koden inte gick att ladda | Gick inte ens rummets egen kod att ladda är en ny start säkrast. Gick bara three eller scenen fel provar knappen igen utan omladdning. Båda är provade i Chrome 159, som hämtar filen igen |
| Bootgrafen är 100 filer. Den var 102 före bytet i epicgrenen, och är 109 i main | `pages-rum-pets.js` och `pages-rum-pet-panel.js` är borta. 19 test har fått det nya talet |
| Gårdens djurplatser har en egen fil, `src/varld-gard-djurplats.js` | Gården lånade 2D-rummets funktioner. Den är oförändrad för eleven (`test/gard-djurplats.test.js`) |
| Hjärtat när djuren på gården får mat har en egen animation, `foder-hjarta` | Den lånade en från 2D-rummets stilar |
| `laddaHusPokaler` ger bara tillbaka pokalerna | Städningen (`rensaPokaler`) rörde bara 2D-rummets platser |
| Platta figurer och djurbilder är kvar | De är 3D-rummets reserv och används i byn och shoppen |
| Sökläget i `src/rum-promenad.js` är kvar fast ingen använder det | Filen delas med gården. Att ändra den ger inget |
| Kommentarer i `src/shop-items.js` och `src/mystery-items.js` nämner filer som är borta | Servern har kopior av filerna. De ska inte ändras för en kommentars skull |
| `src/varld-tradgard.js`, `src/varld-rum-wear.js`, `src/rum-inredning.js` och `firestore.rules` har också sådana kommentarer | Filerna ändras inte i övrigt |

## Provat

Samma elever kördes med 3D-koden och sedan med koden som "Vägen tillbaka" ger.

- **En elev som använt 3D:** möblerade, åt upp en pizza, tog en tugga av en tårta, matade ett djur, kläckte ett ägg, bytte rum och köpte saker.
  2D-rummet såg ut som före. Kaktusen och krukväxten låg i lådan, papegojan och ägget stod på golvet. Inget 2D-fält var ändrat av 3D. Djuren står olika i
  bilderna för att de promenerar: före står kaninen framför de två katterna, som har samma sparade plats. Bilder:
  [tillbaka-alva.webp](../tillbaka-alva.webp).
- **En elev som aldrig öppnat 3D:** samma data och samma rum. Bilder: [tillbaka-aldrig-3d.webp](../tillbaka-aldrig-3d.webp).
- **Rutan när WebGL saknas:** [ruta-utan-webgl.webp](../ruta-utan-webgl.webp).
