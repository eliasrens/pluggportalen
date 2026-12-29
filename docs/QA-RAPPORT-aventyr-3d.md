# QA-rapport: Äventyren i 3D, etapp 1 – Gruvan (epic #953, slut-QA #959)

Uppdraget: [`UTVECKLINGSUPPDRAG_AVENTYR_3D.md`](UTVECKLINGSUPPDRAG_AVENTYR_3D.md) (§5, §6 och §9).
Skärmdumpar: [`qa-aventyr-3d/`](qa-aventyr-3d/). Testad kod: `e0943ae7`, plus ett nytt test i `bbba1f7f`.

**Kort:** Gruvan går att spela klart i 3D i båda områdena, och bytet till 2D behåller framstegen. Alla
acceptanspunkter är uppfyllda på utvecklingsdatorn. Ett fel bör rättas: **figuren tvärstannar ofta
när den går snett in i en vägg** (§6). Elevdatorer och riktiga pekskärmar är **inte mätta**.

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
| **Hårdvara** (Intel UHD, inbyggd grafik) | Mellan hela tiden | 57–59 | Elva hela rundor i rad, fönster 1366 × 768 |
| **Mjukvara** (SwiftShader, ingen grafikkrets) | Mellan, sänkt till Låg efter cirka 8 s | 21 i snitt | En hel runda, fönster 1920 × 937 |

- Taket är 60 bilder/s, så hårdvaran kan ha mer att ge.
- Runda 1 låg på 58,3 och runda 11 på 57,8, utan trend. Antalet geometrier (38), texturer (6) och
  shaderprogram (17) var detsamma varje runda. Minnet låg på 13–14 MB.
- Två tidigare försök avbröts när autopiloten fastnade mot en vägg (§6), efter fem och en runda. I de elva
  rundorna knuffade testskriptet loss figuren en gång.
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

1. **Figuren tvärstannar mot sneda väggar (medel, ej rättat).** Den går på stället med pil upp nedtryckt i stället för
   att glida längs väggen. Det hände vid handstyrning på plats (1495, 483) med riktning 0,18 rad, där 1,4 s framåt inte gav någon
   rörelse alls. Autopiloten fastnade på samma sätt på plats (1036, 241) med riktning 1,52 rad. En sväng tar figuren loss.
   En beräkning från 600 platser nära väggen gav tvärstopp i 36 % av fallen vid 15° in mot väggen och 60 % vid 45°.
   Orsak: `moveStep` i `movement.js` prövar x och y var för sig, och på en sned vägg kan båda vara spärrade.
   Koden är äldre än 3D, men i 3D går figuren i alla riktningar och håller 16 px till väggen.
2. **Enter på "Starta!" gör ingenting i äventyr som bara finns i 2D** (känt sedan tidigare, inte omtestat här).

## 7. Automatiska tester

`node --test --test-concurrency=2` på `bbba1f7f`, utan emulatorer:

| | Tester | Gröna | Röda | Överhoppade |
| --- | --- | --- | --- | --- |
| Allt | 5 925 | 5 704 | 220 | 1 |
| varav `.test.js` i `test/` | 5 695 | 5 566 | 128 | 1 |
| varav `.test.mjs` | 199 | 123 | 76 | 0 |
| varav övrigt som node plockar upp | 31 | 15 | 16 | 0 |

- `.test.js`-raden mättes före det nya testet (5 694 och 5 565) och är uppräknad med det.
- **Alla röda beror på Firebase-paket som saknas** (`@firebase/rules-unit-testing`, `firebase-admin`,
  `firebase`): 216 filer som inte kan laddas och 4 tester i `admin-credential.test.mjs`. De är alltså inte körda.
- **Bootgrafen** är oförändrad: 109 filer, inga 3D-filer, och testerna är gröna.
- **Kurragömma:** alla 13 klientfiler (`live-kurragomma-*`) är gröna. Serverns och reglernas 13 testfiler gick inte att köra
  utan Firebase-paketen.
- Kodarens lägre siffror (5 893, 204 röda) stämmer med att bara `*.test.js` och `*.test.mjs` i `test/` kördes. `node --test`
  utan filnamn tar också med 29 hjälpfiler, `admin/qa-matchdagen-marginal.test.js` och `test-tema.js`.
- Nytt test: tappad WebGL med en öppen fråga och 5 av 10 klara.

## 8. Inte kört

- **Elevdatorer och riktiga pekskärmar:** testas i klassrummet.
- En hel handstyrd runda från start till mål, och en hel runda med pekskärm.
- Dator helt utan WebGL (bara simulerat) och andra webbläsare än Chrome.
- Spökjakten i webbläsaren.
- Att 3D-filerna inte går att ladda: täcks av tester, inte provat i webbläsaren.
