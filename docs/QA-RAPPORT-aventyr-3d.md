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
Tabellen: provat av kodaren på `241f6555` i Chrome utan fönster med mjukvaru-WebGL (SwiftShader). Helskärmen var webbläsarens riktiga.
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
| Svara på en fråga i helskärm | Ja, med mus och med tangentbord (Enter, Tab, Enter) ([bild](qa-aventyr-3d/16-fraga-i-helskarm.webp)) | Webbläsare |
| Esc med en öppen fråga | Lämnar bara helskärmen, frågan ligger kvar | Webbläsare och test |
| 3D → 2D i helskärm, med en fråga öppen | Helskärm, fråga och 4 av 10 kvar. Svaret räknades | Webbläsare (framtvingat) och test |
| Två omspel i rad | Helskärmen kvar, den gamla rundan helt städad | Webbläsare och test |
| Lämna äventyret | Helskärmen avslutas | Webbläsare och test |
| Hela banan i 3D | Ja, i båda områdena i helskärm, med autopilot | Webbläsare |

- **Kameran** behövde ingen ändring: den står 4,4 enheter upp och det högsta blocket når 3,4, så den kan inte hamna inne i ett.
- **Omspelet i Gruvan** startar om i samma sida, eftersom webbläsaren annars lämnar helskärmen. Det läser område och elev på
  nytt som förut. Skattjakten och Spökjakten har ingen knapp och öppnar sidan på nytt precis som tidigare.
- **Prestanda i helskärm:** se nedan. Första versionen kunde få en svag dator att byta till 2D bara av helskärmen. Det är rättat.

### Omprovat av testaren (`36e1f692` och `c74c1608`)

Riktig helskärm i Chrome 159 utan fönster, med Intels inbyggda grafik (ADL GT2) om inget annat står.

- **Backa:** pil ner i 1,18 s gav 154 px rakt bakåt, cirka 130 px/s mot 200 framåt. Riktning och kamera var oförändrade, och gånganimationen
  gick. Beräknat i den riktiga scenen: 300 slumpade platser och håll, 3 s backning var. Ansiktet syntes aldrig, figuren skymdes aldrig och kameran hoppade aldrig.
- **Ner medan fingret eller musen drar:** räknas inte. Direkt efteråt väntar figuren högst 0,4 s medan kameran svänger runt.
- **Riktiga tangenter** (X11, Chrome med fönster på en virtuell skärm): Enter och mellanslag på knappen slår helskärmen på och av.
  Mellanslag, Enter och E når kristallen efteråt. Esc lämnar helskärmen och en öppen fråga ligger kvar.
- **Knappen** är 48 × 48 px och täcker inget i fem format (320 × 568 till 1366 × 768), i 3D och 2D. Mobilformaten var emulerade och klickades med mus.
- **Hela banan i 3D** med autopilot i båda områdena, med backning under vägen (på `36e1f692`). Omspel, omspel som utloggad, Skattjakten med omspel: ja.

**Bildpunkter och tid.** Tiden är medianen för en 3D-bild med GPU:n helt klar, utan webbläsarens egen förstoring. `devicePixelRatio`
var 1, och helskärmen blev 56 px lägre än skärmen.

| Skärm | Nivå | Fönster | Helskärm före (`36e1f692`) | Helskärm efter (`c74c1608`) |
| --- | --- | --- | --- | --- |
| 1366 × 768 | Mellan | 840 × 388, 4,4 ms | 1366 × 712, 6,7 ms | 983 × 512, 5,0 ms |
| 1366 × 768 | Låg | 504 × 232, 2,7–3,4 ms | 819 × 427, 2,6–3,6 ms | 589 × 307, 2,9–3,0 ms |
| 1920 × 1080 | Mellan | 840 × 581, 4,8–5,0 ms | 1920 × 1024, 10,3 ms | 972 × 518, 3,4–5,0 ms |
| 1920 × 1080 | Låg | 504 × 348, 2,6–3,0 ms | 1152 × 614, 4,5 ms | 583 × 311, 3,1–3,4 ms |
| 2560 × 1440 | Mellan | 840 × 600, 4,6–5,0 ms | 2560 × 1384, 15,4 ms | 965 × 521, 4,9–5,0 ms |
| 2560 × 1440 | Låg | 504 × 360, 2,8–3,4 ms | 1536 × 830, 5,9–6,0 ms | 579 × 313, 3,0–3,2 ms |
| 3840 × 2160 | Mellan | 840 × 600, 4,9–5,0 ms | 3840 × 2104, 30,4 ms | 959 × 525, 5,0–5,1 ms |
| 3840 × 2160 | Låg | 504 × 360, 2,8–3,0 ms | 2304 × 1262, 10,2–10,3 ms | 575 × 315, 2,9–3,1 ms |

**Verkliga bilder per sekund**, med webbläsarens förstoring (tak 60):

| Grafik och skärm | Nivå | Fönster efter | Helskärm före | Helskärm efter |
| --- | --- | --- | --- | --- |
| Intel, 1920 × 1080 | Mellan | 60 | 55 | 60 |
| Intel, 1920 × 1080 | Låg | 60 | 60 | 60 |
| Intel, 3840 × 2160 | Mellan | 28 | 16–17, sänktes till Låg | 24–25, kvar på Mellan |
| Intel, 3840 × 2160 | Låg | 29 | 21–23 (efter sänkning från Mellan) | 25–26 |
| Mjukvara, 1920 × 1080 | Låg | 40 | 17–19 | 35 |
| Mjukvara, 2560 × 1440 | Låg | 34 | 11, **bytte till 2D** | 27–28, kvar i 3D |
| Mjukvara, 1920 × 1080, start på Mellan | Mellan → Låg | 22 på Mellan | 14–15 på Låg, **bytte till 2D** | 18 på Mellan, 30 på Låg, kvar i 3D |

Helskärm kostar fortfarande lite mer än fönstret fast antalet bildpunkter är ungefär detsamma. Troligen är det webbläsarens förstoring; det är inte utrett.

**Nivåvakten** (`c74c1608`): tio snabba byten av och på sänkte inte nivån, varken på Intel (Mellan) eller i mjukvara (Låg). Med konstgjord
last sänktes en för långsam dator ändå cirka 2 s efter det sista av sex byten, och vid 11 bilder/s blev det 2D cirka 4 s senare. Byter
man var tredje sekund hinner vakten inte ingripa förrän man slutar.

**Bilden i 1920 × 1080:** kristaller, räls och figur är lätta att se på båda nivåerna. Mellan är lite mjuk
([bild](qa-aventyr-3d/19-helskarm-mellan.webp)). Låg har tydligt taggiga kanter ([bild](qa-aventyr-3d/20-helskarm-lag.webp)). Bedömt på stillbilder,
sex av dem tagna under gång eller vid en kristall. Känslan i rörelse är inte bedömd på en skärm.

**Inte provat:** elevdatorer, en svag dator med riktig grafikkrets, riktiga pekskärmar, Firefox, Safari, omspel i Spökjakten och en hel handstyrd runda.
Webbläsare utan helskärm är bara provade i test.

`node --test --test-concurrency=2` på `c74c1608`: 5 952 tester, 5 731 gröna, 220 röda (samma namn som före rättningen, Firebase-paket saknas, se §7), 1 överhoppad.
Bootgrafen är fortfarande 109 filer.

## 10. Hoppa (#962)

Mellanslag eller ett kort tryck på spelytan **hoppar** i 3D när ingen kristall och inget mål är inom räckhåll. Är något inom räckhåll
öppnas frågan precis som förut. E och Enter hoppar aldrig. Hoppet är en halv figurhöjd (0,75 enheter) och tar 0,5 s. Det är bara bild:
platsen, farten, kollisionen och kameran vet inget om det.

**`prefers-reduced-motion`:** ett lägre hopp, en tredjedel så högt på samma tid. Då fungerar tangenten som startskärmen säger, och koden är densamma.

Provat av kodaren i Chrome utan fönster. "Skript" = trycket skickades av ett skript, "riktig tangent" = genom webbläsarens egen inmatning.
Pekskärmen och mobilformatet (412 × 915) var emulerade.

| Krav | Resultat | Hur |
| --- | --- | --- |
| Mellanslag på öppen yta | Upp 0,75 och ner till samma höjd, samma plats ([bild med hög hatt](qa-aventyr-3d/21-hopp-hog-hatt.webp)) | Riktig tangent och test |
| E och Enter på öppen yta | Inget händer | Riktig tangent och test |
| Hållen tangent, dubbelhopp | Ett enda hopp, sidan skrollar inte | Skript och test |
| Hoppa i gången | Samma väg som utan hopp, bildruta för bildruta. Studsen och hoppet går mjukt ihop | Skript och test |
| Hoppa mot en vägg | Stannar på samma plats som utan hopp | Test |
| Mellanslag eller tryck vid en kristall | Frågan öppnas, inget hopp. Texten och hoppet var aldrig oense | Skript (107 tryck) och test |
| Håll mellanslag och gå fram till en kristall | Frågan öppnas inte av sig själv | Test |
| Fråga, byte till 2D, omspel eller stängning mitt i hoppet | Landar, eller börjar om på marken | Test |
| Mellanslag på "Dölj kartan" och helskärmsknappen | Gäller knappen, inget hopp | Riktig tangent |
| Helskärm | Hoppar som vanligt ([bild](qa-aventyr-3d/22-hopp-helskarm.webp)) | Riktig tangent |
| Kort tryck på pekskärm | Hoppar på öppen yta, bryter vid kristall ([bild](qa-aventyr-3d/23-hopp-mobil.webp)) | Skript (emulerat) och test |
| Figuren skyms inte i luften | 0 träffar på 150 platser, i tio lägen av hoppet, och tätt intill jättekristallen, stöttor, lyktor och kristaller | Test, 7 strålar |
| Hatten klipps inte | Bildens överkant är långt under rutans kant i fyra format, även i gång | Test och bilder |
| Vanliga kartan, Skattjakten, Spökjakten | Inget hopp och samma startskärm | Test |
| Hela banan i 3D | Ja, i quizområdet i helskärm (42 hopp) och i räkneområdet i mobilformat (61 hopp) | Autopilot |

- **Skuggan** ligger kvar på marken och blir mindre och ljusare. Inga nya ritanrop och inget material som byggs om.
- **`skymning.js`** behövde ingen ändring: kameran står så högt att inget nytt hamnar framför figuren i hoppets topp.
- `?figur=hatt` i förhandsvisningen ger hög hatt.

**Inte provat:** riktiga pekskärmar, elevdatorer och andra webbläsare än Chrome. Lägre hopp vid `prefers-reduced-motion` är bara provat i test, och
känslan i rörelse är inte bedömd på en skärm.

`node --test --test-concurrency=2` på `bfe25b98`: 5 969 tester, 5 747 gröna, 221 röda, 1 överhoppad. 220 av de röda är samma som förut (Firebase-paket saknas, se §7).
Den sista, "pickRespawn faller tillbaka snyggt …" i `adventure-flee.test.js`, slumpar och faller ibland även utan #962 (1 av 60 körningar på `224b421b`).
Bootgrafen är fortfarande 109 filer.

### Oberoende test av #962 (på `6d27dd09`)

Provat av testaren i Chrome utan fönster. Tangenter och pekskärm gick genom webbläsarens egen inmatning (emulerad pekskärm, 412 × 915).
Banan spelades av autopiloten, med tangenttryck från skript. Jämförelsen är `224b421b`, versionen före #962.

| Krav | Resultat |
| --- | --- |
| Hoppa mot berget, gående och stående | 6 väggar i startrummet, 7 hopp vid varje: figuren flyttade sig 0 px |
| Fråga öppnas i luften | 5 gånger, 0,42–0,63 enheter över marken: landar bakom frågan, platsen ändras inte |
| Byte till 2D i luften (tappad WebGL) | Samma plats och samma antal kristaller, inget hopp i 2D |
| Målet nås i luften, sedan "Spela igen" | Nya rundan börjar på marken och hoppet fungerar. Samma när sidan lämnas och öppnas igen |
| `prefers-reduced-motion` | 0,25 enheter högt, lika lång tid |
| Håll mellanslag och gå fram till en kristall | Ett hopp, frågan öppnas inte |
| Vanliga kartan (`?2d=1`) | Mellanslag, E, Enter och tryck gör samma sak som på `224b421b` |
| Pekskärm | Tryck hoppar, tryck vid kristall öppnar frågan, drag går utan hopp |
| Hela banan i 3D med hög hatt | Klar i quizområdet i helskärm (60 hopp) och i räkneområdet i mobilformat (36 hopp) |

**Fanns redan före #962:**

- Hålls mellanslag nere i 1,2 s vid en kristall öppnas frågan och första svaret väljs direkt, även om det är fel.
- I ett lågt fönster (1366 × 420) skrollar hållen pil upp eller ner sidan, i både 3D och 2D. Hållet mellanslag skrollar inte längre i 3D, men fortfarande i 2D.

`node --test --test-concurrency=2`: 5 969 tester, 5 748 gröna, 220 röda, 1 överhoppad. Alla röda är röda även på `224b421b`. Bootgrafen är 109 filer.

**Inte provat:** riktiga pekskärmar, elevdatorer och andra webbläsare än Chrome.

## 11. En sak i taget i handen (#963)

Bär eleven en sak i handen syns **den** när figuren går, backar och hoppar. När en kristall eller målet är inom räckhåll, medan frågan är
öppen och i svingen syns **pickhackan** i stället. Den går undan tidigast 0,4 s efter svingen eller efter att figuren gått därifrån, och först när figuren är 80 px utanför räckhåll.
Räckhåll är samma koll som texten "Tryck E" använder. Utan handsak är pickhackan alltid framme.

**Alla 15 saker med slot `hand`, fram och bak:** [bildkarta](qa-aventyr-3d/24-handsaker.webp) och [med mantel](qa-aventyr-3d/25-handsaker-mantel.webp).
Aldrig två saker i handen. Kartan byggs ur katalogen med spelets egen kod: `preview/preview-aventyr-3d-handsaker.html`.
I spelet: [svärd i gången och pickhacka vid kristallen](qa-aventyr-3d/26-svard-gang-och-kristall.webp). `?hand=<id>` eller `?hand=ingen` i förhandsvisningen byter handsak.

Provat av kodaren i Chrome utan fönster med mjukvarugrafik. Banorna spelades av autopiloten med tangenttryck från skript.
Hållna tangenter gick genom webbläsarens egen inmatning, med upprepning.

| Krav | Resultat | Hur |
| --- | --- | --- |
| Aldrig två saker i handen | 0 fel på 9 065 bildrutor i fem hela banor: svärd, gitarr, julklapp (quiz), paraply och ingen handsak (räkna) | Autopilot, varje bildruta |
| Pickhackan framme när texten eller frågan syns | Alltid, 0 bildrutor oense | Autopilot, varje bildruta |
| Inget flimmer | 21–23 byten per bana. Men provet täckte bara autopilotens väg: testaren hittade ett blink vid gränsen, rättat nedan | Autopilot och test |
| Handsaken i gång, backning och hopp | Ja | Test, gång även på bild |
| Utan handsak som förut | Figurens bilder är identiska med dem som ritas utan ändringen, pixel för pixel. Lika många texturer | Webbläsare och test |
| Tio omspel | 8 texturer under spelet, 0 kvar efteråt, varje gång. Omspelen gjordes genom att lämna och öppna sidan efter en kristall | Skript och test |
| Bytet hackar inte | Alla bilder laddas upp vid start, inget material byggs om. Högst 33 ritanrop | Test och autopilot |
| Hela banan i 3D | Klar i båda områdena | Autopilot |

**Hållen tangent (fanns före #963, nu rättat i 3D och 2D).** Mellanslag, Enter och E hölls 1,5 s vid en kristall i quiz- och räkneområdet, i 3D
och 2D (12 fall). Frågan öppnas, inget svar väljs och inget skrivs i svarsfältet. Ett nytt tryck svarar som vanligt, också Tab + Enter. Utan spärren
visar samma prov felet i 10 av 12 fall; bara E i quizområdet var bra redan. En hållen Enter hoppar inte heller förbi rättningen längre.
Spärren ligger i `nytt-tryck.js` och används av äventyrens två frågerutor, alltså även i Skattjakten och Spökjakten. Inga andra spel använder dem.

**Vanliga kartan (2D): ja, pickhackan krockar likadant där.** Den ritas ovanpå handsaken hela tiden: [svärd, paraply och gitarr](qa-aventyr-3d/27-vanliga-kartan-krock.webp).
Inget är ändrat där i #963. Rättat i #964, se §12.

**Inte provat:** riktiga pekskärmar, elevdatorer och andra webbläsare än Chrome. Känslan i bytet är inte bedömd på en skärm.

`node --test --test-concurrency=2` på `07d8dc95`: 5 978 tester, 5 757 gröna, 220 röda, 1 överhoppad. Inget rött test är nytt jämfört med `c5372747`.
Alla tester i `test/adventure*` är gröna.

### Oberoende test av #963 (testaren, på `07d8dc95`)

Chrome utan fönster med riktiga tangent- och mushändelser genom webbläsaren. Hela banor gicks av autopiloten.

**Ett fel hittat: saken i handen kan blinka till vid gränsen för räckhåll.** Backa från en kristall tills texten försvinner och gå in igen efter
0,3–0,4 s. Då syns svärdet i 33–100 ms innan pickhackan är tillbaka (12 av 12 visningar). Med gitarren sågs en enda bildruta (17 ms).
Vänder man efter 0,5 s syns svärdet i 200–250 ms. Autopilotens banor träffar inte fallet, så "minst 0,35 s mellan två byten" ovan gäller bara dem.

| Provat | Resultat |
| --- | --- |
| Saker med slot `hand` | 15: 10 i butiken, 1 ur mysterieboxen, 2 jul, 2 halloween. Fram och bak på räv med mantel och på uggla: aldrig två saker |
| Hela banor i 3D | Svärd och gitarr (quiz), paraply och ingen handsak (räkna): klara, 0 bildrutor med fel i handen |
| Tio omspel med "Spela igen" | Alla elva omgångar hela i 3D. Högst 9 texturer, 0 kvar efter varje omgång |
| Utan handsak | Figurens bilder och pickhackans plats är identiska med `c5372747`. En textur till vid start, eftersom båda sidorna laddas direkt |
| Målet | Handsaken strax utanför, pickhackan framme vid målet, handsaken igen när man backar. Rätt även efter omspel |
| Minskad rörelse | Ingen sving. Pickhackan är kvar cirka 0,4 s efter svaret, sedan kommer handsaken |
| Hållen tangent | Mellanslag, Enter och E i 1,5 s, quiz och räkna, 3D och 2D: frågan öppnas och inget svar väljs. Samma prov visar felet på `c5372747` |
| Räkneområdets svarsfält | Siffror, hållen Backspace, Tab + Enter, Tab + mellanslag, mus, kryss och Escape fungerar |
| Byte till 2D med öppen fråga | Frågan är kvar, och en hållen Enter svarar inte |
| Skattjakten och Spökjakten | Frågan öppnas och besvaras med tangenter och mus. Hållen tangent svarar inte |

`node --test --test-concurrency=2`: 5 978 tester, 5 757 gröna, 220 röda, 1 överhoppad. Inget rött testnamn är nytt jämfört med `c5372747`.

**Inte provat:** riktiga pekskärmar, elevdatorer och andra webbläsare än Chrome. Skattjakten och Spökjakten spelades inte klart.

### Rättat efter testet: handsaken blinkade vid gränsen

Gick figuren ut ur räckhåll och in igen efter 0,3–0,4 s syntes handsaken bara 33–100 ms. Nu läggs pickhackan undan först när figuren är
80 px utanför räckhåll (0,4 s gång), så handsaken hinner alltid synas. Pickhackan kommer fram precis som förut, samtidigt som texten.

| Prov | Kortaste visning av handsaken |
| --- | --- |
| Testarens prov (`blink.mjs`): in och ut vid gränsen i 15 takter | 433 ms, tre visningar. I övriga takter ligger pickhackan kvar |
| Vänd i samma stund som handsaken syns, 60 gånger med svärd, gitarr och paraply | 433 ms |
| Hela banan: svärd (quiz) och paraply (räkna) | 534 ms mellan två byten, 13–15 byten per bana |
| Test: alla vändpunkter från 1 till 45 bildrutor | 360 ms är gränsen i testet |

- Efter en bruten kristall kommer handsaken tillbaka fast figuren står still, också med `prefers-reduced-motion` (test).
- Pickhackan syns en större del av banan än förut. Är en annan kristall inom marginalen ligger den kvar tills figuren gått vidare.
- Backar figuren in i en vägg innanför marginalen ligger pickhackan kvar tills den går åt ett annat håll. Det händer vid en av kristallplatserna.

`node --test --test-concurrency=2` på `4181ad80`: 5 980 tester, 5 759 gröna, 220 röda, 1 överhoppad. Inget rött test är nytt jämfört med `c5372747`.

### Omprov av rättningen (testaren, på `fae8ebeb`)

**Blinket är borta.** Kortaste visningen av handsaken var 433 ms.

| Provat | Resultat |
| --- | --- |
| Slumpgång i motorn i node, 60 banor, samma steg på gammal och ny kod | Ny: 939 visningar, kortast 433 ms. Gammal (`07d8dc95`): 171 visningar under 350 ms, kortast 17 ms |
| Gränsen i Chrome: rakt, snett och längs kanten, med svärd, gitarr och paraply | Kortast 451 ms |
| Pickhackan när texten, frågan eller svingen syns | Alltid framme, 0 bildrutor med fel. Målet fungerar, även efter omspel |
| Bruten kristall, figuren står still | Handsaken är tillbaka efter cirka 1,1 s, med minskad rörelse efter cirka 0,65 s |
| Utan handsak | Inga byten. Hela banan klar i båda områdena |

**Syns handsaken tillräckligt?** Andel av gångtiden med handsaken framme, autopilot, samma tre banor per område före och efter:

| Område | Före | Efter | Per bana efter |
| --- | --- | --- | --- |
| Quiz (svärd) | 82 % | 77 % | 82, 58 och 82 % |
| Räkna (paraply) | 82 % | 78 % | 75, 86 och 71 % |

Autopiloten går raka vägen. I slumpgången, som stannar mer vid kristallerna, sjönk andelen från 79 till 62 %. Lägst blir den när kristallerna ligger tätt.

**Rättelse om väggfallet ovan:** det gäller inte bara en kristallplats. Vid alla 18 möjliga platser finns håll där figuren backar in i en vägg innanför
marginalen (uträknat ur kartan, som är densamma i båda områdena). Pickhackan fastnar ändå inte: från varje punkt är vägen ut högst cirka 1,6 s gång.
Provat i spelet vid platsen 440, 300: saken kom fram efter 1 s när figuren gick mot gången.

`node --test --test-concurrency=2`: 5 980 tester, 5 759 gröna, 220 röda, 1 överhoppad. Inget rött testnamn är nytt jämfört med `c5372747`. `test/adventure*`: 212 av 212.

**Inte provat:** riktiga pekskärmar, elevdatorer och andra webbläsare än Chrome.

## 12. En sak i taget i handen på vanliga kartan (#964)

Samma regel som i 3D (§11) gäller nu på vanliga kartan. Regeln ligger i `src/adventure/handregel.js` och används av både 3D och 2D.
I 2D byts saken med en klass på spelaren och en regel i `games.css`. Markupen är densamma som förut.

Bilder: [före och efter i spelet](qa-aventyr-3d/28-vanliga-kartan-fore-och-efter.webp) och
[alla 15 saker med slot `hand`, före och efter](qa-aventyr-3d/29-vanliga-kartan-handsaker.webp).

Provat av kodaren i Chrome utan fönster. Banorna spelades av autopiloten med `?2d=1`. Tabellen gäller `229999d1`, "före" är `b9bc89c3`.

| Krav | Resultat | Hur |
| --- | --- | --- |
| Aldrig två saker i handen, höger och vänster | 15 av 15 saker rätt. 0 fel på 8 575 bildrutor i sex hela banor | Bildkarta och autopilot |
| Pickhackan framme vid text, fråga och sving | Alltid, 0 bildrutor fel | Autopilot |
| Inget blink vid gränsen | Handsaken syntes minst 450 ms varje gång (svärd, gitarr, paraply, ut och in efter 150–900 ms) | Webbläsare. Test: alla vändpunkter 1–45 bildrutor |
| Minskad rörelse | Ingen sving, samma byten, kortast 450 ms | Webbläsare |
| Utan handsak | Pickhackan alltid framme, inga byten | Autopilot och test |
| Skattjakten och Spökjakten | Spelarens markup är identisk med före, tecken för tecken, och ingen ny klass växlas | Webbläsare och test |
| Byte från 3D mitt i spelet | Rätt sak direkt, i gången och med öppen fråga. Resten av banan gick att spela klart i 2D | Webbläsare (tappad WebGL) och test |
| Omspel | Rätt i nästa omgång | Autopilot och test |
| Hela banan med `?2d=1` | Klar med svärd (två omgångar), paraply (räkna), gitarr, julklapp och utan handsak | Autopilot |
| 3D oförändrat | Hel bana med svärd: 0 bildrutor med fel, kortast 567 ms mellan två byten. Testerna från #963 är gröna | Autopilot och test |

**Säsongssaker saknades ibland på vanliga kartan.** Det felet fanns redan före #964 och är rättat i Gruvan, se nedan.

**Inte provat:** riktiga pekskärmar, elevdatorer och andra webbläsare än Chrome. Skattjakten och Spökjakten spelades inte klart.

`node --test --test-concurrency=2`: 5 991 tester, 5 770 gröna, 220 röda, 1 överhoppad. Inget rött testnamn är nytt jämfört med `b9bc89c3`.
`test/adventure*`: 223 av 223. Bootgrafen är fortfarande 109 filer.

### Rättat: säsongssaken i handen kunde saknas (`a14d85d2`)

Julklappen, polkagrisstaven, häxstaven och godispåsen ritades inte alls om deras teckningar laddades klart medan startskärmen visades, och inte heller efter
ett byte från 3D. Nu väntar starten på teckningen innan figuren ritas (`src/adventure/sen-handsak.js`). Under väntan står det "Laddar Gruvan …".

- **Vem väntar:** bara elever i ett tema med verktyg som bär en sak spelet inte känner till ännu, och ingen känd handsak. Först laddas en liten katalog som säger
  om saken hör till handen. Gör den inte det startar spelet direkt.
- **Hur länge:** katalogen tog 0,02–0,07 s utan nätbegränsning och 0,6 s på långsamt nät (1,6 Mbit/s). Med teckningen blev det 0,1–0,3 s och 2,2–2,4 s
  (mätt i en provkopia av `aacbd577`, tre gånger per nät). Efter 3 s startar spelet ändå, med pickhackan i handen.

| Provat i Chrome, två sekunder på startskärmen | Resultat |
| --- | --- |
| De fyra säsongssakerna med `?2d=1` | Saken syns i gång |
| Byte från 3D med julklapp | Saken syns direkt. Resten av banan klar, 0 fel på 1 282 bildrutor |
| Två hela banor med julklapp och "Spela igen" | 0 fel på 3 095 bildrutor, saken syns även efter omspelet |
| Teckningen 1,5 s sen | Laddtexten syns, sedan startskärmen och rätt sak |
| Teckningen kommer aldrig | Startskärmen efter 3,0 s, pickhackan i handen |
| Teckningen eller katalogen kan inte laddas | Spelet startar, pickhackan i handen |
| Tomteluva, teckningen kommer aldrig | Startar efter 0,06 s: bara katalogen väntas in |
| Svärd, eller Skattjakten med julklapp, teckningen kommer aldrig | Ingen laddtext för saken |
| Eleven lämnar sidan under väntan | Inget startar |

**Kvar:** i Skattjakten och Spökjakten kan säsongssaken fortfarande saknas, precis som före #964 (2 av 2 starter med julklapp i vart tema, både före och efter).
Andra säsongskläder kan saknas på samma sätt. Det ingick inte här.

`node --test --test-concurrency=2` på `a14d85d2`: 5 998 tester, 5 777 gröna, 220 röda, 1 överhoppad. Inget rött testnamn är nytt jämfört med `b9bc89c3`.
`test/adventure*`: 230 av 230. Bootgrafen är 109 filer.

### Oberoende test (testaren)

**Alla krav i #964 är uppfyllda.** Provat i Chrome utan fönster med egen autopilot och riktiga tangenttryck, mot en kopia av `b9bc89c3`.
De hela banorna i Skattjakten, Spökjakten och `?2d=1` med svärd och utan handsak kördes på `aacbd577`, resten på `d16b49a6`. Handregeln är densamma i båda.

| Krav | Resultat |
| --- | --- |
| Aldrig två saker i handen | 15 saker × gång/kristall × höger/vänster: 60 av 60 rätt. Mätt på bilden: verktyget eller saken togs bort, och bara den som skulle synas ändrade den. På `b9bc89c3` syns båda i samma prov |
| Inget blink vid gränsen | 212 vändningar vid olika tidpunkter (svärd, gitarr, paraply, svärd med minskad rörelse): saken syntes minst 437 ms, verktyget alltid framme med texten |
| Hela banan med `?2d=1` | Klar med svärd, paraply (räkna), gitarr, julklapp och utan handsak, omspel med alla utom paraply. 0 bildrutor fel. Kortaste visning av saken 418 ms |
| Skattjakten och Spökjakten | Spelade klart med svärd, som syns hela tiden. Spelarens markup är identisk med `b9bc89c3`, även efter en besvarad station, och ingen ny klass växlas |
| Byte från 3D | I gång, vid kristall, med öppen fråga och i svingen: aldrig två saker, och resten av banan gick att spela klart |
| Minskad rörelse | Verktyget framme från texten till 0,4 s efter svaret, sedan saken |
| 3D | Hel bana med svärd och utan handsak: 0 fel, samma som `b9bc89c3` |
| Handsaken på övriga elevsidor | Samma synlighet och storlek som på `b9bc89c3` (hus, butik, profil, rum, plugga) |
| De fyra säsongssakerna, varje fil 0,6 s sen | Saken syns i 2D, efter omspel och efter byte från 3D. På `b9bc89c3` saknas den |
| Teckning eller katalog kommer aldrig, `?2d=1` | Startskärm efter 3,0 s med pickhackan. Kan filen inte hämtas startar spelet direkt |
| Tomteluva, häxhatt och påhittade id:n | Under 0,1 s väntan. Svärd, ingen handsak, svärd med julhalsduk och Skattjakten: ingen väntan |
| Eleven lämnar sidan under väntan | Inget startar. Går eleven tillbaka direkt startar spelet en gång |

**Bra att veta:**

- **3D väntar utan gräns.** Kommer teckningarna aldrig fram stannar 3D-starten på "Laddar Gruvan …" (väntat i 20 s), även med svärd. Det är samma på `b9bc89c3`:
  `tre/figur-bild.js` väntar på samma filer. Gränsen på 3 s gäller bara vanliga kartan.
- **Tar teckningen mer än 3 s** visar 3D ändå saken, men efter ett byte till 2D syns bara pickhackan resten av omgången. Nästa omgång är rätt.
- **Byte 60–140 px från en kristall:** 3D visar saken, 2D börjar med pickhackan tills figuren gått ur marginalen. Det är valt så att inget blinkar.
- **Byte mitt i svingen:** svingen fortsätter inte i 2D, saken syns direkt.

`node --test --test-concurrency=2` på `d16b49a6`: 5 998 tester, 5 777 gröna, 220 röda, 1 överhoppad. Inget rött testnamn är nytt jämfört med `b9bc89c3`.
Vanliga kartan laddar ingen 3D-fil.

**Inte provat:** riktiga pekskärmar, elevdatorer och andra webbläsare än Chrome.
