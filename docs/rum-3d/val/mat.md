# Val i Q: mat, kläder, pokaler och resten (#1019)

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Man äter bara när man går i rummet, med E eller knappen "Ta en tugga". I möbleringen väljer och flyttar ett klick maten | Uppdraget säger E vid rätten. I möbleringen betyder ett klick redan "välj" |
| Sitter eleven måste hen resa sig för att äta | E betyder "res dig" då |
| Bubblan säger "Nom!" och "Mums!" och ljudet är detsamma som i 2D. Rätten gungar inte till | Biten försvinner i 3D, så det syns ändå att något hände |
| Efter sista tuggan står det "Mums! Pizza är uppäten. Den ligger hel i lådan igen." | Som i 2D |
| En halväten rätt som läggs i lådan är halväten också på bilden där | Så är det i 2D. 3D-lådan visade den hel |
| Ångra gör inte en tugga ogjord. Ångrar eleven något hen gjorde före maten kan en uppäten rätt stå framme igen, hel | Ångra lägger tillbaka alla saker som de stod. Eleven förlorar inget, och `matTugg` är rätt |
| "Du leder topplistan! Din pokal ligger i lådan, under Pokaler." visas en gång per pokal och elev tills sidan laddas om | Som i 2D, men räknas per elev, för två elever kan använda samma dator |
| Ett tomt rum säger "Rum 2 är tomt …", och en tom låda "Alla dina saker står framme" eller "Du har inga saker än. Köp möbler i shoppen." | Raderna fanns i 2D men saknades i 3D. Raden om lådan står på fliken som öppnas först: Djur om eleven har djur, annars Väggfärg. På Djur står den före djurens egen rad |
| Shoppen säger "Den ligger i lådan i Mitt rum" i stället för "Placera den i Mitt rum", och visar vägen till Kläder och till det nya rummet | Rumslistan och klädlådan heter inte så längre. Texterna om djur är inte ändrade här |
| Klädlådan är panelen "Kläder" under Verktyg, samma som framför huset | Den fungerade redan i 3D-rummet (#1012). Samma data och samma regel: en sak per plats på kroppen |
| Fönstret har 2D-fönstrets två moln, kulle och blomkruka, i alla årstider | De fanns i 2D och saknades i 3D. Kullen är lägre än den gröna remsan som var där förut, som i 2D |
| Molnen glider bara medan rummet ändå ritas, till exempel när eleven går, lika fort som i 2D (38 och 52 sekunder). Vilar rummet står de stilla, och fortsätter sedan därifrån utan hopp | Rummet ritar två bilder i sekunden när inget händer. På nära håll hoppade molnen då cirka 5 pixlar i taget. Mjuka moln hade hållit datorn i arbete hela tiden |
| Titeln "Mitt rum" och länken till fler rum har ljus bakgrund | Den mörka texten gick knappt att läsa på kvällen |
| Med `prefers-reduced-motion` står molnen stilla, mitt i var sin ruta | Som i 2D, men där står de halvt bakom karmen |
| På kvällen är molnen mörkare och går nedanför månen. En stjärna kan döljas en stund | Månen ska aldrig täckas |

**Sådant som rör koden**

| Val | Varför |
| --- | --- |
| Scenen frågar `stegFor(id)`, som den redan frågar `bildFor(id)`. Steget läggs inte på sakens plats | Platsen sparas i `tre`. Steget hör till `matTugg` och får inte hamna där |
| `bytForm()` från #1016 byter form också när steget är ett annat | Saken behåller plats, vridning och kontur, och den gamla formen släpps |
| `tugga` hittar rätten också om den står under en nyckel med löpnummer (`mat-pizza#2`) | Det kan hända om något trasigt ligger kvar i det sparade. Annars hade rätten inte gått att äta |
| En tugga görs aldrig om, till skillnad från allt annat osparat. Laddas sidan om innan servern har svarat kan den gå förlorad (`rum-ko.js`) | Reglerna tar ett steg i taget, så en gammal tugga kan vara fel när den skickas igen. Rätten har då kvar sitt förra steg: eleven förlorar ingen mat |
| 2D:s `sparaMatTugga` används inte | Den skriver `placements` |
| Molnen är ett eget ritanrop (`rum-moln.js`). Hörnen kläms vid rutans kant | Klippning på grafikkortet hade krävt ett eget material och att scenen slår på det |
| Himlen på hösten och vintern är sju remsor i stället för fem | Kullen täcker inte längre lika högt upp |
| Reglerna är inte ändrade | De släpper igenom precis det 3D skriver |

**Mätt**

| Vad | Värde |
| --- | --- |
| Former kvar efter varje tugga | 1 per rätt |
| 40 saker på kvällen, alla tio rätter halvätna | Högst 120 ritanrop med skuggorna räknade (`test/rum3d-mat.test.js`) |
| Alla tio rätter, fyra tuggor var, mot reglerna i emulatorn | Alla 40 skrivningar går igenom, och `placements` är identisk (`test/firestore-rules-rum3d.test.js`) |

**Fanns redan i 2D, och är inte ändrat**

Har eleven öppnat byn och sedan byter kläder visar byn de gamla kläderna tills sidan laddas om. Byn hämtas en gång per sidladdning.
