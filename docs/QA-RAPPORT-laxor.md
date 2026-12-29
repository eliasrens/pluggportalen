# QA-rapport – Läxor: alla läxor på ett ställe (epic #936)

Slut-QA för #945 (G i `docs/UTVECKLINGSUPPDRAG_LAXOR.md`, §8). Testat på
epic-grenen med A–F, E2 och E3 sammanslagna (`087520f6`) plus finputsen i den
här issuen. Mot emulatorerna **auth + firestore + storage** (en emulator åt
gången, slumpportar, `admin/qa-laxor-938-preview.sh` bakom
`admin/qa-emulator-proxy.mjs`). Skärmdumparna ligger i [`docs/laxor-qa/`](laxor-qa/).

**Resultat:** alla sex stegen är **PASS**. Projektorvyn, fokusläget,
veckoschemat, provlåset, den lugna orange texten och storlekarna 375 px och
1366×768 fungerar också. Alla sviter är gröna (§3). Bootgrafen är oförändrad
(107 filer). Mattematchen och Live påverkas inte av generatorn (0 skillnader).
Inga större fynd (inga F-fynd). Sju låga fynd från sub-issuerna är rättade här
med tester (§4). Kvar finns några kända låga (§5) och fem frågor till Elias (§7).

---

## 1. Vad som har byggts

| Del | Issue (merge) | Innehåll |
| --- | --- | --- |
| A – grunden | #937 (`54f23c7b`) | Storage (config, emulator 9199, deploy.yml felsäkert), bilagetyperna, datamodellen, `firestore.rules` (LX) och `storage.rules` med tester, `veckans-laxor.js`, bootgraftestet |
| B – lärarens formulär och lista | #938 (`dd6a99f9`) | Fliken Läxor, lista per vecka, formuläret med uppladdning och förlopp, mallen Läsläxa, Kopiera/Arkivera/Radera, projektorvyn `#/larare/laxor/visa?id=` |
| C – elevens läxsida | #939 (`e506e802`) | Menylänk med bubbla, `#/elev/laxor`, PDF-visaren (iframe, ingen pdf.js), Klar!, `sparrMal`-undantaget, REST-hämtning av nya läxor, nytt index |
| D – glosor för läraren | #940 (`a0896487`) | Glosredigeraren, inklistring (tabb/streck/semikolon/kolumner), "Hämta från en tidigare läxa" |
| E2 – gångertabeller | #942 (`02effef3`) | `opts.tabeller` + `division` i `src/mult/generator.js` (kopian i functions synkad), lärarens kryssrutor, elevens övning med `fast-answer.js` |
| F – klar-bockar och översikt | #941 (`d1080f2f`) | "X av N klara" (en räknefråga per läxa), översikten per elev med glos- och tabellresultat |
| E – glosor för eleven | #943 (`f607e0b7`) | Lär dig, Para ihop (`games-match.js`), Skriv om och om igen, 🔊 |
| E3 – Pluggmynt | #944 (`087520f6`) | Källan `laxa` (80/300), 1 mynt per rätt, bonusar 10/20/15 i samma transaktion som `bonusar` i bocken |
| G – QA och finputs | #945 (denna) | Den här rapporten, skärmdumparna och finputsen i §4 |

## 2. Stegen från issuen (mot emulatorn, 1366×768)

Konton: läraren `qaarskurs4` (årskurskonto med 4A och 4B), eleven `4a01`
(Alva, 4A) och eleven `4b01` (4B). Tre isolerade webbläsarkontexter, alla
inloggade samtidigt mot samma förhandsvisning.

| # | Steg | Resultat | Belägg |
| --- | --- | --- | --- |
| 1 | Läraren skapar mallen **Läsläxa** med PDF + glosor + 2:ans tabell | **PASS** | Mallen fyller titel "Läsläxa v. 53", Svenska, texten och "Till fredag 1/1". PDF:en vald med filväljaren, glosorna inklistrade tabbseparerat (4 ordpar, en rad utan skiljetecken visas som fel med den nya texten), "+ Gångertabell" → 2:an, mål 5. Spara → "”Läsläxa v. 53” är sparad.", kortet i Vecka 53 med fyra bilageikoner. Firestore: 4 bilagor `pdf/text/glosor/tabell`, `myntPa: true`. Storage: `laxor/4a/<laxaId>/<filId>.pdf`, `application/pdf`, 790 B (REST 200). [01](laxor-qa/01-larare-formular-pdf-glosor.png), [01 helsida](laxor-qa/01-larare-formular-helsida.png), [02](laxor-qa/02-larare-lista-0-av-n.png) |
| 2 | Eleven ser menylänken med bubbla och öppnar PDF:en inbäddad | **PASS** | "🎒 Läxor **1**" i menyn utan omladdning. Läxsidan: Den här veckan, Svenska, "Till fredag 1/1", ikonerna, Klar!. Läxan: `<iframe>` mot Storage-adressen (796×538), Chromiums PDF-visare visar sidan, knapparna Helskärm / Öppna i ny flik / Ladda ner. [04](laxor-qa/04-elev-meny-bubbla.png), [05](laxor-qa/05-elev-laxsida-1366.png), [06](laxor-qa/06-elev-pdf-inbaddad.png) |
| 3 | Eleven övar **Skriv** och tabellen, får mynt, bonusen bara en gång | **PASS** | Lär dig: vänd kort, Kan × 4 → "Du kan alla 4 orden!". Para ihop: 4 par → "Alla par rätt". Skriv omgång 1 (med "The cat " för cat – godtas): 4/4, raden "+4 Pluggmynt", "⭐ Bonus för 80 % rätt: +10!", "⭐ Bonus för alla rätt: +20!", saldot i menyn 0 → **34** direkt. Omgång 2: 4/4, "+8 Pluggmynt", **inga** bonusrader, saldo 38. Tabell: 3 rätt, 1 fel (rätt i rad → 0, bästa 3, 2×2 kom tillbaka två frågor senare), sedan 5 i rad → "Du klarade 5 rätt i rad!", "+8 Pluggmynt", "⭐ Bonus för målet: +15!", saldo 61. Kör igen 5 i rad: +5, ingen bonus, saldo **66** (= 4+10+20+4+8+15+5). Bocken: `bonusar = [glosor80:b3, glosor100:b3, tabellmal:b4]`, `glosor.b3 = {basta:100, forsok:2}`, `tabell.b4 = {basta:5, ratt:13, forsok:2}`. [07](laxor-qa/07-glosor-1-lar-dig.png), [08](laxor-qa/08-glosor-2-para-ihop.png), [09](laxor-qa/09-glosor-3-skriv-mynt-bonus.png), [10](laxor-qa/10-tabell-ratt-i-rad-mynt.png), [11](laxor-qa/11-tabell-mal-bonus.png) |
| 4 | Eleven bockar **Klar!** | **PASS** | `aria-pressed="true"`, kortet grönt och överstruket, bubblan försvinner. Bocken: `klar: true`, `klarNar` = `uppdaterad` = serverns tid. [12](laxor-qa/12-elev-klar.png) |
| 5 | Läraren ser **"1 av N klara"** | **PASS** | Listan var öppen med "0 av 4 klara" när eleven bockade. Utan omladdning visade den **"1 av 4 klara"** efter 33 s (finputs 4.4). Översikten: "1 av 4 klara · 3 inte klara än", Alva ✓ idag 22:08, Glosor 100 % · 2 försök, 2:ans tabell "Bäst 5 i rad · 13 rätt". [13](laxor-qa/13-larare-1-av-4-klara.png) |
| 6 | Elev i **annan klass** nekas PDF:en (Storage) och läxan (Firestore) | **PASS** | `4b01` med sin egen ID-token: Firestore `GET laxor/<id>` **403**, `runQuery` på `classId == 4a` **403**, bocken **403**; Storage metadata **403** ("No READ permission"), `?alt=media` **403**, SDK `getDownloadURL` → `storage/unauthorized`. I appen: "Läxan finns inte", ingen iframe, och ingen Läxor-länk i menyn. |

### 2.1 Övrigt från issuen och epic-leaden

| Kontroll | Resultat | Belägg |
| --- | --- | --- |
| Projektorvyn `#/larare/laxor/visa?id=` | **PASS** | Titel, Svenska, "Till fredag 1/1", PDF:en stort, Helskärm, texten, glosorna som lista (SVENSKA/ENGELSKA), "Gångertabell: 2:an · Mål: 5 rätt i rad". [03](laxor-qa/03-projektor-visa.png) |
| Fokusläget släpper igenom Läxor | **PASS** | `classes/4a.lock = {mal:{typ:"lasresan"}, doljOvrigt:true}` → Plugga leder till Läsresan, menyn "🎯 Fokus: Läsresan, 🎒 Läxor, 📖 Läsresan"; `#/elev/laxor` och `?id=` öppnas med PDF:en. [14](laxor-qa/14-fokuslage-laxor-oppen.png) |
| Veckoschemat släpper igenom Läxor | **PASS** | Lektion "matte" just nu: Läsresan spärrad (→ Plugga) och borta ur menyn, Läxor kvar och läxan öppnas med PDF:en. |
| **Provlåset** stänger Läxor | **PASS** (som byggt) | `lock.mal.typ = "prov"` → eleven skickas till `#/elev/prov/skriv`, `#/elev/laxor?id=` leder tillbaka till provet, menyn visar bara fokusrutan. Se fråga 2 i §7. |
| Nya läxor syns utan omladdning | **PASS** | En läxa sparad medan eleven var inne gav flashen "🎒 Du har fått en ny läxa – titta under Läxor." och bubblan **1** vid ett sidbyte (REST-frågan, högst var 3:e minut vid sidbyte, var 10:e minut annars). Se låg L1 i §5 om fördröjningen. |
| Försenad läxa: lugn orange text | **PASS** | "Skulle vara klar i lördags" i `rgb(184, 102, 28)` (orange), ingen röd färg, under "Tidigare läxor (1)" eftersom lördagen hör till förra veckan. [15](laxor-qa/15-elev-laxsida-forsenad-orange.png) |
| 375 px | **PASS** | `scrollWidth` ≤ `innerWidth` på elevens lista, läxan, Skriv och tabellen, och på lärarens lista, formulär (med glosor + tabell) och projektorvy. Inga element utanför skärmen. [16](laxor-qa/16-elev-laxsida-375.png), [17](laxor-qa/17-larare-lista-375.png) |
| Chromebook 1366×768 | **PASS** | Alla stegen ovan kördes i 1366×768. Lär dig: med finputs 4.3 ligger Kan/Inte än på y = 415–477 (förut 1404–1466, under kanten). |

Headless Chromium saknar emoji-typsnitt, så ikonerna (📄 🔤 🎒) blir rutor i
skärmdumparna – det är inget fel i sidan. Test-PDF:en är handskriven
(Helvetica utan å), därav "Fr^¥gor" i PDF:en.

## 3. Sviterna

| Svit | Kommando | Resultat |
| --- | --- | --- |
| Enhetstester | `node --test <371 filer>` (alla `test/*.test.*` utom filerna i emulatorskripten och `amneslasning-texter`) | **5463 pass av 5464**, 0 fail, 1 skipped (kräver emulator). Före finputsen: 5454/0. |
| Regler (Firestore) | `bash admin/qa-matchdagen-867-svit.sh test:rules` | **1303 / 1303 pass**, 0 fail (första körningen, inga flakes) |
| Regler (Storage) | `bash admin/qa-matchdagen-867-svit.sh test:rules:storage` | **13 / 13 pass** |
| Functions | `bash admin/qa-matchdagen-867-svit.sh test:functions` | **691 pass**, 0 fail, 2 todo (Schack F9, accepterat sedan tidigare) |
| Bootgrafen | BFS av statiska importer från `src/app.js` (samma som `test/laxor-grund.test.js`) | **107** före epicen (`a703765e`, PR #928 mergad) och **107** nu. Inget ur `src/laxor/` i grafen. |
| Generatorn – Mattematchen/Live | Differentialtest gammal (`a703765e`) mot ny `src/mult/generator.js` utan `tabeller`: alla intervall 0–10 × 3 vikter × 4 frön × 400 dragningar | **792 konfigurationer, 316 800 dragningar, 0 skillnader.** `functions/matchdagen/kallor/mult/generator.js` är byte-identisk med `src`. `mult-generator` 27/0. |

## 4. Finputs i den här issuen (med tester)

| # | Fynd (sub-issue) | Ändring | Test |
| --- | --- | --- | --- |
| 4.1 | Myntraden upprepade bonusraderna efter en andra omgång, och "+N" räknade bonusen två gånger (#944) | `myntRadDelar` i `src/laxor/laxor-mynt.js`: summan = mynten för rätt svar, bonusarna bara på egna rader. `lxe-mynt.js` tömmer bonusraderna vid nästa rätt svar (ny omgång). Verifierat: omgång 2 visar "+8 Pluggmynt" utan bonusrader. | `test/laxor-mynt.test.js` "myntraden (#945)" |
| 4.2 | Sidomenyns myntsaldo uppdaterades först vid omladdning (#944) | `data-sido-mynt` på saldot i `src/ui.js`; `lxe-mynt.js` skriver `res.saldo` dit efter varje utbetalning och bonus. Verifierat: 0 → 34 → 38 → 61 → 66 utan sidbyte. | samma describe |
| 4.3 | Glosor: "Bästa hittills: 0 %", texten "hittade bara ett ord" för "hund dog", Kan/Inte än under kanten i 1366×768 (#943, #940) | `rekordText` (aldrig "0 %"), orsaken "skriv ett streck mellan orden, t.ex. hund - dog" när raden har två ord utan skiljetecken, och stegraden skrollas överst när ett steg väljs. | `test/laxor-glosor.test.js`, `test/laxor-glosor-inklistring.test.js` |
| 4.4 | Lärarens "X av N klara" uppdaterades inte medan listan var öppen (#941) | `klaraRaknare().uppdatera()` läser om siffrorna högst en gång per minut (`UPPDATERA_MS`) när fliken syns, och när läraren kommer tillbaka till fliken; slutar när listan lämnas. Kostnad: en räknefråga per läxa i de öppna veckorna per minut. Öppna översikter rörs inte (de har Uppdatera). | `test/laxor-klara.test.js` "räknarna läses om …" |
| 4.5 | På en söndag hamnade nästan allt under "Senare" (#939 N2) | `delaAktuella`: på lördag och söndag räknas den kommande veckan in i "Den här veckan". Måndag–fredag som förut. | `test/laxor-elev.test.js` (söndag + lördag + fredag) |
| 4.6 | `docs/ADMIN.md` §9 sa att E3 "kan kräva functions" | E3 behöver ingen functions-deploy (källan `laxa` ligger i `firestore.rules`). | – |

## 5. Kända låga (öppna, inte blockerande)

| # | Fynd | Varifrån | Bedömning |
| --- | --- | --- | --- |
| L1 | En läxa sparad strax före (< 60 s) eller efter att elevens sida laddades syns först vid nästa REST-koll: vid ett sidbyte minst 3 min efter förra kollen, eller av timern efter 10 min. Uppmätt: läxan sparad 49 s före inloggningen syntes efter ~3 min. | #939 (beslut 3) | Avsiktligt: lyssnarens gräns ligger 60 s före serverns nu (reglernas `request.time`), och REST-kollen är strypt för kvoten. |
| L2 | En okänd `?id=` ger ett REST-anrop utanför strypningen (1 läsning per klick på en gammal länk) | #939 N1 | Låg kostnad. |
| L3 | Inklistrade glosor över 40: det syns inte vilka rader som faller bort | #940 b | Kosmetiskt. |
| L4 | 375 px: översiktens resultatkolumn nås genom att skrolla tabellen, och skrollisten är ljus på det mörka temat | #941 | Kosmetiskt. |
| L5 | Reglerna prövar inte innehållet i `tabell`/`glosor` i bocken (en förfalskad klient kan skriva `basta: 999`) | #942 L1 | Lärarens översikt klämmer talen (`klamTal`). Mynten litar inte på `basta`. |
| L6 | En förfalskad klient kan tjäna upp till 300 mynt/dag på källan `laxa` | #944 (LAXOR.md E3 beslut 3) | Samma tak som övriga källor; reglerna kan inte skilja bonus från mynt per rätt. |
| L7 | `https:///ex.se` och en URL med NUL i slutet godtas av `arHttps` | #937 | Båda är fortfarande https. |
| L8 | 6 veckors fönster för elevens lyssnare | #939 | Enligt spec (§9) – inget fynd. |

## 6. Deploy (när epicen mergas)

Storage är **redan aktiverat** i prod: bucketen
`pluggportalen-so-2026.firebasestorage.app` (EU), neka-allt tills
`storage.rules` deployas. Ingen "Get started" behövs. **Inga functions.**

1. **Firestore-index** (C:s sammansatta index `laxor`: `classId`, `arkiverad`, `synligFran DESC`) – först, så att elevens fråga finns när webben kommer:
   `firebase deploy --only firestore:indexes --project pluggportalen-so-2026`
2. **Firestore-regler** (LX + källan `laxa` i `myntDagOk`):
   `firebase deploy --only firestore:rules --project pluggportalen-so-2026`
3. **Storage-regler**, första gången interaktivt som projektägare:
   `firebase deploy --only storage --project pluggportalen-so-2026`
   (steg 1–3 går också i ett: `--only firestore:indexes,firestore:rules,storage`)
4. **Webben**: merga till main (deploy.yml deployar Storage-reglerna felsäkert före Pages).

Manuella engångssteg i prod (`docs/ADMIN.md` §9):

- **Storages tjänsteagent** behöver `roles/firebaserules.firestoreServiceAgent`, annars nekar `firestore.get()` i `storage.rules` ALLA filer, även för lärare. CLI:t frågar i steg 3 – svara ja, eller ge rollen med `gcloud projects add-iam-policy-binding` (kommandot står i ADMIN §9).
- **CORS på bucketen** för "Kopiera till annan klass" (kopian hämtar filen i webbläsaren): `gcloud storage buckets update gs://pluggportalen-so-2026.firebasestorage.app --cors-file=…` (JSON i ADMIN §9). Utan den ber formuläret läraren välja filen igen.
- Rök-test efter deployen: lärare lägger upp en läxa med PDF, elev i klassen öppnar den, elev i annan klass får "Läxan finns inte".

## 7. Frågor till Elias (blockerar inget)

1. **Divisionens andel med "Alla" + "Även division":** 62 % av frågorna blir division (66 par + 110 divisioner per påse). För 2:an, "2, 5, 10" och "3, 4, 6" är det 50–52 %. Ska "Alla" vägas ned till ungefär hälften? (Ändringen ligger i `tabellBag` och rör inte Mattematchen/Live.)
2. **Provlåset stänger Läxor** (antagande i #939): under ett prov skickas eleven till provet även från Läxor. Fokusläget och veckoschemat släpper igenom Läxor. Är det rätt?
3. **Artiklar i glosor:** "hund" för facit "en hund" (och "pan" för "el pan") räknas som fel – bara `a/an/the` är valfria enligt spec. Ska `en/ett/el/la/der/die/das/le/la` också vara valfria?
4. **Helgen (finputs 4.5):** lördag och söndag visar nu nästa veckas läxor under "Den här veckan". Bra så, eller ska rubriken byta till "Nästa vecka" på helgen?
5. **Lärarens räknare (finputs 4.4)** läses om en gång i minuten medan listan syns – en räknefråga per läxa i de öppna veckorna. Räcker en gång i minuten, eller hellre bara när läraren kommer tillbaka till fliken?
