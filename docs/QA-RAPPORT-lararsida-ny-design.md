# QA-rapport: lärarsidans nya design (#999, epic #985)

**Läget: klart för granskning. Inga öppna fel som stoppar.** Allt läraren gör varje dag fungerar: konton, läxor, prov, rättning, mynt,
Live och utloggning. Testerna är gröna. Elevens sidor ser ut som förut i det som är jämfört. De allvarliga felen som hittades är rättade
och provade igen. Småfel och kända begränsningar står längre ned.

| Commit | Vad den är | Vad som är provat där |
| --- | --- | --- |
| `9e32f1d3` | `main`, det som kallas "före" | Jämförelserna |
| `03f72508` | Koden före rättningen av fel 1 | Första omgången i emulatorn |
| `cf8dadb5` | Koden med rättningen av fel 1 | Regler och functions, bildjämförelsen, Hitta-provet |
| `06d5dc55` | Märket "att rätta" följer med medan man rättar | Tangentbord, kontrast, två lärare efter varandra, skärmdumparna, 99 skrivande rader |
| `466fcdb3` | Fel 3, 4 och småfelen rättade | Omproven, emulatorn igen, bildjämförelsen igen, 237 skrivande rader |
| `9ba6d3e5` | **Slutkoden** | Alla tester i node, och läxor och bilder med filer i emulatorn |

- `9ba6d3e5` skiljer sig från `466fcdb3` bara i en kommentar i `src/app.js`. Proven på `466fcdb3` gäller därför även slutkoden.
- Mellan `06d5dc55` och `466fcdb3` ändrades 28 filer i `src/`. De gäller sidor som laddas sent, Escape på Elever, en uppdelning av
  Live-projektorns kod och fyra små stiländringar utan nya färger.
- Reglerna, indexen och functions är desamma i alla sex.

Rapporten har tre delar: vad vi valde åt dig, vad som är provat och vad som inte är provat.

---

## Del 1. Val vi gjorde åt dig

Du har inte fått frågorna. Säg till om något ska vara på ett annat sätt. Alla 82 val, med skälen, finns i
[`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md) §1. Siffrorna inom parentes är numren där. Här är de som märks mest.

**Menyn och klassen**
- Första gången är Klassen och Undervisning öppna, och Material och Admin stängda (8).
- En grupp du har stängt förblir stängd när sidan laddas om (19).
- Klassen byts direkt på sidan, och det du har skrivit ligger kvar. I Läxor får du frågan om osparade ändringar först (16).
- Varje flik minns sin klass (18). Den valda klassen sparas per konto, så varje lärare väljer klass en gång efter uppdateringen (76).
- På surfplatta, 800–1 099 px, står sidornas namn under ikonerna (22).

**Mörkt och ljust**
- Mörkt är standard. Ljust väljs i profilmenyn och gäller webbläsaren, inte kontot (73).
- Inloggningen är alltid mörk, eftersom säsongens bakgrund är ritad för det (74).
- Läxprojektorn och ramen runt Förhandsvisa som elev behåller de gamla färgerna (75).

**Hem**
- De fem snabbvalen leder rakt till det öppna formuläret, med klassen ifylld (3). Ingen av dem är färgad, för de är lika viktiga (33).
- Namnen på dem som inte har övat står direkt i raden (5).
- Välj områden och Skapa nytt område finns bara i menyn (34).

**Klassen**
- Vad eleverna ser öppnas på Områden, så att det inte blir fler klick att dölja ett område (1).
- Reglage och nivåer sparas direkt. Listor med kryssrutor, scheman och formulär har Spara (24).
- Det som är ifyllt men inte sparat stoppar sidbytet, med en rad i sidan i stället för en ruta (25, 57, 61).
- Klasscentrets flikar ligger i ordningen Pokaler, Insamling och kassa, Rummet (2).

**Undervisning**
- Listorna visar de vanligaste knapparna, och resten ligger i ⋯. Kopiera, Arkivera och Radera tar därför ett klick till (36).
- Provtillfällen och frågor ordnas efter läge i stället för efter klass (37).
- Det som är avslutat är hopfällt, men öppet när inget pågår (11, 40).
- Ny match och Skapa Mattematch är egna sidor, så att bakåtknappen fungerar (39).
- Radera, Avsluta och Ta bort bekräftas i sidan (41). Går det fel hamnar fokus på Avbryt (77).

**Material och Admin**
- Guiden för att skapa område är en egen sida (56), och innehållet i ett område är hopfällda delar i stället för flikar (55).
- Klasserna i Admin är en lista med ⋯ på varje rad (48).

**Sökningen**
- En elev söks i den valda klassen. Vill du söka i en annan klass väljer du den, så läses bara en klass i taget (63).
- Söker en årskurslärare på "pokal" eller "mynt" leder det till Ny match i Live (67).

**Utloggning**
- Utloggningen väntar högst tre sekunder på det som håller på att sparas (23).
- Sidan laddas om efter en lärares utloggning, så att inget gammalt skickas senare (81).
- Hann allt inte sparas får samma lärare veta det vid nästa inloggning, med tiden men utan namn (82).

---

## Del 2. Provat

Alla prov kördes på den egna datorn, i Firebase-emulatorn med det påhittade projektet `demo-997`, en påhittad nyckel och påhittade
elever. Reglerna och functions kom från grenen. `git diff origin/main --stat -- firestore.rules functions` var tom, alltså samma
regler som redan gäller på riktigt. Före första skrivningen kontrollerades att alla dataanrop gick till den lokala adressen.

### Fel som hittades

**1. En gammal rättning skrev över en nyare (rättat och provat igen).**
Lärare A rättade med långsamt nät och loggade ut innan allt var sparat. Lärare B loggade in i samma flik och gav samma elev 4 poäng.
När A loggade in igen blev det tyst 0,5 poäng, utan att A ens öppnade rättningen. Inget besked visades.

| Version | A:s utloggning | När A loggar in igen |
| --- | --- | --- |
| Grenen, `03f72508` | väntade 3,0 s | B:s poäng skrevs över |
| `main`, `9e32f1d3` | väntade inte alls | B:s poäng skrevs över |
| Grenen, sidan omladdad efter A:s utloggning | väntade 3,0 s | B:s poäng var kvar |

- Felet är alltså äldre än den nya designen. På `main` räcker det att skrivningen inte är klar när man loggar ut.
- B såg inget av A:s ändring, och inget skrevs med B:s inloggning. Skrivningen låg kvar i flikens minne under A:s konto.
- Rättningen är att sidan laddas om efter utloggningen.

Samma steg på `cf8dadb5`, efter rättningen:

| Prov | Resultat |
| --- | --- |
| A ändrar med 6 s fördröjning, loggar ut, B rättar, A loggar in igen | Godkänt. B:s 4 poäng och kommentar är kvar, och A:s skrivning nådde aldrig servern |
| Beskedet "Allt hann inte sparas när du loggade ut." | Godkänt. Bara A får det, med tid och utan elevnamn. Det syns inte på startsidan, vid inloggningen, hos B eller hos en elev |
| A:s snabba utloggning | Godkänt. Poäng och kommentar sparades, och inget besked visades |
| Elevens utloggning | Godkänt. Sidan laddas inte om, som förut |
| Utan nät | Godkänt. A loggades ut efter 3,0 s. B släpptes inte in och fick ett tydligt besked. Sidan laddades om när nätet kom tillbaka, och A fick beskedet |
| En skrivning som kommer fram sent, efter klientens avslut | Godkänt. Servern nekade den |

**2. Litet fel i konsolen vid inloggning (finns även på `main`, inte rättat).**
Loggar läraren in från en adress som redan är målet kommer "Failed to construct 'URL'" i konsolen, från `src/pages-varld.js:77`.
Filen är oförändrad mot `main`. Inget märks på sidan.

**3. En sida som laddades sent ersatte den nya (rättat i `53400a42` och provat igen).**
Läraren klickade på Hem och direkt efter på Ny läxa. Var nätet långsamt kom Hem fram sist och lade sig över läxan, och det som hunnit
skrivas var borta. Felet finns på `main`.

| Prov på `466fcdb3` | Resultat |
| --- | --- |
| 24 sidor som kommer sent, som admin | Godkänt, 24 av 24. Den nya sidan och texten är kvar |
| 4 sidor som årskurslärare, och 3 andra sidor att gå till | Godkänt, 4 av 4 och 3 av 3 |
| Filen för sidan går inte att hämta | Godkänt, 5 av 5 |
| Samma steg på `main` | Texten försvann 3 av 3 gånger, så provet hittar felet |
| Samma adress igen, bakåt och omladdning på 28 sidor | Godkänt |

**4. Escape stängde inte frågorna på Elever (rättat i `d1f4a620` och provat igen).**
Ta bort konto, Ta ur klassen, Ge mynt, Ändra namn, Byt lösenord och Ge hela klassen mynt: Escape och Avbryt stänger, och markören är
tillbaka på elevens ⋯ eller på knappen. Avbryt är förvalt i de två frågor som tar bort något. Escape gör inget medan det sparas.

**5. Småfel.**

| Fel | Läge |
| --- | --- |
| Rubriker i Hur går det? → Ämnen delades mitt i ordet på 1 366 px | Rättat i `7a6bd2b9`. Med 10 områden rullar tabellen i sidled, och namnen står kvar |
| `#/larare/prov/ratta` och `prov/tillfalle` utan prov visade ett fel på engelska | Rättat i `466fcdb3`: "Provtillfället finns inte (det kan ha raderats)." |
| Luften och linjen mellan schackets partier och topplistan saknades | Rättat i `cf15e218` |
| "Före svaret" och "Efter svaret" var inte feta | Rättat i `014f7907` |
| Förhandsvisa och andra rutor ligger kvar om man byter adress bakom dem | Öppet, likadant på `main` |
| I Läsresan står "Nivån för hela klassen" och "Nivån för en elev" för tätt | Öppet |
| Markören hamnar överst på sidan när en elev har tagits bort, och när rutan med nya konton stängs | Öppet |
| Texten "Ladda ett befintligt område nedan" pekar på något som inte finns under den (`src/teacher-mode-visibility.js:23`) | Öppet, likadant på `main` |
| Frågan om att göra en admin till årskurslärare sa "inga klasser just nu" fast klasser fanns kvar (`src/teacher-accounts-manage.js:114`) | Öppet. Sett i förhandsvisningen, inte provat mot servern. Samma text på `main` |

### Alla tester i node (`9ba6d3e5`)

**463 filer, 6 414 tester: 6 407 godkända, 0 röda, 1 överhoppat och 6 avbrutna.** De sex avbrutna ligger i en fil som behöver emulatorn,
`firestore-rules-amneslasning-texter`. Mot emulatorn är den grön, 6 av 6. Filen ingår inte i något kommando i `package.json`, varken här
eller på `main`. Det överhoppade är "demo: en stubbe vägras" i `test/brakresan-data-core.test.js`. Det gäller utmaningar i Bråkresan som inte är
byggda, och alla är byggda.

Det finns 673 testfiler. De 210 som inte räknas ovan är:
- 209 filer i emulatorkommandona i `package.json`. Se nästa avsnitt om vilka av dem som är körda.
- `larare-emulator-999.test.mjs`, de sex flödena.

Tre filer hoppar över sina tester utan emulator. De är körda mot den: `firestore-prov-raknare-elev-tester807` 3 av 3,
`firestore-prov-raknare-kollega-tester807` 2 av 2 och `firestore-prov-raknare-paus-tester812` 6 av 6.

En tidigare version av rapporten räknade 456 filer. Då saknades de fyra emulatorfilerna ovan och `functions-login-core`, som sorterades
bort på namnet, och `larare-elever-escape` och `larare-sen-sida`, som är nya.

Sviten kördes i två halvor i en fristående klon, så även testerna som frågar git är med. Test som behöver git körs så, aldrig med
`GIT_DIR` eller `GIT_WORK_TREE`. En tidigare körning lämnade två tomma commits på grenen, `23c61d31` och `959ea33b`. De ändrar inga filer.

### Tester mot emulatorn

Reglerna och functions kördes på `cf8dadb5` och har inte ändrats sedan dess. Importtesterna är körda igen på `466fcdb3`. Där är 45 av 46
gröna. Den som är kvar, `importera-elever` test 14, frågar git och kan inte bli grön i kopian. Den är grön där git finns.

| Kommando i `package.json` | Filer | Tester | Resultat |
| --- | --- | --- | --- |
| `test:import`: `importera-elever`, `elevkonto-klient`, `egen-klass-klient`, `egen-klass-live-klient`, `kontokontroll` | 5 | 46 | Alla gröna |
| `test:rules` | 124 | 1 380 | Alla gröna |
| `test:functions`, de som rör elevkonton, roller och Live | 35 | 375 | Alla gröna |

De körda kommandona, i en kopia med `demo-997` i alla filer och emulatorn på egna portar:

```
firebase emulators:exec --config firebase.demo.json --project demo-997 --only auth,firestore \
  "node --test --test-concurrency=1 test/importera-elever.test.mjs test/elevkonto-klient.test.mjs \
   test/egen-klass-klient.test.mjs test/egen-klass-live-klient.test.mjs test/kontokontroll.test.mjs"
firebase emulators:exec --config firebase.demo.json --project demo-997 --only firestore "node --test <regelfil>"
firebase emulators:exec --config firebase.demo2.json --project demo-997 --only functions,auth,firestore,database "node --test <functionsfil>"
```

`firebase.demo2.json` är samma fil med Realtime Database tillagd. Regel- och functionsfilerna kördes en i taget.

Det här blev rött på vägen, och berodde på körningen, inte på appen:
- **`importera-elever`, test 14** frågar git om en mapp är ignorerad, och kopian är inget git-repo. Grönt när git finns. Se ovan hur
  sådana test ska köras.
- **`elevkonto-klient`, `deleteStudent`** blir rött om `importera-elever` körs före i samma emulator, eftersom dess klasser ligger kvar.
  Körs alla fem i ett kommando tar node dem i bokstavsordning, och då är det grönt. `main` ger samma resultat i båda fallen.
- **18 regelfiler** blev röda när emulatorns Java-minne på 512 MB tog slut efter ungefär 50 filer. Gröna i en ny emulator med samma gräns.
- **En functions-omgång** med 21 filer nådde minnesgränsen på 3 GB och avbröts. Gröna i mindre grupper med samma gräns.

Importtesterna, de 18 regelfilerna, alla functions-tester och allt på `466fcdb3` kördes utan datorns inloggning (`XDG_CONFIG_HOME` till en tom mapp) och med
alla fem emulatoradresserna satta. Övriga prov är från före den inställningen.

### Bildjämförelsen mot `main` (`cf8dadb5` och `466fcdb3`)

Elevens sidor och projektorvyerna ska se ut precis som förut. Den gamla och den nya versionen visades i samma flik med samma data, samma
konto och läraren i ljust läge. **Jämförelsen gjordes mest på element och stil:** storlek, plats och hela stilen för varje synligt element.
Bildpunkt för bildpunkt jämfördes bara det som står så i tabellerna. Då ritar två versioner av samma sida inte alltid exakt lika, eftersom
saker rör sig och färgtoningar avrundas.

**På `466fcdb3`**, de delar som ändrades sent, 1280 × 1000:

| Vad | Element som jämfördes | Stil | Bildpunkter |
| --- | --- | --- | --- |
| Läxan på tavlan, glosor och tabell | 52 och 27 | Lika | 0 skiljer |
| Frågan på projektorn | 37 | Lika | Högst 2 steg av 255, i färgtoningar |
| Live, lobbyn för Klassmatchen och Snilleblixten | 45 och 55 | Lika | Högst 2 steg av 255 |
| Live, pågående Klassmatchen, Guldrushen, Datakuppen och Meteorstormen | 63, 329, 165 och 40 | Lika | Högst 2 steg av 255, utom det som rör sig |
| Elevens hem | 297 | Lika | Inte jämfört, hemmet rör sig |
| Hitta rätt!, listan och spelet | 276 och 189 | Lika | I spelet skiljer 24 bildpunkter mer än 2 steg |

**På `cf8dadb5`**, hela genomgången:

| Vad | Resultat |
| --- | --- |
| Elevsidan, 23 sidor: hus, rum, gård, laggård, by, shop, profil, figur, Plugga, område, quiz, para ihop, läxor, fråga, prov, provskrivning, Live utan match, Läsresan, Bråkresan, Ekvationsresan, Schack, Hitta rätt! och Matchdagen | Lika |
| Sju av elevsidorna på 375 px | Lika |
| Läxor på tavlan, två läxor | Lika |
| Fråga klassen på projektorn | Lika |
| Live på projektorn, lobbyn i alla sex formaten | Lika |
| Live på projektorn, pågående match i alla sex formaten, Statistik, rutan Ändra nämnare och Klassmatchens avslutning | Lika |
| Elevens vy i pågående Kurragömma och Meteorstorm | Lika |
| Förhandsvisa som elev | Rutan är lika: 94 av 94 element, 0 bildpunkter. Bakom rutan syns den nya sidan, se nedan |

- **Det enda som skilde** var sådant som inte hör till utseendet: vilken halva som hade markören, slumpade tal i uppgifterna, och klockor och
  raketer som rör sig med tiden.
- **Förhandsvisa som elev:** de bildpunkter som skiljer ligger alla utanför rutans rundade hörn. Där syns lärarsidan bakom, och den är ny.
  Förskjutningen på 7,5 px i sidled kommer från den gamla sidans rullningslist.
- **Bildpunkter på elevsidorna:** fyra sidor räknades. 1–302 skilde, högst 5 steg av 255. När den gamla sidan jämfördes med sig själv
  blev det 283 och 367, lika svagt.
- **Från node** kördes läraren, som skapade, startade och avslutade matcherna, och eleverna som gick med på projektorn. Elevens vy och
  projektorvyerna låg i webbläsaren.
- **Mattematchen** har ingen egen projektorvy, varken förut eller nu. Dess sida på lärarsidan har det nya utseendet.
- **Inte jämfört:** elevens vy i de fyra andra Live-formaten. Kurragömma i 3D under match. Datorn hann inte med, så båda versionerna visade kartan i 2D. Läxor med PDF eller bild.

### Skärmdumpar (`06d5dc55`, `466fcdb3` och `main`)

36 bilder i [`lararsida-efter/`](lararsida-efter/). De flesta visar samma sida tolv gånger: överst den nya i mörkt,
i mitten den nya i ljust och längst ned dagens sida. Från vänster 1 920, 1 366, 820 och 375 px. De två av sökfältet, `profilmeny` och
`hur-amnen-1366` visar bara den nya. De två sista är från `466fcdb3`, mörkt och ljust bredvid varandra. Alla elever och konton är påhittade. I
`konton`, `live`, `live-ny` och de två sista är ett användarnamn från testdatan övermålat eller utbytt. Fler bilder på dagens sida finns i
[`lararsida-fore/`](lararsida-fore/).

### Färger och kontrast (`06d5dc55`)

Varje sida mättes på fyra bredder, i mörkt och ljust. På lärarsidan har all text minst 4,5:1. Ingen knapp saknar namn, ingen sida går
att dra i sidled, och det gamla gröna är borta. Mätningen provades först mot ett påhittat fel, och den hittade det.

Det som avviker är elevernas eget innehåll, som ska se ut som hos eleven:
- **Knappar och text med för låg kontrast**, lika i mörkt och ljust. Filerna är desamma som på `main`, och lärarens egna texter runt dem
  klarar 4,5:1:

  | Sida | Vad | Kontrast | Var |
  | --- | --- | --- | --- |
  | Ekvationsresan | Knappen GÖR | 2,87:1 | `src/ekvationsresan/spelvy-html.js:47` |
  | Ekvationsresan | Exemplet "−4" i det tomma fältet | 1,56:1 | `src/ekvationsresan/spelvy-html.js:44` |
  | Schack | Knappen Starta partiet | 2,87:1 | `src/schack/schack-sida-delar.js:77` |
  | Schack | Den lilla texten i vald nivå | 4,47:1 | `src/schack/schack-sida-delar.js:59` |
- **Säsong:** bilden av elevens värld. **Rättning:** elevens vita provpapper.
- **Rättningens grönt** för rätt svar finns kvar med mening, som ett trafikljus: rött, gult och grönt.

### Tangentbord och skärmläsare (`06d5dc55`)

| Prov | Resultat |
| --- | --- |
| 27 sidor, ungefär 1 200 knappar och fält | Alla går att nå med Tab, och man ser var man är. Inget går bara att klicka med mus |
| ⋯-menyerna | Escape stänger, och markören är tillbaka på raden |
| Radera läxa, prov, provtillfälle, fråga, klass och område | Avbryt är förvalt, Escape stänger, och markören är tillbaka på raden |
| De sex frågorna på Elever (`466fcdb3`) | Escape och Avbryt stänger, och markören är tillbaka, se fel 4 |
| Lämna tillbaka prov | Markören står på en kryssruta i stället för Avbryt. Det går att ångra, så det är inte farligt |
| Sökfältet på 1 920 px, mörkt och ljust | Ctrl+K, pilar, Enter och Escape fungerar. Lägsta kontrast 5,46:1. Fältet har namn, vald träff är utmärkt och antalet träffar sägs som "8 träffar". Att söka en elev i den valda klassen gav inga nya läsningar |

En riktig skärmläsare har inte använts. Det är namnen, rollerna och beskeden i sidan som är kontrollerade.

### Mörkt, ljust och menyn (`06d5dc55`)

- Mörkt är standard. Ljust finns i profilmenyn och ligger kvar efter omladdning.
- Flera menygrupper och hopfällda delar kan vara öppna samtidigt, och menyn är som man lämnade den efter omladdning.
- Klassens namn är aldrig större än raderna runt: 17 px på Hem och i Klasser, och 15 px bredvid sidans rubrik.
- Hjälpen har 20 länkar. Alla går till de nya adresserna och ingen är trasig.

### Hitta-provet: antal klick från Hem

Uppgifterna är klickade i emulatorn på `main` och på `cf8dadb5`, med 4A vald.

| Uppgift | Före | Efter |
| --- | --- | --- |
| Lägg upp en läxa | 3 | 3 |
| Slå på schack | 3 | 3 |
| Byt en elevs lösenord | 6 | 5 |
| Ändra en elevs nivå i Läsresan | 5 | 3 |
| Lägg in en lektion i schemat | 4 | 3 |
| Starta Live | 3 | 2 |
| Rätta ett prov | 1 | 1 |
| Dela ut en pokal (admin) | 3 | 2 |
| Dölj ett område | 3 | 3 |
| Se vem som inte har övat | 0 | 0 |
| **Summa admin** | **31** | **25** |
| **Summa årskurslärare** | **28** | **23** |

**Läsningar på Hem** vid ett första besök, räknade i förhandsvisningen på `main` och på `466fcdb3`. Det är samma läsningar i båda, en för en:

| Roll | Före | Efter | Vilka |
| --- | --- | --- | --- |
| Admin, 10 klasser | 15 | 15 | klasserna, kontot, 10 klassöversikter, öppna prov, prov att rätta, pågående Live |
| Årskurslärare, 2 klasser | 9 | 9 | klasserna, kontot, 2 klassöversikter, öppna prov, prov att rätta, pågående Live och två för Kom igång |

En tidigare version av rapporten sa 19 för båda. Det var antalet anrop till emulatorn, som även räknar inloggning och uppkoppling.

### Märket "att rätta" i menyn (`06d5dc55`)

| Prov | Resultat |
| --- | --- |
| Tre prov blev färdigrättade, ett i taget | Godkänt. 6 → 5 → 3 → 2, i samma stund som det sparades. 0 extra läsningar |
| Lämna tillbaka och Ångra | Godkänt. Rätt antal, 0 extra läsningar |
| Efter sidbyte och omladdning | Godkänt. Fortfarande 2 |
| Ett färdigt prov får något att rätta igen | Inte provat i webbläsaren, eftersom det inte gick att få fram genom att klicka. Bara testat i node |

### Två lärare efter varandra, och utloggning (`06d5dc55`)

| Prov | Resultat |
| --- | --- |
| Admin fyllde i alla fält på 38 sidor och loggade ut. Sedan loggade en årskurslärare in i samma flik | Godkänt. Inget fanns kvar på de 29 sidor årskursläraren kan öppna, och inget låg sparat i webbläsaren |
| Årskursläraren öppnade 10 adresser till adminsidor och den andras klasser | Godkänt. Bara egna klasser visas, annars "Det här kan bara admin göra." |
| A:s rättning hölls kvar 14 s, A loggade ut och B rättade samma elev | Godkänt. B:s poäng står kvar. Bara A får veta att allt inte sparades |
| Fyra reglage snabbt efter varandra och utloggning direkt, 700 ms fördröjning | Godkänt, 4 av 4 sparades. När kön tog mer än 3 s sparades 3 av 4, och läraren fick veta det vid nästa inloggning |
| "Lås klassen" nekas efter att läraren har bytt sida | Godkänt. Nästa sida säger "Sparades inte för 4A: Lås klassen, i fokusläget. Det här kan bara admin göra." |

### Allt som sparar, raderar eller styr vad eleverna ser

Inventeringen har 662 rader. 347 av dem sparar, raderar, betalar ut, skapar konton eller styr vad eleverna ser. **339 är körda i appen**,
i förhandsvisningen med påhittade data eller mot emulatorn, och ändringen kontrollerades i databasen. 240 är körda på `466fcdb3` eller
slutkoden och 99 på `06d5dc55`. **8 är inte körda**, se del 3. Här räknas det som ändrar databasen eller fillagringen.

Av de övriga 315, som visar, sorterar, öppnar eller leder vidare, är 37 körda i webbläsaren. 278 är bara kontrollerade i koden eller node.
Tretton av de 315 sparar ett val i webbläsaren, till exempel mörkt eller ljust, vald klass och dolda klasser.
Radnumren står i [`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md) §12.

### QA-skript med spärr

`admin/qa-live-seed.mjs` och `admin/qa-lararkonton-callables.mjs` använder spärren i `admin/qa-vakt.mjs`, och testet
`test/qa-vakt.test.mjs` är grönt. Övriga skript behöver demo-projekt och lokala emulatoradresser, se #1048.

### Emulatorproven

| Prov | Resultat | Vad som syntes | Kod |
| --- | --- | --- | --- |
| Sex flöden, `test/larare-emulator-999.test.mjs` | Godkänt, 6 av 6 | Alla sex kördes med de riktiga reglerna och functions | `03f72508`, `06d5dc55` och `466fcdb3` |
| 1. Skapa elevkonto | Godkänt | Två konton skapades på Elever, och `adminCreateStudent` kördes två gånger. Den ena eleven loggade in. Ett upptaget användarnamn stoppades med ett tydligt besked | `03f72508` |
| 2. Logga ut direkt från rättningen | Godkänt | Med 0,7 s långsammare skrivningar sparades poäng och kommentar, och utloggningen tog 1,0 s. Med 6 s loggades läraren ut efter 3,0 s | `03f72508` och `06d5dc55` |
| 3. En hel Live-match | Godkänt | Se nedan | `03f72508` |
| 4. Rättning som årskurslärare | Godkänt | Poäng, kommentar och mynt sparades: 30, 12 och 25. Nytt prov på `06d5dc55`: 10, 15 och 15, och inget betalades två gånger. Se nedan om de nekade försöken | `03f72508` och `06d5dc55` |
| Årskurslärarens sidor | Godkänt | 36 adresser öppnades. 0 nekade läsningar och 0 fel i konsolen | `03f72508` |

**Prov 3.** Läraren skapade Snilleblixten för 4A från sidan Ny match och styrde matchen från projektorn, i webbläsaren. Två elever
gick med och svarade **från node**, med appens egna klientmoduler och inloggade som sig själva. De 5 frågorna spelades klart.
Projektorn visade eleverna, rätt andel rätta svar, felsvaret och pallen. Resultatet sparades och syns i historiken. Mynten stämde:
25 till den som hade 5 rätt och 15 till den som hade 3.

**Igen på `466fcdb3`, allt godkänt:**
- De sex flödena, 6 av 6.
- Nya elevkonton i 4C. Kopiera alla, inloggningskort, utskrift och Stäng fungerar.
- Nytt lösenord som admin och som årskurslärare, och nytt användarnamn som admin. Tre elever loggade in med de nya uppgifterna. Årskursläraren
  kan inte ändra användarnamnet.
- Hela matcher i Snilleblixten med två elever från node. Historiken stämde, och inget nekades.
- Rättning som årskurslärare, och utloggning direkt från rättningen med 0,7 s långsammare skrivningar. Halva poängen och kommentaren sparades.
- Tillbakalämnat till fyra elever: 5, 10, 15 och 20 mynt.
- Årskurslärarens 23 adresser: 0 nekade läsningar och 0 fel i konsolen.

**Filer, på slutkoden `9ba6d3e5`.** Storage-emulatorn kördes med grenens `storage.rules`. Alla anrop gick till den lokala adressen.

| Prov | Resultat |
| --- | --- |
| Läxa med PDF och bild: välja, byta, spara, öppna och visa på tavlan | Godkänt. En fil som bara heter .pdf nekas med ett tydligt besked |
| Byta fil, ta bort en fil och radera läxan | Godkänt. Filerna försvinner ur lagringen |
| Eleven i 4A | Godkänt. Ser och kan öppna och ladda ner båda filerna, men inte ladda upp eller radera |
| Eleven i 4B | Godkänt. Ser inte läxan, varken i listan eller via adressen. Databasen och lagringen nekar läxan, filerna och mappen |
| Hitta rätt!, egen bild | Godkänt. Ladda upp är avstängd tills en fil är vald och rutan om rätten till bilden är ikryssad. Att byta bild och välja Ingen bild fungerar, och den gamla bilden tas bort |

En ny läxa syns direkt för den som loggar in efter en minut. En elev som redan är inne får den inom några minuter. Så är det även på `main`.

**Prov 4, nekade försök.** Samma resultat på `03f72508` och `06d5dc55`.
- En elev bytte klass medan läraren rättade. Sidan sa "Pluggmynten kunde inte betalas ut till 1 elev – det görs nästa gång du öppnar
  rättningen." Den andra eleven fick sina mynt. När eleven var tillbaka och rättningen öppnades igen betalades mynten ut, en gång.
- Läraren miste klassen medan rättningen var öppen. Sidan sa "Rättningen kunde inte sparas (behörighet). Ladda om sidan.", och
  det sparade värdet var oförändrat.

---

## Del 3. Inte provat

**Skrivande rader som inte är körda i appen (8)**

| Rad i inventeringen | Vad | Varför |
| --- | --- | --- |
| 757, 769, 770, 771 | Klassmatchen i formuläret Ny match | Formuläret erbjuder inte Klassmatchen sedan 62775724, varken före eller efter |
| 777 | Meteorstormens läge och attacker | Går bara att välja med två klasser, och Live spelas med en i taget. Läst, inte kört: inställningarna, reglerna och functions är oförändrade mot `main` |
| 794 | Vissla i Kurragömma | Behöver elever i 3D-kartan |
| 947, 948 | Sök plats och bild på nätet i Hitta rätt! | Anropar tjänster på nätet |

**Inte provat i webbläsaren**
- **278 rader som inte ändrar databasen**, till exempel sortering och detaljer i Bråkresans och Matchdagens tabeller. De är bara kontrollerade i
  koden eller node. Sidorna de ligger på är öppnade. Tolv av dem sparar ett val i webbläsaren: 283, 302, 319–321, 330, 576,
  699, 700, 708, 786 och 787 i inventeringen.
- **Live:** Kurragömma i 3D, och elevens vy i Snilleblixten, Guldrushen, Datakuppen och Klassmatchen.
- **Märket "att rätta"** när ett färdigt prov får något att rätta igen.
- **Andra webbläsare än Chrome**, riktiga surfplattor och mobiler, och en riktig skärmläsare.
- **Inte gjort om efter `06d5dc55`:** genomgången med Tab på 27 sidor, kontrasten på alla sidor och provet med två lärare på 38 sidor.

**Provas inte här**
- Den riktiga webbplatsen och det riktiga projektet. Allt är kört lokalt med påhittade elever.
- De 41 functions-tester som rör annat än elevkonton, roller och Live.
- Hela emulatorguiden kopierad som ett enda block. Delarna är körda en i taget, 98 av 100 tester gröna. De två röda finns i
  `functions-teacher-accounts`, som guiden säger ska köras för sig.

### Kända begränsningar

- **Långsamt nät vid utloggning.** Det som inte har sparats inom tre sekunder går förlorat. Läraren får veta det vid nästa inloggning i
  samma webbläsare.
- **En rättning som fastnar på vägen.** Om den fastnar 20–30 s och en annan lärare under tiden rättar samma elev, kan den senare
  rättningen ersättas av den äldre. Den första läraren får beskedet "Allt hann inte sparas". Fallet är framkallat med en proxy och inte
  provat på `main`.
- **Felmeddelanden på engelska.** Många fel på lärarsidan visar fortfarande Firebases egen text.
- **En elev loggar in direkt efter en lärare.** Hinner eleven logga in innan sidan har laddats om kan nästa lärare få "Nätverksfel" tills sidan
  laddas om för hand. Det är hittat i koden och inte framkallat.
- **Markören** hamnar överst på sidan när en elev har tagits bort. Se småfelen.
- **Läxor** använder fortfarande webbläsarens egen fråga om man lämnar sidan mitt i en uppladdning.
- **Äldre Safari:** bakåtknappen kan hoppa över en sida efter att läraren har valt att stanna kvar.
- **Klassens sparade kopia** kan i sällsynta fall visa en äldre version en kort stund.
- **"Följ klassens inställningar":** tar det mer än 5 s att spara visar elevens ruta det gamla valet tills den öppnas igen.
- **Utan nät** kommer beskedet om en utebliven sparning först när nätet är tillbaka.
- **Live-raden på Hem** visar klassens id för en match utan sparade klassnamn, om läraren saknar klassen.
- **Elevsidan** ingår inte. Några knappar i spelen har för låg kontrast, och provspelet i Hitta rätt! använder webbläsarens egen fråga.
- **Märket "att rätta"** ändras först vid nästa sidbyte när man stänger, öppnar igen eller raderar ett provtillfälle.
- **Konsolen vid inloggning:** fel 2 ovan, i `src/pages-varld.js:77`.
- **Två skript för förhandsvisningen** väntar på #1048.
