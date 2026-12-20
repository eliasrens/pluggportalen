# UTVECKLINGSUPPDRAG: FRÅGA KLASSEN – RÖSTA, ÖNSKA OCH TYCK TILL

Spara som `docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md` och dela upp i en epic med
sub-issues (A–F nedan), som för Prov (#737) och Matchdagen (#867).

---

# 0. LÄS FÖRST

**Varför:** Läraren använder i dag *Prov* för att låta klassen rösta ("vad ska vi
göra på fredag?") och samla in önskemål. Det fungerar, men det står "Prov" på det,
och eleverna blir stressade. Vi vill ha en egen, lättviktig modul för att fråga
klassen saker – som Mentimeter, men inne i Pluggporten där allt redan finns.

**Målet i en mening:** Läraren skapar på under en minut en fråga (eller några),
öppnar den för en klass, eleverna svarar från sin meny, och läraren ser svaren –
antingen *live på projektorn* (staplar och ordmoln) eller *i lugn och ro* i en lista.

Följ husets regler:

- Allt i `src/fraga/` laddas **bara med `import()`** (#271). Lägg till ett test som
  fäller om någon fil därifrån hamnar i den statiska bootgrafen (som
  `test/prov-grund.test.js`).
- CSS-prefix: `.fkv-` (elev), `.fkl-` (lärare), `.fkp-` (projektor). Lägg stilarna
  i en ny fil under `src/styles/` och kör `npm run build:css`. Redigera inte
  `styles.css` direkt.
- Nya samlingar ska in i `docs/BEHORIGHETER.md` med testnyckel (annars fäller
  `test/behorigheter-doc.test.js`), och fälten in i `docs/DATAMODELL.md`.
- Inga nya Cloud Functions i Etapp 1. Allt går med klientskrivningar + regler.
- Svenska i allt som syns, enkel och snäll ton för åk 2–6.

---

# ETAPP 1 – KÄRNAN

## 1. Ord och begrepp

| Ord | Betyder | Var |
| --- | --- | --- |
| Frågestund | En eller flera frågor som läraren ställer till **en** klass. Har status och visningsläge. | `fragestunder/{fsId}` |
| Fråga | En post i frågestundens lista `fragor`. Har en typ. | fält i frågestunden |
| Svar | Det en elev svarat på hela frågestunden (alla frågor i ett dokument). | `fragestunder/{fsId}/svar/{elevUid}` |

Oftast är det **en fråga åt gången**. Men läraren ska kunna trycka
"+ Lägg till fråga" och ställa några till samtidigt ("det här vill jag veta också").
Formuläret ska börja med en enda fråga och inte se ut som en enkät.

## 2. Frågetyperna

Ett litet register, `src/fraga/fragetyper.js`, med en fil per typ i
`src/fraga/typer/` – samma mönster som `src/prov/prov-fragetyper.js`. En ny typ =
en fil + en rad i registret.

| id | Namn | Ikon | Läraren anger | Eleven gör | Resultat |
| --- | --- | --- | --- | --- | --- |
| `rosta` | Rösta | 🗳️ | 2–8 alternativ (text, valfri emoji) + "flera val tillåtna" på/av | trycker på ett (eller flera) stora kort | staplar med antal och procent, vinnaren markerad |
| `onska` | Önska / skriv fritt | 💭 | ev. exempeltext | skriver kort text (max 80 tecken), max 3 önskningar per fråga | ordmoln + lista med identiska svar sammanslagna |
| `skala` | Tyck till | ⭐ | min-/maxetikett (t.ex. "Inte alls" / "Jättemycket"), 1–5 | trycker 1–5 (stjärnor eller smileys) | fördelning + medelvärde |

Varje typ har: `id, namn, ikon, beskrivning, validera(fraga), tomtSvar(), rensaSvar(svar, fraga), arBesvarad(svar), sammanstall(allaSvar, fraga), renderElev(fraga, svar, {onChange}), renderResultat(fraga, sammanstallning, {projektor})`.

**Normalisering för `onska`:** trimma, gemener, slå ihop flera mellanslag, ta bort
skiljetecken i slutet. "Film!", "film" och " Film " räknas som samma önskan. Visa
den vanligaste stavningen. Ordmolnet byggs på hela önskningar (inte enstaka ord),
så "titta på film" står kvar som en fras.

**Validering:** frågetext 1–200 tecken, `rosta` 2–8 unika alternativ, högst 10
frågor per frågestund. Fel visas vid fältet, inte bara överst.

## 3. Datamodellen

```
fragestunder/{fsId}
  classId        string        klassen
  createdBy      uid           läraren
  titel          string        1–80 tecken ("Fredagsaktivitet")
  fragor         list<map>     [{ id, typ, text, ...typens fält }] 1–10 st
  visning        "live" | "tyst"
  anonym         bool          true = läraren ser inte vem som svarat vad (default true)
  visaForElever  bool          eleverna ser resultatet när frågestunden stängts (default false)
  status         "forberedd" | "oppen" | "stangd"
  skapad, oppnad, stangd   timestamp

fragestunder/{fsId}/svar/{elevUid}
  classId        string        (= frågestundens, för radering)
  svar           map           { [fragaId]: typens svarsvärde }
  uppdaterad     timestamp     == request.time
```

- Ett svarsdokument per elev → en elev kan bara rösta **en gång** per fråga, men
  kan ändra sig så länge frågestunden är öppen.
- **Anonym:** svaren lagras fortfarande per uid (behövs för "en röst per elev"),
  men lärar-UI:t visar aldrig namn när `anonym == true` – bara antalet som svarat.
  Skriv det tydligt i lärar-UI:t: "Anonymt för klassen och på projektorn. Du som
  lärare kan inte se vem som svarat vad."
  Om ni hellre vill ha riktig anonymitet: dokumentera valet i issuen.
- **Radera:** klientbatch som Prov (alla `svar` + frågestunden).

## 4. Firestore-reglerna

Ny `match /fragestunder/{fsId}` med testnyckel **FK** och testfilen
`test/firestore-rules-fragestunder.test.js` (lägg den i `test:rules` i
`package.json`).

- **Läsa frågestunden:** `hasClass(classId)`, eller `isClassMember(classId)` när
  `status in ['oppen', 'stangd']`. En förberedd frågestund syns aldrig för eleven.
- **Skapa:** `hasClass`, `createdBy == request.auth.uid`, `status == 'forberedd'`
  eller `'oppen'`, fälten valideras (`keys().hasOnly`, typer, längder, `fragor.size() <= 10`).
- **Uppdatera:** `hasClass`. `classId` och `createdBy` ändras aldrig. Status:
  `forberedd→oppen`, `oppen→stangd`, `stangd→oppen`. **`fragor` får inte ändras
  när det finns svar**, så att läraren inte råkar byta alternativ under en röstning.
  Enklast: `fragor` får bara ändras när `status == 'forberedd'`.
- **Radera:** `hasClass`.
- **Svar – läsa:** `isSelf(elevUid)` eller `hasClass(frågestundens classId)`.
  Klasskamrater läser **aldrig** varandras svar.
- **Svar – skapa/uppdatera:** `isSelf(elevUid)`, eleven i klassen, frågestunden
  `oppen`, `classId` = frågestundens, `keys().hasOnly(['classId','svar','uppdaterad'])`,
  `svar is map`, `svar.size() <= 10`, `uppdaterad == request.time`.
  Formen på varje svar valideras i klienten (`rensaSvar`) och räknas om vid
  sammanställningen, så att trasiga värden aldrig syns. Reglerna kontrollerar
  storleken (inga enorma dokument).
- **Svar – radera:** `hasClass`.

Testfall minst: elev i annan klass nekas läsa/svara; elev läser inte kamraters svar;
elev kan inte svara på förberedd/stängd; elev kan inte byta classId; årskurskonto
utan klassen nekas; lärare kan inte ändra `fragor` efter öppning; för stort svar nekas.

## 5. Lärarsidan

### 5.1 Ny flik
I `TEACHER_TABS` (`src/teacher-shared.js`): flik **"Fråga klassen"**, grupp `live`,
route `#/larare/fraga`, ikon `chat` (lägg till linje-ikonen om den saknas), lat import
av `src/fraga/larare/page-larare-fraga.js`.

Lägg även till ett snabbval "Fråga klassen" på lärarens Hem (#807).

### 5.2 Listan
Mina frågestunder, nyast först, grupperade per klass: titel, antal frågor, status
(Förberedd / Öppen · 14 av 22 har svarat / Stängd), knappar **Öppna**, **Stäng**,
**Visa resultat**, **Projektor**, **Kopiera** (ny förberedd kopia, t.ex. till en
annan klass), **Radera** (bekräftelse).

### 5.3 Skapa
Ett formulär på en sida, inte en wizard:
1. Klass (förvald: senast använda).
2. Titel (valfri – tom = första frågans text).
3. Frågan: välj typ med tre stora knappar (Rösta / Önska / Tyck till), skriv frågan,
   fyll i typens fält. **"+ Lägg till fråga"** under.
4. Visning: **Live på projektorn** eller **Tyst – bara jag ser svaren**.
5. Anonymt (på som standard) och "Visa resultatet för eleverna när jag stänger".
6. Knappar: **Öppna nu** (skapa + öppna) och **Spara till senare**.

Mallar som snabbstart (fyller formuläret): "Vad ska vi göra på fredag?" (rösta),
"Vad vill du lära dig mer om?" (önska), "Hur kändes lektionen?" (tyck till).

### 5.4 Resultatvyn (`#/larare/fraga/resultat?id=`)
- Live-uppdaterad (en `onSnapshot` på `svar`), "14 av 22 har svarat".
- En sektion per fråga med typens `renderResultat`.
- Om inte anonym: lista över vem som inte svarat än (bra för påminnelse).
- Knapp **Exportera** → CSV (en rad per svar; utan namn om anonym).

### 5.5 Projektorvyn (`#/larare/fraga/projektor?id=`)
Helskärm, stor text, samma ljusa projektordesign som Live (återanvänd
`src/live/proj-scale.js` för skalning till projektorn).
- Överst: frågan + "Gå in på Pluggporten och tryck på **Fråga klassen**".
- Svaren växer fram live: staplar som animeras, ordmolnet där nya önskningar
  "poppar in" och vanliga önskningar blir större.
- Pilar ←/→ (och knappar) för att bläddra mellan frågorna om det är flera.
- **"Dölj resultat"**: visar bara "17 har svarat", så att klassen inte påverkas av
  hur andra röstat. Avslöja sedan med en knapp (bra för röstning).
- Visas även när `visning == "tyst"`, men då startar den med dolt resultat.

## 6. Eleven

### 6.1 Menyn
Länken **"Fråga klassen" 💬** syns i elevmenyn bara när elevens klass har en
**öppen** frågestund. Använd samma mönster som Prov i `src/ui.js`
(`getProvVisible`, en `onSnapshot`, lat import av `src/fraga/fraga-watch.js`).
När läraren öppnar en ny frågestund: `flash("💬 Din lärare vill fråga klassen något – tryck på <b>Fråga klassen</b>.")`.

Fråga klassen ska **inte** stoppas av fokusläget eller veckoschemat. Den ska
alltid gå att nå när den är öppen (lägg undantaget i grinden `sparrMal` i
`src/app.js`, med test). Den ska inte heller vara en opt-in-modul i
`enabledModules`. Att läraren öppnar en frågestund är redan valet.

### 6.2 Svarssidan (`#/elev/fraga`)
- Är det en öppen frågestund öppnas den direkt. Finns det flera öppna visas först
  en lista att välja i.
- En fråga i taget med stora tryckytor (fungerar på Chromebook och surfplatta),
  "Fråga 2 av 3", Nästa/Tillbaka.
- Sparar automatiskt (debounce ~600 ms) och visar "Sparat ✓". Ingen
  "Skicka in"-stress. På sista frågan visas en knapp **Klar** som visar
  "Tack! Du kan ändra dig så länge frågan är öppen."
- Stängd frågestund: "Frågan är stängd." Om `visaForElever`: visa resultatet
  (aldrig namn).
- Ger **inga** Pluggmynt i Etapp 1. Belöningar gör att eleverna svarar för att få
  mynt, inte för att tycka till.

## 7. Tester (ren Node, `node --test`)

- `test/fraga-typer.test.js` – validering, `rensaSvar` (klipper text, tar bort
  okända alternativ, max 3 önskningar), `sammanstall` för alla tre typer,
  normaliseringen i `onska` ("Film!" == "film").
- `test/fraga-ordmoln.test.js` – storlekar och sortering, tom lista, 200 svar.
- `test/fraga-grund.test.js` – inget ur `src/fraga/` i bootgrafen.
- `test/fraga-grind.test.js` – `sparrMal` släpper igenom `/elev/fraga` under fokusläge.
- Reglerna: `test/firestore-rules-fragestunder.test.js` (se §4).
- QA-rapport i `docs/QA-RAPPORT-fraga-klassen.md` med skärmdumpar (lärarformulär,
  elevvy på liten skärm, projektor med staplar och med ordmoln).

## 8. Kvot och prestanda
- Eleven: en lyssnare för menyn (öppna frågestunder i klassen) + en läsning av
  den egna svarsfilen. Skrivning max en gång per ~600 ms.
- Läraren/projektorn: en lyssnare på `svar` för en frågestund (en klass = högst ~30 dokument).

---

# ETAPP 2 – SENARE (bygg inte nu, men stäng inte dörren)

- Fler typer: **Rangordna** (dra i ordning), **Ja/Nej** snabbknapp, **Bild-val**.
- "Snabbfråga": en knapp på projektorn i Live som ställer en enda fråga utan formulär.
- Elevförslag: eleverna föreslår alternativ som klassen sedan röstar om.
- Återkommande frågestund ("Hur kändes veckan?" varje fredag) med trend över tid.
- Koppling till Klasscentret: röstningen avgör vad klasskassan läggs på.

---

# Sub-issues (förslag)

- **A – Grunden:** typregistret + de tre typerna, datamodell, regler + regeltester,
  docs (BEHORIGHETER/DATAMODELL), bootgraf-test. Inget UI.
- **B – Lärarens skapa-formulär och lista** (§5.1–5.3).
- **C – Eleven:** menylänk, watch, svarssidan, grinden (§6).
- **D – Resultatvyn + CSV** (§5.4).
- **E – Projektorvyn:** staplar, ordmoln, dölj/avslöja, bläddra (§5.5).
- **F – QA-rapport** och finputs.
