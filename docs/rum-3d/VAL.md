# Rummet i 3D: val på vägen

Uppdraget: [UTVECKLINGSUPPDRAG_RUM_3D.md](../UTVECKLINGSUPPDRAG_RUM_3D.md). Varje del lägger till sina val här.

## Val vi gjorde åt dig

### Datan och lådan (#1009)

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Läggs ett bord i lådan följer lampan på bordet med | Annars hänger den i luften |
| Ägg räknas som djur: de ligger i lådan, kan ställas ut och tar en av de 5 platserna | Ett ägg blir ett djur när det kläcks. Då får rummet inte bli för fullt |
| Gårdsdjur syns i lådan bara om gården säger att de bor i huset | Samma ko ska inte stå både i hagen och i rummet. Eleven väljer på gården, som i dag |
| Fönstret hänger där det hänger i 2D tills eleven flyttar det i 3D | Fönstret finns redan i alla rum och ligger inte i lådan |
| Trägolv från början, och skissens fyra golv att välja på | Trägolv liknar dagens rum mest |
| Säsongssaker och pokaler har egna flikar i lådan. Värmelampan ligger under Dekor | Lätta att hitta, och det finns bara en värmelampa |
| En sak som koden inte känner igen visas i lådan i stället för att döljas | Eleven har betalat för den |
| En maträtt som äts upp i 3D står kvar som hel rätt i det gamla rummet | 3D får inte ändra det gamla rummet. Tuggorna däremot är gemensamma |
| "Logga in igen för att ändra i rummet." när en annan elev har loggat in i samma webbläsare | På en delad dator får ingen ändra i en kamrats rum |

**Sådant som rör datan**

| Val | Varför |
| --- | --- |
| Står samma sak framme på för många ställen gäller det första rummet, resten hamnar i lådan | Då händer samma sak varje gång, och inget försvinner |
| Trasig data städas först när eleven ändrar något | Att bara titta ska aldrig skriva |
| Går pokallistan inte att läsa står pokalerna kvar | Ett nätfel ska inte se ut som en förlorad pokal |
| Ändringar sparas 0,8 sekunder efter den sista, tuggor direkt, och allt kvar vid utloggning | Få skrivningar utan att något tappas |
| En gammal flik får inte ändra ett rum som är sparat med nyare kod | Annars kan den skriva fel form |
| Ångra lägger bara tillbaka saker som eleven fortfarande äger | En pokal kan ha gått till någon annan sedan dess |
| En enhet i 3D-rummet är en meter | Det stämmer med skissens mått: dörren är 2 hög, matbordet 0,8 och sängen 2,5 lång. Rummet är alltså 8 × 6 meter |
| Datan kontrollerar inte om möbler krockar | Det beror på möblernas form och görs i möbleringen (B2) |
| Måtten på saker som skissen saknar är förslag | De bestäms när varje möbel byggs |

### Scenen, kameran och de första möblerna (#1010)

Bilder bredvid skissen: [1366×768](jamfor-1366x768.webp), [820×1180](jamfor-820x1180.webp), [390×844](jamfor-390x844.webp),
[litet rum och kväll](litet-och-kvall-1366x768.webp). Prova själv: `preview/preview-rum-3d.html` och `preview/rum-3d-mobler.html`.

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Rummet är lite mindre på skärmen än i skissen | Annars hamnar ett hörn bakom lådan |
| Rummet är lika stort hur man än snurrar det | Det ser lugnare ut, och inget hörn försvinner på vägen |
| En sak utan recept står som en platt bild vänd mot eleven, med en mjuk skugga under. Mattor ligger ner och väggsaker hänger platt på väggen | En matta eller en tavla som reser sig och följer kameran ser fel ut |
| Discokulan och misteln hänger på väggen | Rummet har inget tak |
| En sak som koden inte känner igen blir ett paket med ett frågetecken | Eleven ska se att saken finns kvar |
| På kvällen är det mörk himmel, måne och stjärnor i fönstret. Skissen hade sol | Sol i fönstret ser konstigt ut när rummet är mörkt |
| Fler än tre lampor: de tre första lyser upp rummet, resten har bara en ljus skärm | Fler ljus gör en Chromebook långsam |
| Dörren sitter på vänster vägg, som i skissen | Den flyttas inte i 2D heller |
| Fönstret hamnar i samma höjd och sida som i 2D, på den bakre väggen | 2D har bara en vägg |

**Sådant som rör koden**

| Val | Varför |
| --- | --- |
| Skissens katalog är 22 saker. Med fönstret och dörren blir det 24 recept | Uppdraget säger 23, men det är så många som finns i skissen |
| Fönstret och dörren har en egen fil, `recept/rummet.js` | De ligger inte i lådan |
| I vila ritas två bilder i sekunden. De första 16 sekunderna ritas alla | Vakten behöver tiden för att se om datorn orkar högre skärpa |
| Orkar datorn inte ens Låg säger scenen till (`tillReserv`), och 3D provas inte igen i den fliken | Samma regel som i Gruvan och Havshoppet. Vad som visas i stället bestäms i B2 |

**Inte byggt här:** julljus och väder i fönstret. Det har flyttats till G (#1016). Själva fönstret, med dag och kväll, är byggt här.

**Mätt** med 40 saker på 1366×768: 89 ritanrop när alla har recept, 95 när de är blandade. Webbläsaren i testet saknade grafikkort
och ritade med processorn (i5-12450H): 22 till 26 bilder i sekunden i 946×532 på nivå Hög. En riktig Chromebook är inte mätt.
