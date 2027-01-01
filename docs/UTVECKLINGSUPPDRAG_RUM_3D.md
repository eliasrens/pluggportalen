> **Vad gäller före vad:** "ELIAS BESLUT" (sista avsnittet i tillägget längst ner) gäller före allt annat, senare avsnitt i tillägget gäller före tidigare, och hela tillägget gäller före uppdraget.

# UTVECKLINGSUPPDRAG: MITT RUM I 3D – MÖBLERA, GÅ IN OCH TJÄNA RUMSTID

Spara som `docs/UTVECKLINGSUPPDRAG_RUM_3D.md` och gör en epic med sub-issues (A–H, §9).
Kontrollerat mot `main`, commit `f2daf1f0`, 30 december 2026.

**Skissen** `rum-3d-skiss.html` skickas med av Elias. Spara den som `docs/rum-3d/skiss.html` och **spela den först**.
Elias har provat den och vill ha den känslan: utseendet, möbleringen, att gå in och rumstiden. Den är en skiss i ett enda
dokument med en äldre three-version. Ta idéerna, måtten och formerna, men bygg i husets struktur.
Där skissen och texten skiljer sig gäller texten.

---

# 0. LÄS FÖRST

**Målet i en mening:** Eleven öppnar sitt rum i 3D, möblerar det snett uppifrån som i The Sims, går in med sin egen
avatar, och tjänar in sin tid där genom att plugga.

**Fyra principer när något är oklart:**
1. **Inget som eleven äger eller har byggt får försvinna.** Dagens rum i 2D finns kvar och ändras aldrig av 3D-rummet.
2. **Husen är som de är.** Utsidan, byn och gården byggs inte om. Bara insidan blir 3D.
3. **Plugget kommer först.** Rummet är en belöning. Läraren bestämmer om tiden gäller.
4. **Det ska flyta** på elevernas HP-bärbara med inbyggd grafik. Minecraft Education hackar lite på dem.

**Bygg klart utan att stanna.** Är något oklart: välj enligt principerna, bygg vidare och skriv valet i QA-rapporten under
**"Val vi gjorde åt dig"**. Epicgrenen ska fungera efter varje sub-issue. **Merga inte till `main`** och deploya inte.
Det gör Elias när han har provspelat. Behövs nya säkerhetsregler, skriv det överst i rapporten: de måste deployas separat.

**Återanvänd** `src/tre/` (three-laddaren, figuren fram och bak, geometrin, nivåvakten, skärpan), helskärmsramen och
lärdomarna i QA-rapporterna för 3D-Gruvan och Havshoppet. Är Havshoppet inte mergat, utgå från dess epicgren.

---

# 1. Så hänger det ihop med dagens rum

- På rummets sida finns en knapp **"Öppna i 3D"**. Dagens 2D-rum är kvar bakom samma sida, och är reserv när 3D inte går.
- **Samma ägodelar:** `ownedItems`, `ownedCounts`, rummen (`getRooms`), rumsstorleken, `paletteId` och husdjuren. Inget köps
  två gånger, och shoppen är oförändrad.
- **Egen möblering för 3D.** Ett 2D-läge i procent går inte att översätta rättvist fram och tillbaka. Spara därför 3D:s
  placeringar för sig, till exempel `room.tre` och `extraRooms.<n>.tre`:
  `{ v: 1, saker: { "<nyckel>": { x, z, r } | { vagg, u, y } }, golv }`. Skriv med dot-path så att `placements` aldrig rörs.
- **Första gången** möbleras 3D-rummet automatiskt efter 2D-rummet: samma saker, ungefär samma ordning från vänster till
  höger och bakifrån och fram, utan att något krockar. Det som inte får plats ligger i lådan. 2D-rummet läses men ändras inte.
- **Väggfärgen är gemensam** med dagens palett, eftersom grundrummets palett också är husets färg. Golvet väljs för 3D.
- **Extra rum:** dörren leder till nästa rum. Ett litet rum har halva golvet, som i dag.
- **Besök:** klasskamraters rum visas i 2D som i dag. Besök i 3D kommer senare.

---

# 2. Möblera

Som i skissen, med det här som krav:

- **Kameran** är snett uppifrån. Man snurrar genom att dra på tom yta eller med knappar, och zoomar med hjul, knappar eller två fingrar.
  Väggarna närmast kameran försvinner.
- **Hela rummet ska synas** ovanför lådan när man öppnar, på 1366 × 768 och på mobil. I skissen hamnar ett hörn bakom lådan.
- **Rutnät** på en halv enhet. Dra en sak från lådan, eller klicka så hamnar den på en ledig plats. Grön platta när den får plats,
  röd när den inte gör det. Släpper man på rött går den tillbaka.
- **Vrid** (knapp och R), **lägg i lådan** (knapp och Delete) och **ångra** i 40 steg. Texten är "Lägg i lådan", aldrig "Ta bort":
  saken är elevens och försvinner inte.
- **Lådan visar bara det eleven äger,** med antal kvar. Längst bak finns "Fler saker i shoppen".
- **Mattor** ligger under möbler. **Småsaker** kan stå på bord, hyllor och byråer, och följer med när möbeln flyttas.
  **Väggsaker** dras längs väggarna.
- Det ska alltid gå att gå från dörren till mitten av rummet. Blockeras vägen visas en vänlig rad, men inget stoppas.
- Sparas automatiskt en stund efter senaste ändringen och när man lämnar, med samma skydd för delade datorer som i läxorna.

---

# 3. Gå in i rummet

- Eleven går med sin **egen avatar och sina kläder**, fram och bak, med samma styrning som i 3D-Gruvan: pilar eller WASD, mellanslag för
  hopp, knappar på pekskärm.
- **E använder saken man står vid.** Sitta i soffa, fåtölj, stol och säng. Tända och släcka lampor och TV:n **var för sig**.
  Bara saker som har en funktion visar "Tryck E".
- **Husdjuren går omkring** i rummet, som platta figurer precis som avataren. De följer dagens regler för vilket rum de bor i.
  Man kan klappa dem. Matning, namn och kläckning sköts i 2D-rummet tills vidare.
- Möbler och väggar mellan kameran och figuren blir osynliga.
- Dag och kväll väljs med en knapp. På kvällen lyser lamporna, högst tre samtidigt av prestandaskäl.
- Mat på fat är dekor i 3D. Att ta en tugga görs i 2D.

---

# 4. Rumstid

**Tanken:** eleven kan inte sitta i rummet hela lektionen, utan tjänar in sin tid genom att plugga.

- Tiden går **bara inne i 3D-rummet**, både när man möblerar och går runt. 2D-rummet, shoppen, byn och gården kostar ingen tid.
- **Varje dag börjar med 5 minuter.** Sedan tjänar man **10 sekunder per Pluggmynt** man fått den dagen för övningar, Läsresan,
  ämnesläsning, Ekvationsresan och läxor. Räkna fram det ur dagens kvitto (`myntDag/{dag}`), så behövs ingen ny intjäning någonstans.
  Gåvor från gårdsdjuren ger ingen tid.
- **Högst 20 minuter per dag.** Sparas inte till nästa dag.
- **Klockan syns alltid.** Den blir röd vid 30 sekunder, och en lugn rad säger till vid 1 minut.
- **När tiden är slut** pausas rummet, allt sparas, och rutan säger: "Rumstiden är slut. Ditt rum väntar på dig." Där finns knappar till
  *Läxor* (om det finns en), *Plugga* och *Mitt rum i 2D*.
- **Snabb påfyllning:** i samma ruta kan man räkna gångertal, som i skissen. Varje rätt skrivet svar ger 10 sekunder, högst 5 minuter per
  dag, och inga mynt. Använd `tabellKalla`, och talen 2–9.
- Klockan står still när man räknar, när fliken är dold och när rutan är öppen.
- **Använd tid** sparas per dag i `studentData` (till exempel `rumstid: { dag, anvant, snabb }`), högst en skrivning i minuten och när man
  lämnar. Tiden är en vänlig gräns, inte en säkerhetsfunktion. Bygg inget serverskydd för den, men den ska fungera efter omladdning
  och när flera elever delar dator.
- Alla tal (5, 10, 20 …) ligger i en fil.

## 4.1 Läraren styr
Per klass, vid *Mitt rum* bland spelen och delarna under **Vad eleverna ser**:

| Val | Betyder |
| --- | --- |
| **3D-rum: av / på** | Av är standard. Då ser klassen bara dagens rum |
| **Rumstid: på / av** | På är standard. Av betyder att eleverna får vara i rummet utan klocka |
| **Fri rumstid just nu** | *15 min · 30 min · Resten av dagen*. Klockan stannar för hela klassen och stängs av sig själv sedan |

- **Fri rumstid ska gå att starta med högst två klick från Hem**, och syns där så länge den pågår: "Fri rumstid i 4B till 13.45 · Stäng av".
- Eleven ser "Fri rumstid till 13.45" i stället för klockan. Ändringen märks inom en minut utan att sidan laddas om. Den använda tiden
  ökar inte under tiden.
- **Fokusläge, veckoschema och prov går alltid före.** Är rummet låst i dag är 3D-rummet också låst, även vid fri rumstid.
- Går eleven i flera klasser räcker det att en klass har 3D-rum på eller fri tid.
- `firestore.rules` räknar upp vilka fält ett årskurskonto får ändra på en klass. Lägg till det nya fältet där, med kontroll av formen och
  tester.

---

# 5. Möblerna i 3D

**Det här är det stora jobbet.** Räkna först upp **allt som kan stå i ett rum**: möbler och dekor i shoppen (cirka 60), köket (12), matplatsen (8),
maten (10), jul, Halloween, mystery, pokaler från Hitta rätt! och ägg. Det är ungefär 100 saker. Skissen har 23 av dem.

- **Stilen i skissen:** rundade former, dagens färger, mörk kontur (`#3B3350`). En sak ska kännas igen direkt från shoppens bild.
- **Varje sak är data:** ett recept av lådor, cylindrar och kulor i en liten fil per grupp, som slås ihop till högst tre ritanrop. Inga
  modellfiler.
- Varje sak anger yta, höjd, och om den är matta, väggsak, småsak eller bord, och om den lyser eller går att sitta på.
- **En sak utan 3D-recept får aldrig försvinna.** Den visas som en platt, stående bild av dagens konst och ligger i lådan som vanligt. Då kan 3D-rummet
  fungera från första dagen, och nya saker i shoppen går aldrig sönder. Ett test visar vilka som saknar recept.
- **Gör dem i den här ordningen:** sovrum och vardagsrum, vanlig dekor, kök och matplats, badrum, mat, sedan säsong och mystery.
- Gör `preview/rum-3d-mobler.html` som visar alla saker bredvid dagens bild, så att Elias kan jämföra.

---

# 6. Prestanda

- Mål: **minst 40 bilder/s** på inbyggd grafik i 1366 × 768 med **40 saker** i rummet, och aldrig under 25.
- Högst **120 ritanrop** med 40 saker. Lika saker delar geometri.
- Skuggorna räknas om **bara när något flyttas**, som i skissen. På Låg finns inga skuggor och inga konturer på småsaker.
- När inget rör sig ritas färre bilder i sekunden, så att fläkten inte går igång.
- Högst **60 saker** i ett 3D-rum. Över det säger lådan till.
- Klarar datorn inte det, eller saknas WebGL, öppnas 2D-rummet med en kort förklaring. Där gäller ingen rumstid.
- Allt laddas med `import()` och hamnar inte i bootgrafen (#271). Tio öppningar får inte öka antalet geometrier eller texturer.

---

# 7. Tillgänglighet

- Allt går att göra med tangentbord: välj sak i lådan, flytta med pilarna, vrid med R, bekräfta med Enter.
- `prefers-reduced-motion`: kameran hoppar i stället för att glida, och figuren gungar inte.
- Rött och grönt vid placering kompletteras med en symbol.

---

# 8. Tester och QA

**Node-tester:**
- 2D-rummets `placements` är identiska före och efter att 3D-rummet har använts.
- Automatisk möblering: 200 slumpade 2D-rum ger inga krockar, och varje sak finns i rummet eller lådan, aldrig två gånger.
- Antalet utställda saker är aldrig större än antalet ägda.
- Rumstid: 5 minuter vid start, 10 sekunder per mynt, taket, dygnsskifte i svensk tid, omladdning och byte av elev.
- Lärarens val: av, på, fri rumstid som går ut, två klasser, och att fokusläge och prov alltid vinner.
- Regler: årskurskonto får ändra det nya fältet för sina klasser, och inget annat nytt.

**QA-rapport** `docs/QA-RAPPORT-rum-3d.md`:
- Från ett vanligt 2D-rum till möblerat 3D-rum, gå in, sitta, tända, tiden tar slut, plugga, tillbaka.
- Läraren startar fri rumstid medan en elev är i rummet, och den går ut.
- Extra rum, litet rum, rum med 40 och 60 saker, och en sak utan recept.
- Tangentbord, mus och (emulerad) pekskärm. Skärmdumpar i dator- och mobilformat.
- Bilder per sekund och ritanrop, med vilken dator det mättes på. Skriv tydligt vad som **inte** är provat.

---

# 9. Sub-issues

- **A – Data:** 3D-placeringarna, automatisk möblering och reservbilden för saker utan recept (§1, §5).
- **B – Rummet och möbleringen,** med skissens 23 saker (§2, §6).
- **C – Gå in,** med avatar, husdjur och saker man kan använda (§3).
- **D – Rumstiden** (§4).
- **E – Lärarens val och fri rumstid,** med regler (§4.1).
- **F – Möbler, del 1:** vardagsrum, sovrum, dekor, kök och matplats.
- **G – Möbler, del 2:** badrum, mat, säsong, mystery och pokaler.
- **H – QA-rapport, `docs/RUM-3D.md`, DATAMODELL.md och finputs.**

A–E ger ett rum som går att använda. F och G kan fortsätta efteråt, tack vare reservbilden.

**Till Elias när det är klart:** en kort sammanfattning på svenska: vad som är klart, vad som är kvar, hur han provar (länk eller kommando),
"Val vi gjorde åt dig", och vad han bör känna efter: är tiderna lagom, är det lätt att möblera och flyter det på en elevdator?

**Bygg inte nu:** hus, by eller gård i 3D, besök i 3D, flera elever i samma rum, Klasscentrets rum i 3D eller nya möbler i shoppen.


---

# TILLÄGG från Barista-assistenten (2026-12-30)

Kontrollerat mot koden: `getRooms`, `saveRoomAt` (dot-path per fält) och `myntDag/{dag}` finns som uppdraget säger. Skissen är öppnad:
möblering och "Gå in i rummet" startar utan fel.

1. **Ordning:** bygget utgår från `main` när Havshoppet (#965) är släppt. **Del E (lärarens val)** byggs i den nya lärarsidan (#985,
   sidan "Vad eleverna ser" och Hem), inte i den gamla. A–D rör inte lärarsidan och kan byggas före.
2. **Mynt som ger tid:** kvittots källor `ovning`, `lasresa`, `amnes`, `ekv` och `laxa`. `gard` räknas inte.
   Prov-, Live- och Mattematchenmynt finns inte i kvittot och ger alltså ingen tid. Skriv det i rapporten.
3. **`normalizeRoom` och andra ställen som läser rummet** måste släppa igenom `tre`, och inget i 2D får skriva hela `room`.
   Testa att gamla flikar med gammal kod inte raderar `tre`.
4. **Regler:** det nya klassfältet kräver regeldeploy FÖRE merge till main (merge lägger ut appen direkt).
5. **Prestanda provas tidigt:** B avslutas med en mätning på inbyggd Intel-grafik med 40 saker. Möbeldelarna F och G börjar
   först när den är godkänd.
6. **Three.js** laddas från projektets egen kopia genom `src/tre/`, aldrig från nätet som i skissen.
7. Alla tester med minnes- och tidsgräns, och högst två webbläsare samtidigt på datorn.

---
# ELIAS ÄNDRING (2026-12-30) – GÄLLER FÖRE §4 OCH §4.1 I UPPDRAGET

Elias ord: "Jag tycker att det kan vara mer att det kanske ska att man tjänar in tid så utan det är mer ett läge man kan
aktivera typ bara för att annars är det att det är oftast kommer att vara på så att jag får hålla på där med fritid och så vidare"

- **Ingen klocka från början.** Är 3D-rummet på för klassen får eleverna vara där fritt.
- **Rumstid är ett läge som läraren kan slå på** per klass (av är standard). Då gäller §4: tiden går och tjänas in genom plugg.
- **"Fri rumstid just nu" (15 min, 30 min, resten av dagen) byggs inte**, och inte heller raden om det på Hem. Vill läraren ge fri
  tid slår den av Rumstid. Ändringen märks hos eleven inom en minut, utan omladdning.
- Lärarens val blir två reglage vid Mitt rum: **3D-rum av/på** (av är standard) och, när det är på, **Rumstid av/på** (av är standard).
- Fokusläge, veckoschema och prov går fortfarande alltid före.
- Med Rumstid av skrivs ingen `rumstid` och ingen klocka eller påfyllning syns.
- Går eleven i flera klasser: 3D-rummet är på om en klass har det på, och klockan gäller bara om alla de klasserna har Rumstid på.
- 10 sekunder per mynt behålls som startvärde, i filen med tal.

---
# ELIAS TILLÄGG: HÖGST 5 DJUR FRAMME (2026-12-30) – GÄLLER FÖRE §1 OCH §3

Elias ord: "borde kanske också införa en maxgräns av djur framme samtidigt? typ 5 i ett rum... Så alla stuvas undan så får
eleven lägga ut det i det nya"

- **Högst 5 djur framme samtidigt i varje 3D-rum.** Bråkdraken räknas som ett djur. Talet ligger i filen med tal.
- **Första gången är inga djur framme.** Alla ligger i lådan under en egen flik, "Djur", och eleven väljer själv vilka som ska
  ut. En vänlig rad förklarar: "Dina djur väntar i lådan. Välj upp till 5 som ska vara här."
- Är det fullt säger lådan: "Det får plats 5 djur. Lägg tillbaka ett först." Inget djur försvinner eller byts ut av sig självt.
- Ett djur kan bara vara framme i ett 3D-rum i taget.
- Valet sparas i 3D-rummets egna uppgifter (`tre`), aldrig i 2D:s rum- eller undanlagt-läge. **Dagens 2D-rum ändras inte**, och
  djurens mat, trivsel och namn påverkas inte av att de ligger i lådan. Detta ersätter "de följer dagens regler för vilket rum de bor i".
- Test: elev med 0, 5, 6 och 30 djur; 2D-rummets djur är identiska före och efter.

---
# ELIAS ÄNDRING: TOMT 3D-RUM FÖRSTA GÅNGEN (2026-12-30) – ERSÄTTER "Första gången" I §1

Elias ord: "alla möbler bör också ligga i lådan första gången efter uppdateringen"

- **Den automatiska möbleringen byggs inte.** Första gången är 3D-rummet tomt, med väggfärg, golv, dörr och fönster. Alla möbler,
  dekorsaker och djur ligger i lådan, med rätt antal, och eleven möblerar själv.
- En vänlig rad första gången: "Välkommen till ditt rum i 3D! Alla dina saker ligger i lådan. Dra ut dem och möblera som du vill."
- Lådan ska vara lätt att hitta i även med många saker: flikar per sort och antal kvar på varje sak.
- **Dagens 2D-rum ändras inte.** Möblerna står kvar där.
- Testet med 200 slumpade 2D-rum ersätts av: allt eleven äger finns i lådan första gången, inget två gånger och inget saknas, och
  `placements` i 2D är identiska före och efter.

---
# ELIAS RIKTNING: 3D ERSÄTTER 2D-RUMMET (2026-12-30) – ERSÄTTER "2D finns kvar bakom samma sida"

Elias ord: "Tänker vi ska byta ut till 3D rummen helt"

**Målet:** Mitt rum är 3D-rummet. Bytet görs i två steg (förslag från assistenten, väntar på Elias ja):
1. **Provperiod:** läraren slår på 3D per klass. 2D finns kvar tills allt nedan fungerar i 3D och det är provat på en elevdator.
2. **Bytet:** 3D för alla. Knappen till 2D och reglaget "3D-rum av/på" tas bort. Rumstid av/på finns kvar.

**Måste finnas i 3D före steg 2**, eftersom det i dag bara görs i 2D-rummet: mata, klappa, namnge och kläcka djur, ta en tugga av maten,
Bråkdraken, pokaler och ägg, extra rum, fönsterval, och **besök hos klasskamrater**. Inventera i del A om det finns mer.
**Reserv:** dator utan WebGL eller för låg fart får en enkel visning i 2D, så att ingen elev blir utan rum. Den går inte att välja själv.
**Uppgifterna i 2D** (`placements` m.m.) raderas inte vid bytet.

---
# ELIAS BESLUT (2026-12-30) – SLUTLIGT, GÄLLER FÖRE ALLT OVANFÖR

Elias ord: "Alltså det bör vara fler rum som man kan gå emellan ba att det är 3D, det är ett måste. Men tänkte hela pluggporten
ska ha denna uppdatering, för det kommer funka det vet jag. Men att vi sparar 2Drummen på git så jag kan säga till dig ifall vi ska gå tillbaka"

- **Alla får 3D-rummet samtidigt.** Ingen provperiod per klass, ingen knapp "Öppna i 3D" och inget reglage "3D-rum av/på".
  Rumstid av/på per klass finns kvar (av är standard).
- **Flera rum är ett måste i första versionen.** Eleven går genom dörren till nästa rum och tillbaka, med alla rum hen äger, även små rum.
  Bara rummet man är i (och det man är på väg till) är laddat. Möbleringsläget kan också byta rum. En sak eller ett djur finns i ett rum i taget.
- **Allt som bara görs i dagens rum ska finnas i 3D före släppet:** mata, klappa, namnge och kläcka djur, äta mat, Bråkdraken, pokaler, ägg,
  fönsterval och besök hos klasskamrater (bara titta och gå runt). Inventera i del A.
- **2D-rummet tas bort ur appen men sparas i git:** taggen `rum-2d-sista` på sista main-committen före merge (görs av assistenten vid släppet).
  Skriv i `docs/RUM-3D.md` exakt hur man går tillbaka.
- **Vägen tillbaka ska fungera på riktigt:** 2D:s uppgifter (`placements` m.m.) raderas eller ändras aldrig av 3D. Test: använd 3D, kör sedan den gamla
  koden mot samma elev, och 2D-rummet ser ut som före. Saker som köpts under tiden ligger i 2D:s låda.
- **Svaga datorer** får läget Låg (inga skuggor, färre konturer, lägre upplösning). Går 3D inte alls visas en vänlig ruta, och shoppen, byn och gården
  fungerar som vanligt.
- **Före släppet:** Elias provar på en elevdator, och regler deployas före merge. Ingen merge utan Elias ja.

**Förtydligande (Elias 2026-12-30: "Man har bara fler rum omman köpt det"):** bara köpta rum finns, precis som i dag (`getRoomCount`). 3D ger inga
nya rum gratis och ändrar inte priset. Den som har ett rum ser ingen dörr till ett annat rum, bara en liten rad i möbleringsläget: "Fler rum finns i shoppen."

**Rum och storlekar är exakt som i dag** (Elias: "som det är nu, se rumsstorlekar osv"). Använd `getRooms`, `getRoomCount`, `getRoomSize` och
`roomUpgradeOrder` i `src/data-room.js` och skriv ingen egen logik:
- Rum 1 är grundrummet och alltid normalstort. Varje köpt rum är ett extra rum, i köpordning.
- Rum köpta som `litet: true` i katalogen har halva golvet. Övriga är normalstora. Halva golvet gäller även i 3D: samma djup, halva bredden.
- Varje rum har sin egen väggfärg och sitt eget fönster. Grundrummets färg är också husets färg.
- Antal, namn, pris och ordning i shoppen ändras inte. Test: varje kombination av köpta rum ger samma antal och storlek i 3D som i 2D.

**Gården ("Baksida & Gården") göms när 3D-rummen släpps** (Elias 2026-12-31: "Ja gör det"). Egen del i epicen, samma släpp som 3D-rummen, inte före.

**Tillägg 2027-01-01:** det blir ingen gård i 3D. Gården förblir gömd, och uppgifterna raderas inte. Alla kläder i 3D (#1031) släpps tillsammans med rummen.

- Göm alla vägar dit: skylten "Till gården", valet under Gå ut, `#/elev/gard` och laggården. Gamla länkar leder till huset. En enda konstant slår på allt igen.
- **Inget raderas eller ändras i `farm`:** odling, skörd, lador och `placedAnimals` ligger kvar.
- Häst, ko och gris som står i hagen eller ladan ska gå att ställa fram i 3D-rummet från lådan, utan att deras plats i `farm` skrivs om. Högst 5 djur framme per rum gäller.
- Matning, trivsel och dagens gåva måste gå att göra helt i 3D-rummet. Kräver någon mat skörd från odlingen: hitta det säkraste sättet att mata utan odling, utan nya priser eller nya sätt att tjäna mynt, och skriv valet i VAL.md.
- Göm frön, lador och annat som bara används på gården i shoppen. Det eleven redan äger ligger kvar.
- Trädgården på framsidan (ute-vyn, `garden`) påverkas inte. Kolla särskilt att "tradgard"-saker som inte är frön fortfarande säljs.
- Test: `farm` är identisk före och efter, och allt fungerar igen när konstanten slås på.

**Sitta och sova** (Elias 2026-12-31: "karaktärerna har ingen sitt animation och en säng borde man kunna sova i"; assistenten fick avgöra storleken). Egen liten del efter djuren (#1018), med i första släppet om den inte försenar det.
- **Sova:** vid en säng visar tipset "Tryck E för att sova" i stället för att sitta. Figuren ligger på rygg med huvudet på kudden, täcket över kroppen, blundar om det går enkelt, andas lugnt och har små "z z z". E, hopp eller en piltangent väcker. Gäller säng, enkelsäng, våningssäng, golvmadrass och hängmatta. Bara utseende: ingen belöning, inget sparas, klockan i Rumstid går som vanligt.
- **Sitta:** figuren ska se ut att sitta: låren framåt och fötterna ner framför sitsen, en mjuk rörelse ner och upp, ingen figur som står i möbeln. Soffa, fåtölj, stolar, pallar och sittpuff.
- Ska fungera **automatiskt för alla figurer**, med kläder och hattar. Inga handritade bilder per figur. Prova enklaste sättet först på tre olika figurer och ta en bild innan det görs för alla.
- `prefers-reduced-motion`: ingen andning och inga rörelser, figuren hamnar direkt på plats.
- Ritanropen håller sig under 120. Blir det inte bra med enkla medel: gör sova, låt sitta vara som nu och skriv varför.

**Ändrad plan för figuren** (Elias 2026-12-31, via assistenten): Elias har sett provet med räven, katten och pingvinen i 3D (#1030) och är nöjd. Alla figurer och kläder byggs i 3D i ett eget epic (#1031, `src/figur3d/`), med leder så att de kan gå, hoppa, sitta och sova.
- "Sitta och sova" görs **inte** med platta figurer. Det görs med 3D-figurerna när #1031 är klar. Kraven ovan gäller annars.
- Figurerna kopplas in i rummet som en egen del (#1029) före bytet (#1021). Resten av arbetet går före.
- En figur eller ett plagg som saknar 3D visas som platt bild, som i dag. Den vägen behålls.
- Djuren är platta. Djur i 3D ingår inte.
