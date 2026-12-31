# Lärarsidan: det som måste rättas eller provas i #999

Samlat av projektledaren medan #995–#998 landar. Punkterna under "Måste rättas" ska vara klara innan epicen går till `main`.
Bocka av med commit eller prov. Filerna och raderna gäller den gren där felet hittades.

## Måste rättas

- [ ] **Utloggning medan sparningar väntar (#995, ddec255d).** Kön skickar en sparning i taget, men utloggningen väntar bara
  på två omgångar. Med långsamt nät och snabb utloggning kom 3 av 4 reglage fram; före ombyggnaden kom alla fram.
  `src/larare-klassen/tur.js:27`, `src/larare-ram/utloggning.js:28`. Förslag: vänta även på `allaSparade()`, inom samma 3 s.
- [ ] **Fliken stängs eller laddas om medan sparningar väntar (#995).** Ingen varning, och allt som står i kön går förlorat.
  `src/larare-klassen/vakt.js:150`. Förslag: varna när `vantar()` är sant.
- [ ] **"Sparades inte" på inloggningssidan (#995).** Misslyckas en sparning efter utloggningen visas rutan för den som sitter
  vid datorn, och för Matchdagen och "Ta ur klassen" står elevens namn i den. `src/larare-klassen/missat.js:21` och `:36`.
  Förslag: visa ingen ruta när ingen lärare är inloggad.
- [ ] **Inget meddelande** när "Lås klassen" eller en elevs nivå inte går att spara sedan läraren har lämnat sidan (#995).
  `src/teacher-class-lock.js:170` (`gor()`), `src/larare-klassen/nivaer.js:68` och `direktval.js`. Anropa `sagMissat()` när
  knappen inte längre visas. Kolla också "Ta bort konto" i `teacher-elever-atgarder.js`; där är det inte bekräftat.

- [ ] **Fokus hamnar på body** när nya elevkonton är skapade i Admin och Klassen → Elever öppnas (#997). Flytta det till
  sidans rubrik eller till listan över de nya eleverna.
  Samma sak efter sista steget i Skapa klass. Fokus stannar också på *Ja* när ett bekräftat val misslyckas.
- [ ] **Hjälpknappen ser olika ut:** Klassens **?** har en ring (`kl-fraga`), Admins har ingen (`ma-fraga`). Använd samma.
- [ ] **Felets råtext visas** i Mina områden i Hitta rätt!, `src/hitta-ratt/larare/lhr-mina.js:30` (#997).
- [ ] **Emulatorguiden** märker kopian före `npm install` och id-bytet, `docs/LARARSIDAN_EMULATORPROV.md:42`. Märk den sist, så att
  en halvfärdig kopia inte räknas som klar (#997).
- [ ] **Små fel (#997):** dubblettbeskedet i Lägg till innehåll, och högermarginalen i schackpartiet på 375 px.
- [ ] **Ostadigt test `laxor-lank-982`:** `test/helpers/laxlank-rig.mjs:190` väntar 150 ms på adress och vy, men inte på
  sidomenyn. Med 25 % processor föll det 8 av 8 gånger, med full processor 0 av 8 (#997). Vänta på menyn, med ett tak.

## Måste provas

- [ ] Sökfältet (#998): 1920 px i mörkt och ljust, uppmätt kontrast och vad en skärmläsare får höra.
- [ ] **Två lärare efter varandra i samma flik:** logga ut som en och in som en annan utan att ladda om. Inget från den förra får
  finnas kvar: klasser, elever, vald klass, ifyllda fält eller öppna detaljer. Prova alla sidor, som två årskurslärare och som admin
  följd av årskurslärare. Sökfältet är rättat men bara provat i node. Felet fanns i sökningen (#998) och kan finnas på fler ställen som sparar i minnet.
- [ ] Hela sviten med firebase-paketen på plats: 19 testfiler kunde inte starta utan dem (#997).
- [ ] De sex flödena mot emulatorn, som guiden listar. Testfilen är borta och skrivs om (#997). Även sidorna i webbläsaren mot emulatorn.
- [ ] Hela Tab-genomgången och riktig bild- och platssökning i Hitta rätt! (#997).
- [ ] De fyra första punkterna ovan går att återskapa så här: låt svaren ta 700 ms, slå om fyra reglage snabbt och logga ut
  eller ladda om. Räkna hur många som kom fram (#995).
- [ ] Ungefär 20 av raderna märkta D i inventeringen är inte klickade hela vägen, och D-genomgången är inte gjord om efter
  de sista rättningarna (#995).
- [ ] Elevens vy under pågående Meteorstorm och Kurragömma är oförändrad (#996 jämförde bara lobbyn).
- [ ] "Förhandsvisa som elev" på 1280 px låg 7,5 px i sidled, troligen för rullningslisten (#996).
- [ ] Rättning som årskurslärare, med nekad utbetalning, mot reglerna i emulatorn (#996).
- [ ] Live-projektorn i förhandsvisningen fastnar på "Ansluter till matchen", eftersom stubben saknar metadata i lyssnarna (#996).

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
