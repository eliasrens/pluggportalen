# UTVECKLINGSUPPDRAG: LÄXOR – ALLA LÄXOR PÅ ETT STÄLLE (PDF, LÄSLÄXA OCH GLOSOR)

Spara som `docs/UTVECKLINGSUPPDRAG_LAXOR.md` och dela upp i en epic med
sub-issues (A–G nedan), som för Prov (#737).

---

# 0. LÄS FÖRST

**Varför:** I dag skickar läraren läsläxan och annat material på andra sätt (papper,
mejl, andra plattformar). Pluggporten ska vara stället där *allt* finns samlat. Vi vill
ha en egen sida, **Läxor**, där eleven ser veckans läxor och kan öppna dem direkt.
Det kan vara en PDF (t.ex. läsläxan), en länk, en text, glosor att öva på, en
gångertabell att träna (t.ex. 2:ans tabell) eller ett område i Plugga. Träningen
ger Pluggmynt.

**Målet i en mening:** Läraren lägger upp en läxa på under en minut och väljer klass
och veckodag. Eleven trycker på **Läxor** i menyn, ser vad som ska göras och till när,
öppnar PDF:en direkt i Pluggporten eller övar glosorna, och bockar av när hen är klar.

Följ husets regler:

- Allt i `src/laxor/` laddas **bara med `import()`** (#271). Lägg till ett test som
  fäller om någon fil därifrån hamnar i den statiska bootgrafen (som
  `test/prov-grund.test.js`).
- CSS-prefix: `.lxe-` (elev), `.lxl-` (lärare). Stilarna i en ny fil under
  `src/styles/`, `npm run build:css`.
- Nya samlingar ska in i `docs/BEHORIGHETER.md` med testnyckel och fälten in i
  `docs/DATAMODELL.md`.
- Svenska i allt som syns, enkel och snäll ton för åk 2–6.

**⚠️ Nytt i Pluggporten: Firebase Storage.** Sajten har i dag ingen Storage (Hitta
rätt!:s egna bilder sparas nedskalade i Firestore). PDF:er är för stora för det, så
den här epicen lägger till Storage: `storage.rules`, `"storage"` i `firebase.json`,
Storage-emulatorn och deploy i `.github/workflows/deploy.yml`. Projektet har redan
Cloud Functions och därmed Blaze-planen, som Storage kräver. Kontrollera ändå det i
sub-issue A och skriv in det i `docs/ADMIN.md`.

## 0.1 Klassrumsverktyget (eliasrens/classroom)

Läraren har också **Klassrumsverktyget** (projektorsidan: morgonskärm,
lektionsplanering, veckosammanfattning, klassråd och en elevskärm i eget
fönster). Det är en **egen sajt med ett eget Firebase-projekt**
(`klassrum-260913-1c02`) och lagrar medvetet **ingen elevdata i molnet**.

Därför gäller:

- **Läxorna, filerna och elevernas bockar bor i Pluggporten.** Eleverna når dem med
  sina egna inloggningar. Bygg ingen läx- eller filhantering i Klassrumsverktyget.
- **Morgonskärmen och lektionsplaneringen** i Klassrumsverktyget är där läraren
  visar dagen för klassen, och "Glöm inte läsläxan till fredag" hör naturligt hemma
  där. Förbered för det redan nu: lägg logiken "veckans läxor för en klass" (titel,
  ämne, slutdatum, bilagornas typer, **inga elevdata och inga bockar**) i en ren
  modul, `src/laxor/veckans-laxor.js`, som går att återanvända. Själva
  visningen i Klassrumsverktyget byggs i Etapp 2.
- Ge läraren en **fast adress** till en projektorvänlig vy av en läxa,
  `#/larare/laxor/visa?id=`. Den visar PDF:en stort och glosorna som en lista,
  så att läraren kan gå igenom läsläxan eller glosorna på tavlan från
  Klassrumsverktyget (knapp eller bokmärke där).

---

# ETAPP 1 – KÄRNAN

## 1. Ord och begrepp

| Ord | Betyder | Var |
| --- | --- | --- |
| Läxa | En uppgift till **en** klass med ett slutdatum. Har en eller flera bilagor. | `laxor/{laxaId}` |
| Bilaga | En del av läxan: PDF, länk, text, glosor eller Plugga-område. | lista `bilagor` i läxan |
| Fil | En uppladdad PDF eller bild. | Storage `laxor/{classId}/{laxaId}/{filId}.pdf` |
| Gloslista | Ord + översättning som eleven övar på. | bilaga av typen `glosor` (inbäddad) |
| Bock | Elevens markering "Klar" och glosresultatet. | `laxor/{laxaId}/elev/{elevUid}` |

## 2. Bilagetyperna

Ett litet register, `src/laxor/bilagetyper.js`, med en fil per typ (samma mönster
som `src/prov/prov-fragetyper.js`).

| id | Namn | Ikon | Läraren gör | Eleven ser |
| --- | --- | --- | --- | --- |
| `pdf` | PDF / bild | 📄 | laddar upp (dra-och-släpp eller välj fil). PDF, JPG, PNG, max 15 MB | öppnar filen **inne i Pluggporten** (se §5.3), med knapparna "Öppna i ny flik" och "Ladda ner" |
| `lank` | Länk | 🔗 | klistrar in en adress + valfri rubrik | ett stort kort som öppnar länken i ny flik |
| `text` | Text | 📝 | skriver en instruktion (enkel formatering: fetstil, listor, som `text-format.js`) | texten |
| `glosor` | Glosor | 🔤 | skriver eller klistrar in ordpar (se §4) | övningsläget för glosor |
| `tabell` | Gångertabell | ✖️ | kryssar i vilka tabeller (0–10, t.ex. bara 2:an, eller 2:an + 5:an + 10:an) och ev. "även division" | övningsläget för tabeller (§4.3) |
| `plugga` | Öva i Plugga | 🎯 | väljer ämne → område (och ev. spelläge) ur befintligt material | kort som går direkt till `#/elev/omrade?subj=&area=` |

En läxa har 1–6 bilagor. Den vanligaste läxan är **en PDF + en kort text**, så
formuläret ska göra just det enkelt.

## 3. Datamodellen

```
laxor/{laxaId}
  classId      string
  createdBy    uid
  titel        string        1–80 tecken ("Läsläxa v. 3")
  amne         string|null   valfri etikett: "Svenska", "Engelska", "Matte" …
  beskrivning  string        0–500 tecken
  bilagor      list<map>     [{ id, typ, ...typens fält }] 1–6 st
                             pdf:    { filId, filnamn, storlek, mime, sokvag }
                             lank:   { url, rubrik }
                             text:   { text }
                             glosor: { fran, till, par: [{ a, b }] }   ("Svenska", "Engelska")
                             tabell: { tabeller: [int 0–10] 1–11 st, division: bool, mal: int (rätt i rad, default 20) }
                             plugga: { subjectId, areaId, mode|null }
  synligFran   timestamp     när eleverna ser den (default nu, kan schemaläggas)
  klarTill     timestamp     slutdatum ("till fredag")
  arkiverad    bool
  myntPa       bool          ger träningen Pluggmynt (default true)
  skapad, andrad  timestamp

laxor/{laxaId}/elev/{elevUid}
  classId      string
  klar         bool
  klarNar      timestamp|null
  glosor       map           { [bilagaId]: { basta: 0–100, forsok: int, senast: timestamp } }
  tabell       map           { [bilagaId]: { basta: int (flest rätt i rad), ratt: int (totalt), forsok: int, senast: timestamp } }
  uppdaterad   timestamp == request.time
```

## 4. Glosor

### 4.1 Läraren
- Två kolumner ("Svenska" | "Engelska", rubrikerna går att ändra till t.ex. Spanska
  eller Tyska), en rad per ordpar, "+ Lägg till ord".
- **Klistra in:** en ruta som tar emot rader som `hund - dog`, `hund;dog`,
  `hund<TAB>dog` (kopierat från Excel/Docs) eller två kolumner. Visa förhandsgranskning.
- 2–40 ordpar. Varning (inte fel) vid dubbletter.
- **Återanvänd:** "Hämta glosor från en tidigare läxa".

### 4.2 Eleven – övningslägen
En glosbilaga öppnar ett litet övningsläge i tre steg. Eleven väljer själv, och
riktningen (sv→en / en→sv) går att byta.
1. **Lär dig** – vändkort: ordet på ena sidan, tryck för att vända. "Kan" / "Inte än".
   Korten eleven inte kan kommer tillbaka.
2. **Para ihop** – återanvänd Memory/Para ihop ur Plugga (`games-match.js`) med
   gloslistan som par, så att inget nytt spel behöver byggas.
3. **Skriv** – ordet visas, eleven skriver översättningen. Rättningen ignorerar
   versaler och mellanslag i början och slutet, och godtar "to run" = "run" och
   `a`/`an`/`the` före substantiv (testa!). Nästan rätt (ett tecken fel) =
   "Nästan! Rätt stavning: …" och räknas inte som rätt.

**Uppläsning:** en 🔊-knapp vid varje ord, med webbläsarens `speechSynthesis`
och rätt språk (`sv-SE`, `en-GB`, `es-ES`, `de-DE`, `fr-FR` ur kolumnrubriken).
Saknas rösten döljs knappen.

Resultatet ("Skriv" i procent, bästa försöket) sparas i elevens bock-dokument.
Eleven ska kunna köra "Skriv" **om och om igen**. Varje omgång blandar ordningen,
och orden eleven svarade fel på kommer oftare i nästa omgång.

### 4.3 Gångertabeller
Läraren kryssar i tabellerna (snabbval: "2:an", "2, 5, 10", "3, 4, 6", "Alla").
Eleven övar med den **befintliga** snabbsvarskomponenten (`src/mult/fast-answer.js`)
och generatorn (`src/mult/generator.js`). Bygg inget nytt spel.
- Generatorn kan i dag bara ta ett intervall (`min/max`). Lägg till
  `opts.tabeller` (lista med faktorer): varje fråga har minst en faktor ur listan,
  t.ex. 2:an = 2×0 … 2×10 och 0×2 … 10×2, utan dubbletter av spegelfrågor i
  samma påse. Med `division: true` blandas 14 ÷ 2 in. Testa i
  `test/mult-generator.test.js`. Mattematchen och Live får inte påverkas (samma
  standardvärden som förut).
- Målet: "Klara 20 rätt i rad" (lärarens `mal`), och sedan "Vill du köra en gång till?".
  En räknare visar rätt i rad och bästa hittills.
- Ett fel nollställer "rätt i rad", men talet eleven missade kommer tillbaka strax efter.

### 4.4 Pluggmynt för läxträning
Eleverna ska **få mynt när de tränar**, både glosor och tabeller. Det ska kännas
lönt att öva lite varje dag, men inte gå att "farma" fram mynt.
- Ny myntkälla **`laxa`** i `src/mynt-dag.js` (`KALLOR`, `PER_GANG`, `PER_DAG`) och
  i Firestore-reglernas `d.kalla in [...]`, med tester i `test/mynt-dag.test.js`.
  Följ husets regel att taket aldrig får skära en legitim utbetalning.
- **Glosor:** 1 mynt per rätt i "Skriv", 0 i "Lär dig" och "Para ihop" (de är
  uppvärmning). **Bonus 10 mynt** första gången eleven klarar 80 % på en gloslista,
  och **bonus 20 mynt** första gången 100 %.
- **Tabeller:** 1 mynt per rätt svar. **Bonus 15 mynt** första gången eleven når
  lärarens mål (t.ex. 20 rätt i rad).
- **Tak:** förslag `PER_GANG.laxa = 80`, `PER_DAG.laxa = 300` (ungefär 15–20
  minuters ivrig träning). När taket är nått visas den befintliga texten
  `MYNT_DAG_TAK_TEXT`. Eleven kan fortsätta öva, och resultatet sparas ändå.
- Bonusarna ges en gång per läxa och elev. Spara dem i bock-dokumentet
  (`bonusar: ["glosor80:<bilagaId>", …]`) och låt reglerna neka att samma bonus
  läggs till två gånger.
- Mynt ges bara medan läxan är synlig och inte arkiverad, men gärna även efter
  slutdatum. Det ska aldrig vara dåligt att öva i efterhand.
- Läraren kan stänga av mynt per läxa ("Ge Pluggmynt för träningen", på som standard).

## 5. Eleven

### 5.1 Menyn
Länken **"Läxor" 🎒** syns alltid i elevmenyn när klassen har minst en läxa som
syns (`synligFran <= nu`, inte arkiverad). Lägg en liten siffra-bubbla med antalet
läxor som inte är klara och har `klarTill` i framtiden. Samma lata watch-mönster som
Prov (`src/ui.js`, `getProvVisible`). Ny läxa → `flash("🎒 Du har fått en ny läxa – titta under <b>Läxor</b>.")`.

Läxor ska gå att nå även under fokusläge och veckoschema (undantag i `sparrMal`, med test).

### 5.2 Läxsidan (`#/elev/laxor`)
- **Den här veckan** överst, sorterat på `klarTill`: kort med ämnesfärg, titel,
  "Till fredag 24/1", ikoner för bilagorna, och en stor bock **"Klar!"**.
- Försenad och inte klar: lugn orange text "Skulle vara klar i onsdags", inget rött
  och ingen skam.
- **Tidigare läxor** hopfällt nedanför (de 4 senaste veckorna). Arkiverade syns inte.
- Ett läxkort öppnar läxsidan med beskrivningen och bilagorna i ordning.

### 5.3 PDF-visaren
- Visa PDF:en **inne i sidan** i en `<iframe>`/`<object>` med Storage-adressen
  (`getDownloadURL`). Alla moderna webbläsare, även på Chromebook, visar PDF
  inbyggt. Bilder visas med `<img>`.
- Fallback för webbläsare som inte visar PDF inbäddat (t.ex. vissa surfplattor):
  stora knappar "Öppna PDF:en" (ny flik) och "Ladda ner".
- Läsläxan läses ofta på surfplatta. Knappen "Helskärm" ska fungera (`helskarm.js`).
- Använd **inte** pdf.js i Etapp 1. Den inbyggda visaren räcker och håller nere
  storleken. Skriv det som ett beslut i issuen.

## 6. Lärarsidan

### 6.1 Ny flik
I `TEACHER_TABS`: flik **"Läxor"**, egen grupp eller i gruppen `material`
(bestäm och motivera i A), route `#/larare/laxor`, lat import av
`src/laxor/larare/page-larare-laxor.js`. Lägg till ett snabbval på Hem: "Lägg upp läxa".

### 6.2 Listan
Per klass, vecka för vecka: titel, ämne, slutdatum, bilageikoner, **"18 av 24 klara"**
(klick → vilka som är klara och glosresultat per elev), knappar **Redigera**,
**Kopiera till annan klass**, **Arkivera**, **Radera**.

### 6.3 Skapa / redigera
Ett formulär på en sida:
1. Klass (en eller flera. Flera = en läxa per klass, men filen laddas upp en gång
   och delas, se §7).
2. Titel, ämne (valfri lista + egen text), beskrivning.
3. Bilagor: knappar **+ PDF/bild**, **+ Länk**, **+ Text**, **+ Glosor**,
   **+ Öva i Plugga**. Bilagorna går att dra i ordning.
4. Slutdatum med snabbval: "Till imorgon", "Till fredag", "Om en vecka", eget datum.
5. Synlig från: "Nu" eller ett datum och klockslag ("visa på måndag kl. 8").
6. **Spara**. Under uppladdning visas en förloppsindikator, och läxan sparas först
   när filen är uppladdad.

**Mall:** "Läsläxa" = PDF + texten "Läs sidorna och svara på frågorna", med ämnet
Svenska och slutdatum nästa fredag ifyllt.

## 7. Regler

### 7.1 Firestore (`match /laxor/{laxaId}`, testnyckel **LX**, `test/firestore-rules-laxor.test.js`)
- **Läsa läxan:** `hasClass(classId)`, eller `isClassMember(classId)` när
  `synligFran <= request.time` och `!arkiverad`.
- **Skapa/uppdatera:** `hasClass`, fälten valideras (`hasOnly`, längder,
  `bilagor.size()` 1–6), `classId`/`createdBy` ändras aldrig.
- **Radera:** `hasClass` (klienten raderar även filerna och `elev`-dokumenten).
- **elev/{elevUid}:** läsa `isSelf || hasClass`. Skriva bara `isSelf` + klassmedlem
  + läxan synlig, `hasOnly(['classId','klar','klarNar','glosor','tabell','bonusar','uppdaterad'])`,
  `glosor.size() <= 6`, `tabell.size() <= 6`, `bonusar` får bara växa (aldrig tas bort
  eller dubbleras). Läraren skriver aldrig här. Klasskamrater läser aldrig.

### 7.2 Storage (`storage.rules`, ny fil, `test/storage-rules-laxor.test.js`)
- Sökväg `laxor/{classId}/{laxaId}/{filnamn}`.
- **Skriva:** lärare med klassen (Storage-regler kan göra `firestore.get()` på
  `teacherAccounts/{uid}` precis som `hasClass` i Firestore. Spegla logiken och
  testa båda rollerna, admin och årskurskonto),
  `request.resource.size < 15 * 1024 * 1024`,
  `request.resource.contentType.matches('application/pdf|image/(jpeg|png|webp)')`.
- **Läsa:** lärare med klassen, eller elev som är klassmedlem (`firestore.get` på
  `classes/{classId}.studentIds`).
- Inget annat. Lägg till ett `test:rules:storage`-skript i `package.json`.

Testfall minst: elev i annan klass nekas filen; elev kan inte ladda upp; för stor
fil nekas; fel filtyp (t.ex. .exe som påstår sig vara PDF via filnamnet) nekas;
årskurskonto utan klassen nekas; elev ser inte en läxa före `synligFran`.

## 8. Tester (ren Node)
- `test/laxor-bilagor.test.js` – validering för alla typer, URL-kontroll (bara
  `https:`), max antal.
- `test/laxor-glosor-inklistring.test.js` – alla inklistringsformat, tomma rader,
  dubbletter, 40-gränsen.
- `test/laxor-glosor-rattning.test.js` – versaler, mellanslag, `to`/`a`/`the`,
  "nästan rätt", å/ä/ö, ñ, ü.
- `test/mult-generator.test.js` – `opts.tabeller` (bara 2:an, 2+5+10, division) och
  att standardläget är oförändrat.
- `test/laxor-mynt.test.js` – mynt per rätt, bonusar en gång, taken, ingen mynt för
  arkiverad läxa eller när läraren stängt av mynt.
- `test/laxor-vecka.test.js` – gruppering per vecka, "Till fredag" över ett årsskifte,
  försenad/klar.
- `test/laxor-grund.test.js` – bootgrafen.
- `test/laxor-grind.test.js` – `sparrMal` släpper igenom `/elev/laxor`.
- QA-rapport `docs/QA-RAPPORT-laxor.md` med skärmdumpar: lärarformulär med PDF och
  glosor, elevens läxsida på Chromebook-storlek, PDF inbäddad, glosövningens tre steg, tabellövningen med "rätt i rad" och myntraden.

## 9. Kvot och prestanda
- Eleven: en lyssnare (klassens synliga läxor, `limit` på de senaste 6 veckorna) +
  läsning av egna bock-dokument bara för läxor som visas.
- PDF:en laddas först när eleven öppnar läxan, aldrig i listan.
- Storage-kostnad: 15 MB × några läxor i veckan × några klasser är liten, men lägg
  en rad i `docs/ADMIN.md` om hur man rensar arkiverade läxor äldre än ett läsår
  (admin-skript, inte automatiskt i Etapp 1).

---

# ETAPP 2 – SENARE (bygg inte nu)
- **Glosförhör:** läraren startar ett glosförhör på projektorn (via Live) på veckans gloslista.
- **Lämna in:** eleven laddar upp ett foto av sin uppgift eller skriver ett svar.
- **Hemmet:** en skrivskyddad länk för vårdnadshavare som visar veckans läxor.
- **Ljudfil:** läraren läser in läsläxan som ljud (MP3) för elever som behöver höra texten.
- Koppling till veckoschemat (#902): läxan dyker upp under rätt lektion.
- **Klassrumsverktyget:** en ruta "Veckans läxor" på morgonskärmen och i
  lektionsplaneringen, byggd på `veckans-laxor.js`. Utred i en egen issue hur
  Klassrumsverktyget får läsa den informationen från Pluggportens Firebase-projekt
  utan elevdata. Ett förslag är ett skrivskyddat, anonymt dokument per klass som
  Pluggporten uppdaterar, med en hemlig nyckel som läraren klistrar in en gång i
  Klassrumsverktyget.

---

# Sub-issues (förslag)

- **A – Grunden:** Storage in i projektet (config, emulator, deploy, ADMIN.md),
  bilagetyper, datamodell, Firestore- och Storage-regler med tester, docs, bootgraf-test.
- **B – Lärarens formulär och lista** utan glosor (§6), uppladdning med förlopp.
- **C – Elevens läxsida + menylänk + PDF-visaren** (§5).
- **D – Glosor för läraren:** editor + inklistring (§4.1).
- **E – Glosor för eleven:** vändkort, para ihop, skriv om och om igen, uppläsning (§4.2).
- **E2 – Gångertabeller:** `opts.tabeller` i generatorn, lärarens kryssrutor, elevens övning (§4.3).
- **E3 – Pluggmynt för läxträning:** källan `laxa`, bonusar, tak, regler (§4.4).
- **F – "Klar"-bockar och lärarens översikt** "18 av 24 klara" + glosresultat.
- **G – QA-rapport** och finputs.
