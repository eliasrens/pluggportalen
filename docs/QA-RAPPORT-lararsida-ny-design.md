# QA-rapport: lärarsidans nya design (#999, epic #985)

**Läget: arbete pågår.** De fyra emulatorproven är godkända, alla tester mot emulatorn är gröna, och elevens
sidor och projektorvyerna ser ut som förut. Ett fel som kunde förlora data
hittades, är rättat och är provat igen. En ovanlig variant av felet finns kvar, se Kända begränsningar. Allt är inte provat än, se del 3.

| Commit | Vad den är |
| --- | --- |
| `03f72508` | Koden före rättningen av fel 1 |
| `cf8dadb5` | Koden med rättningen av fel 1 (den ligger i `1cb82845` och `cf8dadb5`) |
| `9e32f1d3` | `main`, det som kallas "före" |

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

### Tester mot emulatorn (`cf8dadb5`)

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
- **`importera-elever`, test 14** frågar git om en mapp är ignorerad, och kopian är inget git-repo. Grönt med `GIT_DIR` och `GIT_WORK_TREE`
  mot arbetskopian.
- **`elevkonto-klient`, `deleteStudent`** blir rött om `importera-elever` körs före i samma emulator, eftersom dess klasser ligger kvar.
  Körs alla fem i ett kommando tar node dem i bokstavsordning, och då är det grönt. `main` ger samma resultat i båda fallen.
- **18 regelfiler** blev röda när emulatorns Java-minne på 512 MB tog slut efter ungefär 50 filer. Gröna i en ny emulator med samma gräns.
- **En functions-omgång** med 21 filer nådde minnesgränsen på 3 GB och avbröts. Gröna i mindre grupper med samma gräns.

Importtesterna, de 18 regelfilerna och alla functions-tester kördes utan datorns inloggning (`XDG_CONFIG_HOME` till en tom mapp) och med
alla fem emulatoradresserna satta. Övriga prov är från före den inställningen.

### Bildjämförelsen (`cf8dadb5` mot `main`)

Elevens sidor och projektorvyerna ska se ut precis som förut. Den gamla och den nya versionen visades sida vid sida i samma flik, 1280 × 1000
bildpunkter, med samma data, samma konto och läraren i ljust läge. För varje synligt element jämfördes storlek, plats och hela stilen.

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
- **Brus:** på fyra elevsidor räknades även bildpunkterna. 1–302 skilde, högst 5 steg av 255. När den gamla sidan jämfördes med sig själv
  blev det 283 och 367, lika svagt.
- **Från node** kördes läraren, som skapade, startade och avslutade matcherna, och eleverna som gick med på projektorn. Elevens vy och
  projektorvyerna låg i webbläsaren.
- **Mattematchen** har ingen egen projektorvy, varken förut eller nu. Dess sida på lärarsidan har det nya utseendet.
- **Inte jämfört:** elevens vy i de fyra andra Live-formaten. Kurragömma i 3D under match. Datorn hann inte med, så båda versionerna visade kartan i 2D. Läxor med PDF eller bild.

### Emulatorproven

| Prov | Resultat | Vad som syntes | Kod |
| --- | --- | --- | --- |
| Sex flöden, `test/larare-emulator-999.test.mjs` | Godkänt, 6 av 6 | Alla sex kördes med de riktiga reglerna och functions | `03f72508` |
| 1. Skapa elevkonto | Godkänt | Två konton skapades på Elever, och `adminCreateStudent` kördes två gånger. Den ena eleven loggade in. Ett upptaget användarnamn stoppades med ett tydligt besked | `03f72508` |
| 2. Logga ut direkt från rättningen | Godkänt | Med 0,7 s långsammare skrivningar sparades poäng och kommentar, och utloggningen tog 1,0 s. Med 6 s loggades läraren ut efter 3,0 s | `03f72508`, utloggningen även `cf8dadb5` |
| 3. En hel Live-match | Godkänt | Se nedan | `03f72508` |
| 4. Rättning som årskurslärare | Godkänt | Poäng, kommentar och mynt sparades: 30, 12 och 25. Se nedan om de nekade försöken | `03f72508` |
| Årskurslärarens sidor | Godkänt | 36 adresser öppnades. 0 nekade läsningar och 0 fel i konsolen | `03f72508` |

**Prov 3.** Läraren skapade Snilleblixten för 4A från sidan Ny match och styrde matchen från projektorn, i webbläsaren. Två elever
gick med och svarade **från node**, med appens egna klientmoduler och inloggade som sig själva. De 5 frågorna spelades klart.
Projektorn visade eleverna, rätt andel rätta svar, felsvaret och pallen. Resultatet sparades och syns i historiken. Mynten stämde:
25 till den som hade 5 rätt och 15 till den som hade 3.

**Prov 4, nekade försök.**
- En elev bytte klass medan läraren rättade. Sidan sa "Pluggmynten kunde inte betalas ut till 1 elev – det görs nästa gång du öppnar
  rättningen." Den andra eleven fick sina mynt. När eleven var tillbaka och rättningen öppnades igen betalades mynten ut, en gång.
- Läraren miste klassen medan rättningen var öppen. Sidan sa "Rättningen kunde inte sparas (behörighet). Ladda om sidan.", och
  det sparade värdet var oförändrat.

---

## Del 3. Inte provat

**Ska provas innan rapporten är klar**
- Hitta-provet före och efter, som admin och som årskurslärare. Klicken i inventeringen är räknade, inte klickade här.
- Läsningar på Hem före och efter.
- Tangentbord hela vägen, och färger och kontrast på varje sida i mörkt och ljust.
- Skärmdumpar före och efter på 1920, 1366, 820 och 375 px.
- "Lås klassen" som inte går att spara, i webbläsaren.
- Två lärare efter varandra på alla sidor, inte bara i rättningen.

**Provas inte här**
- Den riktiga webbplatsen och det riktiga projektet. Allt är kört lokalt med påhittade elever.
- De 41 functions-tester som rör annat än elevkonton, roller och Live.
- Elevens egen skärm under Live-matchen i prov 3, eftersom eleverna kördes från node.

### Kända begränsningar

- **Långsamt nät vid utloggning.** Det som inte har sparats inom tre sekunder går förlorat. Läraren får veta det vid nästa inloggning i
  samma webbläsare.
- **En rättning som fastnar på vägen.** Om den fastnar 20–30 s och en annan lärare under tiden rättar samma elev, kan den senare
  rättningen ersättas av den äldre. Den första läraren får beskedet "Allt hann inte sparas". Fallet är framkallat med en proxy och inte
  provat på `main`.
- **Läxor** använder fortfarande webbläsarens egen fråga om man lämnar sidan mitt i en uppladdning.
- **Äldre Safari:** bakåtknappen kan hoppa över en sida efter att läraren har valt att stanna kvar.
- **Klassens sparade kopia** kan i sällsynta fall visa en äldre version en kort stund.
- **"Följ klassens inställningar":** tar det mer än 5 s att spara visar elevens ruta det gamla valet tills den öppnas igen.
- **Utan nät** kommer beskedet om en utebliven sparning först när nätet är tillbaka.
- **Live-raden på Hem** visar klassens id för en match utan sparade klassnamn, om läraren saknar klassen.
- **Elevsidan** ingår inte. Några knappar i spelen har för låg kontrast, och provspelet i Hitta rätt! använder webbläsarens egen fråga.
