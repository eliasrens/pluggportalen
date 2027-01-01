# Lärarsidan: det som måste rättas eller provas i #999

Samlat av projektledaren medan #995–#998 landar. Punkterna under "Måste rättas" ska vara klara innan epicen går till `main`.
Bocka av med commit eller prov. Filerna och raderna gäller den gren där felet hittades.

## Måste rättas

- [x] **Utloggning medan sparningar väntar (#995, ddec255d).** Kön skickar en sparning i taget, men utloggningen väntar bara
  på två omgångar. Med långsamt nät och snabb utloggning kom 3 av 4 reglage fram; före ombyggnaden kom alla fram.
  `src/larare-klassen/tur.js:27`, `src/larare-ram/utloggning.js:28`. Förslag: vänta även på `allaSparade()`, inom samma 3 s.
  **Klart:** `93469114`. Provat i webbläsaren med 700 ms: fyra reglage och utloggning direkt, 4 av 4 kom fram.
- [x] **Fliken stängs eller laddas om medan sparningar väntar (#995).** Ingen varning, och allt som står i kön går förlorat.
  `src/larare-klassen/vakt.js:150`. Förslag: varna när `vantar()` är sant.
  **Klart:** `93469114`. Provat i webbläsaren med 700 ms: webbläsaren frågar, och stannar man kvar sparas allt.
- [x] **"Sparades inte" på inloggningssidan (#995).** Misslyckas en sparning efter utloggningen visas rutan för den som sitter
  vid datorn, och för Matchdagen och "Ta ur klassen" står elevens namn i den. `src/larare-klassen/missat.js:21` och `:36`.
  Förslag: visa ingen ruta när ingen lärare är inloggad.
  **Klart:** `93469114`. Provat i webbläsaren: inget visas på inloggningssidan när sparningen misslyckas efter utloggningen.
- [x] **Inget meddelande** när "Lås klassen" eller en elevs nivå inte går att spara sedan läraren har lämnat sidan (#995).
  `src/teacher-class-lock.js:170` (`gor()`), `src/larare-klassen/nivaer.js:68` och `direktval.js`. Anropa `sagMissat()` när
  knappen inte längre visas. Kolla också "Ta bort konto" i `teacher-elever-atgarder.js`; där är det inte bekräftat.
  **Rättat i** `93469114`, och elevens nivå är provad i webbläsaren. "Lås klassen" är bara provad i node (formuläret går inte att fylla i nära midnatt).
  **Klart:** `06d5dc55`. Provat i webbläsaren: nästa sida säger "Sparades inte för 4A: Lås klassen, i fokusläget." För "Ta bort konto" finns
  beskedet i koden (`src/teacher-elever-atgarder.js:81`), men det är inte framkallat i webbläsaren.

- [x] **Fokus hamnar på body** när nya elevkonton är skapade i Admin och Klassen → Elever öppnas (#997). Flytta det till
  sidans rubrik eller till listan över de nya eleverna.
  Samma sak efter sista steget i Skapa klass. Fokus stannar också på *Ja* när ett bekräftat val misslyckas.
  **Klart:** `f184bbbc`, `ad0ac544`. Provat i webbläsaren för Skapa klass, tom klass och nya konton i klassen. *Avbryt* efter ett fel: test i node.
- [x] **Hjälpknappen ser olika ut:** Klassens **?** har en ring (`kl-fraga`), Admins har ingen (`ma-fraga`). Använd samma.
  **Klart:** `f184bbbc`. En gemensam, `src/larare-ui/hjalp.js`.
- [x] **Felets råtext visas** i Mina områden i Hitta rätt!, `src/hitta-ratt/larare/lhr-mina.js:30` (#997).
  **Klart:** `ad0ac544`. Provat i webbläsaren utan nät: "Servern gick inte att nå. Kontrollera nätet och försök igen."
- [x] **Emulatorguiden** märker kopian före `npm install` och id-bytet, `docs/LARARSIDAN_EMULATORPROV.md:42`. Märk den sist, så att
  en halvfärdig kopia inte räknas som klar (#997).
  **Rättat i** `ad0ac544`. Kodblocket är provat utan `npm install`; hela guiden körs i emulatorprovet.
  **Klart:** märket sätts sist i guiden. Delarna är körda en i taget, aldrig som ett enda block, med `demo-997`.
- [x] **Små fel (#997):** dubblettbeskedet i Lägg till innehåll, och högermarginalen i schackpartiet på 375 px.
  **Klart:** `ad0ac544`. Båda provade i webbläsaren.
- [x] **Ostadigt test `laxor-lank-982`:** `test/helpers/laxlank-rig.mjs:190` väntar 150 ms på adress och vy, men inte på
  sidomenyn. Med 25 % processor föll det 8 av 8 gånger, med full processor 0 av 8 (#997). Vänta på menyn, med ett tak.
  **Klart:** riggen väntar på formulären, sidomenyn och nästa vy, med tak på 5 s. Med 25 % processor: 21 av 21 gröna två gånger i rad.

## Måste provas

- [x] Sökfältet (#998): 1920 px i mörkt och ljust, uppmätt kontrast och vad en skärmläsare får höra.
  **Klart:** `06d5dc55`. Lägsta kontrast 5,46:1, Ctrl+K, pilar, Enter och Escape fungerar. Namn, vald träff och antal träffar är
  kontrollerade i sidan, inte med en riktig skärmläsare.
- [x] **Två lärare efter varandra i samma flik:** logga ut som en och in som en annan utan att ladda om. Inget från den förra får
  finnas kvar: klasser, elever, vald klass, ifyllda fält eller öppna detaljer. Prova alla sidor, som två årskurslärare och som admin
  följd av årskurslärare. Sökfältet är rättat men bara provat i node. Felet fanns i sökningen (#998) och kan finnas på fler ställen som sparar i minnet.
  **Klart:** `71d79cf5`. Provat i förhandsvisningen (utan server): admin, sedan två årskurslärare. Inget fanns kvar på någon sida. Provat igen på `06d5dc55`: 38 sidor ifyllda som admin,
  inget kvar på de 29 sidor årskursläraren kan öppna.
- [x] Hela sviten med firebase-paketen på plats: 19 testfiler kunde inte starta utan dem (#997).
  **Klart:** `9ba6d3e5`. 463 filer, 6 407 av 6 414 gröna och 0 röda. De sju andra är förklarade i QA-rapporten.
- [x] De sex flödena mot emulatorn, som guiden listar. Testfilen är borta och skrivs om (#997). Även sidorna i webbläsaren mot emulatorn.
  **Klart:** `466fcdb3`. 6 av 6, och sidorna är provade i webbläsaren mot emulatorn.
- [x] Hela Tab-genomgången (#997).
  **Klart:** `06d5dc55`. 27 sidor, ungefär 1 200 knappar och fält. Frågorna på Elever är provade igen på `466fcdb3`.
- [ ] Riktig bild- och platssökning i Hitta rätt! (#997). Inte provat, eftersom den anropar tjänster på nätet.
- [x] De fyra första punkterna ovan går att återskapa så här: låt svaren ta 700 ms, slå om fyra reglage snabbt och logga ut
  eller ladda om. Räkna hur många som kom fram (#995).
  **Klart:** se punkterna ovan. "Lås klassen" är provad i webbläsaren på `06d5dc55`.
- [x] Raderna märkta D i inventeringen som sparar något är körda i appen (#995).
  **Klart:** `06d5dc55` och `466fcdb3`, ändringarna kontrollerade i databasen. Se inventeringen §12.
- [ ] Övriga rader märkta D är mest kontrollerade i koden eller node, inte klickade en och en (#995). Se inventeringen §12.
- [x] Elevens vy under pågående Meteorstorm och Kurragömma är oförändrad (#996 jämförde bara lobbyn).
  **Klart:** `cf8dadb5`. Alla element och stilar lika `main`, med Kurragömmas karta i 2D.
- [ ] Kurragömma i 3D under match. Inte provat, datorn hann inte med.
- [x] "Förhandsvisa som elev" på 1280 px låg 7,5 px i sidled, troligen för rullningslisten (#996).
  **Klart:** inget fel hos oss. Den gamla sidan bakom var längre och hade en rullningslist på 15 px, så rutan låg 7,5 px åt sidan. Nu ligger den mitt på.
  Jämfört med `main` i samma läge skiljer 53 bildpunkter, i rutans rundade hörn.
- [x] Rättning som årskurslärare, med nekad utbetalning, mot reglerna i emulatorn (#996).
  **Klart:** `06d5dc55`. Utbetalningen nekades, läraren fick besked, och mynten betalades ut en gång när rättningen öppnades igen.
- [x] Live-projektorn i förhandsvisningen fastnar på "Ansluter till matchen", eftersom stubben saknar metadata i lyssnarna (#996).
  **Klart:** `ad0ac544`. Stubben har metadata och `docChanges()`, och lobbyn visas.

Så körs emulatorn: `docs/LARARSIDAN_EMULATORPROV.md` (gå bara vidare om det står "Kopian är klar"). Alltid `--project demo-<namn>`.

## Kända begränsningar att ta med i QA-rapporten

- I webbläsare utan Navigation API, till exempel äldre Safari, kan bakåtknappen hoppa över en sida efter att läraren valt att
  stanna kvar (#995).
- Klassens sparade kopia kan i sällsynta fall visa en äldre version en kort stund. Att rätta det ändrar hur data hämtas (#995).
- Tar det mer än 5 s att spara "Följ klassens inställningar" visar elevens ruta det gamla valet tills den öppnas igen (#995).
- Utan nät kommer meddelandet om en utebliven sparning först när nätet är tillbaka (#995).
- Live-raden på Hem visar klassens id för en match utan sparade klassnamn som har en klass läraren saknar (#996).
- Elevsidan ingår inte: kontrasten i spelens stil är under AA på några knappar, och provspelet i Hitta rätt! använder
  `confirm()` (#997). Skickat till Barista-assistenten som ett eget ärende.
