# Rumstid (#1022 och #1023): val på vägen

**Läget slås på per klass** med `rumstid: true` i klassdokumentet. Allt annat än exakt `true` är av. Då finns ingen klocka och ingen ruta, inget kvitto läses och ingen `rumstid` skrivs. Går elevens klasser inte att läsa är läget också av.

![Klockan](../rumstid-klocka.webp)
![Rutan när tiden är slut](../rumstid-slut.webp)
![Eleven räknar ihop mer tid, i en telefon](../rumstid-telefon.webp)

## Sådant eleven märker

| Val | Varför |
| --- | --- |
| Taket på 20 minuter gäller all tid, också den som eleven räknar ihop | "Högst 20 minuter per dag" ska stämma för alla |
| Den som redan har 20 minuter kan inte räkna ihop mer | Annars räknar eleven utan att få något |
| Mynt från prov, Livefrågor och Mattematchen ger ingen tid. Gårdsdjurens gåva gör det inte heller | De tre första står inte i dagskvittot. Gåvan är inte plugg |
| Ett besök hos en klasskamrat kostar ingen tid | Där går det inte att möblera, och besöket ska inte kännas som ett straff |
| Klockan står still när djurets panel, drakens ruta eller en av husets paneler är öppen. Börjar eleven göra något i rummet med husets panel öppen går den igen | Annars kunde en öppen panel ge gratis tid |
| Klockan står still när rummet laddas, när rutan "Rummet går inte att visa" syns och när fliken är dold | Eleven är inte i rummet då |
| Rutan får knappen "Tillbaka in i rummet" så fort det finns tid. Eleven kan räkna vidare först | Eleven väljer själv när hen har räknat nog |
| Rutan har knappen "Mata djuren och hämta gåvor" när hästen, kon eller grisen behöver något | Ingen ska missa maten eller gåvan för att tiden är slut. De andra djuren förlorar inget på att vänta. Knappen gör samma sak som "Sköt om" |
| Håller eleven i en möbel när tiden tar slut ställs den ner där den är, om den får plats. Annars går den tillbaka | Inget försvinner |
| Gick eleven i rummet när tiden tog slut går hen igen efteråt | Man fortsätter där man var |
| "Gå ut" och menyn fungerar medan rutan är öppen | Eleven ska aldrig sitta fast |

## Fel och flera ställen samtidigt

| Val | Varför |
| --- | --- |
| Går kvittot inte att läsa gäller det senaste som lästes i dag. Har inget lästs får eleven starttiden, även om den redan är använd. Vi försöker igen var 30:e sekund | Ett fel får inte stänga ute någon. Extratiden sparas inte som använd, så ingen blir av med tid när kvittot kommer |
| Kvittot läses när rummet öppnas, när tiden tar slut och när eleven kommer tillbaka till fliken | Tiden finns då direkt efter att eleven har pluggat i en annan flik, utan många läsningar |
| Tiden sparas i webbläsaren hela tiden och på servern högst en gång i minuten, och när eleven lämnar | En omladdning ger inte tillbaka tid |
| En flik som har varit öppen sedan i går byter dag innan den räknar eller skriver. Den rör aldrig dagens tid | Annars kunde tid som är använd i dag komma tillbaka |
| Två flikar i samma webbläsare räknar tiden en gång | De delar räkningen |
| Två datorer samtidigt kan ge lite extra tid. Servern behåller det högsta talet | Att räkna ihop dem kräver fler skrivningar, och tiden är inte skyddad mot fusk ändå |
| Slår läraren av läget stängs rutan, och inget mer skrivs. Slås det på igen gäller dagens använda tid | Eleven ska inte få en ny dag av misstag |

Klockan följer serverns tid och svensk dag, också när klockan ställs om.

## Så hittas läget

Fokuslägets lyssnare (`class-lock-watch.js`) följer redan elevens klassdokument. `foljKlasser` ger samma svar till Rumstid. Därför märks lärarens ändring direkt, utan nya läsningar. Fokusläge, veckoschema och prov går före: routern stänger rummet, och då sparas tiden.

## Lärarens reglage (#1023)

![Reglaget under Vad eleverna ser](../rumstid-larare.webp)

| Val | Varför |
| --- | --- |
| Reglaget ligger sist under Vad eleverna ser, med rubriken Mitt rum | De tre numrerade stegen har egna Spara-knappar. Det här sparas direkt |
| Det sparas när läraren trycker, utan Spara-knapp | Det är ett enda val, och eleverna märker det direkt |
| En ändring i taget. Byter läraren flik medan det sparas visar reglaget det när hen kommer tillbaka | Läget på skärmen ska vara det som gäller |
| Utan nät ger sparandet upp efter ungefär åtta sekunder | Ett läge som sparas långt senare, när nätet kommer tillbaka, skulle överraska både lärare och elever |
| Går det inte att spara läses klassen om från servern, i högst fem sekunder, och reglaget visar det servern har | Servern kan ha sparat fast svaret kom bort |
| Går klassen inte att läsa hoppar reglaget tillbaka. Texten ber läraren ladda om sidan och säger inte vilket läge som gäller | Ingen vet det just då |
| Texten säger att en elev i flera klasser får klockan bara om alla klasserna har den på | Annars undrar läraren varför klockan saknas för någon |
| Av sparas som `false`, fältet tas inte bort | Reglerna kan då kräva en bool. Saknat fält visas också som av |
| Texten har egna tal för 5 och 20 minuter | Filer utanför `src/rum3d/` får inte importera därifrån. Ett test jämför talen med `rum-tal.js` |
