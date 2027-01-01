# QA-rapport: Mitt rum i 3D (epic #1008, slutkontroll #1024)

**3D-rummet fungerar, och inget som eleverna har i dag ändras.** Ingen elevdator är provad. Inget är infört i `main` eller utlagt.

Alla testfiler är körda. En är röd, och den är röd av samma skäl på `main`. En till föll på grund av en inställning hos testaren och är grön utan den ([testerna](#5-testerna)).

**Gäller commit `66a7bf02`.** Det mesta provades på commiten före, och skillnaden är en knapps utseende ([§1](#1-så-testades-det)). Alla kläder i 3D (#1031) kommer in före släppet.
Då görs en kort omkontroll, och [de här talen](#ändras-när-kläderna-kommer-in) byts.

## Innan det läggs ut

Görs av den som sköter utläggningen, i den här ordningen, **efter ditt ja**. Kommandona står överst i [RUM-3D.md](RUM-3D.md#före-merge-till-main) och i [detaljerna](#utläggningen-steg-för-steg).

1. **Reglerna läggs ut före mergen.** Annars kan läraren inte slå på Rumstid.
2. **Taggen `rum-2d-sista`** sätts på sista committen på `main` och pushas före mergen. Den är vägen tillbaka till 2D.
3. Epicen mergas, när kläderna är inne och omkontrollen är klar. Inga functions läggs ut.

## Sammanfattning till Elias

### Klart

- **Rummet** är tomt första gången. Allt eleven äger ligger i lådan. Högst fem djur får plats i varje rum.
- **Det gamla rummet är orört:** av 627 uppgifter var 623 lika efter en hel runda. De fyra andra ändrade eleven själv, med en tugga pizza och ett ägg som kläcktes ([så mättes det](#uppgifterna-i-databasen)).
- **Eleven kan** gå, sitta, sova, tända lampor, äta, sköta djuren, byta kläder, gå till nästa rum och besöka en kamrat.
- **Rumstid** är av från början. Läraren slår på den, och klockan börjar direkt.
- **Farten** klarar målen på en bärbar dator med Intel-grafik.

### Kvar

- **Prova på en av elevernas HP-datorer.** Vi vet inte hur rummet går där.
- Prova med fingret på en riktig telefon eller surfplatta.
- Resten står under [Inte provat](#inte-provat).

### Så provspelar du

Öppna en terminal i projektets mapp, på epicens gren:

```
PORT=4175 node server.mjs
```

Felet `EADDRINUSE` betyder att den redan är igång. Allt är låtsaselever.

1. **[Alva](http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev1)**, tre rum: dra ut en soffa och ett djur. Tryck på **Gå in i rummet**, gå med pilarna och tryck E vid soffan.
2. Tryck på **Gå ut**, gå till klassbyn, klicka på Danas hus och gå in genom dörren.
3. **[Frida](http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev6&tid=1&snabb=30)**, kort Rumstid: gå in, vänta en minut och räkna två tal. **Byt Rumstid i 4B** är lärarens reglage. Efter första klicket står det "Rumstid av" eller "Rumstid på" på knappen i stället.

`?reset` börjar om. Ta bort det ur adressen för att se att allt står kvar. En full låda har [Cleo](http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev3).

### Känn efter

1. **Kameran:** snurrar, lutar och zoomar den lagom?
2. **Gången:** är farten bra, och följer kameran med?
3. **Rumstiden:** är 5 minuter från start, 10 sekunder per mynt och högst 20 minuter per dag rätt?

### Val vi gjorde åt dig

De här märks mest. Alla andra står i [listan](#alla-val-som-märks).

- Det blir ingen gård i 3D. Den förblir gömd, och uppgifterna raderas inte. Det har du bestämt.
- Ett rum rymmer 60 saker. Ägg räknas som djur.
- Saknas ett plagg i 3D visas hela figuren som platt bild, så att inget försvinner.
- En kamrat som inte har möblerat i 3D har ett tomt rum. De gamla möblerna visas inte.
- Högst 20 minuters Rumstid per dag gäller all tid, också den eleven räknar ihop.
- Går 3D inte att visa kommer en ruta med "Försök igen", inte 2D-rummet.

---

# Detaljer

## Utläggningen steg för steg

> **Varning: kommandona ändrar det riktiga projektet.** De körs bara av den som har fått ja till det.

**Reglerna.** Kommandot och varningen står överst i [RUM-3D.md](RUM-3D.md#före-merge-till-main). Det ersätter hela regelfilen, och besöksepicen (#1040) ändrar samma fil. Därför:

- Har den ena epicen redan släppts läggs reglerna bara ut från en version som har bådas ändringar. Den som släpps sist tar in `main` först och lägger ut därifrån.
- Kontrollera före utläggningen att det senaste från `main` är med i `firestore.rules`, och att `validRumstid` finns kvar.
- Lägg aldrig ut en gammal hel regelfil, inte heller på vägen tillbaka.

**Taggen**, direkt före mergen:

```
git fetch origin
git tag rum-2d-sista origin/main
git push origin rum-2d-sista
```

Kommandona är granskade genom att läsas. De är inte körda. Utan taggen fungerar inte [vägen tillbaka](RUM-3D.md#vägen-tillbaka).

## Alla val som märks

- **Rummet**
  - Ägg tar en av de fem djurplatserna.
  - Saker går att vrida men inte att spegelvända. Dörrarna sitter fast.
  - Ett djur byter rum genom lådan, inte genom dörren.
  - De tre första lamporna lyser upp rummet på kvällen. Resten har bara en ljus skärm. Fler ljus gör en svag dator långsam.
  - Kväll och släckta lampor gäller bara i fliken och sparas inte.
- **Djuren och maten**
  - Bråkdraken står helt stilla, och den växer långsammare än i 2D så att den alltid får plats.
  - Hästen, kon och grisen får hö, som är gratis. Skörden från gården ligger kvar orörd.
  - En rätt som äts upp ligger hel i lådan igen, som förut.
- **Figuren**
  - Saknas figuren eller ett plagg i 3D visas hela figuren som platt bild, så att inget plagg försvinner ([vilka plagg](#ändras-när-kläderna-kommer-in)).
- **Besök**
  - En kamrat som inte har möblerat i 3D har ett tomt rum, med en rad som säger det. De gamla möblerna visas inte.
  - Besökaren får sitta, sova och tända lampor. Maten går inte att äta.
- **Rumstid**
  - Högst 20 minuter per dag gäller all tid, också den eleven räknar ihop.
  - Mynt från Prov, Live och Mattematchen ger ingen tid. Gårdsdjurens gåva gör det inte heller.
  - Besök hos en kamrat kostar ingen tid.
  - Går eleven i flera klasser måste alla ha Rumstid på för att klockan ska gå.
  - När tiden är slut kan eleven ändå mata hästen, kon och grisen och hämta gåvan.
- **Svaga datorer**
  - Går 3D inte att visa kommer en ruta med "Försök igen", inte 2D-rummet.
  - Utan 3D går det inte att möblera, sköta djuren eller äta. Shoppen, byn, huset och kläderna fungerar.

Alla val finns med skäl i: [VAL.md](rum-3d/VAL.md) (data, möblering, gåendet, mätningen) och [kameran](rum-3d/val/kamera.md),
[bytet från 2D](rum-3d/val/bytet.md), [djuren](rum-3d/val/djur.md), [figuren](rum-3d/val/figur.md), [maten och pokalerna](rum-3d/val/mat.md),
[besöken](rum-3d/val/besok.md), [Rumstid](rum-3d/val/rumstid.md), [gården](rum-3d/val/garden.md), [resorna](rum-3d/val/resor.md) och möblerna:
[vardagsrum och sovrum](rum-3d/val/f1.md), [kök](rum-3d/val/f2.md), [badrum och mat](rum-3d/val/g1.md), [säsong, pokaler och ägg](rum-3d/val/g2.md).

## Ändras när kläderna kommer in

De här talen gäller `66a7bf02`. De ska bytas efter omkontrollen, och de står bara här och i tabellen i §5.

| Vad | Nu |
| --- | --- |
| Bilder i sekunden, medel, 40 saker (mål: minst 40) | 58,3 som sämst |
| Bilder i sekunden, sämsta sekunden, 40 saker (mål: aldrig under 25) | 53 |
| Ritanrop, 40 saker (mål: högst 120) | 95 som mest |
| Samma tre tal med 60 saker, som är mer än målet gäller | 58,8, 56 och 129 |
| Medel och sämsta sekund med 40 saker och bromsad processor, räknas inte mot målen | 56,2 och 45 |
| Testfiler | Tabellen i [§5](#5-testerna) |
| Figurer i 3D | Alla 42 |
| Plagg i 3D | 33 av 70 |
| Plagg som gör att figuren visas platt | 37: allt som sitter i ansiktet, i handen eller på ryggen |

De 37 plaggen:

- **Ansiktet:** Coola solglasögon, glad mask, runda glasögon, ögonlapp, mustasch, monokel, hjärtglasögon, snorkelmask, stjärnglasögon, mumiebandage, spökmask, rosiga kinder med snöflinga och tomteskägg.
- **Handen:** Ballong, trollstav, träsvärd, blomma, glasstrut, bok, paraply, gitarr, fiskespö, godisklubba, kristalltrollspö, godispåse, häxstav, julklapp och polkagrisstav.
- **Ryggen:** Hjältemantel, févingar, fjärilsvingar, drakvingar, änglavingar, fladdermusvingar, vampyrmantel, tomtesäck och snöängelvingar.

## 1. Så testades det

- **Version:** `9d32e4ab`, provad 31 december 2026 och 1 januari 2027. Jämfört med `main` i `9e32f1d3`. Efter provrundan togs `66a7bf02` in, där bara en knapps utseende är ändrad (`src/styles/65-rum-3d.css`, `src/styles.css` och ett nytt test). På den koden kördes alla 50 testfiler som börjar på `rum3d-` om, och knappen provades i fem skärmbredder. Där kördes också en hel runda i provappen igen, alla plagg i panelen Kläder och Rumstiden mot emulatorn.
- **Dator:** en bärbar med Intel Core i5-12450H, 16 GB minne, Linux och Chrome 159 utan fönster. Den inbyggda Intel-grafiken ritade, om inget annat står.
- **Mus, tangentbord och finger** skickades av skript till webbläsaren. Pekskärmen är efterliknad, 390 × 844.

| Ord | Betyder |
| --- | --- |
| Provappen | Hela appen, med en låtsasdatabas i webbläsaren. `preview/preview-rum-3d-app.html` |
| Emulatorn | En testdatabas på datorn med de riktiga reglerna och serverns kod, och ett påhittat projekt |

### Hittat och rättat

- **Knappen "Tryck E: sätt dig" var tom i smala fönster**, högst 700 px, till exempel halva skärmen. Rättad i #1044. Provad efteråt i 390, 640, 683, 720 och 1366 px med mus och tangentbord, och i 390 px med finger: texten syns, och klick, E och finger fungerar.
  Ett långt djurnamn får plats eller kortas med tre punkter, och knappen står still under musen.

### Inte provat

- Elevernas HP-datorer och Chromebooks.
- Riktig telefon, surfplatta eller pekskärm. Safari och Firefox. Skärmläsare.
- Det riktiga Firebase-projektet.
- Ljudet när eleven äter: ingen har lyssnat på det.
- En riktig lektion med många elever samtidigt.
- Att skicka draken på guldjakt från 3D-rummet i appen. Serverns del är provad i testerna.
- Samma elev på två olika datorer samtidigt. Två flikar i samma webbläsare är provade.
- Vägen tillbaka från en övning till rummet med klick. Skriptet hittade inte knappen och bytte adress.
- En nätkabel eller ett wifi som försvinner. Nätet stängdes av med webbläsarens egen avstängning. Raden om att rummet inte är sparat är sedd i provappen, inte där.
- Webbläsarens egen bakåtknapp. Skriptet gick bakåt i webbläsarens historik, och det är samma sak för appen.
- En riktig dator utan WebGL. Skriptet stängde av det.
- Klassvyn hos läraren, där elevernas figurer och färger syns. Listan den läser har test.
- Varför minnet ökade med 1,4 MB när rummet öppnades elva gånger i rad.

## 2. Provrundan

Provappen, 1366 × 768, om inget annat står. Allt i tabellen är godkänt, så långt det provades.

Startläget, till exempel 30 djur eller ett fullt rum, lades in i databasen före provet. Sedan styrde skriptet appen som en elev, med mus, tangenter och finger.
Där själva handlingen var **efterliknad** står det i raden, och då står den också under [Inte provat](#inte-provat).

| Prov | Vad som hände |
| --- | --- |
| Elev med 2D-rum öppnar 3D första gången | Tomt rum. Alla möbler låg i lådan i rätt antal, också de som står framme i 2D |
| Möblera | Dra, vrid, ångra, lägg i lådan, väggfärg, golv och fönster. Allt stod kvar efter omladdning |
| Gå in | Sitta, resa sig, sova, tända och släcka, och genom dörren till nästa rum och tillbaka. Figuren lyfter 0,89 m i ett hopp och landar på golvet igen |
| Maten | Åtta rätter åts upp helt, fyra tuggor var: borta från rummet, hel i lådan. Pizzan och tårtan provades tidigare, i #1019 |
| Djuren | Ett sjätte djur får nej. Klappa, döpa, hö, gåva (+8 mynt), Mysterymat och magiskt bär. Ett ägg kläcktes. Tecken som `<b>` i ett namn blir vanlig text |
| Kläder | Keps och halsduk byttes i panelen Kläder och sparades. 14 säsongsplagg på 12 säsongsfigurer visades i 3D i soffan. De låg på figuren från start. Alla 33 plagg som finns i 3D gick att ta på i panelen, på räven |
| Höga hattar i soffa och fåtölj mot väggen | Sju hattar på räven och fyra på elefanten, pingvinen och grodan. Minst 43 cm till väggen. Hattarna låg på figuren från start |
| Besök | Klick på Danas hus i byn och in genom dörren till 3D-rummet. Dana: gå, sitta, sova och lampor, noll skrivningar, och omladdning fungerar. Bilal: "har inte möblerat i 3D än". Emil: låst. En elev i en annan klass: tillbaka till byn |
| Resor | Med klick: eget hus, rummet, **Gå ut**, skylten till byn, Danas hus och Danas rum. Sedan bakåt i historiken hela vägen hem, in i rummet och ut igen. Snabbt ut och in provades genom att skriptet bytte adress |
| Rumstid, mynten efterliknade | Provappens knapp **Byt Rumstid i 4B** slog på. Klockan gick till noll av sig själv, med förkortad tid. Fel svar gav inget, två rätt gav 20 sekunder. Skriptet lade in tre mynt i dagens kvitto, och det gav 30 sekunder. Riktiga mynt provades mot emulatorn. Omladdning gav ingen tid tillbaka. Av igen: klockan försvann och inget mer skrevs. Lärarens egen sida provades mot emulatorn |
| Litet rum, fullt | Går att gå in, med tipset "Det är trångt här" |
| 40 och 60 saker | Går att öppna och gå in. Sak 61 får nej |
| Sju rum | Alla går att byta mellan. Tre fåtöljer gick att ställa ut, inte fler än eleven äger |
| 30 djur | Alla ligger i lådan. Fem får plats |
| Sak utan recept | Visas som ett paket med frågetecken. Tolv sådana i ett rum, ingen försvann |
| Delad dator | Alva loggade ut med något osparat, för att låtsasdatabasen nekade. Båda loggade in med namn och lösenord. Bilal såg inget av det. När Alva loggade in igen sparades det |
| Två flikar, efterliknat i provappen | Skriptet lade in en annan fliks ändring i databasen medan rummet stod öppet. Bådas ändringar fanns kvar efter omladdning |
| Tappat nät, efterliknat i provappen | Låtsasdatabasen nekade, och svarade sedan inte alls. "Inget försvinner. Vi försöker igen." Det sparades när den svarade igen, också efter omladdning |
| Utan WebGL, efterliknat | WebGL stängdes av med ett skript i sidan. Rutan "går inte att visa på den här datorn" med vägar vidare, dator och mobil, och på besök |
| För långsam dator | Chrome ritade på riktigt utan grafikkort, och skriptet snurrade på rummet hela tiden. I 1920 × 1080 med 60 saker kom rutan "Datorn orkar inte" efter ungefär 20 sekunder. "Försök igen" öppnade rummet |
| Smala fönster, 390 och 683 px | Djurens panel, drakens panel, menyn Verktyg, Måla om, Nytt hus, Trädgård, Kläder och rumstidens klocka. Inget hamnar utanför skärmen och ingen knapp är tom |
| Efterliknad pekskärm | Dra ut en soffa, nypa, gå med plattan, och knappen "Sätt dig" |
| Namnskyltar på mobil | Går att läsa på nivåerna Mellan och Hög. Skriptet valde Hög |

**Appen mot emulatorn**, med de riktiga reglerna, serverns kod och påhittade konton som loggar in på riktigt. Kördes på `9d32e4ab`. Raderna om att Rumstiden tar slut, Plugga, Rum 2, två flikar och avstängt nät kördes på `66a7bf02`. Skillnaden är bara knappens stil och ett nytt test:

| Prov | Vad som hände |
| --- | --- |
| Elev med 2D-rum loggar in | Tomt 3D-rum. Soffa, säng, hund och drake ställdes ut och sparades. 2D-möblerna låg kvar som förut |
| Bråkdraken | Panelen visar rätt nivå och stjärnor. Nytt namn sparades av servern, och skylten i rummet och Bråkresan visade det direkt |
| Shoppen | En fåtölj kostade 150 mynt och låg i lådan. Extra rum kostade 250, och knappen Rum 2 fanns direkt |
| Lärare och elev i var sitt fönster | Läraren slog på Rumstid, och elevens klocka började utan omladdning. Av igen: klockan försvann |
| Rumstiden tar slut | Nästan all tid var använd från start. Klockan gick från 0:23 till noll av sig själv, och rutan "Rumstiden är slut" kom |
| Plugga och få mer tid | Eleven klickade **Plugga** i rutan och gjorde övningen Para ihop utan fel. Den gav 32 mynt. Tillbaka i rummet stod klockan på 5:18. 32 mynt ger 320 sekunder. Skriptet bytte adress på vägen tillbaka, för det hittade inte knappen |
| Rum 2 | Köpt för 250 mynt, bytt till och en bokhylla utställd. Den låg i databasen och stod kvar efter omladdning. Rum 1 var fortfarande tomt |
| Två flikar, samma elev | Flik 1 ställde ut en soffa och en fåtölj, flik 2 en säng och en lampa. Alla fyra fanns i databasen, och i båda flikarna efter omladdning. Sedan vred flik 1 soffan medan flik 2 lade sängen i lådan, och båda ändringarna blev kvar. Flik 2 visade inte soffan från flik 1 förrän den laddades om |
| Avstängt nät | Nätet stängdes av med webbläsarens egen avstängning i flik 1. Ett matbord som ställdes ut syntes i rummet men inte i databasen. När nätet kom tillbaka var det sparat inom en sekund. En säng som ställdes ut utan nät, med omladdning direkt när nätet var på, sparades också. Raden om att rummet inte är sparat hann inte synas: den kommer efter åtta sekunder, och provet väntade fem |
| Elevens gamla uppgifter efteråt | Bara mynten och drakens namn var ändrade, för att eleven köpte och döpte om |

### Uppgifterna i databasen

En hel runda i provappen med möblering, gång, en tugga pizza, besök, resor och omladdning. Av de 627 uppgifter som fanns före var 623 lika efteråt. Fyra ändrades:

- Antalet tuggor på pizzan gick från 2 till 3, för att eleven åt.
- Tre uppgifter om ett ägg ändrades, för att det kläcktes: djurets art, tiden och hur stort djuret är.

Ingen av de 85 uppgifterna om 2D-rummet och ingen av de 28 om gården ändrades. 24 uppgifter var nya, och alla hör till 3D-rummet.

Hö, gåvor, bär, namn och kläder var inte med i rundan. De provades för sig och ändrade bara det eleven själv gjorde.

| Dator | Mobil |
| --- | --- |
| ![Möblerat rum med lådan under](qa-rum-3d/moblera-dator.webp) | ![Samma rum på mobil](qa-rum-3d/moblera-mobil.webp) |
| ![Räven framför soffan, på dator](qa-rum-3d/inne-dator.webp) | ![Samma plats på mobil, med plattan och Hoppa](qa-rum-3d/inne-mobil.webp) |
| ![Hos Dana, på dator](qa-rum-3d/besok-dator.webp) | ![Hos Dana, på mobil](qa-rum-3d/besok-mobil.webp) |
| ![Rutan när rumstiden är slut](qa-rum-3d/rumstid-slut-dator.webp) | ![Samma ruta på mobil](qa-rum-3d/rumstid-slut-mobil.webp) |

| Första gången | Figuren sover |
| --- | --- |
| ![Tomt rum och full låda](qa-rum-3d/forsta-gangen-dator.webp) | ![Räven med keps under täcket](qa-rum-3d/sover-dator.webp) |

| 60 saker | Datorn orkar inte |
| --- | --- |
| ![Ett rum med 60 saker och fem djur](qa-rum-3d/60-saker-dator.webp) | ![Rutan med Försök igen, Till shoppen och Till byn](qa-rum-3d/orkar-inte-dator.webp) |

## 3. Farten

Mätt för sig på `909ab43f`, 31 december 2026, på datorn i §1 med den inbyggda Intel-grafiken. I slutkontrollen räknades tabellen igenom, men mätningen gjordes inte om.
Rummet hade 40 saker, fem djur och figuren i 3D. Alla tal och hur man mäter: [MATNING.md](rum-3d/MATNING.md).

Alla tre målen klarades. Talen står i [tabellen](#ändras-när-kläderna-kommer-in).

- **Kvällen är tyngst.** En bild tar då upp till 19 av de 25 millisekunder som målet tillåter. Ett svagare grafikkort får problem där först, och då sänker rummet sig till en enklare nivå.
- Ett av tio mätfall mättes om för sig, för något annat tog för mycket av datorn i den hela omgången.

## 4. Acceptansen i epicen, punkt för punkt

| Krav | Svar | Så vet vi |
| --- | --- | --- |
| 3D för alla, utan knapp eller reglage | Ja | Sett i provappen. 2D-rummets kod är borta ur appen |
| Tomt rum första gången, allt i lådan | Ja | Sett. `rum3d-lada.test.js`: 400 slumpade elever, inget borta och inget dubbelt |
| Högst fem djur framme per rum | Ja | Sett med tio och med 30 djur. `rum3d-andra.test.js` |
| Flera rum som i dag, bara köpta | Ja | Sett med tre och sju rum. `rum3d-lada.test.js`: alla 64 kombinationer har samma antal, ordning och storlek som i 2D |
| Rumstid av från början, läraren slår på | Ja | Sett. `rumstid-reglage.test.js`, `rum3d-rumstid-lage.test.js` |
| Allt från 2D-rummet finns i 3D, även besök | Ja, utom det som är valt bort | Sett. Listan med varje sak: [AVPRICKNING.md](rum-3d/AVPRICKNING.md). Bortvalt: spegelvända, flytta dörrar och gå till gården |
| 2D-uppgifterna ändras aldrig | Ja | Alla 85 uppgifter om 2D-rummet var lika efter en hel runda. `rum3d-andra.test.js`: 250 elever med 40 ändringar var. `firestore-rules-rum3d.test.js` mot de riktiga reglerna |
| Minst 40 bilder/s, aldrig under 25, högst 120 ritanrop | Ja, på den här datorn | [Talen](#ändras-när-kläderna-kommer-in) och [hur de mättes](#3-farten). Inte mätt på elevernas datorer |
| En sak utan 3D-recept visas platt och försvinner aldrig | Ja | Alla 114 saker som kan stå i rummet har recept i dag, så den platta bilden syns inte i appen. Den provas i `rum3d-recept.test.js`. En sak som koden inte alls känner igen blir ett paket med frågetecken: tolv sådana sedda, ingen försvann |
| `RUM-3D.md` visar vägen tillbaka till 2D | Ja | [Vägen tillbaka](RUM-3D.md#vägen-tillbaka). Provad i en kopia i #1021 och #1042, inte om här |

## 5. Testerna

Varje testfil i git har körts, på grenen och på `main`. **Inget som fortfarande är rött på grenen är grönt på `main`.**

| Testfiler | Grenen | `main` |
| --- | --- | --- |
| Gröna, en av dem först vid omkörning | 723 | 644 |
| Röda | 1 | 1 |
| Körda i två delar, mäter bara | 1 | 1 |
| Inte körda | 0 | 0 |
| **Summa** | **725** | **646** |

Antal filer, och antal test i dem:

| Grupp | Grenen | `main` |
| --- | --- | --- |
| Vanliga, utan emulator | 507 filer, 7078 test | 432 filer, 6060 test |
| Reglerna i Firestore | 129 filer, 1414 test | 125 filer, 1386 test |
| Reglerna för filer | 1 fil, 14 test | 1 fil, 14 test |
| Reglerna i Realtime Database | 2 filer, 24 test | 2 filer, 24 test |
| Functions | 76 filer, 767 test | 76 filer, 767 test |
| Import av elever och konton | 5 filer, 46 test, ett rött | 5 filer, 46 test, ett rött |
| Inloggning, regler och data i en kedja | 1 fil, 5 test | 1 fil, 5 test |
| Räknare i Prov | 3 filer, 11 test | 3 filer, 11 test |
| Marginalen i Matchdagen | 1 fil | 1 fil |

- Den röda är `test/elevkonto-klient.test.mjs`, samma test på båda sidor. Orsaken står under "Bra att veta".
- Sju test på grenen hoppas över, och ett på `main`. Sex av grenens gäller ett läge i taget: gården gömd eller visad.
- Två test i Functions är märkta som ännu inte gjorda, på båda sidor.
- Fem äldre testfiler har färre test än på `main`. De borttagna testen gällde hur 2D-rummet ritades och möblerades.

Ingen testfil från `main` är borttagen, och 79 är nya i epicen. Reglerna för 3D-rummet (`firestore-rules-rum3d.test.js`) och för Rumstid
(`firestore-rules-rumstid.test.js`) är gröna mot emulatorn.

**Så kördes de:**

- En fil i taget, med högst 3 GB minne, och utan internet.
- Emulatortesterna kördes i kopior av grenen och `main`. Där var projektets riktiga id utbytt mot det påhittade `demo-qa-1024`, så att inget kunde nå det riktiga projektet. Inget annat var ändrat.
- Kommandona i `package.json`, till exempel `npm run test:rules`, kördes inte rakt av, för de saknar `--project`. Samma testfiler kördes i stället för hand.
- Det finns ingen låsfil i git. Paketen är därför de versioner som `npm install` gav den här dagen.

**Bra att veta:**

- **Functions-testerna klarar inte att köras i ett svep med 3 GB.** Emulatorn startar en process per funktion och behåller dem. Minnet tog slut två gånger, efter 28 filer och sedan efter sex. Inget test blev rött av det, och filen som var igång kördes om. Därför kördes de första 34 filerna på grenen i större omgångar, och resten med tre filer i taget. På `main` kördes alla med tre i taget.
- `admin/qa-matchdagen-marginal.test.js` mäter marginalen i Matchdagens regler och ställer inga krav. Den kördes i två delar, för den blev inte klar i ett svep på någon sida: på grenen tog emulatorns minne slut, på `main` tiden.
  Alla 18 mätningar är klara, och talen är lika på grenen och `main`. En av dem, `lagerMatch`, får nej direkt på båda sidor och ger därför inget mått.
- `test/elevkonto-klient.test.mjs` har ett rött test när den körs direkt efter `importera-elever.test.mjs`, som lämnar kvar klasser i emulatorn. Det är likadant på `main`. Ensam är den grön på båda sidor.
- `test/firestore-rules-matchdagen-namne-919.test.js` föll 8 av 8 på grenen när hela gruppen kördes. Det berodde på en inställning i testarens egen uppställning, inte på koden. Filen räknas som grön.
  - **Så vet vi:** filen kördes om med och utan inställningen: ensam, i en grupp med sju filer och i en med 50. Utan den var alla 8 test gröna varje gång, och med den var alla 8 röda. Alla andra filer i grupperna var gröna båda gångerna.
  - **Felen i loggen:** `4 !== 5`, och sedan `Expected request to fail, but it succeeded.` Filen startar ett admin-skript som lägger till spelare. Felen passar med att skriptet aldrig gjorde det. Skriptets eget felmeddelande sparades inte.
  - På `main` var filen grön både i gruppen och ensam, utan inställningen.
- `laxor-lank-982.test.js` har varit röd ibland på en upptagen dator, också utan våra ändringar. Den här gången var den grön på båda sidor.
- När läraren loggar in skrivs ett fel i webbläsarens logg (`Failed to construct 'URL'`, `pages-varld.js`). Inloggningen fungerar ändå, och läraren ser inget. Det är likadant på `main`.
- I provappen visar drakens panel ett ägg med 0 stjärnor fast draken är stor. Det beror på låtsasdatan: mot emulatorn visar panelen rätt.

## 6. Gården

**Gården är gömd, inget är raderat.** Gamla länkar till gården öppnar huset. Grödorna står still så länge.

**Djuren matas utan odling:** hästen, kon och grisen får hö i 3D-rummet. Det är gratis och tar aldrig slut. Hö en gång om dagen ger +25 trivsel. Ställ ut djuret i rummet och
tryck på **Sköt om**.

**Det blir ingen gård i 3D.** Det har du bestämt. Gården förblir gömd.

**Vill du ändå visa den gamla gården igen:** sätt `GARDEN_SYNS` till `true` i `src/gard-syns.js` och merga. Inga regler eller functions behövs. Stegen: [RUM-3D.md](RUM-3D.md#visa-gården-igen).

Provat med gården påslagen: skylten vid huset, laggården, skörda, så, och mata Rosa med klöver i 3D-rummet i stället för hö. Knappen "Till gården" finns i rutan utan 3D, också på besök.
De 25 testfilerna som guiden räknar upp är gröna också med gården på.

## 7. Dokumenten

- [RUM-3D.md](RUM-3D.md) är läst mot koden: adresserna, sparningen, rutorna, Rumstid och gården stämmer. Alla länkar i den och i `rum-3d/` leder till en fil.
- **Vägen tillbaka** är läst här. Den provades i en kopia av repot i #1021 och #1042. Startgrafen är 100 filer på grenen och 109 på `main`, som guiden säger.
- Tre inaktuella rader är rättade i [DATAMODELL.md](DATAMODELL.md) och [VAL.md](rum-3d/VAL.md): gårdsdjuren i lådan, maten och figuren. I VAL.md står också att felet med snabba resor är rättat.
