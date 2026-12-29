# QA-rapport: Äventyren i 3D, etapp 1 – Gruvan (epic #953, slut-QA #959)

Uppdraget: [`UTVECKLINGSUPPDRAG_AVENTYR_3D.md`](UTVECKLINGSUPPDRAG_AVENTYR_3D.md) (§5, §6 och §9).
Skärmdumpar: [`qa-aventyr-3d/`](qa-aventyr-3d/). Testad i två omgångar: **omgång 1** på `e0943ae7` och **omgång 2** på `baebb2c8`, där väggfelet är rättat.
Allt i rapporten är från omgång 1 om inget annat står. **#960** ändrade pil ner och lade till helskärm: se §9. Det som
står om att vända med pil ner i §1–§8 gäller alltså inte längre.

**Kort:** Gruvan går att spela klart i 3D i båda områdena, och bytet till 2D behåller framstegen. Alla
acceptanspunkter är uppfyllda på utvecklingsdatorn. Felet där figuren tvärstannade mot sneda väggar är
rättat och omprövat (§6). Elevdatorer och riktiga pekskärmar är **inte mätta**.

## 1. Så testades det

Allt kördes i den riktiga appen mot en databas i minnet (`preview/preview-aventyr-3d-app.html`).

| Ord i rapporten | Betyder |
| --- | --- |
| Autopilot | `preview/aventyr-3d/pilot.js` går, bryter och svarar |
| Handstyrt | testaren valde varje tryck efter att ha sett bilden. Trycken på piltangenter och WASD skickades av ett skript |
| Simulerat | läget framkallades på konstgjord väg |

**Dator:** bärbar utvecklingsdator, Intel Core i5-12450H, 16 GB minne, Linux, Chrome 159 utan fönster.

## 2. Acceptans

| Krav | Resultat | Hur |
| --- | --- | --- |
| Byte med 5 av 10 klara behåller räknare, position och kristaller | Ja | Två byten, se §4 |
| Utan WebGL startar 2D direkt, utan felmeddelande | Ja | Simulerat: `getContext` spärrad. Ingen länk och ingen text ([bild](qa-aventyr-3d/10-utan-webgl.webp)) |
| Tio omspel gör inte spelet långsammare | Ja | Elva rundor i rad med autopilot, se §3 |
| Stjärnor och mynt på `aventyr:gruvan` i 2D och 3D | Ja | Lästa ur databasen efter rundor i 3D, med `?2d=1` och efter byten |
| Hela banan i ett quizområde och ett räkneområde | Ja | Hela banan med autopilot i båda. Handstyrt: se nedan |
| Bilder per sekund och dator anges | Ja | §3 |

**Handstyrt i 3D:** kristall 1–5 och frågan vid den sjätte i quizområdet, sedan kristall 6–10 och jättekristallen
i räkneområdet. Ingen hel runda är handstyrd från början till slut.

## 3. Bilder per sekund

| WebGL | Nivå | Bilder/s | Körning |
| --- | --- | --- | --- |
| **Hårdvara** (Intel UHD, inbyggd grafik) | Mellan hela tiden | 57–59 | Omgång 1: elva hela rundor i rad, fönster 1366 × 768 |
| Samma hårdvara | Mellan hela tiden | 57–58 | Omgång 2: sex hela rundor i rad, samma fönster |
| **Mjukvara** (SwiftShader, ingen grafikkrets) | Mellan, sänkt till Låg efter cirka 8 s | 21 i snitt | Omgång 1: en hel runda, fönster 1920 × 937 |

- Taket är 60 bilder/s, så hårdvaran kan ha mer att ge.
- Omgång 1: runda 1 låg på 58,3 och runda 11 på 57,8, utan trend. Antalet geometrier (38), texturer (6) och
  shaderprogram (17) var detsamma varje runda. Minnet låg på 13–14 MB.
- Två tidigare försök avbröts när autopiloten fastnade mot en vägg (§6), efter fem och en runda. I de elva
  rundorna knuffade testskriptet loss figuren en gång. I omgång 2 gick alla sex rundorna utan knuff.
- Högst 35 ritanrop per bild (gränsen är ungefär 60).
- Under de elva rundorna, med vanliga avslut och omspel, visades bytestexten aldrig.
- Kodaren mätte 31–36 bilder/s på Låg i mjukvara. Skillnaden mot 21 är inte utredd.

## 4. Bytet till 2D med 5 av 10 klara

| Orsak | Område | Resultat |
| --- | --- | --- |
| WebGL-kontexten tappad, framtvingat med `WEBGL_lose_context`, **med en fråga öppen** | Quiz | Samma fråga låg kvar och gick att svara på med tangentbordet. Räknaren gick från 5 till 6. Texten syntes, och försvann efter att frågan stängts ([under](qa-aventyr-3d/08-byte-med-oppen-fraga.webp), [efter](qa-aventyr-3d/09-efter-bytet-2d.webp)) |
| 12,9 bilder/s på Låg, konstgjord last | Räkne | Byte efter cirka 4 s. Samma fem kristaller och samma position ([bild](qa-aventyr-3d/12-lag-fps-byte.webp)) |

Båda rundorna spelades klart i 2D med autopilot och gav stjärnor och mynt. Ett tidigare felsvar i
quizrundan räknades med i resultatet. Efter det långsamma bytet erbjuder omspelet "Spela i 3D".

## 5. Övrigt som kördes

- **Startskärmen:** "Spela på vanliga kartan" startar 2D direkt och valet finns kvar efter omladdning.
  "Spela i 3D" tar tillbaka 3D, också efter omladdning. Ingen länk visas med `?2d=1` eller utan WebGL.
- **`?2d=1`:** hel runda med autopilot och två felsvar gav 2 stjärnor och 48 mynt. Inga 3D-filer laddades.
- **Enter** på "Starta!" fungerar i 3D-Gruvan.
- **Pekskärm (emulerad):** i stående format bröts fyra kristaller genom att dra fingret, trycka och svara. Texten säger
  "Tryck på skärmen". I liggande format bröts en; sedan siktade testskriptet rakt in i en vägg.
  Fingret måste flyttas minst 10 px innan figuren går, precis som i 2D ([bild](qa-aventyr-3d/14-pekskarm-emulerad.webp)).
- **Avatarer:** räv med keps, mantel och svärd, och en köpt julren med halsduk och paket
  ([bild](qa-aventyr-3d/11-sasongsfigur.webp)). Båda syns rätt bakifrån.
- **Skattjakten** (bara 2D): start, två hela rundor med omspel och att lämna startskärmen fungerar.
- **Block som blir genomskinliga:** under en runda bytte block tillbaka inom en halv sekund 44 gånger, varav
  14 med mitten i bild. I bildserierna syns enstaka block slå om tvärt medan kameran svänger. Det liknar inte
  ett upprepat blinkande, och figuren skyms inte ([bildserie](qa-aventyr-3d/13-block-i-rorelse.jpg)). Serierna är stillbilder, så känslan i
  rörelse bör bedömas på en riktig skärm.

| | |
| --- | --- |
| Startskärm | [01](qa-aventyr-3d/01-startskarm.webp) |
| Start i grottan | [02](qa-aventyr-3d/02-start-i-grottan.webp) |
| Trång gång | [03](qa-aventyr-3d/03-trang-gang.webp) |
| Vid en kristall | [04](qa-aventyr-3d/04-vid-kristall.webp) |
| Vänd mot kameran | [05](qa-aventyr-3d/05-vand-mot-kameran.webp) |
| Sidoficka | [06](qa-aventyr-3d/06-sidoficka.webp) |
| Jättekristallen | [07](qa-aventyr-3d/07-jattekristallen.webp) |

## 6. Fel

1. **Figuren tvärstannade mot sneda väggar (medel, rättat i `baebb2c8`).** Den gick på stället med pil upp
   nedtryckt. Orsaken var att `moveStep` prövar x och y var för sig, och på en sned vägg kan båda vara
   spärrade. 3D använder nu `glidSteg` i `movement.js`, som glider längs väggen. 2D rör sig som förut.

   | Pil upp i 1,4 s | Omgång 1 | Omgång 2 |
   | --- | --- | --- |
   | Från (1495, 483), riktning 0,18 (0,16 i omgång 2) | Ingen rörelse | Till (1729, 544) |
   | Från (1036, 241), riktning 1,52 | Fast (autopilot) | Till (1050, 517) |

   Riktningen var oförändrad, och ingen bildruta stod still eller gick bakåt. Vid ett vägghörn ändrades
   gångriktningen som mest 56° på en bildruta. Samma beräkning från 600 platser nära väggen, en sekunds gång:

   | Vinkel in mot väggen | Stopp i omgång 1 | Stopp i omgång 2 |
   | --- | --- | --- |
   | 15° | 36 % | 5 % |
   | 30° | 43 % | 12 % |
   | 45° | 60 % | 20 % |

   De stopp som är kvar vid 15–45° kommer, i alla fall utom ett, där väggen svängt så att figuren går nästan rakt in i den.
   Då ska den stanna.
2. **Enter på "Starta!" gör ingenting i äventyr som bara finns i 2D** (känt sedan tidigare, inte omtestat här).

**Kristaller efter rättningen (omgång 2).** Figuren glider nu också runt en kristall som den träffar snett. Sju kristaller,
två av dem i sidofickor, prövades 8–20° snett med riktiga tangenttryck från ett skript. När pil upp släpptes 0,3 s
efter att texten visats gick alla sju att svara på. Hölls pilen kvar i 2 s gled figuren förbi, och texten syntes i 0,4–1,05 s. Två
kristaller handstyrdes också, utan problem.

**Byte till 2D efter rättningen (omgång 2).** Med 2 av 10 klara behölls räknare och position. Figuren gick rätt åt alla fyra
håll, och rundan spelades klart med autopilot.

## 7. Automatiska tester

`node --test --test-concurrency=2` på `baebb2c8` (omgång 2), utan emulatorer:

| | Tester | Gröna | Röda | Överhoppade |
| --- | --- | --- | --- | --- |
| Allt | 5 931 | 5 710 | 220 | 1 |
| varav `.test.js` i `test/` | 5 701 | 5 572 | 128 | 1 |
| varav `.test.mjs` | 199 | 123 | 76 | 0 |
| varav övrigt som node plockar upp | 31 | 15 | 16 | 0 |

- `.test.js`-raden är uträknad: allt minus de två andra raderna. `.test.mjs` kördes också för sig.
- **Alla röda beror på Firebase-paket som saknas** (`@firebase/rules-unit-testing`, `firebase-admin`,
  `firebase`): 216 filer som inte kan laddas och 4 tester i `admin-credential.test.mjs`. De är alltså inte körda.
- **Bootgrafen** är oförändrad: 109 filer, inga 3D-filer, och testerna är gröna.
- **Kurragömma:** alla 13 klientfiler (`live-kurragomma-*`) är gröna. Serverns och reglernas 13 testfiler gick inte att köra
  utan Firebase-paketen.
- Kodarens lägre siffror i omgång 1 (5 893, 204 röda) stämmer med att bara `*.test.js` och `*.test.mjs` i `test/` kördes. `node --test`
  utan filnamn tar också med 29 hjälpfiler, `admin/qa-matchdagen-marginal.test.js` och `test-tema.js`.
- Nya tester: tappad WebGL med en öppen fråga och 5 av 10 klara, och kodarens tester av `glidSteg`.

## 8. Inte kört

- **Elevdatorer och riktiga pekskärmar:** testas i klassrummet.
- Räkneområdet, pekskärmen, julfiguren och Skattjakten efter väggrättningen (bara omgång 1).
- En hel handstyrd runda från start till mål, och en hel runda med pekskärm.
- Dator helt utan WebGL (bara simulerat) och andra webbläsare än Chrome.
- Spökjakten i webbläsaren.
- Att 3D-filerna inte går att ladda: täcks av tester, inte provat i webbläsaren.

## 9. Backa och helskärm (#960)

Pil ner / S **backar** nu i stället för att vända figuren, och Gruvan har en **helskärmsknapp**, i 3D och på vanliga kartan.
Provat av kodaren i Chrome utan fönster med mjukvaru-WebGL (SwiftShader). Helskärmen var webbläsarens riktiga.
Klicken på helskärmsknappen, Esc och tangenterna i quizfrågan var riktiga. Gången skickades av skript eller autopilot.

| Krav | Resultat | Hur |
| --- | --- | --- |
| Pil ner i 1 s på öppen yta | Backar rakt, riktning och kamerans håll oförändrade, ryggen syns | Webbläsare och test |
| Farten bakåt | 65 % av farten framåt | Test |
| Kort tryck på ner | Figuren vänder inte | Webbläsare och test |
| Ner + höger / vänster | Svänger medan den backar | Webbläsare och test |
| Upp + ner samtidigt | Står still | Webbläsare och test |
| Backa in i en vägg | Glider längs den eller stannar ([bild](qa-aventyr-3d/17-backat-mot-vagg.webp)) | Webbläsare och test |
| Kameran vid väggen | Inga hopp, och figuren skyms aldrig | Test: 150 platser, 7 strålar, 0 träffar |
| Helskärm av och på med knappen och Esc | Ja, i 3D och 2D ([dator](qa-aventyr-3d/15-helskarmsknapp-dator.webp), [mobilformat](qa-aventyr-3d/18-helskarmsknapp-mobil.webp)) | Webbläsare och test |
| Svara på en fråga i helskärm | Ja, med mus och autopilot ([bild](qa-aventyr-3d/16-fraga-i-helskarm.webp)). Frågan med tangentbord öppnades i helskärm men besvarades efter Esc | Webbläsare |
| Esc med en öppen fråga | Lämnar bara helskärmen, frågan ligger kvar | Webbläsare och test |
| 3D → 2D i helskärm, med en fråga öppen | Helskärm, fråga och 4 av 10 kvar. Svaret räknades | Webbläsare (framtvingat) och test |
| Två omspel i rad | Helskärmen kvar, den gamla rundan helt städad | Webbläsare och test |
| Lämna äventyret | Helskärmen avslutas | Webbläsare och test |
| Hela banan i 3D | Ja, i båda områdena i helskärm, med autopilot | Webbläsare |

- **Kameran** behövde ingen ändring: den står 4,4 enheter upp och det högsta blocket når 3,4, så den kan inte hamna inne i ett.
- **Omspelet i Gruvan** startar om i samma sida, eftersom webbläsaren annars lämnar helskärmen. Det läser område och elev på
  nytt som förut. Skattjakten och Spökjakten har ingen knapp och öppnar sidan på nytt precis som tidigare.
- **Fler bildpunkter i helskärm:** i 1920 × 937 med mjukvaru-WebGL blev det för långsamt, och spelet bytte självt till vanliga kartan
  efter en stund. Helskärmen låg kvar. En svag dator byter alltså lättare till 2D i helskärm.
- **Inte provat:** elevdatorer, hårdvaru-WebGL i helskärm, riktiga pekskärmar, Firefox, Safari och en hel handstyrd runda.
  Webbläsare utan helskärm är bara provade i test.

`node --test --test-concurrency=2`: 5 941 tester, 5 720 gröna, 220 röda (samma Firebase-paket som saknas i §7), 1 överhoppad.
Bootgrafen är fortfarande 109 filer.
