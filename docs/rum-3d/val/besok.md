# Besöket hos en klasskamrat i 3D (#1020): valen

Eleven klickar på en kamrats hus i sin egen klassby och går in med sin egen figur och sina egna kläder. Hen kan titta, gå, sätta sig
och tända lampor. Inget sparas.

## Så är det byggt

| Val | Varför |
| --- | --- |
| Egna filer: `src/rum3d/besok-sida.js` och `besok-djur.js`. `rum-sida.js` är orörd | Ett besök ska inte vara en variant av det egna rummet med saker avstängda. Det som inte laddas kan inte spara |
| `spar` svarar nej på varje ändring | Ett skydd till, om en ny funktion i rummet skulle försöka spara |
| Ingen regel ändrades | Reglerna släpper in en klasskamrat till ett olåst hus, och nekar all skrivning. Provat i emulatorn |
| Adressen med `&klass=` (en grannby) räknas bara när grannbyarna visas (`MELLAN_KLASSER`), och öppnar då samma 3D-rum (#1021). Knappen leder tillbaka till grannbyn | 2D-rummet finns inte längre |
| En elev i en annan klass går inte att besöka: adressen leder till den egna byn. Nekas läsningen visas rutan om att huset är låst | Reglerna släpper bara in klasskamrater (en gemensam klass i `classIds`) |
| Vyn får allt om rummet i ett objekt, `hem`, och läser inget själv. Läsningarna görs i `src/pages-klasskamrat.js` | Samma vy går att använda för andra rum |

## Vad besökaren ser

| Sak | I 3D | Varför |
| --- | --- | --- |
| Besökarens figur | I 3D, eller platt när något inte finns i 3D eller inte går att ladda. Hen kan sitta och sova | Samma kod som i det egna rummet (`rum-figur.js`) |
| Kamratens namn och figur | Ett litet kort över rummet | Som i dag. Figuren går inte omkring: det är besökaren som styr |
| Inte möblerat i 3D | Tomt rum i rätt färg och "Alva har inte möblerat i 3D än. Titta in en annan gång! 🙂" | Vanligt i början. 2D-möblerna visas inte, för de har ingen plats i 3D |
| Tomt rum hos en som har möblerat ett annat | "Rum 2 är fortfarande tomt. 🕸️" | Samma rad som i dag |
| Husdjur | Går omkring med namnet, eller arten om de inte har något namn | Som i dag |
| Vanliga djur och gårdsdjur | Artens namn, aldrig det egna namnet | Dagens sida visar inte det egna namnet |
| Ägg | "ruvar…" | De är framme i 3D. Tiden kvar och arten visas inte |
| Hur djuren mår, gåvor, ✏️ | Visas inte | Det är ägarens |
| Bråkdraken | Med sitt namn | Som i dag |
| Mat | Står i sitt tuggsteg. E gör ingenting | Maten är kamratens |
| Pokaler | Syns när elevens pokaldokument har svarat. Står pokalen inte i dokumentet är den tappad. Saknas dokumentet, eller går det inte att läsa, syns pokalen där den står | Ett läsfel ska inte se ut som en förlorad pokal. Likadant i det egna rummet |
| Lampor och kväll | Går att ändra, bara under besöket | Varken kamratens rum eller besökarens eget val ändras |
| Ett rum fullt av möbler | Syns uppifrån, med en rad om varför. "Gå in i rummet" och rumsknapparna finns kvar | Besökaren kan inte flytta undan något |
| Escape | Gör ingenting | Det finns ingen möblering att gå ut till |
| Datorn klarar inte 3D | En vänlig ruta med "Försök igen" | Som i det egna rummet |
| Låst hus, eller nekad läsning | Samma ruta som i dag | |

## Läsningarna

Ett besök läser kamratens `studentData`, `students` och `hittaRattPokaler/{uid}`, och elevens egna klasser (`classes`). Det är samma
läsningar som 2D-sidan gör, genom samma funktioner och cache. Klasserna läses för att bara klasskamrater går att besöka. Kommer eleven
från klassbyn är de redan lästa.

Besökarens egen figur kommer från det som sidan senast läste om eleven själv (`minSenasteData()` i `src/data.js`), som töms vid
utloggning. **Undantag:** laddar eleven om webbläsaren mitt i ett besök har inget lästs, och då läses elevens egen `studentData` en gång.

## Bilder

Från testappen med påhittade elever.

[Besöket på en dator, 1366×768](../besok-dator.webp)
Alva sitter i Danas soffa med sin egen figur. Danas kort står till vänster.

[Besöket på en telefon, 390×844](../besok-telefon.webp)
Alva har precis gått in till Dana. Meddelandet står bredvid kortet, och pilarna och Hoppa är längst ner.
