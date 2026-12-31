# LÄRARSIDAN – NY DESIGN: TILLÄGG OCH UPPDRAG

# ELIAS VAL (2026-12-30) – GÄLLER FÖRE ALLT ANNAT

**Slutligt val: M2 – Detaljer vid behov, i färgen Hav.** Elias ord: "jag tycker vi kör på M2 hav den var väldigt fin
Tyckte jag en sak Jag funderar på det om man ska kunna flera drop Downs upp en samtidigt ifall man vill"

- **Förlagan** är `preview/larare-forslag-m/m2/`. Menyn, listorna och detaljytan ser ut och fungerar som där.
- **Färgen:** Hav i `preview/larare-forslag-m/farger.css`, mörkt och ljust, är grunden för lärarsidans tokens. Där
  uppdraget säger grön (§5) gäller Hav. Gult betyder "kräver uppmärksamhet" och rött "ta bort".
- **Flera menygrupper kan vara öppna samtidigt.** Varje grupp öppnas och stängs för sig, och ingen annan stängs när man
  öppnar en ny. Valet sparas i webbläsaren. Gruppen för sidan man är på är öppen när man kommer dit, men går att stänga.
  Ryms inte allt på höjden rullar bara menyn, inte sidan. Fungerar med tangentbord och `aria-expanded`.
- **Samma regel för ihopfällda delar inne på sidorna:** att öppna en stänger inte en annan. Detaljytan till höger visar
  fortfarande en sak i taget.
- **Klassnamnet** har aldrig större text än raderna runt det.
- **Bara Hav byggs.** De andra färgerna och M3:s genvägar byggs inte.

**Förval, inte valda av Elias:**
- Mörkt läge är standard, och ljust går att välja i profilmenyn (§5).
- Menyns sidor och ordning följer §2.

**Val vi gjorde åt dig** (beslut av Barista-assistenten 2026-12-30, Elias har inte svarat på frågan):
- **Första gången är Klassen och Undervisning öppna, Material och Admin stängda.** Elias valde L3:s meny för att mindre
  syns samtidigt. Valet sparas, så det extra klicket till Material och Admin kostar bara en gång.
- **Undantag:** klicken i hitta-provet (§8) räknas med menyn som den ser ut första gången. Visar mätningen i 2A att en
  uppgift tar fler klick än i dag är den gruppen öppen från början.

**Val vi gjorde åt dig, ur inventeringen 2A** (#992, 2026-12-31; skälen och klicken står i
[`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md) §1, §4 och §5):
- **Inga fler menygrupper är öppna från början.** Alla tio uppgifterna i hitta-provet klarar sig med Klassen och Undervisning
  öppna: 32 klick i dag och 26 efter för admin, 29 och 24 för årskurslärare. Det kräver de tre första punkterna nedan.
- **Vad eleverna ser öppnas på Områden,** inte på Spel och delar som i skissen. Annars tar det 4 klick att dölja ett område, mot 3.
- **Snabbvalen på Hem leder rakt till det öppna formuläret,** med den valda klassen ifylld. Det gäller även Starta Live.
- **Hem visar namnen på dem som inte övat i själva raden,** som i dag.
- **Klasscentrets flikar:** Pokaler först, sedan Insamling och kassa och Rummet.
- **Ett avstängt spel går att slå på även från Hur går det?**, med knappen som redan finns för schack.
- **Klassväljaren i menyn byter klass med ett val,** inte med Byt och sedan klassen som i skissen.
- **Övningslägen döljs per område, som i dag.** Skissens reglage för hela klassen byggs inte, för det vore en ny funktion.
- **Bråkresans rekommendationer** flyttar till spelets rad i Vad eleverna ser. Formuläret i elevens detaljer flyttar till elevens
  panel på Elever. Matrisen blir en hopfälld del i resultatet.
- **Läsresans milstolpar** (pokaler till klassen) delas ut som i dag: när admin öppnar en sida under Klassen, högst var femte
  minut, alltid när sidan Klasscentret öppnas, oavsett flik, och som i dag när en lärare öppnar rummet i elevernas värld.
- **Rumstid** får sin plats i Vad eleverna ser → Spel och delar, efter spelen och före Byar. Ingen rad visas innan det finns.
- **Avslutade provtillfällen, stängda frågor och Lives historik** fälls ihop, men är öppna när inget pågår.
- **Visa** för lösenord och mynt blir kvar i elevtabellen.
- **Matchdagens inställningar för hela klassen** nås både från Elever och från Vad eleverna ser, som i dag.
- **Adresserna under Undervisning ändras inte.** Klassen, Material och Admin → Klasser får nya, och de gamla leder rätt.

**Val vi gjorde åt dig, ur 2C** (#994; utförligare i `LARARSIDAN_INVENTERING.md` §1, punkt 16–22):
- **Klassen byts på plats** och det man skrivit ligger kvar. I Läxor frågar varningen för osparade ändringar först.
- **Läxors egna klassknappar är borta.** Klassen väljs bara i menyn.
- **Varje webbläsarflik minns sin klass,** så att man kan ha två klasser öppna bredvid varandra.
- **En stängd menygrupp förblir stängd vid omladdning** och visar i rubriken att man är där.
- **Mellan 800 och 1 100 px står namnen under ikonerna,** i stället för att visas först när man pekar.
- **Menyn är mörk till del H,** precis som sidorna. Valet mörkt eller ljust syns först då.

**Steg 2 är igång** sedan 2026-12-31. `main` (f3676527) är inmergad, med Havshoppet (#965) och de nya elevkontona (#1010).

**Tillägg från Barista-assistenten vid starten:**
- **Nya elever** skapas genom funktionen `adminCreateStudent`. Flödet, med lösenord, utskrift och felmeddelanden, ska
  fungera oförändrat i den nya designen.
- **Hur data hämtas** ändras inte, och inte heller regler eller functions. En annan epic ändrar Live-formuläret och en del
  klassvyer på lärarsidan, så `main` tas in igen innan 2D och 2E börjar.
- **Rumstid:** lämna plats för ett reglage med det namnet bland klassens inställningar. Det byggs i 3D-rummens epic och
  flyttas in senare. Visa ingen tom eller död rad under tiden.

**Vägen hit:** A i steg 1, A1 – Luftig i steg 1b ("däremot tyckte jag inte om att klassen står i en mycket större font än
de andra"), "menyn från L3 men layout från L2" i steg 1c och M2 i Hav i steg 1d.

---

Ordningen när delarna säger olika: **Elias val går först, sedan tillägget, sist uppdraget.**

---

## Elias om nya Hem (2026-12-31)

- Menyn: "förutom att det ser ut som vanligt så är det bra med menyerna". Nya Hem (b0421894): "det ser bra ut".
- "jag vill att du fattar beslut själv nu och får klart det, sen kan jag kolla i efterhand". Utseende och ordning
  beslutas av projektledaren. Det som tar bort en funktion, ändrar data eller regler eller är svårt att backa
  frågas om först. Elias tittar på helheten när #999 är klar.
- Alla sidor byggs i samma stil som Hem.
- Snabbvalen på Hem är Ny läxa, Starta Live, Ny fråga, Nytt prov och Fokusläge. "Välj områden åt en klass" och
  "Skapa nytt område" nås i menyn.
- Rader med extra text, till exempel fokusläge, ligger i linje med de andra och har samma luft mot strecken.
  Linjeikoner används i stället för emojier, även för låset i klassväljaren.
- Ingen merge till `main` och ingen utläggning förrän Elias har sagt ja till helheten.

# TILLÄGG (gäller före uppdraget om de säger olika)

Godkänt av Elias 2026-12-30: "Ja, och bra förslag."

1. **Havshoppet** är ett nytt spelläge (epic #965, PR #979) och ska finnas i spellistan i förslagen och i bygget.
   Lärarens "Dölj" och klassvyns "bästa i området" för Havshoppet ska få en plats i inventeringen.
   Steg 2 utgår från `main` när Havshoppet är släppt, inte från commit 1914522.
2. **Sökningen efter elever** läser bara den valda klassens elever när man börjar skriva. Andra klasser läses först när
   läraren väljer att söka i dem. En admin får aldrig hela skolan läst av en sökning.
3. **Ljust läge** får inte ändra elevsidan, projektorvyerna eller Provs "Förhandsvisa som elev", som ligger inuti
   `.teacher-dark`. Jämför bilder före och efter.
4. **Länkar från classroom** (det andra projektet, eliasrens/classroom) in till lärarsidan ska fungera som förut.
   Inventera dem tillsammans med de gamla adresserna.

**Stopp efter steg 1.** Bygg inget av den riktiga lärarsidan innan Elias har valt förslag. Bara Elias eget svar räknas.

**Minnesregler:** alla tester med minnes- och tidsgräns, högst en webbläsare i detta arbete medan #965 pågår,
stäng egna flikar och servrar efteråt.

---

# STEG 1b – TRE VARIANTER AV FÖRSLAG A (Elias 2026-12-30)

Elias ord: "Jag tycker om A gör tre olika mock ups utifrån A och se tre agenter så det går snabbt en gör en egen mock
ups alltså och så sätter ihop allting så jag lätt kan bläddra ihop mellan dem."

**Gemensamt för alla tre (det Elias gillade i A):** vänstermeny med text där alla sidor syns, grupperade som i §2,
klassväljaren i menyn, sökfältet överst, lugnt uttryck. Samma innehåll, elever, klasser och spel som i A
(`preview/larare-forslag/`, återanvänd data och `spel.js`). Lös det A var sämst på: långa sidor.

| Variant | Mapp | Idé |
| --- | --- | --- |
| **A1 – Luftig** | `preview/larare-forslag-a/a1/` | A förfinad. Stor tydlig text, mycket luft, tunna linjer, inga rutor. Det mesta är ihopfällt tills man behöver det |
| **A2 – Kompakt** | `preview/larare-forslag-a/a2/` | Allt ryms på en skärm. Täta rader, lista till vänster och detaljer till höger, så att man slipper rulla. "Vad eleverna ser" i kolumner som i förslag B |
| **A3 – Varm** | `preview/larare-forslag-a/a3/` | Mjuka ytor, rundare former, mer av Pluggportens gröna och områdenas färger. Vänlig men fortfarande proffsig. Hem visar dagen tydligt |

Skillnaden ska synas direkt i upplägg och känsla, inte bara i färgton.

**Tekniskt avtal, så att allt går att sätta ihop utan krockar:**
- Varje variant är en egen fristående sida, `index.html` i sin mapp, och ändrar inga filer utanför mappen.
- Den läser `#sida=hem|elever|ser|laxor&tema=mork|ljus` vid start och vid `hashchange`, och uppdaterar samma adress
  när man klickar i menyn. Ingen egen rad för att byta förslag.
- Fyra sidor: Hem, Elever med sidopanelen öppen, Vad eleverna ser med Schack utfällt, Läxor. Mörkt och ljust.
- Ihopsättningen är `preview/larare-forslag-a.html`: ett skal som visar en variant i taget i en ram.

`src/`, regler och functions rörs inte. Steg 2 är fortfarande stoppat tills Elias valt.

---

# STEG 1c – TRE NYA SKISSER UTIFRÅN A1 LUFTIG (Elias 2026-12-30)

Elias ord: "Min favorit av dessa 3 är den luftigare, däremot tyckte jag inte om att klassen står i en mycket större font
än de andra" och sedan "kan du göra 3 nya skisser? utgå från det jag sagt tidigare".

**Det Elias har sagt, och som gäller i alla tre:**
- Lärarsidan är rörig, det är svårt att hitta och för mycket på en gång. Den ska vara bättre sorterad och mer proffsig.
- Tycker om A: vänstermeny där alla sidor har namn, sökfältet överst, lugnt uttryck. Favoriten är A1: luft, tunna linjer, inga rutor.
- **Klassnamnet har aldrig större text än menyraderna runt det.** Det markeras med vikt, ikon eller linje. Det gäller även
  klassnamnet bredvid sidrubriken, som inte får dominera.

| Skiss | Mapp | Idé |
| --- | --- | --- |
| **L1 – Luftig, finslipad** | `preview/larare-forslag-l/l1/` | Närmast A1. Klassen i samma storlek som menyn, jämnare rubriker och avstånd, mindre som är ihopfällt på Vad eleverna ser |
| **L2 – Luftig med detaljer bredvid** | `preview/larare-forslag-l/l2/` | A1:s utseende, men man väljer något i en lista och ser det till höger. Inget fälls ut så att sidan blir lång |
| **L3 – Luftig med en sak i taget** | `preview/larare-forslag-l/l3/` | A1:s utseende, men så lite som möjligt syns samtidigt: bara den aktiva menygruppen är öppen (de andra gruppernas rubriker syns och öppnas med ett klick), och Hem visar det viktigaste först |

De ska skilja sig i **hur man arbetar i sidan**, inte i färg. Alla ska kännas som A1.
Samma avtal som i steg 1b: fyra sidor, mörkt och ljust, `#sida=…&tema=…`, varje kodare bara i sin mapp, samma data.
Lägg till `&klass=` i avtalet, så att vald klass följer med när man byter skiss.
Ihopsättning: `preview/larare-forslag-l.html` (samma skal som i 1b), bilder i `docs/lararsida-forslag-l/`.
Valet av A1 är alltså inte slutgiltigt: Elias väljer mellan L1, L2 och L3. Steg 2 är stoppat tills dess.

---

# STEG 1d – TRE FÖRSLAG: L3:S MENY + L2:S LAYOUT, MED VALBAR FÄRG (Elias 2026-12-30)

Elias ord: "en mix av L3 och L2. så menyn från L3 men layout från L2... Kan du skapa 3 till förslag? Se även över den
gröna färgtonen, kan vi arbeta med någon annan färgton? kan du också ha alternativ i de 3 förslagen där man kan trycka
bland flera färger så får jag välja... Eller att du väljer 3 trendiga bra färger typ?"

**Gemensamt:** menyn från L3 (klassen överst med Byt, bara den aktiva gruppen öppen, gruppernas rubriker syns alltid) och
layouten från L2 (lista och detaljer bredvid, ingen sida rullar på dator). Luftigt, tunna linjer, inga rutor.
Klassnamnet har aldrig större text än raderna runt det.

| Förslag | Mapp | Idé |
| --- | --- | --- |
| **M1 – Rak mix** | `preview/larare-forslag-m/m1/` | Precis L3:s meny och L2:s layout, välputsat. Detaljerna syns alltid till höger |
| **M2 – Detaljer vid behov** | `preview/larare-forslag-m/m2/` | Listan har hela bredden och mer luft. Detaljerna öppnas till höger först när man väljer något, och går att stänga |
| **M3 – Med genvägar** | `preview/larare-forslag-m/m3/` | Överst i menyn ligger lärarens egna genvägar (högst fyra sidor, stjärnmärks), så att L3:s extra klick försvinner. Hem börjar med "Viktigast nu" från L3 |

**Färger:** `/home/elias/.barista/uppdrag/lararsida-ny-design/farger.css` läggs oförändrad som
`preview/larare-forslag-m/farger.css`, i epicgrenen innan kodarna startar. Alla tre använder bara de variablerna.
- **Hav** (blå, förval), **Petrol** (blågrön), **Lavendel** (lila) och **Grön** (dagens, för jämförelse).
- Färgen gäller knappar, reglage, markeringar, staplar och bakgrundens ton. Gult och rött behåller sin betydelse.
- Inget grönt får vara kvar i de andra tre färgerna, utom i spelens och områdenas egna ikoner.

**Avtal:** som 1c, plus `&farg=hav|petrol|lavendel|gron`. Ihopsättning `preview/larare-forslag-m.html`: raden överst får
fyra färgknappar med namn och färgprov. Förslag, sida, klass, läge **och färg** följer med vid varje byte.
Bilder i `docs/lararsida-forslag-m/`: varje förslag × fyra sidor i Hav mörkt, plus Hem i alla färger i mörkt och ljust.
Steg 2 är stoppat tills Elias valt förslag och färg.

---

# UTVECKLINGSUPPDRAG: LÄRARSIDAN – BÄTTRE SORTERAD OCH MER PROFESSIONELL

Spara som `docs/UTVECKLINGSUPPDRAG_LARARSIDA_NY_DESIGN.md` och gör en epic med sub-issues (A–H, §9).
Kontrollerat mot `main`, commit `1914522`.

---

# 0. LÄS FÖRST

**Målet i en mening:** En lärare ska hitta vilken funktion som helst på högst tio sekunder, och sidan
ska se ut som ett genomtänkt arbetsverktyg.

**Elias ord:** lärarsidan är rörig, det är svårt att hitta och för mycket på en gång. Han vill ha
**bättre sortering** och **en ny, mer professionell design**. Båda delarna är lika viktiga.

**Detta är inte #802 en gång till.** Den epicen gjorde om menyn, men sidan har vuxit sedan dess: Läxor,
Fråga klassen, Veckoschema, Matchdagen och Anpassningar har lagts där det fanns plats. Bygg vidare på det
som fungerar (Att göra på Hem, elevtabellen, omdirigeringarna), men flytta det som hamnat fel.

**Läs:** `docs/LARARSIDAN_STRUKTUR.md`, `LARARSIDAN_INVENTERING.md`, `LARARSIDAN_HEM_LASNINGAR.md`,
`DESIGNSYSTEM.md`, `src/teacher-shared.js`, `teacher-mina-val.js`, `teacher-classes-sections.js`,
`teacher-struktur.js`.

**Ramar:**
- **Ingen funktion försvinner eller ändrar beteende.** Bara plats, ordning och utseende.
- Inga ändringar i `firestore.rules`, Cloud Functions eller datamodellen. Hem får inte läsa mer än i dag.
- Elevsidan ska vara oförändrad, bildpunkt för bildpunkt.
- Rollerna gäller som förut: ett årskurskonto ser aldrig adminval.
- Lärarmoduler laddas med `import()` och hamnar inte i bootgrafen (#271). Filer under 400 rader.

**Arbetet görs i två steg:**
- **Steg 1 – Förslag.** Ta fram tre förslag på hur lärarsidan kan se ut (se nedan). **Stanna sedan och vänta på att
  Elias väljer.** Bygg inget av den riktiga sidan innan dess.
- **Steg 2 – Bygget.** Sub-issues A–H i §9, efter det förslag han valde.

**I steg 2: bygg klart utan att stanna.** Är något oklart: välj det som gör det lättast att hitta, bygg vidare och
skriv valet i rapporten under **"Val vi gjorde åt dig"**. Epicgrenen ska fungera efter varje sub-issue.
**Merga inte till `main`** och deploya inte. Det gör Elias när han har tittat.

---

# STEG 1 – TRE FÖRSLAG ATT VÄLJA MELLAN

Gör **tre förslag som skiljer sig på riktigt**, inte samma sida i tre färger. Alla följer sorteringen i §2 och har
samma innehåll, så att det är utseendet och upplägget som jämförs.

| Förslag | Idé |
| --- | --- |
| **A – Lugn arbetsyta** | Vänstermeny med text, mycket luft, tunna linjer och nästan inga ramar. Så som §2 och §5 beskriver |
| **B – Översikten först** | Smal ikonmeny. Hem är en tydlig panel över dagen: vad som pågår, vad som ska göras och hur klasserna ligger till |
| **C – Klassen i centrum** | Klasserna ligger som flikar högst upp. Man väljer klass först, och allt på sidan handlar om den |

**Rita samma fyra sidor i varje förslag,** så att de går att jämföra:
1. **Hem**
2. **Elever**, med sidopanelen öppen för en elev
3. **Vad eleverna ser**, med ett spel utfällt
4. **Läxor**, med listan och knappen *Ny läxa*

**Så ska förslagen vara gjorda:**
- Klickbara skisser i webbläsaren, `preview/larare-forslag.html`, med knappar för att byta **förslag, sida och
  mörkt/ljust**. Man ska kunna klicka i menyn, byta klass och öppna sidopanelen.
- Påhittade elever och klasser, men realistiska mängder: 24 elever, 4 klasser och alla spel som finns i dag. Ingen
  databas, och inga ändringar i den riktiga lärarsidan.
- De ska fungera på 1366 × 768 och i mobilbredd.
- Skärmdumpar av alla sidor i `docs/lararsida-forslag/`, så att Elias kan titta utan att starta något.

**Avsluta steg 1 med ett kort meddelande till Elias:** hur han öppnar skisserna, en mening om vad som är bäst och
sämst med varje förslag och vilket ni själva skulle välja. Fråga sedan:
1. Vilket förslag väljer du, eller vilka delar från olika förslag?
2. Mörkt eller ljust som standard?
3. Är det något som ligger på fel plats i menyn?

Hans svar går före §2 och §5 om de säger olika. Skriv in valet överst i det här dokumentet innan steg 2 börjar.

---

# 1. Vad som är fel i dag

1. **Upp till fyra lager flikar.** Toppmeny → klassväljare → fyra klassflikar → upp till tio
   statistikflikar. Prov, Live och Admin har dessutom en egen underrad.
2. **Samma spel är utspritt.** Schack slås på under *Vad eleverna ser*, styrs under *Hur går det?* och
   provas under *Material*. Matchdagens inställningar ligger under *Elever*.
3. **Saker ligger under fel rubrik:**
   - Veckoschemat ligger längst ned under *Fokusläge*.
   - Läsresans och Ekvationsresans nivåer ändras inne i statistiken.
   - Klasscentret (vem får inreda, insamling, klasskassa, pokaler, historik) ligger under elevlistan.
4. **Sidorna är mycket långa.** *Elever* och *Vad eleverna ser* är flera skärmar höga, och allt visas samtidigt.
5. **Text i flera lager.** Hjälpruta, ingress och stegtext säger ofta samma sak.
6. **Ingen sökning efter funktioner.** Man måste minnas var saker ligger.
7. **Utseendet spretar.** Lärarsidans CSS-filer har 97 olika färgkoder, 66 olika textstorlekar och 22 olika
   hörnradier. Typsnittet är samma runda som eleverna har, nästan allt ligger i ramar inuti ramar, och det
   finns ofta flera gröna knappar på samma vy.

---

# 2. Den nya sorteringen

**Regeln som avgör var något hör hemma:** *Gäller det en viss klass?* → **Klassen**. *Är det något jag
startar eller delar ut?* → **Undervisning**. *Är det något jag bygger en gång och återanvänder?* →
**Material**. *Gäller det hela skolan?* → **Admin**.

**En vänstermeny** ersätter toppmenyn på dator. Alla sidor syns direkt, grupperade med små rubriker:

| Grupp | Sidor |
| --- | --- |
| – | **Hem** |
| **KLASSEN** (klassväljaren sitter här) | **Hur går det?** · **Elever** · **Vad eleverna ser** · **Schema och fokus** · **Klasscentret** (admin) |
| **UNDERVISNING** | **Läxor** · **Prov** · **Live** · **Fråga klassen** · **Mattematchen** (admin) |
| **MATERIAL** | **Plugga-områden** · **Spel och resor** |
| **ADMIN** (bara admin) | **Klasser** · **Lärarkonton** · **Säsong** |

- **Klassen väljs på ett ställe,** i menyn, och gäller överallt: under Klassen, i Läxor, och som förval när
  man skapar läxa, prov, Live eller en fråga. Den valda klassen syns alltid. Man kan byta klass utan att
  lämna sidan man är på. 🔒 och 📅 visas som i dag.
- Märket för prov att rätta ligger kvar på Prov.
- Profilmenyn (Hjälp och guide, Logga ut) ligger längst ned i vänstermenyn.
- **Smalare skärm:** under cirka 1 100 px blir menyn en smal rad med ikoner och namn vid hovring och fokus.
  Under 800 px blir den ☰.
- **Högst ett lager flikar** inne på en sida. Aldrig flikar i flikar.

---

# 3. Var varje sak hamnar

Uppdatera först `LARARSIDAN_INVENTERING.md` med **allt** som finns i dag, även det som tillkommit efter #802.
Den listan är facit: varje rad ska ha en ny plats och antal klick före och efter.

## 3.1 Klassen
- **Hur går det?** Bara resultat, inga inställningar. Överst en översikt med vad som sticker ut (vem har
  inte övat, vem har fastnat), byggd av data som redan läses. Under den väljer man *Ämnen*, *Per område*,
  *Prov* eller **ett** spel i en rullgardin, i stället för tio flikar. Avstängda spel ligger sist, nedtonade.
- **Elever.** Tabellen som i dag. Klick på en elev öppnar **en panel från höger** med det som finns om
  eleven: inloggning, anpassningar (Matchdagen m.m.) och nivåer i resorna. Valen i menyn ⋯ finns kvar.
  "Hela klassen" och "Välj alla" för anpassningar ligger som knappar ovanför tabellen.
- **Vad eleverna ser.** Två delar: *Områden* och *Spel och delar*. Varje spel är en rad med **på/av till
  höger**. Raden går att fälla ut och visar **alla inställningar för just det spelet i den här klassen**:
  Schackets topplista och pågående partier, Matchdagens klassinställningar, startnivåer i resorna och så
  vidare, plus länkarna *Se resultat* och *Prova själv*. Byar och "dölj övningslägen" ligger ihopfällda.
- **Schema och fokus.** Veckoschemat och fokusläget på samma sida, med fokusläget överst och tydligt "just
  nu"-läge.
- **Klasscentret.** Egen sida med flikarna *Insamling och kassa*, *Pokaler* och *Rummet*.

## 3.2 Undervisning
- **Läxor, Prov, Live och Fråga klassen** får samma upplägg: rubrik, **en** huvudknapp uppe till höger
  (*Ny läxa*, *Nytt prov* …), det som pågår nu överst och det gamla hopfällt under.
- *Mina prov* och *Provtillfällen* blir två flikar på sidan Prov.

## 3.3 Material och Admin
- **Spel och resor** samlar testlägena för Läsresan, Ekvationsresan, Bråkresan, Schack och Hitta rätt! som
  kort på en sida.
- **Admin → Klasser** samlar skapa, döp om och ta bort klass i en lista med menyn ⋯ per klass.

## 3.4 Hem
Behåll *Att göra*, *Kom igång* och klasskorten. Snabbvalen blir en rad knappar överst: *Ny läxa · Starta
Live · Ny fråga · Nytt prov · Fokusläge*. "Dölj den här" flyttas till menyn ⋯ på kortet.

---

# 4. Sök: "Vad vill du göra?"

Ett sökfält överst i menyn, som också öppnas med **Ctrl+K**.

- Hittar **funktioner** ("byt lösenord", "fokusläge", "pokal", "schack"), **klasser** och **elever** i de
  egna klasserna. Eleverna söks bara i data som redan är läst. Är listan inte läst hämtas den när man
  börjar skriva, aldrig vid sidladdning.
- Listan över funktioner är data i en fil, med **vanliga ord som lärare använder** ("dölja", "logga in",
  "mynt"), länk och roll. Den tål små stavfel. Årskurskonton ser aldrig adminträffar.
- Enter går dit direkt, till rätt sida, flik och utfälld rad.
- Ett test kontrollerar att varje sida och varje inställning i inventeringen går att hitta i sökningen.

---

# 5. Designen

**Känslan:** ett lugnt, modernt arbetsverktyg. Luft, tydlig text och få färger. Den gröna från
Pluggporten är kvar som röd tråd, men används sparsamt.

- **Bara tokens.** Alla färger, textstorlekar, avstånd, hörn och skuggor kommer från en fil. Högst
  **6 textstorlekar, 3 hörnradier och en avståndsskala** (4, 8, 12, 16, 24, 32, 48). Inga lösa färgkoder i
  lärarsidans CSS, och ett test som vaktar det.
- **Typsnitt:** datorns eget (`system-ui`) i hela lärarsidan. Inget nytt att ladda. Siffror i tabeller
  har samma bredd.
- **Mörkt och ljust läge.** Mörkt är kvar som standard. Valet finns i profilmenyn och sparas i webbläsaren.
  Båda ska klara kontrastkravet WCAG AA. Projektorvyerna ändras inte.
- **Färre ramar.** Använd avstånd och tunna linjer för att gruppera. Aldrig ett kort inuti ett kort.
- **En grön huvudknapp per vy.** Resten är neutrala. Rött används bara för att ta bort.
- **På/av är en reglage-knapp,** inte en kryssruta i en stor ram.
- **Linje-ikoner** ur den befintliga uppsättningen, och inga emoji i ramen (#363). Områdenas och
  spelens egna ikoner är kvar.
- **Tabeller:** fast rubrikrad, tätare rader, sortering där det hjälper.
- **Text:** högst en kort förklarande mening per del. Längre hjälp ligger bakom ett litet **?**. Ta bort
  dubbletter men tappa ingen information som behövs för att förstå vad en inställning gör.

**Gemensamma byggstenar** i en egen mapp, `src/larare-ui/`: sidhuvud, knapp, reglage, tabell, sidopanel,
flikar, meny ⋯, tomt läge, "Sparat ✓" och bekräftelse. Alla lärarsidor använder dem. Gör en sida
`preview/larare-ui.html` som visar alla, i mörkt och ljust.

---

# 6. Spara på ett enda sätt

- **Reglage och enkla val sparas direkt** och visar "Sparat ✓" vid raden. Går det fel hoppar reglaget
  tillbaka och felet förklaras.
- **Listor där man kryssar i flera** (områden, byar) och **formulär** har en Spara-knapp. Finns osparade
  ändringar syns en rad längst ned: "Du har ändringar som inte är sparade · Spara · Ångra". Man varnas
  innan man lämnar sidan eller byter klass.
- Inget får göra fler skrivningar än i dag för samma ändring, utom att varje reglage skriver för sig.
- Farliga val bekräftas som i dag, i sidan och aldrig med `confirm()`.

---

# 7. Adresser

- Varje sida, flik och utfälld del har en egen adress, så att bakåtknappen, bokmärken och sökningen fungerar.
- **Alla gamla adresser fungerar** genom `TEACHER_REDIRECTS`, även `?klass=`, `?flik=` och `?del=`.
- Nya länkar i koden, hjälpen och guiderna pekar direkt på den nya adressen.

---

# 8. Tester och QA

**Tester:** varje rad i inventeringen har en plats som går att öppna, för rätt roll. Gamla adresser leder
rätt. Sökningen hittar allt. Inga lösa färger. Bootgrafen är oförändrad. Befintliga tester är gröna. Ett
test som kontrollerar gammal placering får ändras, men aldrig ett som kontrollerar vad funktionen gör.

**QA-rapport** `docs/QA-RAPPORT-lararsida-ny-design.md`, som admin **och** årskurslärare, på 1920, 1366, 820
och 375 px, i mörkt och ljust:

- **Hitta-provet.** Mät klick från Hem, före och efter, utan sökning: lägg upp en läxa · slå på schack ·
  byt en elevs lösenord · ändra en elevs nivå i Läsresan · lägg in en lektion i schemat · starta Live · rätta ett
  prov · dela ut en pokal · dölj ett område · se vem som inte övat. Inget får ta fler klick än i dag, och
  sammanlagt ska det bli färre.
- Antal läsningar på Hem, före och efter.
- Tangentbord hela vägen: menyn, sökningen, sidopanelen och reglagen.
- Skärmdumpar före och efter av varje sida.
- Skriv tydligt vad som **inte** är provat.

---

# 9. Sub-issues för steg 2

- **A – Inventering:** allt som finns i dag, med ny plats (§3).
- **B – Tokens och byggstenar,** med förhandsvisningen (§5).
- **C – Vänstermenyn, klassväljaren och adresserna** (§2, §7). De gamla sidorna visas oförändrade inuti.
- **D – Klassen:** alla fem sidorna (§3.1, §6).
- **E – Hem och Undervisning** (§3.2, §3.4).
- **F – Material och Admin** (§3.3).
- **G – Sök** (§4).
- **H – Städa och testa:** gammal CSS som inte används tas bort, hjälpen och guiderna uppdateras, QA-rapport.
  Skriv om `LARARSIDAN_STRUKTUR.md` med regeln i §2, så att **nästa nya funktion hamnar rätt från början**.

**Till Elias när det är klart:** en kort sammanfattning på svenska: vad som är klart, vad som är kvar, hur
han provar (länk eller kommando), "Val vi gjorde åt dig" och de tre sidor han bör titta på först.

**Bygg inte nu:** nya funktioner, ändringar på elevsidan eller en app för mobilen.
