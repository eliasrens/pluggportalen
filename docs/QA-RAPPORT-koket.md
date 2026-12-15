# QA-rapport – Köket (#927, epic #921)

Slut-QA av epic-grenen `70e68946` (A–E #922–#926 landade). Basen är main `52af5979`,
som också är merge-basen. Spec: `UTVECKLINGSUPPDRAG_KOK.md` §7.

Allt kördes mot Firebase-emulatorerna (functions, auth och firestore) i
`admin/qa-koket-927-preview.sh`, med slumpportar och proxy på 8937. Eleverna är 4a01
Alva och 4a02 Bilal (lilla123), med 30 000 mynt var från `admin/qa-koket-927-seed.mjs`.
Ingen säsong slogs på.

Alla köp gick genom butikens riktiga Köp-knappar, alltså `butikKop` i
functions-emulatorn. Tuggorna och dragen gick genom appens egna skrivningar, så
reglerna prövades. Placeringarna för skärmbildernas möblering skrevs med proxyns REST
(Bearer owner), så att bilderna blev prydliga. Sedan laddades sidan om.

För pixeldiffen serverades main `52af5979` (`git archive`, `QA_ROOT`) mot **samma**
emulator och samma elev. Skärmbilderna finns i [`docs/koket-qa/`](koket-qa/).

## Sammanfattning

- **§7 är grön, punkt för punkt** (tabellen nedan). Inga blockerare.
- **Testsviter**, se tabellen "Sviter":
  - unit: 5155 gröna och 0 fel
  - `test:rules`: 1253 av 1253
  - `test:functions` i fyra grupper: 691 gröna, 0 fel och 2 TODO
- **Bootgrafen:** 107 filer, identisk med main (`admin/qa-bootgraf-bfs.mjs 52af5979` mot `HEAD`).
- **Emoji:** epicens nya varor har inga emojier från Emoji 13 eller senare. Detaljer i punkt 5.
- **`npm run sync:butik -- --check`:** "functions/butik/ är synkad."
- **Docs:** [DATAMODELL.md](DATAMODELL.md) har `matTugg` (fälttabellen och "Dekormat"),
  rumsstorleken (`extraRooms` och "Små rum") och sub-flikarna samt köks- och
  matplatsmöblerna under Shop. `docs/SASONGER.md` är orörd (`git diff 52af5979` är tom).
- **Fynd:** sju kända låga fynd från A–E är bekräftade. Tre nya fynd: två låga (N1, N2)
  och en observation (N3). Ingen kod är ändrad i den här QA:n.

## §7 punkt för punkt

| # | §7-krav | Resultat | Bevis |
| --- | --- | --- | --- |
| 1a | Sub-flikarna under Möbler fungerar | ✅ PASS | Sju sub-flikar: Kök · Matplats · Mat · Vardagsrum · Sovrum · Badrum · Förvaring & övrigt. Varje sub-flik klickades och dess `data-id`:n lästes. Vald sub-flik minns över flikbyte (Husdjur → Möbler gav fortfarande Förvaring) och sparas i `pp:shop:moblerFlik` (`01-butik-mobler-kok-*.png`) |
| 1b | Varje gammal möbel i exakt en sub-flik | ✅ PASS | Alla 29 gamla icke-säsongsmöbler hittades i exakt en flik, både via `SHOP_ITEMS` och i UI:t. Kök: kylskap. Matplats: stol, matbord. Vardagsrum: 7. Sovrum: 6. Badrum: 8 (#829). Förvaring: 5. Ingen saknas och ingen är otaggad. De nya varorna: Kök 12, Matplats 8, Mat 10. `test/mobler-undergrupper.test.js` är grön |
| 1c | Jul- och Halloween-samlingarna oförändrade | ✅ PASS | De 35 `collection`-varorna i `SHOP_ITEMS` är byte för byte lika main (`JSON.stringify`, sorterade) |
| 2a | Alla nya varor köps mot functions-emulatorn | ✅ PASS | I UI:t köptes alla 12 köksvaror (köksbänken ×2), alla 8 matplatsvaror (köksstolen ×4), alla 10 rätter, Litet rum och Extra rum. `ownedItems` och `ownedCounts` stämde i databasen, och mynten drogs till katalogpris (29 940 → 26 930 → 26 515 → 26 165). Butiksraden visade "Ditt rum 2 · litet rum" och "Blir rum 4 · litet rum". Kammare och Pentry köps i `functions-butik-sma-rum-926*` (grupp 1) |
| 2b | `sync:butik` ger ingen diff | ✅ PASS | `npm run sync:butik -- --check` gav "functions/butik/ är synkad." |
| 3a | Dekormat: fyra tuggor, sedan hel i lådan och kvar efter omladdning | ✅ PASS | Tårtan i Litet rum: klick ger `matTugg.mat-tarta` 1 → (omladdning: fortfarande 1) → 2 → 3. Fjärde klicket tar bort nyckeln **och** placeringen i samma skrivning, och tårtan är fortfarande ägd. Efter omladdning står den inte i rummet och ligger hel i lådan (`03-tarta-0…5-*.png`). Alla fyra stegen sida vid sida: `03-fyra-steg-{1366,820,390}.png` |
| 3b | Reglerna nekar allt annat | ✅ PASS | Elevens egen token mot emulatorn (REST): backa 3→1 ger 403, steg 4 ger 403, hopp 0→2 ger 403, en okänd rätt ger 403, decimaltal ger 403, och att ta bort en nyckel från steg 1 ger 403. En giltig tugga 0→1 ger 200. Plus `firestore-rules-dekormat-925*` (19 fall) i `test:rules`. Se N3 |
| 3c | En besökare kan inte äta | ✅ PASS | 4a02 i kamratbesöket: rätten ritas i steg 3 (`room-item readonly`). Två klick ändrade ingenting. Direkt REST med 4a02:s token mot Alvas dokument: steg 4, nollställning och borttagning gav alla 403 (`05-kamratbesok-steg3-1366.png`) |
| 4a | Små rum: köpa, möblera, gå | ✅ PASS | Litet rum köptes som rum 2 (`.rum-litet`, ramen 25–75 %). Åtta saker ställdes ut ur lådan. En barstol drogs 600 px åt vänster och stannade precis vid väggen (vänsterkant 539,5 px = väggen 539,5 px; sparat x = 27,8) (`04-litet-rum-*.png`) |
| 4b | Djuren stannar inne | ✅ PASS | En hund flyttades till Rum 2 via Mina djur och följdes i 25 s: 24 olika lägen, bilden inom x 861–1086 px, och väggarna är 539,5–1090,5 px |
| 4c | Gamla rum oförändrade (pixeldiff mot main) | ✅ PASS | Rum 1 med bara gamla möbler (soffa, matta, lampa, tv), 1366×768, animationer frysta, samma elev i HEAD och main. Diffen är 6 978 px, alla inom rutan (688,47)–(940,98), alltså rumslistan, där HEAD har en tredje flik "Rum 3" för det lilla rummet som main inte känner till. **0 px diff i rummet** (`06-rum1-gammalt-{head,main}-1366.png`) |
| 5a | Bootgrafen oförändrad | ✅ PASS | 107 filer före och efter, `diff` tom. All ny konst laddas lat |
| 5b | Inga emojier från Emoji 13 eller senare | ✅ PASS | `admin/qa-sasong-emoji.mjs <unicode> 52af5979` hittar 51 emojier i tillagda rader. De fem som är Emoji 13 eller senare (🫧 🪵 🛖 🪞 i `shop-items.js`, 🪙 i förhandsvisningssidorna) är **gamla**. Raderna räknas som tillagda bara för att `undergrupp:` lades till på befintliga varor (tvattmaskin, skrivbord, hangmatta, handfat), och 🪙 finns bara i `preview/`. Alla nya varor (kok, matplats, mat, rum-litet) har E0.6–E12 |
| 6 | unit + `test:rules` + `test:functions` gröna | ✅ PASS | Se tabellen "Sviter" |
| 7 | Skärmbilder i hela matrisen | ✅ | Se listan nedan |
| 8 | Docs | ✅ PASS | DATAMODELL: `matTugg` med regel, deploy och lådan, `extraRooms`/"Små rum" med härledd storlek och ram, sub-flikarna, köket och matplatsen. SASONGER.md är orörd |

## Sviter

| Svit | Resultat | Kommando |
| --- | --- | --- |
| unit (fillista) | 5162 tester: **5155 gröna, 0 fel**, 1 överhoppat och 6 avbrutna. De 6 avbrutna är `firestore-rules-amneslasning-texter`, som behöver emulatorn och inte finns i något skript (känt sedan förut). `schack-motor` kördes ensam, eftersom den är tidskänslig under last: 25 av 25 | `node --test` på `test/*.test.{js,mjs}` minus de 187 filer som emulatorskripten kör (359 filer) |
| `test:rules` (hel) | **1253 av 1253** | `firebase emulators:exec --only firestore` med slumpportar |
| `test:functions` grupp 1 (alla `functions-butik*`, 10 filer) | **62 av 62** | |
| `test:functions` grupp 2 (20 filer) | **229 av 229** | |
| `test:functions` grupp 3 (20 filer) | **249 gröna, 0 fel, 2 TODO** (schack F9, kända) | |
| `test:functions` grupp 4 (20 filer) | **151 av 151** | |

Hela `test:functions` är 70 filer: 691 gröna, 0 fel och 2 TODO.

## Fynd

### Kända låga fynd från A–E (bekräftade, inte rättade)

| Fynd | Bekräftat så här |
| --- | --- |
| Sub-fliken rullas inte in i bild på mobilen (gammalt, gäller alla flikar) | 390 px med "Förvaring" vald, sedan flikbyte och tillbaka: fliken ligger på x 597–756 px när skärmen är 390 px bred, och `scrollLeft` är 0 |
| Väggsaker kan dras ner på golvet | Kökshyllan (`vagg: true`) drogs ner och sparades på y = 86,1 (golvet) |
| Mikrovågsugnen är en golvsak | Ställd på köksön vid 1366 står den bredvid ön vid 820 och 390 (`02-kok-matplats-820.png`) |
| Bänkraden snäpper 0,5 px fel vid 390 | Inte mätt om. Verifierat i #923 (offsetWidth-avrundning, syns inte) |
| Dekormatregeln knyter inte steget till placeringen | Nyckeln kan tas bort på steg 3 medan rätten står kvar, och en rätt i lådan kan tuggas. Se N3 och `firestore-rules-dekormat-925-tester` |
| Många saker ur lådan i ett litet rum hamnar på varandra | Tre rätter placerade i Litet rum fick samma läge (45 %, 78 %) |
| Rumsstorleken beror på ordningen i `ownedItems` | `getRoomSize` i sidan: `['rum-litet-1','rum-2']` ger rum 2 litet och rum 3 normalt. Omvänd ordning ger omvänt. Gamla elever (`rum-2`, `rum-3`) får bara normala rum. Alla sex uppgraderingarna ger `getRoomCount` 7 |

### Nya fynd

- **N1 (låg): saker som står på möbler glider isär vid andra skärmbredder.** Det gäller
  fritt placerade rätter och mikron. Fruktskålen står på ugnsskåpet vid 1366 men
  svävar ovanför det vid 820 och 390 (`04-litet-rum-390.png`, `03-fyra-steg-820.png`).
  Det är samma orsak som mikrofyndet: rätten och möbeln har olika ankare och storlek.
  Det handlar bara om utseendet, och inget sparas fel.
- **N2 (låg): i det lilla rummet täcker dörrarna det som står vid väggarna.** I
  kamratbesöket står Rum 1-dörren ovanpå ugnsskåpet (`05-kamratbesok-steg3-1366.png`).
  Vid 390 överlappar dörrarna fönstret i elevens egen vy (`04-litet-rum-390.png`). Det
  hör ihop med #926:s fynd att dörrarna täcker rumsflikarna i kamratbesöket.
- **N3 (observation): hela `matTugg` kan raderas när alla rätter i den står på steg 3.**
  Det är regelrätt: en borttagen nyckel är tillåten från steg 3. Det är samma lucka
  som det kända fyndet "steget är inte knutet till placeringen". Rätten blir hel i
  rummet utan att hamna i lådan. Det ger ingen vinning, eftersom rätten redan är köpt
  och gratis att äta om.

Observation utanför epicen: ett djur vars sparade läge ligger utanför golvzonen går
aldrig (gammalt, noterat i #926). I det lilla rummet går djuren normalt.

## Skärmbilder (`docs/koket-qa/`)

| Motiv | 1366×768 | Surfplatta 820×1180 | Mobil 390×844 |
| --- | --- | --- | --- |
| Möbelfliken med sub-flikar (Kök) | `01-butik-mobler-kok-1366.png` | `01-butik-mobler-kok-820.png` | `01-butik-mobler-kok-390.png` |
| Möblerat kök och matplats med stolar runt runt bord | `02-kok-matplats-1366.png` | `02-kok-matplats-820.png` | `02-kok-matplats-390.png` |
| De fyra tuggstegen (hel, 3/4, 1/2, 1/4 sida vid sida) | `03-fyra-steg-1366.png` | `03-fyra-steg-820.png` | `03-fyra-steg-390.png` |
| Tårtan steg för steg, uppäten, hel i lådan efter omladdning | `03-tarta-0-hel`, `-1`, `-2`, `-3`, `-4-uppaten`, `-5-ladan-hel-efter-reload` (1366) | | |
| Litet rum (möblerat, hund) | `04-litet-rum-1366.png` | `04-litet-rum-820.png` | `04-litet-rum-390.png` |
| Kamratbesök, rätt i steg 3 | `05-kamratbesok-steg3-1366.png` | | |
| Pixeldiff Rum 1, HEAD och main | `06-rum1-gammalt-head-1366.png`, `06-rum1-gammalt-main-1366.png` | | |

Emojierna i sidomenyn och flikarna syns som tomma rutor i den headless Chromium som
användes, eftersom den saknar emojitypsnitt. Varorna är SVG och syns som de ska.

## Deployordning

1. **rules** (`firestore.rules`: `matTuggOk`). De gamla reglerna prövar inte `matTugg`, så
   reglerna måste ut först.
2. **functions** (`butikKop` med `functions/butik/`: kok-, matplats- och mat-katalogen
   och `rum-litet-1..3`). Utan dem svarar butiken att varan inte finns.
3. **webb.**

Ingen index- eller databasdeploy. Inget att migrera, eftersom rumsstorleken härleds och
saknas `matTugg` är rätten hel.

## Frågor och beslut till Elias

Antaganden som kodarna gjorde och som Elias bör godkänna:

1. **Dekormaten fick en egen sub-flik, 🍰 Mat** (efter Matplats). Specen tillät både
   Kök och en egen flik.
2. **Tuggsteget sparas i ett eget fält, `studentData.matTugg = { id: 1|2|3 }`**, inte på
   placeringen. Rätten köps en gång, så id:t är placeringen. Det gör att reglerna kan
   pröva en fältväg per tugga. Följden är N3 och det kända fyndet: steget är inte
   knutet till placeringen. Det räcker väl, eftersom inget går förlorat?
3. **Litet rum = mittersta halvan av scenen i sidled och samma djup**
   (`rumRam("litet") = 25–75 %`). "Halva golvytan" tolkades som halva bredden.
4. **Rumsstorleken härleds ur köpordningen i `ownedItems`** och sparas inte i något fält.
   Om en klient sorterar om `ownedItems` byter rummen storlek (känt fynd). Ska vi spara
   `storlek` på rummet i stället, med en enkel migrering?
5. **Namnet "Pentry"** valdes i stället för "Skrubb/Pentry". Priserna 100/150/200.
6. **Mikrovågsugnen är en golvsak.** Den kan inte ställas på bänken så att det håller
   vid alla bredder (se även N1). Ska vi bygga en "på bänk"-zon för små saker och mat?
7. **Väggsakerna** (väggskåp, fläkt och kökshylla) kan dras ner på golvet, som all
   väggdekor i dag. Ska väggsaker låsas till väggzonen?
8. **Priserna:** kök 60–250, matplats 30–180, mat 25–70. Specen angav inget för maten.
9. **Indelningen av gamla möbler:** skrivbord och dator ligger i Förvaring & övrigt, och
   Pall (`stol`) i Matplats. Specen gav bara exempel.
10. **Ritordningen i rummet följer placeringsordningen.** En stol bakom ett bord måste
    placeras före bordet (ställ ut bordet igen så hamnar det överst). Räcker det, eller
    vill vi sortera på y?
