# Läxor – teknisk översikt (epic #936)

Spec: [`docs/UTVECKLINGSUPPDRAG_LAXOR.md`](UTVECKLINGSUPPDRAG_LAXOR.md). Datamodellen:
[`docs/DATAMODELL.md`](DATAMODELL.md) "Läxor". Behörigheterna:
[`docs/BEHORIGHETER.md`](BEHORIGHETER.md) (`laxor`, `laxor/{laxaId}/elev`, Storage).
Drift och deploy: [`docs/ADMIN.md`](ADMIN.md) §9.

Grunden (sub-issue A, #937) innehåller bara rena moduler, regler och docs – inget
användargränssnitt. Allt i `src/laxor/` laddas bara med `import()` (#271);
`test/laxor-grund.test.js` fäller om en fil därifrån hamnar i bootgrafen.

## Modulerna

| Fil | Vad |
| --- | --- |
| `src/laxor/bilagetyper.js` | Registret `BILAGETYPER` (pdf, lank, text, glosor, tabell, plugga), `bilagetyp(id)`, `bilageIkon(b)`, `validateBilagor(lista, ctx)` |
| `src/laxor/typer/<typ>.js` | En typ per fil: `{ id, namn, ikon, beskrivning, validera(b, ctx) }`. Plus små hjälpare: `filSokvag` (pdf), `arHttps` (lank), `glosDubbletter` (glosor), `TABELL_SNABBVAL` (tabell), `pluggaAdress` (plugga) |
| `src/laxor/typer/delat.js` | `GRANS` (alla gränser på ett ställe), `ID_RE`, `FIL_MIME` |
| `src/laxor/laxa-validera.js` | `validateLaxa(obj, { classId, laxaId, nu })` → `{ ok, errors, warnings, value }`, samma form som `validateProv` |
| `src/laxor/veckans-laxor.js` | Ren modul utan beroenden: `veckansLaxor` (§0.1), veckohjälpare (`veckoStart`, `isoVecka`, `perVecka`, `grupperaElevLaxor`), texterna (`tillText` "Till fredag 24/1", `forsenadText` "Skulle vara klar i onsdags"), status (`arSynlig`, `laxStatus`) och slutdatumets snabbval (`tillImorgon`, `tillFredag`, `omEnVecka`) |

### Bilagetypregistret

NY TYP = en ny fil i `src/laxor/typer/` + en rad i `BILAGETYPER` + typen i
`lxBilagaOk` i `firestore.rules` (testet i `test/laxor-bilagor.test.js` håller
listorna i synk). `validera(b, ctx)` returnerar `{ ok, fel, varningar, value }`:
felen på svenska utan plats (`validateBilagor` sätter "Bilaga 2 (Länk): …"),
`value` = typens egna fält utan `id`/`typ`.

Typfilerna är rena (ingen DOM) så att valideringen testas i Node. Vyerna
(formuläret i B/D, elevens visning i C/E) läggs i egna filer bredvid och slår upp
typen i registret – samma registry, men visningen i separata moduler.

## Beslut (sub-issue A)

1. **Lärarfliken: en egen grupp, "Läxor", inte i Material.** `TEACHER_GROUPS` får
   `{ key: "laxor", label: "Läxor", icon: "clipboard" }` (eller en ny ikon) efter
   Prov, och `TEACHER_TABS` fliken `laxor` → `#/larare/laxor` (B bygger den).
   Motivering: Material är *innehåll* som läraren bygger en gång och återanvänder
   (områden, texter, banor) och är en enda sida med egna underflikar
   (`teacher-material.js ?flik=`) – en läxa är något läraren gör *varje vecka*,
   till en klass, med ett datum och en uppföljning ("18 av 24 klara"). Det liknar
   Prov (egen grupp med Mina prov + Provtillfällen) mer än Material. En egen
   toppflik gör det också till ett klick från Hem, vilket målet "under en minut"
   kräver. Snabbvalet "Lägg upp läxa" på Hem pekar dit.
2. **En fil per klass.** Storage-sökvägen bär klassen
   (`laxor/{classId}/{laxaId}/{filId}.{ext}`), och reglerna släpper bara in den
   klassens elever. "Flera klasser = en läxa per klass, filen laddas upp en gång
   och delas" (§6.3) blir därför: läraren *väljer* filen en gång, formuläret laddar
   upp den en gång per klass (samma `File`, en kopia per läxa). Det håller
   reglerna enkla och säkra (ingen elev i 4b kan läsa 4a:s mapp), och att radera
   eller arkivera en klass läxa kan aldrig ta bort en annan klass fil.
   Firestore-reglerna nekar en pdf-bilaga vars `sokvag` inte ligger i läxans egen
   mapp. "Kopiera till annan klass" kopierar alltså också filen.
3. **Ingen pdf.js i Etapp 1** (§5.3). PDF:en visas med webbläsarens inbyggda
   visare i `<iframe>`/`<object>` från `getDownloadURL`, bilder med `<img>`, och
   knapparna "Öppna i ny flik"/"Ladda ner" är reserven. Det håller sajten liten.
4. **Eleven läser en fil bara när läxan syns.** §7.2 kräver bara klassmedlemskap
   för att läsa, men testlistan säger "elev ser inte en läxa före `synligFran`".
   `storage.rules` läser därför också `laxor/{laxaId}` och kräver samma klass,
   `synligFran <= nu` och inte arkiverad. Läraren laddar upp filen *före* läxan
   sparas (§6.3) – det går, för läraren behöver inget läxdokument.
5. **Slutdatumet är dagens slut.** `klarTill` sparas som 23:59:59.999 lokal tid
   (`slutetAvDagen`), så "Till fredag" är försenad först på lördagen.
   "Till fredag" = nästa fredag efter idag (på en fredag: veckan efter).
6. **Gränser som specen inte satte:** ämne ≤ 40 tecken, text-bilaga ≤ 2000 tecken,
   länk ≤ 2000 tecken och rubrik ≤ 100, filnamn ≤ 200, glosornas kolumnrubriker
   ≤ 30 och ord ≤ 100, tabellmålet 1–100 rätt i rad, `bonusar` ≤ 18 (6 bilagor ×
   3 bonusar). WebP godtas som bild (§7.2 tillåter den, §2 nämner bara JPG/PNG).
7. **Reglerna prövar inte typernas fält** – Firestore-regler kan inte gå igenom en
   lista. De prövar läxans gränser, att varje bilaga (alla sex platser) har ett
   giltigt `id` och en känd `typ`, och pdf-sökvägen. Resten gör `validateLaxa`.
8. **Ingen mynt-regel här.** Källan `laxa`, bonusarnas mynt och taken kommer i E3;
   reglerna i A säger bara att `bonusar` växer utan dubbletter.

## Elevens sida (sub-issue C, #939)

| Fil | Vad |
| --- | --- |
| `src/laxor/elev/laxor-watch.js` | Bevakaren (som Prov): EN lyssnare på klassens synliga läxor + REST-frågan efter nya läxor + elevens bockar, menyns svar `false \| { antal }`, `sattKlar`, "ny läxa"-flashen. Laddas med `import()` från `ui.js` (`getLaxorVisible`) |
| `src/laxor/elev/laxor-rest.js`, `laxor-rest-form.js` | Nya läxor via Firestores REST-API (`documents:runQuery` med elevens ID-token) – se beslut 3. Formen (frågan, svaret) är ren och testad |
| `src/laxor/elev/laxor-elev-logik.js` | Ren logik: bubblan, menyn, frågans fönster, vilka bockar som läses, ämnesfärg, datumraden (`test/laxor-elev.test.js`) |
| `src/laxor/elev/laxor-elev-sida.js` | `#/elev/laxor` (Den här veckan + Senare + Tidigare läxor hopfällt) och `#/elev/laxor?id=` (en läxa) |
| `src/laxor/elev/lxe-bilagor.js` | En vy per bilagetyp. **Kroken för E/E2:** `OVNINGAR.glosor` / `OVNINGAR.tabell` = `() => import("./lxe-glosor.js").then((m) => m.glosVy)`; vyn får `(bilaga, { laxa, meId })` och returnerar `{ el, destroy? }`. Tills dess visar en platshållare orden/tabellerna |
| `src/laxor/elev/lxe-pdf.js` | PDF-visaren: `<iframe>` (PDF) eller `<img>` (bild) från `filUrl`, "Öppna i ny flik", "Ladda ner", "Helskärm" (`helskarm.js`); reserven (stora knappar) när `navigator.pdfViewerEnabled === false`. Ingen pdf.js |
| `src/styles/56-laxor-elev.css` | `.lxe-` (även sidomenyns bubbla `.lxe-meny-bubbla`) |

Menyn: länken `{ villkor: "laxor", oppen: true }` står i `ui.js` `NAV_LANKAR` (grupp
"mitt", efter Hem) – Läxor är ingen modul i `STUDENT_MODULES` (inget att slå av/på,
inget låsmål). Routen är undantagen i `sparrMal` (`app.js`, `test/laxor-grind.test.js`).

### Beslut och antaganden (C)

1. **Läxor nås under fokusläge och veckoschema – men inte under ett provlås.**
   §5.1 säger "även under fokusläge"; ett prov är också ett fokuslås, och en PDF
   eller en länk under provet vore ett fusk-hål. Så `sparrMal` och menyn släpper
   igenom `/elev/laxor` utom när `las.lock.mal.typ === "prov"` (även efter
   inlämning med "Bara övning"/"Välj själv"; "klassens vanliga läge" ger ingen grind).
2. **Lyssnarens fönster:** `synligFran` mellan 6 veckor bakåt och 60 sekunder
   före serverns nu (`serverNow`, klockan synkas innan), `orderBy synligFran desc`,
   `limit 60`, `classId in` elevens klasser (≤ 30). Indexet (`classId`,
   `arkiverad`, `synligFran` desc) ligger i `firestore.indexes.json` ⚠️ deploy
   `firestore:indexes`. **En läxa vars `synligFran` ligger mer än 6 veckor bakåt
   syns inte**, även om slutdatumet ligger framåt (fönstret är §9:s; en läxa
   publiceras normalt nära sitt slutdatum).
3. **Nya läxor medan eleven är inne (F1 i testet):** SDK:ts frågor (onSnapshot,
   getDocs, getDocsFromServer) går över EN långlivad Listen-ström, och reglerna
   prövar `synligFran <= request.time` mot tiden då **strömmen öppnades** –
   verifierat mot emulatorn: efter ~3 minuter nekas en fråga med gränsen
   "nu − 60 s" medan samma fråga med gränsen vid strömmens start går. Lyssnaren
   kan alltså aldrig flyttas fram, inte heller genom att startas om. Därför:
   - lyssnaren startas EN gång (gräns = bevakningens start) och ger ändringar live;
   - nya och schemalagda läxor hämtas med ett eget REST-anrop (`documents:runQuery`,
     request.time = nu): `synligFran` efter förra gränsen till "nu − 60 s", samma
     index och regler, en läsning när inget är nytt. Högst var 3:e minut vid
     sidbyte, var 10:e minut medan fliken syns och när fliken blir synlig igen;
   - nekas lyssnaren redan från start (strömmen var äldre än gränsen) hämtar
     REST-frågan hela 6-veckorsfönstret; ett misslyckat REST-anrop provas igen
     med samma fönster nästa gång.
   Läxor som kommit via REST är inte live: arkiverar läraren en sådan läxa
   försvinner den hos eleven först vid nästa inloggning/omladdning.
4. **Flashen** visas en gång per läxa och session för läxor som inte är klara,
   har slutdatum framåt och inte setts på läxsidan (`localStorage`
   `pp-laxor-sedda:<uid>`, bara läxor som finns i bevakningen sparas). En läxa
   räknas som flashad först när flashen faktiskt visats – på avatarvalet, på
   läxsidan och under ett provlås väntar den till nästa sidbyte.
5. **Bockarna** (`laxor/{id}/elev/{uid}`) läses en gång per läxa: direkt för
   läxor med slutdatum den här veckan eller senare (bubblan behöver dem), för
   äldre först när "Tidigare läxor" fälls ut. Klar!-knappen skriver `classId`,
   `klar`, `klarNar` (serverTimestamp eller null) och `uppdaterad` med `merge`.
6. **Bubblan** = synliga läxor som inte är klara och vars `klarTill` inte passerat
   (försenade räknas inte – de står kvar lugnt orange på sidan). Länken syns så
   fort klassen har en synlig läxa, även när bubblan är 0.
7. **"Den här veckan" = slutdatum till och med söndag i veckan som nu ligger i**
   (även försenade från tidigare i veckan, §5.2). Nästa vecka och framåt står
   under en egen rubrik, **Senare** (`delaAktuella`). Inget den här veckan men
   något senare → "Inga läxor den här veckan."
8. **Ämnesfärgen** tas ur ämnesetiketten med Plugga-kortens tabell (svenska =
   lila, engelska = rosa, matte = orange, NO = grön, SO = blå); okänt ämne får en
   fast färg ur listan, inget ämne = neutral grå.
9. **Felen i PDF-visaren** har egna elevtexter (`storageFelText` är skriven för
   lärarens uppladdning).

QA mot emulatorn: `PORT=8939 bash admin/qa-laxor-939-preview.sh` (auth, firestore,
storage) – elev `4a01` / `lilla123`; seeden `admin/qa-laxor-939-seed.mjs` lägger in
läxor med PDF och bild.

## Att tänka på i nästa sub-issues

- **Elevens lyssnare (C):** frågan måste vara `where("classId", "==", k)`,
  `where("arkiverad", "==", false)`, `where("synligFran", "<=", nu)` – utan
  `synligFran`-villkoret nekas hela frågan (reglerna kan då inte bevisa att den
  bara träffar synliga läxor). En klient vars klocka går före servern får
  "permission-denied" – dra av en marginal (t.ex. 2 minuter) från `nu`.
  En schemalagd läxa dyker inte upp förrän lyssnaren startas om (t.ex. vid
  sidbyte eller en timer vid nästa `synligFran`). Frågan behöver ett sammansatt
  index (`classId`, `arkiverad`, `synligFran`) i `firestore.indexes.json`.
- **Läraren (B):** frågor på `where("classId", "in", egnaKlasser)` (årskurskonton
  får inte lista hela samlingen). Radera = klientbatch: bockarna
  (`laxor/{id}/elev/*`), filerna i Storage och sist läxan.
- **Storage-reglernas `firestore.get()`** läser emulatorns eget projekt
  (`pluggportalen-so-2026`) – därför använder `test/storage-rules-laxor.test.js`
  det projekt-id:t och körs i ett eget skript, `npm run test:rules:storage`.
- **Storage läser Firestore** (`firestore.get()` i `storage.rules`). I produktion
  kräver det rollen `roles/firebaserules.firestoreServiceAgent` för Storages
  tjänstekonto – första `firebase deploy --only storage` frågar om den. Utan den
  nekas alla filer (docs/ADMIN.md §9). Emulatorn märker inte det här.
- **Bonusarna (E3):** reglerna i A kontrollerar bara att `bonusar` växer utan
  dubbletter, inte vad posterna betyder – eleven kan själv lägga till
  `"glosor100:b1"`. E3 får därför aldrig betala ut mynt bara för att listan växt:
  myntregeln måste koppla bonusen till resultatet (`glosor.{id}.basta`,
  `tabell.{id}.basta` mot läxans `mal`) och till läxans bilage-id.
- **Länkar (C):** reglerna prövar inte typernas fält (beslut 7), så elevvyn kör
  `arHttps` igen innan en `lank` visas – en `javascript:`-adress blir aldrig en länk.
- I produktion kostar varje filläsning för en elev Firestore-läsningar
  (`classes/{classId}` och `laxor/{laxaId}`) – PDF:en laddas bara när eleven
  öppnar läxan (§9), så det är få.
