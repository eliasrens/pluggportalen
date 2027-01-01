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

## Lärarsidan (sub-issue B, #938)

| Fil | Vad |
| --- | --- |
| `src/laxor/laxor-storage.js` | **Enda** modulen som laddar Storage-SDK:t: `storage()`, `laddaUpp(fil, sokvag, { mime, onProgress, signal })` (uploadBytesResumable), `filUrl(sokvag)`, `raderaFil`, `raderaMapp(classId, laxaId)`, `storageFelText(err)`. Delas med C. |
| `src/laxor/laxtext.js` | Text-bilagans formatering, ren: `laxTextHtml(text)` (`**fetstil**`, rader med `- `/`* `/`• ` = punktlista, `1. ` = numrerad, tom rad = nytt stycke, HTML escapas alltid) och `laxTextKort(text, max)`. Delas med C. |
| `src/laxor/larare/page-larare-laxor.js` | Fliken `#/larare/laxor` (`TEACHER_TABS`, gruppen Undervisning): listan, eller formuläret med `?vy=ny` (`&id=` redigera, `&kopia=` kopiera, `&mall=laslaxa`, `&klass=`). |
| `src/laxor/larare/laxl-lista.js` | Listan per klass (klassen som är vald i vänstermenyn; sparas per konto, `pp:larare:<uid>:klass`), vecka för vecka efter slutdatum, nyast först; äldre än förra veckan hopfällt; arkiverade bara med kryssrutan. Platsen för "18 av 24 klara" är `<span class="lxl-klara" data-laxa="…" hidden>` – F fyller den (`laxl-klara.js`, #941). |
| `src/laxor/larare/laxl-form.js` + `laxl-form-bilagor.js` | Formuläret (§6.3) och bilagedelen (ordning med ⋮⋮ eller ↑/↓). |
| `src/laxor/larare/laxl-bilagor.js` | Redigerarna för pdf, länk, text och Plugga + **kroken `LAGG_TILL`**: D lägger `{ typ: "glosor", text: "Glosor", ladda }` och E2 `{ typ: "tabell", … }` på de markerade raderna – `ladda()` ger `rita(b, { andra, ersatt })`. Saknas en redigerare visas en sammanfattning och bilagan sparas som den är. |
| `src/laxor/larare/laxl-ops.js`, `laxl-fil-ops.js` | Ren logik (test/laxor-larare.test.js): datum/snabbval, mallen, utkasten, `valideraUtkast` (en plan per klass), filvalet (typen ur filens första byte), listans veckor. |
| `src/laxor/larare/laxl-spara.js` | Spara (ren, Firebase via `deps`): validera allt → ladda upp filerna med gemensamt förlopp → skriv läxorna → (redigering) radera filer som inte används. Går något fel raderas filerna som aldrig fick en läxa. |
| `src/laxor/larare/laxl-data.js` | Firestore: `listaLaxor(classId)` (en fråga `classId ==` – inget sammansatt index), `hamtaLaxa`, `sparaLaxa`, `sattArkiverad`, `raderaLaxa` (bockar → filer → läxan). Laddar Storage-SDK:t först när en fil behövs. |
| `src/laxor/larare/laxl-visa.js` | Projektorvyn `#/larare/laxor/visa?id=` (route i `app.js`, som `/larare/prov/tillfalle`): titel, slutdatum och bilagorna stort; PDF i `<iframe>`, bild i `<img>`, glosorna som tabell, tabellerna som text; Helskärm. |
| `src/styles/59-laxor-larare.css` | Stilarna (`.lxl-`), `npm run build:css`. |

Hem har snabbvalet **"Lägg upp läxa"** (`#/larare/laxor?vy=ny`).

### Beslut och antaganden (B)

1. **Flera klasser = filen laddas upp en gång per klass.** Läraren väljer filen
   en gång; Spara laddar upp samma `File` till `laxor/{klass}/{läxa}/{filId}.pdf`
   för varje vald klass (beslut 2) – förloppet räknar alla uppladdningarna som en.
   Samma `filId` i alla klasser, olika mappar.
2. **Kopiera till annan klass = nytt utkast, filen kopieras vid Spara.** Formuläret
   öppnas med originalets innehåll, ingen klass vald, synlig nu (ett passerat
   slutdatum blir "Till fredag"). Spara hämtar originalets fil i webbläsaren
   (`fetch` på `getDownloadURL`, en gång även till flera klasser) och laddar upp
   den i den nya läxans mapp. **Kräver CORS på bucketen** (docs/ADMIN.md §9);
   utan den ber formuläret läraren välja filen igen.
3. **Läxan sparas efter filerna.** Läxans id skapas i klienten
   (`doc(collection(db, "laxor")).id`) så att sökvägen finns före uppladdningen;
   storage.rules kräver ingen läxa för läraren (beslut 4). Avbryt stoppar
   uppladdningen (AbortSignal → `task.cancel()`) och städar.
4. **Filtypen kontrolleras på innehållet.** Filens första byte (`%PDF-`, PNG,
   JPEG, WebP) avgör `contentType` – en .exe som heter .pdf nekas redan i
   formuläret (storage.rules ser bara den typ klienten anger). WebP godtas men
   nämns inte i texten (§2: "PDF, JPG, PNG").
5. **Redigering byter aldrig klass** (reglerna, §7.1) – klassvalet är låst; för fler
   klasser finns Kopiera. En ny fil får ett nytt `filId`; den gamla raderas först
   när läxan är sparad.
6. **"Synlig från: Nu"** = klientens klocka när läxan sparas. En läxa som redan
   syns behåller sin tid när den redigeras.
7. **Ämnet** är fri text med förslag (`<datalist>`: Svenska, Engelska, Matte, SO,
   NO …), högst 40 tecken.
8. **Listan läser klassens alla läxor** (en fråga per klassbyte, inga lyssnare).
   Läraren lägger upp några läxor i veckan, så det är få dokument; vill vi
   begränsa senare krävs ett index (`classId`, `klarTill`).
9. **Mallen Läsläxa:** titeln "Läsläxa v. N" (veckan för slutdatumet), Svenska,
   PDF + texten "Läs sidorna och svara på frågorna", slutdatum nästa fredag.
10. **QA mot emulatorn:** `admin/qa-emulator-proxy.mjs` skickar `/v0/…` till
    Storage-emulatorn när `FIREBASE_STORAGE_EMULATOR_HOST` är satt och ger sidan
    `globalThis.__PP_STORAGE_URL`; `laxor-storage.js` kopplar då SDK:t dit.

## Elevens sida (sub-issue C, #939)

| Fil | Vad |
| --- | --- |
| `src/laxor/elev/laxor-watch.js` | Bevakaren (som Prov): EN lyssnare på klassens synliga läxor + REST-frågan efter nya läxor + elevens bockar, menyns svar `false \| { antal }`, `sattKlar`, "ny läxa"-flashen. Laddas med `import()` från `ui.js` (`getLaxorVisible`) |
| `src/laxor/elev/laxor-rest.js`, `laxor-rest-form.js` | Nya läxor via Firestores REST-API (`documents:runQuery` med elevens ID-token) – se beslut 3. Formen (frågan, svaret) är ren och testad |
| `src/laxor/elev/laxor-elev-logik.js` | Ren logik: bubblan, menyn, frågans fönster, vilka bockar som läses, ämnesfärg, datumraden (`test/laxor-elev.test.js`) |
| `src/laxor/elev/laxor-elev-sida.js` | `#/elev/laxor` (Den här veckan + Senare + Tidigare läxor hopfällt) och `#/elev/laxor?id=` (en läxa) |
| `src/laxor/elev/lxe-bilagor.js` | En vy per bilagetyp. **Kroken för E/E2:** `OVNINGAR.glosor` / `OVNINGAR.tabell` = `() => import("./lxe-glosor.js").then((m) => m.glosVy)`; vyn får `(bilaga, { laxa, meId })` och returnerar `{ el, destroy? }`. Tills dess visar en platshållare orden/tabellerna |
| `src/laxor/elev/lxe-pdf.js` | PDF-visaren: `<iframe>` (PDF) eller `<img>` (bild) från `filUrl`, "Öppna i ny flik", "Ladda ner", "Helskärm" (`helskarm.js`); reserven (stora knappar) när `navigator.pdfViewerEnabled === false`. Ingen pdf.js |
| `src/styles/58-laxor-elev.css` | `.lxe-` (även sidomenyns bubbla `.lxe-meny-bubbla`) |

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

### Utloggad på en läxlänk (#982)

`pageLaxor` skickar en utloggad elev till porten och sparar länken (`minnsMal` i `src/ui-grund.js`,
sessionStorage). Efter inloggningen går eleven till läxan i stället för huset; en ny elev väljer figur först.
Målet används en gång, gäller i 30 minuter och kan bara vara en `#/elev/…`-sida. Stod läxan redan öppen för
en elev i samma flik när sessionen gick ut gäller det bara den eleven. Test: `test/laxor-lank-982.test.js` (hela appen i node, `test/helpers/laxlank-rig.mjs`).

## Gångertabeller (sub-issue E2, #942)

| Fil | Vad |
| --- | --- |
| `src/mult/generator.js` | `opts.tabeller` (faktorer) + `opts.division`: påsen har varje par med minst en faktor ur listan EN gång i slumpad ordning (2×7 eller 7×2, aldrig båda i samma påse), med division även `t·k ÷ t` (`op: "div"`, nyckel `"14:2"`). Utan `tabeller` är strömmen byte för byte densamma som före #942 (avtryck i `test/mult-generator.test.js`). Kopian i `functions/matchdagen/kallor/` synkas med `npm run sync:matchdagen`. |
| `src/laxor/larare/laxl-tabell.js` | Redigeraren bakom "+ Gångertabell" (`LAGG_TILL`): snabbvalen ur `TABELL_SNABBVAL` (ersätter kryssen), kryssrutor 0–10, "Även division", mål (1–100, tomt = 20) och en rad som säger vad eleverna tränar. |
| `src/laxor/elev/lxe-tabell.js` | Övningen (`OVNINGAR.tabell`), två knappar (#969, se nedan): "Hoppa på isflak" och "Skriv svaren" → snabbsvaret (`src/mult/fast-answer.js`, CSS:en laddas lat) → "Du klarade 20 rätt i rad!" → "Vill du köra en gång till?". Räknaren: rätt i rad, stapel mot målet, bästa hittills. **Myntkroken för E3:** `tabellMynt.ratt` / `tabellMynt.malNatt` (se filhuvudet). |
| `src/laxor/elev/lxe-tabell-logik.js` | Ren logik (`test/laxor-tabell.test.js`): frågekällan (generatorn + missade tal tillbaka med två frågor emellan) och räknaren (`registrera`, `nyOmgang`, `attSpara`). |
| `src/laxor/elev/lxe-tabell-spara.js` | `tabellSparning(…)`: den enda sparningen av `tabell[bilagaId]`, för båda övningarna (#969). |
| `src/laxor/elev/lxe-tabell-spel.js` | `oppnaHavshoppet(…)`: Havshoppet (`src/hopp/`, laddas med `import()`) i helskärmsramen, och resultatet efter "Sluta" (#969). |
| `src/laxor/elev/lxe-lamna.js` | `innanUtloggning(fn)`: sparningen och mynten som logga ut-knappen i `ui.js` väntar på, högst 1,5 s (#969). |
| `src/styles/60-laxor-tabell.css` | `.lxe-tabell-*` och `.lxl-tabell-*` (bygg om `src/styles.css` med `npm run build:css`). |

### Beslut och antaganden (E2)

1. **Bockens fält:** `tabell[bilagaId] = { basta, ratt, forsok, senast }` – `basta` =
   flest rätt i rad någonsin, `ratt` = rätt svar totalt, `forsok` = antal **omgångar**
   med minst ett svar (som glosornas "Skriv"-omgångar), inte antal svar.
2. **Skrivningar:** `ratt`/`forsok` som `increment()` i en `setDoc(merge)` – ingen
   läsning först. Högst en skrivning var 5:e sekund under övningen, direkt när målet
   nås, när eleven slutar (knapp/Esc), lämnar sidan eller döljer fliken. `klar`
   skrivs aldrig på chans (bevakningens `null` kan betyda "gick inte att läsa"):
   saknas bocken nekar reglerna skrivningen, och den görs om med `klar: false`.
   "Bästa hittills" i sessionen hålls per elev (en utloggning laddar inte om
   sidan på en delad dator). Misslyckas skrivningen
   (läxan arkiverad) fortsätter övningen och ökningarna följer med nästa skrivning.
   `basta` skrivs som klientens största värde – två enheter samtidigt kan i värsta
   fall skriva ett lägre `basta` (ofarligt; E3:s bonus ska ändå kontrolleras mot målet).
3. **Påsen i tabelläget** viktar inte (varje par en gång) – vikten i standardläget ger
   två kopior, vilket här skulle bli spegeldubbletter. Division = nämnaren ur listan
   (`14 ÷ 2` för 2:an, inte `14 ÷ 7`), ingen division med 0; "Alla" + division blir
   alltså mest division (66 par + 110 divisioner per påse).
4. **Målet stoppar omgången:** efter "X rätt i rad" räknas inget förrän eleven väljer
   "Ja, kör igen" (rätt i rad börjar om på 0, bästa hittills står kvar).
5. **Övningen startar på knapptryck:** snabbsvaret tar tillbaka fokus hela tiden, så
   den får inte vara igång medan eleven läser PDF:en eller bockar Klar!.

QA: läraren skapar en läxa med "+ Gångertabell" → 2:an i `qa-laxor-939-preview.sh`
(`qaadmin`), eleven `4a01` öppnar den (seeden har även `qa-tabell`, 2:an + 5:an).

### Hoppa på isflak (Havshoppet i läxan, #969)

Gäller alla läxor med bilagan Gångertabell, också de som redan ligger ute.
Uppdraget: `docs/UTVECKLINGSUPPDRAG_HAVSHOPPET.md` §6.2 och tillägget.

1. **Rollerna:** i "Hoppa på isflak" nöter eleven, i "Skriv svaren" visar eleven att
   tabellen sitter. Läxans tabeller och "även division" gäller i båda. Målet och
   bonusen nås bara i "Skriv svaren".
2. **Bocken:** spelet ökar `ratt` och `forsok` (en per spelstart med minst ett svar,
   inte per plask). `basta` skickas aldrig med, så lärarens översikt visar
   "Bäst 0 i rad · 30 rätt" och målet ser inte klart ut.
3. **Mynten:** ett per rätt svar genom `tabellMynt.ratt`, samma kassa och tak.
   Spelet anropar aldrig `tabellMynt.malNatt`.
4. **Sparningen** är gemensam (`lxe-tabell-spara.js`). Räknarna ligger kvar i minnet
   med elevens uid i nyckeln. Det som inte gick att spara följer med nästa gång samma
   elev öppnar läxan. Bocken får en skrivning i taget.
5. **Delad dator:** `skrivBock` och kassan i `lxe-mynt.js` skriver bara när vyns elev
   fortfarande är inloggad. Annars väntar de på att samma elev kommer tillbaka.
   Logga ut-knappen väntar på den sista sparningen.
6. **En övning i taget:** startar eleven en tabell stängs den som var igång. Spelet
   lyssnar på hela sidans tangenter, och snabbsvaret håller kvar fokus.
7. **Går spelet inte att öppna** visas en rad om det, och "Skriv svaren" finns kvar.

#### Val som gjordes under bygget, och varför

- **"Hoppa igen" ligger som andra knapp på resultatet**, efter "Nu kan du testa att
  skriva svaren". Den som vill nöta mer behöver bara ett tryck.
- **Resultatet visas kvar i helskärmen.** Då hoppar inte skärmen när spelet slutar.
  Helskärmen släpps när eleven går vidare till "Skriv svaren".
- **Bara en tabellövning i taget på sidan**, även när läxan har flera tabeller. Annars
  går samma tangenttryck till två övningar.
- **"Avbryt" syns medan spelet laddas**, så att en långsam dator inte låser fast eleven.
- **Logga ut väntar högst 1,5 s på svaren och mynten**, eftersom nästa elev kan sitta vid
  samma dator. Det krävde en rad i `src/ui.js`, utanför läxornas kod.
- **Det som inte hann sparas ligger kvar i minnet för just den eleven**, tills samma elev
  loggar in igen utan att sidan har laddats om. Stängs fliken helt kan de sista sekunderna
  gå förlorade, som tidigare.
- **Ett svar räknas när figuren landar.** Ett hopp som avbryts av att eleven lämnar sidan
  räknas inte, varken i bocken eller i mynten.

Tester: `test/laxor-hopp-969.test.js`.

## Glosor för eleven (sub-issue E, #943)

| Fil | Vad |
| --- | --- |
| `src/laxor/glosor-rattning.js` | Ren rättning för "Skriv": `rattaGlosa(svar, facit)` → `{ ratt, nastan, facit }` (`test/laxor-glosor-rattning.test.js`). Inga beroenden, ligger bredvid `glosor-inklistring.js` |
| `src/laxor/elev/lxe-glosor.js` | Övningen (`OVNINGAR.glosor`): ordlistan med 🔊, riktningen (⇄), stegknapparna 1–3, sparningen och **myntkroken `glosorMynt`** för E3 (se filhuvudet) |
| `src/laxor/elev/lxe-glosor-lar.js`, `-para.js`, `-skriv.js` | Ett steg per fil: `(ctx) → städa()` med `ctx = { yta, g, ritaTal }` (Skriv även `basta`, `ratt`, `omgangKlar`) |
| `src/laxor/elev/lxe-glosor-delat.js` | Uppläsningen (`speechSynthesis`, `rostFor`, `lasUpp`, `talKnapp`) och stegens gemensamma markup |
| `src/laxor/elev/lxe-glosor-logik.js` | Ren logik (`test/laxor-glosor.test.js`): `glosKort` (riktningen), `sprakKod`, vändkortsleken, Para ihop-bräden, `skrivOmgang`, `procent`, `nyttResultat` |
| `src/laxor/elev/lxe-bock.js` | `skrivBock(laxa, meId, falt)` – bockskrivningen som E2 hade i `lxe-tabell.js`, nu delad av tabell och glosor (klar rörs aldrig; saknas bocken görs skrivningen om med `klar: false`) |
| `src/games-match.js` | `mountPara(body, pairs, { hint, onDone })` – Para ihop-brädet utbrutet ur `startPara`; Plugga-läget går genom samma bräde och visar resultatet med mynt som förut |
| `src/styles/62-laxor-glosor.css` | `.lxe-glos-*` (bygg om `src/styles.css` med `npm run build:css`) |

### Beslut och antaganden (E)

1. **Bockens fält:** `glosor[bilagaId] = { basta, forsok, senast }` – `basta` = bästa
   "Skriv"-omgången i procent (0–100), `forsok` = antal **färdiga** Skriv-omgångar
   (`increment`). En skrivning per färdig omgång; misslyckas den görs ett nytt
   försök efter 5 s (och annars med nästa omgång). `basta` skrivs som vyns största
   värde – en äldre flik kan skriva ett lägre (som E2, ofarligt). Lär dig och Para ihop sparas inte (och ger inga mynt, §4.4).
   En omgång som avbryts mitt i räknas inte.
2. **En omgång i Skriv** = alla ord en gång i blandad ordning + en extra gång för
   varje ord eleven svarade fel på i förra omgången (aldrig två gånger i rad).
   Procenten = rätt / antal frågor i omgången, så 100 % kräver även de extra.
3. **Rättningen** (utöver specen): dubbla mellanslag, `.`/`!`/`?` sist och
   NFC/NFD spelar ingen roll, inte heller `¿`/`¡` först; `att springa` = `springa`
   som `to run` = `run`; facit med alternativ godtar vart och ett och hela facit:
   snedstreck (`big/large`) alltid, komma (`glad, lycklig`) bara när varje del är
   ett ord – `Hej, hur mår du?` godtar inte `hej`;
   parentes i facit är valfri (`(en) hund`). Bara engelskans `a`/`an`/`the` tas
   bort – `el`/`la`/`der`/`le` hör till ordet (genus är en del av glosan).
   "Nästan" = ett tecken bytt, saknat, extra eller två bokstäver i fel ordning,
   aldrig för ord på ett tecken. Har läraren samma ord två gånger med olika
   översättning godtas båda.
4. **Riktningen** gäller alla tre stegen och startar om steget. Standard är
   lärarens ordning (`fran` → `till`).
5. **Para ihop** = Plugga-brädet (`mountPara`), högst 6 par per bräde som i Plugga;
   längre listor delas jämnt i flera bräden (13 ord = 5 + 5 + 3). Står ett ord
   flera gånger (på någon sida) blir raderna ETT par (`glad` ↔ `happy / cheerful`)
   – annars vore två likadana kort ett "fel" par (`paraPar`).
6. **Lär dig:** "Inte än" lägger kortet efter 3 andra kort (sist om färre är kvar).
7. **Uppläsning:** språket ur kolumnrubriken – svenska/engelska/spanska/tyska/franska
   på svenska, engelska eller språket självt ("Español"). Rösten väljs exakt
   (`en-GB`) eller samma språk (`en-US`); ingen röst = ingen 🔊. I Skriv kan bara
   frågeordet (och facit efter svaret) läsas upp. Okänd rubrik ("Ord") = ingen 🔊.
8. **Specialtecken:** för spanska, tyska och franska visas knappar med språkets
   bokstäver under svarsrutan (en svensk Chromebook saknar ñ, ß, ç …).

QA: `PORT=8943 bash admin/qa-laxor-939-preview.sh` – seeden har `qa-glosor`
(4 ord, Svenska → Engelska) och `qa-glosor-es` (9 ord, Svenska → Spanska, två
Para ihop-bräden). Elev `4a01` / `lilla123`.

## Klar-bockar och lärarens översikt (sub-issue F, #941)

| Fil | Vad |
| --- | --- |
| `src/laxor/larare/laxl-klara.js` | `klaraRaknare(klass)` → `{ fyll(rot, laxor) }`: fyller listans `.lxl-klara` med knappen "18 av 24 klara"; klick fäller ut översikten under kortet (elev, ✓ + när, en kolumn per glos-/tabellbilaga, Uppdatera). Laddas lat från `laxl-lista.js` (en rad där). |
| `src/laxor/larare/laxl-klara-logik.js` | Ren logik (`test/laxor-klara.test.js`): `klaraText`, `kapaAntal`, `raknaKlara`, `skaRaknas`, `resultatBilagor`, `lasGlos`/`lasTabell` (defensivt), `resultatText`, `klarNarText`, `oversikt`. |
| `src/larare-undervisning/laxor.css` | Listan och detaljytan (`.lxl-rad`, `.lxl-klara`, `.lxl-oversikt`). Ersätter `61-laxor-oversikt.css` (#996). |

### Beslut och antaganden (F)

1. **Siffran = en räknefråga per läxa** (`getCountFromServer(elev where klar == true)`,
   en läsning per läxa i stället för en per elev). Reglerna släpper igenom den för
   läraren med klassen (`test/firestore-rules-laxor-oversikt-941.test.js`). Bara för
   läxor som syns i listan: de öppna veckorna direkt, "Äldre läxor" när den fälls ut.
   Schemalagda läxor får ingen siffra (ingen elev kan ha bockat). Svaren sparas
   medan listan visas (Arkivera/Radera läser inte om dem).
2. **N = klassens `studentIds`.** Räknefrågan kan inte filtrera på klassens elever,
   så en elev som lämnat klassen men bockat räknas med – siffran kläms till N.
   Översikten (klick) läser läxans bockar (≤ en per elev) och elevernas namn (en
   gång per klass och listvisning, `getStudentsByIds`) och räknar exakt; den
   siffran ersätter räknefrågans. "Alla 24 klara" när alla är klara.
3. **Resultaten läses defensivt.** Reglerna prövar inte `glosor`/`tabell`-fälten,
   så fel typ → "–" och talen kläms (glosor 0–100 %, övriga ≥ 0). Grönt = målet
   nått (glosor 100 %, tabell lärarens mål i rad, standard 20).
4. **Elevens sida (fix från #942:s test):** `hamtaLaxa(id)` läser en läxa som inte
   finns i bevakningen med REST (`GET laxor/{id}`, `hamtaRestLaxa`), inte SDK:ts
   `getDoc` – den går över Listen-strömmen och nekas för en läxa som blivit synlig
   efter att strömmen öppnades ("Läxan finns inte" tills omladdning). En sådan
   läxa läggs in i bevakningen (listan och bubblan). Offline → SDK:t som reserv.

## Pluggmynt för läxträningen (sub-issue E3, #944)

| Fil | Vad |
| --- | --- |
| `src/laxor/laxor-mynt.js` | Ren logik (`test/laxor-mynt.test.js`): `laxaGerMynt`, bonusarna (`BONUS`, `glosBonusar`, `tabellBonusar`, `bonusFalt`), kassan för mynten per rätt (`rattSvar`, `attBetala`, `efterBetalning`, `noteraTak`, `visatSaldo`), `delaUpp`. |
| `src/laxor/elev/lxe-mynt.js` | Kopplingen: `kopplaGlosor`/`kopplaTabell` fyller krokarna `glosorMynt`/`tabellMynt` (laddas lat ihop med övningen i `OVNINGAR`), betalar via `data-mynt.js` `tjanaMynt("laxa", …)` och ritar myntraden. |
| `src/mynt-dag.js` + `firestore.rules` | Källan `laxa`: `PER_GANG.laxa = 80`, `PER_DAG.laxa = 300`. |
| `src/data-mynt.js` | `tjanaMynt(…, { medDok })`: ett dokument till (bocken) i samma transaktion. |

### Beslut och antaganden (E3)

1. **Mynten per rätt betalas i klump**, inte en transaktion per svar (§9): kassan
   per bilaga betalas högst var 10:e sekund, direkt när en Skriv-omgång är klar
   eller målet i tabellen nås, och när fliken döljs. Varje utbetalning ≤ 80
   (`delaUpp`/`attBetala`), så taket per gång skär aldrig en legitim utbetalning.
   Timern betalar även när vyn redan stängts; `pagehide` gör ett sista försök
   (laddas sidan om kan högst 10 s mynt gå förlorade). Offline → mynten ligger
   kvar i kassan och provas igen efter 30 s.
2. **Bonusarna:** en egen utbetalning per bonus (10, 20, 15 – alla ≤ 80), med
   posten i bockens `bonusar` i SAMMA transaktion (`medDok`). Bocken – inte
   "första gången" ur `basta` – avgör: finns posten betalas ingenting. Klipper
   dagstaket bonusen skrivs ingenting, och bonusen ges nästa gång eleven når
   gränsen. 100 % första gången = två utbetalningar (glosor80, sedan glosor100).
3. **Vad reglerna kan bevisa (säkerhet):** `myntDagOk` ser bara källan och
   beloppet, inte varför. En förfalskad klient kan alltså ta ut 80 per skrivning
   upp till dagstaket 300 – lika mycket som en ivrig elev får på riktigt. Att
   binda bonusen hårdare (t.ex. mot `basta`) skulle inte hjälpa: `glosor`/`tabell`
   skrivs också av eleven. Reglerna för bonusarna: rätt form
   (`glosor80|glosor100|tabellmal:<bilage-id>`, prövat med `join` + regex), bara
   växa, inga dubbletter, ≤ 18, en ny post bara när `myntPa` är på, och bocken
   bara när läxan syns – så en bonustransaktion för en dold eller arkiverad
   läxa, eller med mynten av, nekas i sin helhet. `myntDagOk` är orörd utom
   källan och talen (PR #860 ska kunna rebasa).
4. **Mynt bara för synliga läxor med `myntPa`:** läxan läses ur bevakningen vid
   varje rätt svar (lärarens ändringar live); finns den inte där längre
   (arkiverad) → inga mynt. Gäller även efter slutdatum.
5. **Dagstaket nått:** raden visar `MYNT_DAG_TAK_TEXT`, inga fler utbetalningar
   i dag för eleven (i sessionen), övningen och sparningen fortsätter.
6. **Myntraden:** mynten från bilagan i sessionen ("+12 Pluggmynt", `coinIcon`
   – inte mynt-emojin), bonusarna och takraden. Tabellens bonus visas i
   "Du klarade …"-beskedet (`data-mynt-klart`).
7. **`meId` i krokarna:** E/E2 skickar med vyns elev. Mynt som inte hann betalas före
   en utloggning ligger kvar på elevens post tills samma elev är tillbaka (#969).

**Deploy:** `firebase deploy --only firestore:rules` FÖRE webben (källan `laxa`
och bonusregeln). Inga functions.

## Slut-QA och finputs (sub-issue G, #945)

Rapport: `docs/QA-RAPPORT-laxor.md` (skärmdumpar i `docs/laxor-qa/`). Finputsen:

| Var | Ändring |
| --- | --- |
| `laxor-mynt.js` `myntRadDelar` + `elev/lxe-mynt.js` | Myntradens summa = mynten för rätt svar; bonusarna bara på egna rader och bara i omgången de gavs (töms vid nästa rätt svar). Sidomenyns saldo (`[data-sido-mynt]` i `ui.js`) skrivs direkt efter varje utbetalning. |
| `elev/lxe-glosor-logik.js` `rekordText`, `lxe-glosor.js` | Aldrig "Bästa hittills: 0 %". Ett valt steg skrollar stegraden överst (Kan/Inte än syns i 1366×768). |
| `glosor-inklistring.js` | "hund dog" utan skiljetecken: "skriv ett streck mellan orden …" (inte "bara ett ord"). |
| `larare/laxl-klara.js` `uppdatera` + `laxl-lista.js` | "X av N klara" läses om högst en gång per minut medan listan och fliken syns (`UPPDATERA_MS`), och när fliken blir synlig igen. |
| `elev/laxor-elev-logik.js` `delaAktuella` | Lördag och söndag: den kommande veckan hör till "Den här veckan". |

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
- **Bonusarna:** se E3 nedan (beslut 3) – posterna prövas till formen, men
  reglerna kan inte veta att eleven faktiskt nådde 80 % eller målet. Dagstaket
  för källan `laxa` är det som håller.
- **Länkar (C):** reglerna prövar inte typernas fält (beslut 7), så elevvyn kör
  `arHttps` igen innan en `lank` visas – en `javascript:`-adress blir aldrig en länk.
- I produktion kostar varje filläsning för en elev Firestore-läsningar
  (`classes/{classId}` och `laxor/{laxaId}`) – PDF:en laddas bara när eleven
  öppnar läxan (§9), så det är få.
