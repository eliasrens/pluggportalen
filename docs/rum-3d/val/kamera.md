# Kameran, styrningen och plattan, bredvid skissen (#1028)

Skissen är [../skiss.html](../skiss.html). Talen är lästa ur koden på båda sidor. **Känn efter** = det går bara att avgöra på en dator med
grafikkort. Avståndet, hjulet, nyp, knapparna och att en sak följer pekaren är provade i webbläsaren med simulerad mus och pekskärm.

## Snett uppifrån

| | Skissen | Rummet | Ändrat? | Varför |
| --- | --- | --- | --- | --- |
| Avståndet när man drar | Ändras aldrig | Ändras aldrig. Förut 21,9 vid start, 12,9 längst ner och 24,8 rakt uppifrån | Ändrat. **Känn efter** | Felet Elias märkte: rummet ramades in på nytt vid varje lutning |
| När rummet ramas in | Aldrig, avståndet är alltid 16,5 | Vid start, rumsbyte, ändrad yta och "Visa hela rummet" | Ändrat | Annars syns inte hela rummet på alla skärmar |
| Fönstret eller lådan ändras | Zoom, lutning och vridning står kvar | Samma | Lämnat, nu med test | |
| Ett annat rum | Finns inte | Börjar från början: zoom, lutning och vridning | Ändrat | Hela det nya rummet ska synas |
| Starten | Vridning 0,7 och lutning 0,78 | Samma | Lämnat | |
| Rummets storlek vid start, 1366×768 | 68 px per meter, ett hörn kan hamna bakom lådan | 51 px per meter | Lämnat | Hela rummet ska synas ovanför lådan |
| Synfält | 38 grader för hela skärmen | 28 grader för den fria ytan, ungefär 39 för hela skärmen på 1366×768 | Lämnat | Nästan samma perspektiv |
| Dra åt sidan | 0,008 radianer per px | Samma | Lämnat | |
| Dra upp och ner | 0,005 radianer per px | 0,005. Förut 0,006 | Ändrat | Skissens tal |
| Lutningens gränser | 0,25 till 1,35 | Samma | Lämnat | |
| Hjulet och styrplattan | `1 + deltaY × 0,001`, utan tak | `exp(deltaY × 0,001)`, högst 120 per steg. Förut 0,002 och högst 60 | Ändrat. **Känn efter** | Ett hjulsteg är 10 procent, som i skissen. Med `exp` tar ett steg fram och ett tillbaka ut varandra. Taket gör att ett enda steg aldrig hoppar |
| Två fingrar | Följer avståndet mellan fingrarna | Samma | Lämnat. **Känn efter** | |
| Knapparna närmare och längre bort | 0,85 och 1,18 | Samma. Förut 0,8 och 1,25 | Ändrat | Skissens tal |
| Närmast | 6 meter, 186 px per meter | 0,27 av startavståndet: 5,8 meter, 188 px per meter på 1366×768. Förut 0,35 | Ändrat | Lika nära som i skissen |
| Längst bort | 24 meter, 1,45 av startavståndet | 1,45 av startavståndet. Förut 1,4 | Ändrat | Skissens tal |
| Mjukheten | 7 per sekund, vridningen mjukas två gånger | 7 per sekund, en gång | Lämnat. **Känn efter** | Rummet följer handen lite tätare |
| Vrid med knapparna | 45 grader | Samma | Lämnat | |
| "Visa hela rummet" | Finns inte | Glider tillbaka kortaste vägen. Förut snurrade rummet tillbaka alla varv | Ändrat | Fyra varv baklänges ser ut som ett fel |
| När draget börjar | Direkt. Under 6 px är det ett klick | Efter 6 px | Lämnat | Annars rycker rummet eller möbeln till vid ett klick |
| Lådan öppnas eller stängs | Kameran glider | Kameran hoppar i samma bildruta | Bara uppskrivet | Ytan hoppar också, så en glidning skulle visa rummet i fel storlek på vägen |
| Q och E vrider rummet | Ja | Nej, bara knapparna | Bara uppskrivet | Tangenterna i möbleringen hör till #1011 |
| Klick på golvet | Räven går dit | Saken som var vald släpps | Bara uppskrivet | Figuren finns bara när eleven gått in |

## Inne i rummet

| | Skissen | Rummet | Ändrat? | Varför |
| --- | --- | --- | --- | --- |
| Kamerans plats | 2,9 bakom och 1,95 upp | Samma. Förut 3,4 och 2,2 | Ändrat. **Känn efter** | Skissens tal |
| Blickpunkten | 1,2 framför, höjd 0,85 | Samma. Förut höjd 0,8 | Ändrat | Skissens tal |
| Synfält | 55 grader på höjden | 55, och upp till 74 på en smal skärm | Lämnat | På en mobil syns annars bara figuren |
| Kameran följer svängen | 7 per sekund | 7, högst 4,2 radianer per sekund. Förut 5 | Ändrat. **Känn efter** | Kameran släpar mindre. Gruvan har kvar 5 |
| Kameran följer platsen | 7 per sekund | 9 per sekund | Lämnat | Delas med Gruvan. Skillnaden är några centimeter |
| Gå framåt | 2,5 meter per sekund | Samma | Lämnat | |
| Backa | 1,6 meter per sekund | 1,63 | Lämnat | |
| Svänga med tangenterna | 2,3 radianer per sekund | 2,4 | Lämnat | Delas med Gruvan, skillnaden märks inte |
| Dra med musen eller fingret | Vrider räven, 0,006 radianer per px | Figuren går mot fingret | Bara uppskrivet | Valt i #1012: samma styrning som i 3D-Gruvan |
| Knapparna på skärmen | Pilar | Pilar och Hoppa | Lämnat | |
| Hoppet | 0,62 meter högt, 0,67 sekunder | 0,55 meter, 0,5 sekunder | Bara uppskrivet | Figuren, inte kameran |
| Hjulet och två fingrar | Syns inte förrän man går ut | Gör ingenting | Lämnat | |
| In i och ut ur rummet | Kameran glider | Kameran hoppar | Bara uppskrivet | En glidning kräver en övergång mellan två kameror |
| Var figuren börjar | Där räven står, vänd från kameran | Innanför dörren, eller där den stod senast | Lämnat | Valt i #1012 |

## Plattan och den valda saken

| | Skissen | Rummet | Ändrat? | Varför |
| --- | --- | --- | --- | --- |
| Plattans storlek | Exakt sakens yta | Samma. Förut en halv meter större | Ändrat | Elias märkte att den var för stor |
| Plattans styrka | 0,45, grön `#38c172` och röd `#e5484d` | Samma. Förut 0,8 | Ändrat | Elias märkte att den var för stark |
| Bock och kryss | Finns inte | Finns ovanför saken | Lämnat | Färgen får aldrig vara det enda som skiljer |
| Vald sak | Gul kontur, `#ffb400` | Samma. Förut en gul platta | Ändrat | Eget material med gul kontur. Formen, som lika saker delar, rörs inte |
| Vald sak utan kontur | Finns inte | Gul platta i sakens storlek | Lämnat | Platta bilder och småsaker på nivån Låg har ingen kontur att färga |
| Väggsak som flyttas | Gul kontur när den får plats, röd när den inte får det. Ingen platta | Samma kontur, och plattan bakom med bock eller kryss | Ändrat | Plattan syns för de saker som är platta bilder |
| Nivån sänks till Låg medan en småsak är vald | Finns inte | Konturen försvinner. Den gula plattan kommer först vid nästa ändring i rummet | Bara uppskrivet | Händer sällan, och rättar sig så fort eleven gör något |
