# QA-rapport – Fråga klassen, Etapp 1 (#935, epic #929)

Slut-QA av epic-grenen `d31a6b0b` (A–E, #930–#934, landade) plus finputsen i den här
grenen. Basen är `origin/main` `a703765e` (merge-basen). Spec:
[`UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md`](UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md) §7–§8.

Flödet kördes mot Firebase-emulatorerna (auth och firestore) med
`admin/qa-fraga-934-preview.sh` (slumpportar och privat konfig, proxy på 8935). Läraren
är `qaarskurs4` (4A, 4B). Eleverna är 4a01 Alva, 4a02, 4a03 och 4b01 (lilla123).

- Läraren och elev 1 (4a01, 375 px) kördes i webbläsaren, i två isolerade kontexter
  samtidigt.
- Elev 2 och 3 (4a02, 4a03) och eleven i den andra klassen (4b01) körde
  `admin/qa-fraga-935-rest.mjs`. Skriptet loggar in med lösenord mot
  auth-emulatorn och skriver svaret som klienten gör, med `classId`, `svar` och
  `uppdaterad = request.time`. Det sker med elevens egen ID-token genom proxyn, så
  det är de riktiga reglerna som avgör.
- Sviterna kördes med `admin/qa-fraga-935-svit.sh`, en kopia av 867-sviten med
  slumpportar och utan flock. Leaden delade ut emulatorplatsen, som epic #936 också
  använder.

Skärmbilderna finns i [`docs/fraga-klassen-qa/`](fraga-klassen-qa/). Äldre bilder per
del finns i `docs/qa-fraga-klassen-931/`, `-932/` och `-934/`. Den headless webbläsaren
saknar emojifont, så emojier syns som rutor (▯) på bilderna. Det kommer från riggen
och inte från appen.

## Sammanfattning

- **Acceptance 1–8: allt PASS** (tabellen nedan). Inga blockerare.
- **Sviter:** unit 5296 av 5298, där det enda felet är slumpmässigt och ligger
  utanför epicen. fraga-* 117 av 117. `test:rules` 1288 av 1288. `test:functions`: **alla 70 filer gröna, 0 fel**. Körningen gick i tre
  omgångar på grund av minnesbrist och en emulatorkrock, se F1, som är stängd.
- **Bootgrafen:** 107 filer, identisk med `origin/main` (`admin/qa-bootgraf-bfs.mjs`).
- **Kvot §8:** eleven och projektorn håller sig inom ramen (se "Kvot").
- **`resultat`** innehåller inga uid eller namn (granskat, se punkt 5).
- **Finputs (committade):** tre av de kända låga fynden är rättade. Ett fjärde
  (önska-fritext) är en fråga till Elias.
- **Nya fynd:** tre låga, N1–N3. Två frågor till Elias, Q1 och Q2.

## Acceptance punkt för punkt

| # | Krav | Resultat | Bevis |
| --- | --- | --- | --- |
| 1 | Läraren skapar en röstning och öppnar den | ✅ PASS | `#/larare/fraga?vy=ny` i 4A. Fråga 1 är Rösta, "Vilken frukt är godast?" med 🍎 Äpple, 🍌 Banan och 🍐 Päron. Fråga 2 är Önska, "Vad vill du göra på rasten?". Live, anonym, och "Visa resultatet för eleverna" är på. "Spara till senare" ger listraden "Förberedd · 2 frågor · Live på projektorn · Anonym · Eleverna ser resultatet". Knappen **Öppna** gav `status: oppen` i databasen (`01-larare-formular.png`) |
| 2 | Två elever svarar, en ändrar sig | ✅ PASS | 4a01 i UI:t: menylänken "💬 Fråga klassen" syns. Listan över öppna frågestunder (`02-elev-375-lista.png`) leder till "Fråga 1 av 2". Äpple ger "Sparat ✓" (`03-elev-375-rosta.png`). Nästa, sedan "Fotboll" och "Kull", sedan **Klar** ger "Tack! Du kan ändra dig så länge frågan är öppen." 4a02 svarade via REST (Banan, "fotboll!" och "Hoppa hopprep") och fick 200. Sedan bytte 4a01 i UI:t: "Ändra mina svar", Banan. Äpple är inte längre vald (`aria-pressed` false/true) |
| 3 | Projektorn uppdateras live; dölj/avslöja | ✅ PASS | Projektorn var öppen hela tiden och laddades aldrig om. Den gick från "Inga svar än" till Äpple 1 / Banan 1 ("2 har svarat") och sedan till Äpple 0 / Banan 2 (100 %) efter bytet (`04-projektor-staplar.png`). → bläddrar till ordmolnet. "fotboll!" och "Fotboll" räknas ihop till **Fotboll** (107 px mot 34 px för de andra, `05-projektor-ordmoln.png`). "🙈 Dölj resultat" visar bara "2 har svarat" och 0 synliga ord. 4a03 svarade medan resultatet var dolt, och räknaren blev "3 har svarat" utan att något resultat visades. "👀 Visa resultatet" visar ordmolnet igen med Kull. Tyst-läget (startar dolt) finns i `docs/qa-fraga-klassen-934/3-dolt-tyst-1920x1080.png` |
| 4 | Läraren stänger | ✅ PASS | **Stäng** i listan gav "Stängd" med knapparna Öppna igen, Visa resultat, Projektor och Kopiera. Databasen fick `status: stangd`. Ett nytt svar från 4a02 efter stängningen nekades med 403 |
| 5 | visaForElever: eleven ser resultatet utan namn | ✅ PASS | 4a01:s öppna sida bytte **utan omladdning** till "💬 Frågan är stängd. 3 elever svarade." med staplarna (0/2/1, 67 %/33 %) och ordmolnet plus listan "Fotboll × 2, Kull × 2, Hoppa hopprep" (`06-elev-375-stangd-resultat.png`). `fragestunder/{id}.resultat` granskades: bara `antalSvar`, och per fråga `antal`, `alternativ` (index, text, emoji, antal, procent) och `vinnare`, och för önska `grupper` (nyckel, text, antal) och `totalt`. Ingen av de tre elevernas uid eller namn finns i dokumentet. Se Q1 om fritext |
| 6 | Elev i annan klass nekas (läsa/svara) | ✅ PASS | 4b01 (4B) mot 4A:s frågestund: läsa dokumentet gav 403 både när det var öppet och stängt. Svara gav 403. Läsa 4a01:s svar gav 403. Dessutom gav 4a02 (samma klass) 403 när hen läste 4a01:s svar och när hen listade `svar` eller `fragestunder` utan filter. Hen fick 200 på sitt eget svar och på frågestunden. Plus FK-fallen i `test:rules` |
| 7 | Fråga klassen nås under fokusläget | ✅ PASS | `classes/4a.lock` sattes till Läsresan med "dölj allt annat" i en timme. `#/elev/shop` skickades till `#/elev/lasresan`. Menyn visar bara "💬 Fråga klassen" och "📖 Läsresan" samt "🎯 Fokus: Läsresan till 21:46". `#/elev/fraga` öppnas och visar de öppna frågestunderna (`07-elev-375-fokuslage.png`). Plus `test/fraga-grind.test.js` (sparrMal) |
| 8 | Sviter, bootgraf, behorigheter-doc | ✅ PASS | Se "Sviter". unit, fraga-*, `test:rules` 1288 av 1288, `test:functions` alla 70 filer, bootgrafen 107 och behorigheter-doc 4 av 4 |

Skärmbilderna som specen kräver:

- lärarformuläret: `01-larare-formular.png` (helsida)
- elevvyn på 375 px: `02`, `03`, `06` och `07`
- projektorn med staplar: `04-projektor-staplar.png` (1920×1080)
- projektorn med ordmoln: `05-projektor-ordmoln.png`

## Sviter

| Svit | Resultat | Kommando |
| --- | --- | --- |
| unit (fillista) | 5298 tester: **5296 gröna**, 1 fel och 1 överhoppat. Felet är `sanningsjakt-content` "statementFeeder undviker att samma text kommer direkt igen", som är slumpmässigt och inte rörs av epicen. Testet var grönt 3 av 3 gånger när det kördes ensamt | `node --test --test-concurrency=4` på `test/*.test.{js,mjs}` minus filerna som emulatorskripten kör och `firestore-rules-amneslasning-texter` (som behöver emulatorn): 366 filer |
| fraga-* | **117 av 117** (typer, ordmoln, grund, grind, elev, larare, csv, projektor), inklusive det nya testet för auto-titeln | `node --test test/fraga-*.test.js` |
| `test:rules` | **1288 av 1288** (124 filer, 0 fel). Båda Fråga klassen-filerna kördes: `firestore-rules-fragestunder` har 25 av 25 `it` gröna och `-tester` 10 av 10. De kördes aldrig i A (#930) | `bash admin/qa-fraga-935-svit.sh test:rules` |
| `test:functions` | **Alla 70 filer gröna, 0 fel** (`--test-concurrency=1` som i package.json). Körningen gick i tre omgångar. (1) Hela sviten gav 165 toppnivåtester gröna (252 underfall) från update-login till kurragomma, och sedan stoppades den för minnesbrist. (2) `FILER=` kurragomma till mattematchen-847 gav 5 kurragomma-filer gröna med 107 toppnivåtester. De tre mattematchen-847-filerna föll bara för att emulatorn fick SIGTERM utifrån, när Läxor-epicens emulator startade samtidigt. (3) `FILER=` på de sista 24 filerna (mattematchen-live-847 ×3, butik ×10, matchdagen ×11, bland dem `matchdagen-synlig-899*` som använder `kallor/gamemode-visibility.js`) gav **161 av 161** och exit 0 |
| Bootgrafen | **107 filer, identisk** med `origin/main` `a703765e` (`diff` tom). `fraga-grund.test.js` säger också 107 och att inget kommer ur `src/fraga/` | `node admin/qa-bootgraf-bfs.mjs a703765e` mot `HEAD` |
| behorigheter-doc | **4 av 4**. `BEHORIGHETER.md` har `fragestunder` och `fragestunder/{fs}/svar` med testnyckeln FK | `node --test test/behorigheter-doc.test.js` |
| `sync:matchdagen --check` | "functions/matchdagen/ är synkad." (kopian av `gamemode-visibility.js` med ALLTID_OPPNA/sparrMal) | `node admin/sync-matchdagen-functions.mjs --check` |

## Kvot (§8)

Mätt med Listen-kanalens `addTarget`/`removeTarget` i nätverksloggen, efter en
omladdning:

- **Eleven** på `#/elev/fraga?id=…`: **en** lyssnare för menyn, nämligen frågan
  `fragestunder where classId in [4a] and status == "oppen"` från `fraga-watch.js`.
  Svarssidan återanvänder den, och det finns ingen egen lyssnare på frågestunden.
  Den egna svarsfilen läses **en** gång (`addTarget` direkt följt av `removeTarget`,
  alltså `getDoc`). Övriga lyssnare (studentData, classes, Live, Prov,
  mattematchen) fanns redan före epicen. Skrivningen sker högst en gång per 600 ms
  (`autosparare`, testad i `fraga-elev.test.js`).
- **Projektorn**: frågestunden läses **en** gång (`addTarget` sedan `removeTarget`).
  Sedan finns **en** lyssnare på `fragestunder/{id}/svar`, alltså högst en klass, cirka
  30 dokument. Bläddra, dölj och avslöja ger inga nya läsningar.
- Ingen ny Cloud Function och inget nytt index. Frågan `classId in` + `status ==`
  klarar sig med enkelfältsindex. Det bekräftades i emulatorn, och
  `firestore.indexes.json` är orörd.

## Finputs i den här grenen

1. **Radera fokuserar Avbryt (B, #931).** Förut fokuserades den destruktiva knappen,
   så Enter raderade. Nu får Avbryt fokus. Det är verifierat i webbläsaren
   (`document.activeElement` är `data-act="nej"`, "Avbryt").
   Ändringen ligger i `src/fraga/larare/fkl-lista.js`.
2. **Auto-titeln följer frågan vid redigering (B, #931).** En titel som bara är
   första frågans text (auto-fylld vid sparning) blir tom i formuläret igen. Då
   räknas den om när frågan ändras. En egen titel ligger kvar. Ändringen ligger i
   `fsTillFormular` (`src/fraga/larare/fkl-logik.js`), och det finns ett nytt test i
   `test/fraga-larare.test.js`.
3. **"Till Hem" är inte understruken (C, #932).** `.fkv-hem` har fått
   `text-decoration: none`. Det är verifierat: `getComputedStyle` ger `none`.
   `src/styles.css` är ombyggd med `npm run build:css`.

## Fynd

| # | Del | Allvar | Fynd |
| --- | --- | --- | --- |
| F1 | Rigg (#935) | Stängd | `test:functions` stoppades två gånger av miljön: först för minnesbrist och sedan av SIGTERM när en annan epics emulator startade. Den kördes klart i omgångar med `FILER=` (se "Sviter"): alla 70 filer gröna. Tips: kör test:functions ensam på maskinen |
| N1 | B (#931) | Låg | Listraden visar "Öppen · **18 av 4** har svarat" för seeden `qa-fp-live`, som har 18 svar från påhittade uid i en klass med 4 elever. Det kan inte hända i drift, eftersom reglerna kräver klassmedlemskap. Men en elev som har bytt klass efter att ha svarat räknas fortfarande, så räknaren kan bli större än antalet elever. Kosmetiskt |
| N2 | D (#933) | Låg | `stangFragestund` skriver `status: stangd` först och `resultat` i en andra skrivning. Om den andra skrivningen misslyckas (nätet går ner) visar eleverna "Resultatet kommer strax …" tills läraren slår av och på "Visa resultatet" igen eller öppnar och stänger igen. Det finns ingen automatisk ny skrivning. Kodläst, inte framkallat |
| N3 | E (#934) | Låg / observation | Projektorn läser frågestunden en gång och lyssnar sedan bara på `svar`. Om läraren stänger frågestunden eller byter Live/Tyst i en annan flik medan projektorn visas, syns det inte förrän sidan laddas om. Det påverkar inte kvoten, och svaren syns live |

### Frågor till Elias

- **Q1 (C/D, känt sedan #932).** Elevens stängda resultat visar kamraternas
  önska-fritext **ordagrant**, till exempel "Kull" och "Hoppa hopprep". Om en elev
  skriver ett namn ("Leka med Elsa") syns det för hela klassen. Det är inget uid
  eller namn från systemet, men det kan vara namn i fritexten. Ska fritexten visas
  för eleverna, eller bara räknas? Inte ändrat.
- **Q2 (E, #934).** Specen §5.5 säger "samma **ljusa** projektordesign som Live".
  Projektorn har Live-projektorns (`.lp`) **mörkblå** gradient. Det stämmer med
  Live, men inte med ordet "ljusa". Min bedömning är att "samma som Live" väger
  tyngst, och den mörka bakgrunden läses bra på projektor. Det är alltså inget fel,
  men Elias bör bekräfta.

## Deployordning

1. **`firebase deploy --only firestore:rules`** först. `fragestunder` och `svar` är
   nya samlingar, och utan reglerna nekas lärarens och elevernas skrivningar.
2. **Webben** (Pages) efter reglerna.
3. Inga index och inga nya Cloud Functions. `functions/matchdagen/kallor/gamemode-visibility.js`
   har fått synkkopian av `ALLTID_OPPNA`/`sparrMal`. Det ändrar inte hur functions
   beter sig, så en functions-deploy behövs inte för Fråga klassen. Nästa vanliga
   functions-deploy tar med kopian.

## Riggen

- `admin/qa-fraga-934-preview.sh` (via `barista_serve`, `PORT=8935`) startar
  emulatorn, seedar `qa-larkonton*` och `qa-fraga-934` och startar proxyn.
- `admin/qa-fraga-935-rest.mjs` har kommandona `svara`, `las`, `owner`, `lista` och
  `fokus`. Eleverna loggar in med lösenord och använder riktiga regler. Kommandona
  `owner` och `fokus` använder Bearer owner.
- `admin/qa-fraga-935-svit.sh test:rules|test:functions` använder slumpportar och
  privat konfig utan flock. Kolla `pgrep -af 'firebase[.]js emulators:'` först.
- För webbläsaren behövs två `isolatedContext` (lärare och elev) mot samma origin. Då
  kan båda vara inloggade samtidigt.
