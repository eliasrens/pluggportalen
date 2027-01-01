# Lärarsidan: så kördes emulatorn i #997

> **Kör alltid med `--project demo-…`, aldrig med det riktiga projektet.** Ett id som börjar på `demo-` finns inte på riktigt.
>
> **Kör inte npm-skripten som startar emulatorn** (`test:rules`, `test:functions`, `test:import`, `test:e2e`, `emulators` med flera). Skriv kommandot själv med demo-projektet, som nedan.
>
> Kör aldrig `firebase deploy` eller `firebase hosting:*`, inte heller i en kopia.

Kört 2026-12-31 på commit `c8be21a7`. Emulatorerna var Auth, Firestore och Functions.

## Vad som provades

Appens egen datakod (`src/data.js`, `src/data-teacher-accounts.js`, `src/season.js` med flera) kördes i Node mot de riktiga reglerna och functions. **Sidorna öppnades inte i en webbläsare mot emulatorn.** De provades bara i förhandsvisningen, med stubbar.

## Det som behövs

| Del | Det som användes |
| --- | --- |
| Node | 22.22.1 |
| `firebase` (firebase-tools) | 16.0.1, låg redan i `~/.local/bin` |
| Java | 25, i `~/.barista/uppdrag/verktyg/jre25/bin`. Den ligger inte i `PATH`, så `java` ser ut att saknas |
| Paket i roten | `firebase` 11.10.0, `firebase-admin` 12.7.0, `@firebase/rules-unit-testing` 4.0.1 |
| Paket i `functions/` | `firebase-admin` 13.10.0 med flera |

**#999 kör en egen `npm install` i sin kopia och länkar inte till någon annan mapp.** I #997 kördes `npm install` inte. Paketen länkades då in från en mapp som används för utläggning, och det ska inte göras igen. Länkarna är borttagna. Installationen nedan är alltså inte provad i #997, och den kan ge andra versioner än de i tabellen.

## 1. Gör en egen kopia och byt projekt-id

Kopian ligger utanför arbetskopian, så att inget kan checkas in av misstag. `KOPIA` är hela sökvägen till en mapp som **inte finns än**.

Kör hela blocket på en gång, inte rad för rad. Det stannar vid första felet: om `KOPIA` är tom, om mappen redan finns, om den ligger i ett repo eller om kopieringen misslyckas. Bytet av projekt-id och webbnyckel görs bara i den nya mappen. Filen `.emulatorkopia` läggs dit allra sist, när allt annat har gått bra. Blocken längre ned kräver den, så en halvfärdig kopia går inte att använda. Spärrarna är tillagda efter körningen i #997. De är provade med bytet, men utan `npm install`.

```bash
export KOPIA=            # till exempel /hela/sökvägen/till/emulator-999

bash -euo pipefail -c '
: "${KOPIA:?Sätt KOPIA först}"
case "$KOPIA" in /*) ;; *) echo "KOPIA ska vara hela sökvägen" >&2; exit 1;; esac
if git -C "$(dirname "$KOPIA")" rev-parse --git-dir >/dev/null 2>&1; then echo "KOPIA ligger i ett repo" >&2; exit 1; fi
mkdir "$KOPIA"                    # stannar om mappen redan finns
git archive HEAD | tar -x -C "$KOPIA"
cd "$KOPIA"

npm install                       # inte provat i #997
(cd functions && npm install)     # inte provat i #997

test "$PWD" -ef "$KOPIA" && test ! -e .git || { echo "Fel mapp: $PWD" >&2; exit 1; }
grep -rlIZ "pluggportalen-so-2026" . --exclude-dir=node_modules | xargs -0 sed -i "s/pluggportalen-so-2026/demo-997/g"
if grep -rlI "pluggportalen-so-2026" . --exclude-dir=node_modules; then echo "Det riktiga id:t finns kvar i filerna ovan" >&2; exit 1; fi

# Den riktiga webbnyckeln byts mot en påhittad. Emulatorn godtar vilken som helst.
NYCKEL="AIzaSy[A-Za-z0-9_-]{33}"
grep -rlIZE "$NYCKEL" . --exclude-dir=node_modules | xargs -0 -r sed -Ei "s/$NYCKEL/pahittad-nyckel/g"
grep -q "apiKey: \"pahittad-nyckel\"" src/firebase-config.js || { echo "apiKey i src/firebase-config.js är inte bytt" >&2; exit 1; }
if grep -rlIE "$NYCKEL" . --exclude-dir=node_modules; then echo "Den riktiga nyckeln finns kvar i filerna ovan" >&2; exit 1; fi

touch .emulatorkopia              # sist: en halvfärdig kopia får inget märke
echo "Kopian är klar"
'
```

Gå inte vidare om det inte står "Kopian är klar". Blocken nedan börjar med samma kontroll och gör inget utanför kopian.

Bytet av id gäller alla filer i kopian, bland annat `.firebaserc`, `src/firebase-config.js` och testerna. Webbnyckeln (`apiKey`) byts också, så att kopian bara har påhittade uppgifter. Kör bytena aldrig i arbetskopian.

## 2. Egna portar

`firebase.demo.json` gjordes av kopians `firebase.json`. Databasen, lagringen och `predeploy` togs bort.

```bash
cd "${KOPIA:?}" && test -f .emulatorkopia && node -e '
const fs = require("fs"), f = JSON.parse(fs.readFileSync("firebase.json"));
f.emulators = {
  auth: { host: "127.0.0.1", port: 19997 },
  firestore: { host: "127.0.0.1", port: 18997, websocketPort: 18998 },
  functions: { host: "127.0.0.1", port: 15997 },
  hub: { host: "127.0.0.1", port: 14997 },
  logging: { host: "127.0.0.1", port: 14998 },
  ui: { enabled: false }, singleProjectMode: true,
};
delete f.database; delete f.storage;
f.functions.forEach((x) => delete x.predeploy);
fs.writeFileSync("firebase.demo.json", JSON.stringify(f));'
```

Inga testfiler behöver ändras. `functions-teacher-accounts` och `functions-student-create` har port 5001 som förval, men använder `FUNCTIONS_EMULATOR_HOST` när den är satt (steg 4). `functions-hitta-ratt-egna` anropar inte Functions-emulatorn.

## 3. Klientkoden mot riktiga functions

De sex flödena ligger i `test/larare-emulator-999.test.mjs`. Den kopplar själv appens kod till Functions-emulatorn genom `test/helpers/riktiga-functions-999.mjs`, så inget behöver bytas i kopian. Utan emulator hoppas flödena över, och med ett annat projekt än `demo-…` stannar filen direkt.

I #997 fanns inte filen. Då byttes `test/helpers/fb-emu/functions.js` i kopian, och flödena låg i en egen testfil som togs bort med kopian.

## 4. Kör

Titta på `free -m` först. Under 3 GB tillgängligt: vänta. Kör en tung sak i taget.

Sätt miljön först, i samma terminal som körningarna. Import- och functions-testerna i #999 kördes med en tom `XDG_CONFIG_HOME` och
alla fem adresserna satta.

```bash
export PATH=~/.barista/uppdrag/verktyg/jre25/bin:$PATH
export JAVA_TOOL_OPTIONS=-Xmx512m
unset GOOGLE_APPLICATION_CREDENTIALS
export XDG_CONFIG_HOME="$(mktemp -d)"                 # en tom mapp: datorns inloggning används inte

# Samma demo-projekt överallt, även i --project nedan
export GCLOUD_PROJECT=demo-997 GOOGLE_CLOUD_PROJECT=demo-997
export FIREBASE_CONFIG='{"projectId":"demo-997"}'     # bara om den används

# Alla fem adresserna, även för emulatorer som inte startas
export FIRESTORE_EMULATOR_HOST=127.0.0.1:18997
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:19997
export FUNCTIONS_EMULATOR_HOST=127.0.0.1:15997
export FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:17997
export FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:16997
```

Portarna till Auth, Firestore och Functions är de i `firebase.demo.json`. Databasen och lagringen finns inte i filen. Testerna som
behöver databasen kräver att den läggs till, med samma port som ovan.

Sedan de sex flödena och åtta andra testfiler:

```bash
cd "${KOPIA:?}" && test -f .emulatorkopia && \
systemd-run --user --scope -q -p MemoryMax=3G -p MemorySwapMax=0 timeout 560 \
  firebase emulators:exec --config firebase.demo.json --project demo-997 --only functions,auth,firestore \
  "node --test --test-concurrency=1 test/larare-emulator-999.test.mjs test/functions-teacher-accounts.test.mjs test/functions-student-create.test.mjs test/functions-hitta-ratt-egna.test.mjs test/firestore-rules-teacher-accounts.test.js test/firestore-rules-season.test.js test/firestore-rules-roller-statistik-material.test.js test/firestore-rules-roller-klasser-elever.test.js test/firestore-rules-hitta-ratt-egna.test.js"
```

`functions-teacher-accounts` kördes sedan ensam, med `timeout 400` och samma flaggor:

```bash
cd "${KOPIA:?}" && test -f .emulatorkopia && \
systemd-run --user --scope -q -p MemoryMax=3G -p MemorySwapMax=0 timeout 400 \
  firebase emulators:exec --config firebase.demo.json --project demo-997 --only functions,auth,firestore \
  "node --test --test-concurrency=1 test/functions-teacher-accounts.test.mjs"
```

`emulators:exec` stoppar emulatorerna själv när testerna är klara. Alla körningar höll sig under gränsen på 3 GB, med 4,4–4,8 GB tillgängligt på datorn. Själva testerna tog 64 sekunder i den stora körningen och 25 sekunder i den ensamma.

### Många testfiler (#999)

Dela upp körningen. Varje grupp är ett eget `emulators:exec`, alltså en nystartad emulator, med samma `systemd-run` som ovan.

| Testfiler | Så delas de | Annars |
| --- | --- | --- |
| Regelfilerna (`test:rules`) | Högst ungefär 40 filer per start | Emulatorns Java-minne på 512 MB tar slut efter ungefär 50 filer, och resten blir röda |
| De fem importfilerna (`test:import`) | Alla i ett enda kommando mot en nystartad emulator | `elevkonto-klient` blir röd om `importera-elever` har körts före i samma emulator |
| Functions-testerna (`test:functions`) | Mindre grupper, eller en fil i taget | 21 filer på en gång når gränsen på 3 GB och avbryts |

**Sätt aldrig `GIT_DIR` eller `GIT_WORK_TREE` när tester körs.** Ett test som skriver med git skriver då i det riktiga repot. Det hände
i #999.

"Test 14" i `importera-elever` frågar git om en mapp är ignorerad, men kopian saknar `.git`. Ge kopian ett eget, tomt repo först:

```bash
bash -euo pipefail -c '
: "${KOPIA:?Sätt KOPIA först}"
unset ${!GIT_@}                   # inga GIT_-variabler från terminalen
cd "$KOPIA"
test -f .emulatorkopia
test ! -e .git
git init -q
test "$(git rev-parse --absolute-git-dir)" -ef "$KOPIA/.git" || { echo "Fel repo" >&2; exit 1; }
echo "Kopian har ett eget repo"
'
```

Kör sedan filerna:

```bash
cd "${KOPIA:?}" && test -f .emulatorkopia && \
systemd-run --user --scope -q -p MemoryMax=3G -p MemorySwapMax=0 timeout 560 \
  firebase emulators:exec --config firebase.demo.json --project demo-997 --only auth,firestore \
  "node --test --test-concurrency=1 test/importera-elever.test.mjs test/elevkonto-klient.test.mjs test/egen-klass-klient.test.mjs test/egen-klass-live-klient.test.mjs test/kontokontroll.test.mjs"
```

Andra testfiler läser äldre commits eller filerna som git följer, och behöver ingen emulator: `fraga-karna-sync`, `klass-schema`,
`klass-schema-larare`, `matchdagen-glapp-tester-878` och `mynt-dag`. Kör dem i arbetskopian eller i en fristående klon.
Klonen delar inget med arbetskopian och kan inte pusha:

```bash
export ARBETSKOPIA=      # hela sökvägen till arbetskopian
export KLON=             # hela sökvägen till en mapp som inte finns än

bash -euo pipefail -c '
: "${ARBETSKOPIA:?}" "${KLON:?}"
unset ${!GIT_@}
mkdir "$KLON"                     # stannar om mappen redan finns
git clone -q --no-local "$ARBETSKOPIA" "$KLON"
git -C "$KLON" remote remove origin
cd "$KLON"
node --test test/fraga-karna-sync.test.js test/klass-schema.test.mjs test/klass-schema-larare.test.mjs test/matchdagen-glapp-tester-878.test.js test/mynt-dag.test.js
'
```

Resultaten står i [`QA-RAPPORT-lararsida-ny-design.md`](QA-RAPPORT-lararsida-ny-design.md).

## Resultat

| Körning | Godkända | Kommentar |
| --- | --- | --- |
| 1. Bara de egna flödena | 4 av 6 | Fel i testet, inte i appen: testområdet saknade fältet `order`. `getAreas` sorterar på det, så området syntes inte. Det andra felet följde av det första |
| 2. Egna flöden och åtta befintliga testfiler | 98 av 100 | Alla sex egna flöden godkända. Två fel i `functions-teacher-accounts`, se nedan |
| 3. `functions-teacher-accounts` ensam | 11 av 11 | |

**De två felen i körning 2** var "det sista aktiva adminkontot kan inte stängas av" och "radera: inloggning och dokument bort". Den egna testfilen lämnade kvar ett aktivt adminkonto i samma emulator, så kontot som testet stängde av var inte det sista. Kör filen ensam, eller ta bort egna adminkonton efteråt.

De egna flödena:

- **Admin:** skapa klass med elevkonto, döp om och ta bort (elevkontot finns kvar). Skapa, ändra, stäng av, aktivera, byt lösenord, byt roll och radera ett lärarkonto (materialet finns kvar). Skapa, ändra, duplicera och ta bort ett område. Spara säsongen. Skapa ett ämne.
- **Årskurskonto:** duplicera andras område, och skapa, ändra och ta bort sitt eget. Servern nekar att ändra eller ta bort andras.
- **Årskurskonto, nekas av servern:** skapa, döpa om och ta bort klass, skapa elevkonto och ämne, spara säsong, lista, skapa och radera lärarkonton, och göra sig själv till admin.

## Inte provat mot emulatorn

- Sidorna i en webbläsare: knappar, frågor, besked och fokus.
- Storage och Realtime Database.
- Övriga regel- och functions-tester.

## Städa

```bash
ss -ltn | grep -E ':(19997|18997|18998|15997|14997|14998)\b'   # ska vara tomt

bash -euo pipefail -c '
: "${KOPIA:?Sätt KOPIA först}"
test -f "$KOPIA/.emulatorkopia" || { echo "Ingen emulatorkopia: $KOPIA" >&2; exit 1; }
unset ${!GIT_@}
REPO="$(git -C "$KOPIA" rev-parse --absolute-git-dir 2>/dev/null || true)"   # tomt, eller kopians eget .git
if test -n "$REPO" && ! test "$REPO" -ef "$KOPIA/.git"; then echo "KOPIA ligger i ett repo" >&2; exit 1; fi
if test -f "$KOPIA/.git"; then echo "KOPIA är en arbetskopia" >&2; exit 1; fi
rm -rf -- "$KOPIA"                # bara den egna kopian
'
```
