# QA-rapport: Mitt rum i 3D (epic #1008, slutkontroll #1024, omkontroller #1045 och #1049)

**3D-rummet fungerar, och inget som eleverna har i dag ändras.** Du har provat rummet och godkänt det. Ingen elevdator är provad. Inget är infört i `main` eller utlagt.

Alla testfiler är körda, de flesta om igen när kläderna var inne. En är röd, och den är röd av samma skäl på `main` ([testerna](#5-testerna)).

**Den nya lärarsidan är med sedan #1049**, och reglaget för Rumstid har flyttat dit: [sammanslagningen med `main`](#8-sammanslagningen-med-main).

**Resten gäller commit `6b06e855`**, med alla 70 plagg i 3D, före sammanslagningen. Vad som provades på vilken version står i [§1](#1-så-testades-det), och alla tal i [Talen](#talen).

## Innan det läggs ut

Görs av den som sköter utläggningen, i den här ordningen. Ditt prov är klart och godkänt. Utläggningen börjar när du säger till. Kommandona står överst i [RUM-3D.md](RUM-3D.md#före-merge-till-main) och i [detaljerna](#utläggningen-steg-för-steg).

1. **Reglerna läggs ut före mergen.** Annars kan läraren inte slå på Rumstid.
2. **Taggen `rum-2d-sista`** sätts på sista committen på `main` och pushas före mergen. Den är vägen tillbaka till 2D.
3. Epicen mergas. Inga functions läggs ut.

## Sammanfattning till Elias

### Klart

- **Rummet** är tomt första gången. Allt eleven äger ligger i lådan. Högst fem djur får plats i varje rum.
- **Det gamla rummet är orört:** av 627 uppgifter var 623 lika efter en hel runda. De fyra andra ändrade eleven själv, med en tugga pizza och ett ägg som kläcktes ([så mättes det](#uppgifterna-i-databasen)).
- **Eleven kan** gå, sitta, sova, tända lampor, äta, sköta djuren, byta kläder, gå till nästa rum och besöka en kamrat.
- **Alla 42 figurer och alla 70 plagg finns i 3D.** Sju figurer med fem plagg var har sovit och suttit i appen. På stolen syns alla fem plaggen. I sängen ligger det som bärs runt halsen oftast under täcket ([bilder](#kläderna)).
- **Rumstid** är av från början. Läraren slår på den under Klassen → Vad eleverna ser → Spel och delar, och klockan börjar direkt.
- **Farten klarar målen** på en bärbar dator med Intel-grafik, också med fem plagg på figuren, på besök och längs möblerna ([talen](#talen)).
- **Stoppet när en figur med kläder går in i rummet är rättat** (#1048). Med långsammare processor stod bilden still 0,68 sekunder förut, och 0,18 nu. Lite är kvar, se [Kvar](#kvar).

### Kvar

- **Prova på en av elevernas HP-datorer.** Vi vet inte hur rummet går där.
- **Ett kort stopp när figuren går in.** Bilden står still 0,12 sekunder på den här datorn, och 0,18 när processorn går fyra gånger långsammare. Före rättningen var det 0,23 och 0,68.
  På en skoldator vet vi inte. Mer i [MATNING.md](rum-3d/MATNING.md#stoppet-när-figuren-går-in).
- Prova med fingret på en riktig telefon eller surfplatta.
- Resten står under [Inte provat](#inte-provat).

### Så provspelar du

Du har redan provat och godkänt rummet. Stegen står kvar för den som vill prova igen.

Öppna en terminal i projektets mapp, på epicens gren:

```
PORT=4175 node server.mjs
```

Felet `EADDRINUSE` betyder att den redan är igång. Allt är låtsaselever.

1. **[Alva](http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev1)**, tre rum: dra ut en soffa och ett djur. Tryck på **Gå in i rummet**, gå med pilarna och tryck E vid soffan.
2. **Klä figuren.** Tryck på **Möblera**. Dra ut **Enkelsäng** och **Hängmatta** ur fliken Sovrum, **Barnstol** ur Matplats och **Fåtölj** ur Vardagsrum.
   Gå in igen, öppna **Verktyg** och **Kläder** och ta på trollkarlshatten, hjärtglasögonen, guldmedaljen, ballongen och hjältemanteln. Stäng med Esc.
   Gå till en säng och tryck E, och sedan till en stol. Håll in vänster eller höger pil när figuren sitter, tills den syns framifrån. Då ska alla fem plaggen synas. I sängen ligger medaljen under täcket, och det ska den göra.
3. Tryck på **Gå ut**, gå till klassbyn, klicka på Danas hus och gå in genom dörren.
4. **[Frida](http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev6&tid=1&snabb=30)**, kort Rumstid: gå in, vänta en minut och räkna två tal. **Byt Rumstid i 4B** är lärarens reglage. Efter första klicket står det "Rumstid av" eller "Rumstid på" på knappen i stället.

`?reset` börjar om. Ta bort det ur adressen för att se att allt står kvar. En full låda har [Cleo](http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev3).

### Känn efter

1. **Kameran:** snurrar, lutar och zoomar den lagom?
2. **Gången:** är farten bra, och följer kameran med?
3. **Kläderna:** ser sakerna i handen bra ut i sängen, och när figuren går tätt intill en möbel?
4. **Rumstiden:** är 5 minuter från start, 10 sekunder per mynt och högst 20 minuter per dag rätt?

### Val vi gjorde åt dig

De här märks mest. Alla andra står i [listan](#alla-val-som-märks).

- Det blir ingen gård i 3D. Den förblir gömd, och uppgifterna raderas inte. Det har du bestämt.
- Ett rum rymmer 60 saker. Ägg räknas som djur.
- Den stora sängens gavel är lägre än förut, 0,96 m i stället för 1,12, och hjärtat på den är mindre. Fönsterbrädan gick genom gaveln.
- Den som bär något ligger lite åt vänster i sängen, med saken ovanpå täcket. Nära en möbel hålls saken framför magen.
- En kamrat som inte har möblerat i 3D har ett tomt rum. De gamla möblerna visas inte.
- Högst 20 minuters Rumstid per dag gäller all tid, också den eleven räknar ihop.
- Går 3D inte att visa kommer en ruta med "Försök igen", inte 2D-rummet.

---

# Detaljer

## Utläggningen steg för steg

> **Varning: kommandona ändrar det riktiga projektet.** De körs bara av den som har fått ja till det.

**Reglerna.** Kommandot och varningen står överst i [RUM-3D.md](RUM-3D.md#före-merge-till-main). Det ersätter hela regelfilen, och besöksepicen (#1040) ändrar samma fil. Därför:

- Har den ena epicen redan släppts läggs reglerna bara ut från en version som har bådas ändringar. Den som släpps sist tar in `main` först och lägger ut därifrån.
- Kontrollera före utläggningen att det senaste från `main` är med i `firestore.rules`, och att `validRumstid` finns kvar.
- Lägg aldrig ut en gammal hel regelfil, inte heller på vägen tillbaka.

**Taggen**, direkt före mergen:

```
git fetch origin
git tag rum-2d-sista origin/main
git push origin rum-2d-sista
```

Kommandona är granskade genom att läsas. De är inte körda. Utan taggen fungerar inte [vägen tillbaka](RUM-3D.md#vägen-tillbaka).

## Alla val som märks

- **Rummet**
  - Ägg tar en av de fem djurplatserna.
  - Saker går att vrida men inte att spegelvända. Dörrarna sitter fast.
  - Ett djur byter rum genom lådan, inte genom dörren.
  - De tre första lamporna lyser upp rummet på kvällen. Resten har bara en ljus skärm. Fler ljus gör en svag dator långsam.
  - Kväll och släckta lampor gäller bara i fliken och sparas inte.
- **Djuren och maten**
  - Bråkdraken står helt stilla, och den växer långsammare än i 2D så att den alltid får plats.
  - Hästen, kon och grisen får hö, som är gratis. Skörden från gården ligger kvar orörd.
  - En rätt som äts upp ligger hel i lådan igen, som förut.
- **Figuren**
  - Alla figurer och plagg finns i 3D. Går 3D-figuren inte att ladda, till exempel för att nätet försvann, visas hela figuren som bild i stället.
  - I sängen ligger saken i handen ovanpå täcket, och figuren flyttar sig åt vänster för att den ska få plats.
  - Nära en möbel dras armen in, så att saken hålls framför magen. Rakt bakifrån döljer ryggen den då.
  - Den som har mantel, vingar eller säck sitter längre bak på stolar med smalt ryggstöd.
- **Besök**
  - En kamrat som inte har möblerat i 3D har ett tomt rum, med en rad som säger det. De gamla möblerna visas inte.
  - Besökaren får sitta, sova och tända lampor. Maten går inte att äta.
- **Rumstid**
  - Högst 20 minuter per dag gäller all tid, också den eleven räknar ihop.
  - Mynt från Prov, Live och Mattematchen ger ingen tid. Gårdsdjurens gåva gör det inte heller.
  - Besök hos en kamrat kostar ingen tid.
  - Går eleven i flera klasser måste alla ha Rumstid på för att klockan ska gå.
  - När tiden är slut kan eleven ändå mata hästen, kon och grisen och hämta gåvan.
- **Svaga datorer**
  - Går 3D inte att visa kommer en ruta med "Försök igen", inte 2D-rummet.
  - Utan 3D går det inte att möblera, sköta djuren eller äta. Shoppen, byn, huset och kläderna fungerar.

Alla val finns med skäl i: [VAL.md](rum-3d/VAL.md) (data, möblering, gåendet, mätningen) och [kameran](rum-3d/val/kamera.md),
[bytet från 2D](rum-3d/val/bytet.md), [djuren](rum-3d/val/djur.md), [figuren](rum-3d/val/figur.md), [maten och pokalerna](rum-3d/val/mat.md),
[besöken](rum-3d/val/besok.md), [Rumstid](rum-3d/val/rumstid.md), [gården](rum-3d/val/garden.md), [resorna](rum-3d/val/resor.md) och möblerna:
[vardagsrum och sovrum](rum-3d/val/f1.md), [kök](rum-3d/val/f2.md), [badrum och mat](rum-3d/val/g1.md), [säsong, pokaler och ägg](rum-3d/val/g2.md).

## Talen

Mätta på `6b06e855`, med ett plagg på var och en av figurens fem platser. Förra mätningen gjordes på `909ab43f`, och figuren hade då inga kläder på sig.
Det är sämsta värdet av körningarna i tabellerna här. Före rättningen i #1048 (`4ccc7826`) var den sämsta sekunden 43, på nivån Hög när figuren gick in. Också det klarade målet.

| Vad, med 40 saker | Mål | Förra, utan kläder | Nu, fem plagg | Nått |
| --- | --- | --- | --- | --- |
| Bilder i sekunden, medel | minst 40 | 58,3 | 51,4 | Ja |
| Bilder i sekunden, sämsta sekunden | aldrig under 25 | 53 | 46 | Ja |
| Ritanrop | högst 120 | 95 | 95 | Ja |

| Fall, i samma ordning: medel, sämsta sekund, ritanrop | Första körningen | Andra körningen | Alla mål nådda |
| --- | --- | --- | --- |
| 40 saker, dag och kväll | 51,4, 46 och 95 | kördes en gång | Ja |
| Besök hos en kamrat | 58,2, 50 och 78 | 58,3, 51 och 77 | Ja |
| Längs en möbelrad med ballong i handen † | 54,2, 46 och 66 | 54,7, 46 och 66 | Ja |
| Nivån Hög | 58,9, 53 och 94 | 58,8, 53 och 94 | Ja |
| Litet rum | 57,2, 52 och 93 | 57,4, 52 och 93 | Ja |
| Nivån Låg | 58,5, 54 och 76 | 58,5, 54 och 75 | Ja |
| 60 saker | 57,8, 53 och 129 | 57,8, 52 och 129 | Räknas inte |
| Långsammare processor | 54,2, 35 och 95 | 51,5, 26 och 95 | Räknas inte |

**Medel 51,4 kommer från en enda körning** med 40 saker. Före rättningen i #1048 (`4ccc7826`) gav samma fall 53,7 och 54,0. Orsaken är inte känd, och vi vet inte om det är slump.

† Mätt på `4ccc7826`, före rättningen i #1048. Målen för gången längs möblerna är alltså prövade före rättningen. Det gäller också det lilla rummet med 60 saker, minnet och rummets vakt, som kördes en gång var, och rummet när inget rör sig.

| Vad | I #1024 | Nu |
| --- | --- | --- |
| Figurer i 3D | 42 av 42 | 42 av 42 |
| Plagg i 3D | 33 av 70 | 70 av 70 |
| Plagg som gör att figuren visas platt | 37 | 0 |

Antalet testfiler står i [§5](#5-testerna).

### Kända småsaker om kläderna

- Går figuren med en sak i handen förbi möbler som står 0,75 m isär åker armen halvvägs ut och in igen.
- I de smala sängarna (enkelsängen, hängmattan och golvmadrassen) når några saker upp till 15 cm utanför kanten på några figurer.
- I hängmattan rör höga hattar repen i huvudändan. Stolparna går de fria från.

## 1. Så testades det

- **Kläderna** provades i #1045, 1 januari 2027, på `5f3a3c5a`. Besöket hos Dana, på dator och mobil, och den stora sängen provades på `4ccc7826`, där sängens gavel är rättad. Farten är mätt på `6b06e855`, utom fallen med † i [Talen](#talen). Att gå in, byta kläder snabbt och gå ut direkt provades på `6b06e855`, där stoppet är rättat. Provappens Alva fick då kläder till alla fem platser.
- **Resten** provades i #1024, före kläderna. Version: `9d32e4ab`, provad 31 december 2026 och 1 januari 2027. Jämfört med `main` i `9e32f1d3`. Efter provrundan togs `66a7bf02` in, där bara en knapps utseende är ändrad (`src/styles/65-rum-3d.css`, `src/styles.css` och ett nytt test). På den koden kördes alla 50 testfiler som börjar på `rum3d-` om, och knappen provades i fem skärmbredder. Där kördes också en hel runda i provappen igen, alla plagg i panelen Kläder och Rumstiden mot emulatorn.
- **Dator:** en bärbar med Intel Core i5-12450H, 16 GB minne, Linux och Chrome 159 utan fönster. Den inbyggda Intel-grafiken ritade, om inget annat står.
- **Mus, tangentbord och finger** skickades av skript till webbläsaren. Pekskärmen är efterliknad, 390 × 844.

| Ord | Betyder |
| --- | --- |
| Provappen | Hela appen, med en låtsasdatabas i webbläsaren. `preview/preview-rum-3d-app.html` |
| Emulatorn | En testdatabas på datorn med de riktiga reglerna och serverns kod, och ett påhittat projekt |

### Hittat och rättat

- **Knappen "Tryck E: sätt dig" var tom i smala fönster**, högst 700 px, till exempel halva skärmen. Rättad i #1044. Provad efteråt i 390, 640, 683, 720 och 1366 px med mus och tangentbord, och i 390 px med finger: texten syns, och klick, E och finger fungerar.
  Ett långt djurnamn får plats eller kortas med tre punkter, och knappen står still under musen.

### Inte provat

- Elevernas HP-datorer och Chromebooks.
- Vägen från byn till Danas hus i mobilstorlek. Där öppnades huset med adressen.
- Om figuren verkligen byggdes just när eleven gick ut direkt. Skriptet gick ut vid tre olika tider och inget gick fel, men det läste inte av det.
- Kläderna i appen på fler än sju figurer, och alla 70 plagg på varje figur. De andra är provade i testerna och på bilder (#1039, #1043).
- Alla sju figurer i mobilstorlek. Räven och pingvinen är provade där. Knappen trycktes med finger, och vägen till möbeln gicks med tangenter.
- Testerna av functions, import, inloggningskedjan och marginalen i Matchdagen på den nya koden. De kördes i #1024. Reglerna och functions är oförändrade sedan dess.
- Riktig telefon, surfplatta eller pekskärm. Safari och Firefox. Skärmläsare.
- Det riktiga Firebase-projektet.
- Ljudet när eleven äter: ingen har lyssnat på det.
- En riktig lektion med många elever samtidigt.
- Att skicka draken på guldjakt från 3D-rummet i appen. Serverns del är provad i testerna.
- Samma elev på två olika datorer samtidigt. Två flikar i samma webbläsare är provade.
- Vägen tillbaka från en övning till rummet med klick. Skriptet hittade inte knappen och bytte adress.
- En nätkabel eller ett wifi som försvinner. Nätet stängdes av med webbläsarens egen avstängning. Raden om att rummet inte är sparat är sedd i provappen, inte där.
- Webbläsarens egen bakåtknapp. Skriptet gick bakåt i webbläsarens historik, och det är samma sak för appen.
- En riktig dator utan WebGL. Skriptet stängde av det.
- Klassvyn hos läraren, där elevernas figurer och färger syns. Listan den läser har test.
- Varför minnet ökade med 1,4 MB när rummet öppnades elva gånger i rad.

## 2. Provrundan

### Kläderna

Provade i #1045, i provappen på 1366 × 768. Skriptet valde figur, kläder och möbler i databasen före provet. Sedan gick det fram till möbeln med piltangenterna och tryckte E.

| Prov | Vad som hände |
| --- | --- |
| Fem plagg samtidigt på räven, pingvinen, elefanten, sköldpaddan, roboten, snögubben och enhörningen | Hatt, ansikte, hals, hand och rygg. Alla sju sov i enkelsängen och hängmattan och satt i barnstolen och fåtöljen, i 3D. I sängen ligger halssaken oftast under täcket |
| Panelen Kläder | Ett plagg på var och en av de fem platserna togs på med klick på dator. I 390 × 844 togs glasögon, gitarr och säck på med finger. Figuren var i 3D hela tiden |
| Gå in med fem plagg, efter #1048 | Ett skript läste av figuren i varje bildruta på dator, med processorn fyra gånger långsammare. Först syntes ingen figur, sedan hela figuren med alla kläder. Den var aldrig halvklädd |
| Snabba klädbyten, efter #1048 | Skriptet klickade nio gånger i panelen Kläder, med ungefär 40 ms emellan. Figuren bytte en gång, till det sista valet, och det var också det som sparades |
| Gå ut direkt, efter #1048 | Skriptet gick ut 50, 200 och 450 ms efter Gå in. Inga fel i konsolen, och figuren var hel när den gick in igen. Om bygget pågick just då lästes inte av |
| Höga hattar i hängmattan | Kockmössan, trollkarlshatten, riddarhjälmen och luciakronan ryms innanför stolparna, också sett bakifrån på en provsida |
| Mantel i barnstolen | Skålen syns inte genom magen. Sett från sidan och bakifrån på provsidan, med mantel och säck |
| Längs en möbelrad med gitarr | Båda hållen på dator, och ett håll med finger på plattan i 390 × 844. Armen dras in vid möblerna |
| Mobil, 390 × 844 | Räven och pingvinen i de fyra möblerna |
| Hos Dana | Alva gick in genom Danas dörr med fem plagg, satt i soffan, gick längs möblerna och sov i sängen i Rum 2. Inget skrevs i databasen under besöket |
| Hos Dana på mobil, 390 × 844 | Skriptet tryckte med finger på dörren, satte figuren i soffan, gick längs möblerna och lät den sova i Rum 2, med fem plagg i 3D. Inget skrevs i databasen. Huset öppnades med adressen, inte från byn |
| "Så provspelar du" | Stegen för Alva, kläderna, Dana och Frida följda. Steg 2 gjordes om ordagrant i ett svep på `bb49bf24`: ett skript drog ut de fyra möblerna, tog på de fem plaggen och använde båda sängarna och båda stolarna, i 3D. Från sidan syns inte alla plagg på stolen. Med vänster pil intryckt vänds vyn, och då syntes alla fem. Det står nu i guiden. Rumstiden tog slut efter 58 sekunder, två rätta svar gav 20 sekunder, och reglaget slog av och på klockan |
| Stor säng under ett fönster | Hos Dana och i eget rum, på `4ccc7826`. Fönsterbrädan går fri från gaveln, och figuren sov där med trollkarlshatten på |

![Sju figurer med fem plagg var, i enkelsäng, hängmatta, barnstol och fåtölj](qa-rum-3d/klader-sang-och-stol.webp)

![Panelen Kläder på dator, med räven i fem plagg](qa-rum-3d/klader-panel-dator.webp)

![Längs en möbelrad med gitarr i handen](qa-rum-3d/klader-mobelrad.webp)

![Hos Dana: i soffan, i sängen och längs möblerna](qa-rum-3d/klader-hos-dana.webp)

![Hos Dana på mobil: i soffan, längs möblerna och i sängen](qa-rum-3d/klader-hos-dana-mobil.webp)

![Mobil: panelen, sängen, fåtöljen och möbelraden](qa-rum-3d/klader-mobil.webp)

### Resten, från #1024

Provappen, 1366 × 768, om inget annat står. Allt i tabellen är godkänt, så långt det provades.

Startläget, till exempel 30 djur eller ett fullt rum, lades in i databasen före provet. Sedan styrde skriptet appen som en elev, med mus, tangenter och finger.
Där själva handlingen var **efterliknad** står det i raden, och då står den också under [Inte provat](#inte-provat).

| Prov | Vad som hände |
| --- | --- |
| Elev med 2D-rum öppnar 3D första gången | Tomt rum. Alla möbler låg i lådan i rätt antal, också de som står framme i 2D |
| Möblera | Dra, vrid, ångra, lägg i lådan, väggfärg, golv och fönster. Allt stod kvar efter omladdning |
| Gå in | Sitta, resa sig, sova, tända och släcka, och genom dörren till nästa rum och tillbaka. Figuren lyfter 0,89 m i ett hopp och landar på golvet igen |
| Maten | Åtta rätter åts upp helt, fyra tuggor var: borta från rummet, hel i lådan. Pizzan och tårtan provades tidigare, i #1019 |
| Djuren | Ett sjätte djur får nej. Klappa, döpa, hö, gåva (+8 mynt), Mysterymat och magiskt bär. Ett ägg kläcktes. Tecken som `<b>` i ett namn blir vanlig text |
| Kläder | Keps och halsduk byttes i panelen Kläder och sparades. 14 säsongsplagg på 12 säsongsfigurer visades i 3D i soffan. De låg på figuren från start. |
| Höga hattar i soffa och fåtölj mot väggen | Sju hattar på räven och fyra på elefanten, pingvinen och grodan. Minst 43 cm till väggen. Hattarna låg på figuren från start |
| Besök | Klick på Danas hus i byn och in genom dörren till 3D-rummet. Dana: gå, sitta, sova och lampor, noll skrivningar, och omladdning fungerar. Bilal: "har inte möblerat i 3D än". Emil: låst. En elev i en annan klass: tillbaka till byn |
| Resor | Med klick: eget hus, rummet, **Gå ut**, skylten till byn, Danas hus och Danas rum. Sedan bakåt i historiken hela vägen hem, in i rummet och ut igen. Snabbt ut och in provades genom att skriptet bytte adress |
| Rumstid, mynten efterliknade | Provappens knapp **Byt Rumstid i 4B** slog på. Klockan gick till noll av sig själv, med förkortad tid. Fel svar gav inget, två rätt gav 20 sekunder. Skriptet lade in tre mynt i dagens kvitto, och det gav 30 sekunder. Riktiga mynt provades mot emulatorn. Omladdning gav ingen tid tillbaka. Av igen: klockan försvann och inget mer skrevs. Lärarens egen sida provades mot emulatorn |
| Litet rum, fullt | Går att gå in, med tipset "Det är trångt här" |
| 40 och 60 saker | Går att öppna och gå in. Sak 61 får nej |
| Sju rum | Alla går att byta mellan. Tre fåtöljer gick att ställa ut, inte fler än eleven äger |
| 30 djur | Alla ligger i lådan. Fem får plats |
| Sak utan recept | Visas som ett paket med frågetecken. Tolv sådana i ett rum, ingen försvann |
| Delad dator | Alva loggade ut med något osparat, för att låtsasdatabasen nekade. Båda loggade in med namn och lösenord. Bilal såg inget av det. När Alva loggade in igen sparades det |
| Två flikar, efterliknat i provappen | Skriptet lade in en annan fliks ändring i databasen medan rummet stod öppet. Bådas ändringar fanns kvar efter omladdning |
| Tappat nät, efterliknat i provappen | Låtsasdatabasen nekade, och svarade sedan inte alls. "Inget försvinner. Vi försöker igen." Det sparades när den svarade igen, också efter omladdning |
| Utan WebGL, efterliknat | WebGL stängdes av med ett skript i sidan. Rutan "går inte att visa på den här datorn" med vägar vidare, dator och mobil, och på besök |
| För långsam dator | Chrome ritade på riktigt utan grafikkort, och skriptet snurrade på rummet hela tiden. I 1920 × 1080 med 60 saker kom rutan "Datorn orkar inte" efter ungefär 20 sekunder. "Försök igen" öppnade rummet |
| Smala fönster, 390 och 683 px | Djurens panel, drakens panel, menyn Verktyg, Måla om, Nytt hus, Trädgård, Kläder och rumstidens klocka. Inget hamnar utanför skärmen och ingen knapp är tom |
| Efterliknad pekskärm | Dra ut en soffa, nypa, gå med plattan, och knappen "Sätt dig" |
| Namnskyltar på mobil | Går att läsa på nivåerna Mellan och Hög. Skriptet valde Hög |

**Appen mot emulatorn**, med de riktiga reglerna, serverns kod och påhittade konton som loggar in på riktigt. Kördes på `9d32e4ab`. Raderna om att Rumstiden tar slut, Plugga, Rum 2, två flikar och avstängt nät kördes på `66a7bf02`. Skillnaden är bara knappens stil och ett nytt test:

| Prov | Vad som hände |
| --- | --- |
| Elev med 2D-rum loggar in | Tomt 3D-rum. Soffa, säng, hund och drake ställdes ut och sparades. 2D-möblerna låg kvar som förut |
| Bråkdraken | Panelen visar rätt nivå och stjärnor. Nytt namn sparades av servern, och skylten i rummet och Bråkresan visade det direkt |
| Shoppen | En fåtölj kostade 150 mynt och låg i lådan. Extra rum kostade 250, och knappen Rum 2 fanns direkt |
| Lärare och elev i var sitt fönster | Läraren slog på Rumstid, och elevens klocka började utan omladdning. Av igen: klockan försvann |
| Rumstiden tar slut | Nästan all tid var använd från start. Klockan gick från 0:23 till noll av sig själv, och rutan "Rumstiden är slut" kom |
| Plugga och få mer tid | Eleven klickade **Plugga** i rutan och gjorde övningen Para ihop utan fel. Den gav 32 mynt. Tillbaka i rummet stod klockan på 5:18. 32 mynt ger 320 sekunder. Skriptet bytte adress på vägen tillbaka, för det hittade inte knappen |
| Rum 2 | Köpt för 250 mynt, bytt till och en bokhylla utställd. Den låg i databasen och stod kvar efter omladdning. Rum 1 var fortfarande tomt |
| Två flikar, samma elev | Flik 1 ställde ut en soffa och en fåtölj, flik 2 en säng och en lampa. Alla fyra fanns i databasen, och i båda flikarna efter omladdning. Sedan vred flik 1 soffan medan flik 2 lade sängen i lådan, och båda ändringarna blev kvar. Flik 2 visade inte soffan från flik 1 förrän den laddades om |
| Avstängt nät | Nätet stängdes av med webbläsarens egen avstängning i flik 1. Ett matbord som ställdes ut syntes i rummet men inte i databasen. När nätet kom tillbaka var det sparat inom en sekund. En säng som ställdes ut utan nät, med omladdning direkt när nätet var på, sparades också. Raden om att rummet inte är sparat hann inte synas: den kommer efter åtta sekunder, och provet väntade fem |
| Elevens gamla uppgifter efteråt | Bara mynten och drakens namn var ändrade, för att eleven köpte och döpte om |

### Uppgifterna i databasen

En hel runda i provappen med möblering, gång, en tugga pizza, besök, resor och omladdning. Av de 627 uppgifter som fanns före var 623 lika efteråt. Fyra ändrades:

- Antalet tuggor på pizzan gick från 2 till 3, för att eleven åt.
- Tre uppgifter om ett ägg ändrades, för att det kläcktes: djurets art, tiden och hur stort djuret är.

Ingen av de 85 uppgifterna om 2D-rummet och ingen av de 28 om gården ändrades. 24 uppgifter var nya, och alla hör till 3D-rummet.

Hö, gåvor, bär, namn och kläder var inte med i rundan. De provades för sig och ändrade bara det eleven själv gjorde.

| Dator | Mobil |
| --- | --- |
| ![Möblerat rum med lådan under](qa-rum-3d/moblera-dator.webp) | ![Samma rum på mobil](qa-rum-3d/moblera-mobil.webp) |
| ![Räven framför soffan, på dator](qa-rum-3d/inne-dator.webp) | ![Samma plats på mobil, med plattan och Hoppa](qa-rum-3d/inne-mobil.webp) |
| ![Hos Dana, på dator](qa-rum-3d/besok-dator.webp) | ![Hos Dana, på mobil](qa-rum-3d/besok-mobil.webp) |
| ![Rutan när rumstiden är slut](qa-rum-3d/rumstid-slut-dator.webp) | ![Samma ruta på mobil](qa-rum-3d/rumstid-slut-mobil.webp) |

| Första gången | Figuren sover |
| --- | --- |
| ![Tomt rum och full låda](qa-rum-3d/forsta-gangen-dator.webp) | ![Räven med keps under täcket](qa-rum-3d/sover-dator.webp) |

| 60 saker | Datorn orkar inte |
| --- | --- |
| ![Ett rum med 60 saker och fem djur](qa-rum-3d/60-saker-dator.webp) | ![Rutan med Försök igen, Till shoppen och Till byn](qa-rum-3d/orkar-inte-dator.webp) |

## 3. Farten

Mätt i #1045 på `6b06e855`, 1 januari 2027, på datorn i §1 med den inbyggda Intel-grafiken. Rummet hade 40 saker, fem djur och räven i 3D med luciakrona, stjärnglasögon, medalj, ballong och tomtesäck.
Alla tre målen klarades. Talen står i [tabellen](#talen), och alla moment i [MATNING.md](rum-3d/MATNING.md). Verktygets utskrift är [sparad](rum-3d/matning-1045.txt).

- **Stoppet när figuren går in** är rättat i #1048. Med 40 saker står bilden still 0,12 sekunder, mot 0,23 före. Med långsammare processor är det 0,18, mot 0,68.
- **Sämsta sekunden** är nu när det blir kväll medan figuren går, 46 bilder.
- **Kvällen är tyngst.** En bild tar då upp till 20 av de 25 millisekunder som målet tillåter. Ett svagare grafikkort får problem där först, och då sänker rummet sig till en enklare nivå.
- **Kvällen med 40 saker tar 13,5 ms per bild, mot 11,6 förra gången.** Det är inte utrett. En gissning är att talet beror på var figuren står när det mäts.
- **När inget rör sig ritar rummet 2 bilder i sekunden, och 60 medan djuren går.** De går 10–16 sekunder i taget. Så var det i #1024 också.

## 4. Acceptansen i epicen, punkt för punkt

| Krav | Svar | Så vet vi |
| --- | --- | --- |
| 3D för alla, utan knapp eller reglage | Ja | Sett i provappen. 2D-rummets kod är borta ur appen |
| Tomt rum första gången, allt i lådan | Ja | Sett. `rum3d-lada.test.js`: 400 slumpade elever, inget borta och inget dubbelt |
| Högst fem djur framme per rum | Ja | Sett med tio och med 30 djur. `rum3d-andra.test.js` |
| Flera rum som i dag, bara köpta | Ja | Sett med tre och sju rum. `rum3d-lada.test.js`: alla 64 kombinationer har samma antal, ordning och storlek som i 2D |
| Rumstid av från början, läraren slår på | Ja | Sett, på den gamla lärarsidan. `rumstid-larare.test.js`, `rum3d-rumstid-lage.test.js` |
| Allt från 2D-rummet finns i 3D, även besök | Ja, utom det som är valt bort | Sett. Listan med varje sak: [AVPRICKNING.md](rum-3d/AVPRICKNING.md). Bortvalt: spegelvända, flytta dörrar och gå till gården |
| 2D-uppgifterna ändras aldrig | Ja | Alla 85 uppgifter om 2D-rummet var lika efter en hel runda. `rum3d-andra.test.js`: 250 elever med 40 ändringar var. `firestore-rules-rum3d.test.js` mot de riktiga reglerna |
| Minst 40 bilder/s, aldrig under 25, högst 120 ritanrop | Ja, på den här datorn | [Talen](#talen) och [hur de mättes](#3-farten). Inte mätt på elevernas datorer |
| En sak utan 3D-recept visas platt och försvinner aldrig | Ja | Alla 114 saker som kan stå i rummet har recept i dag, så den platta bilden syns inte i appen. Den provas i `rum3d-recept.test.js`. En sak som koden inte alls känner igen blir ett paket med frågetecken: tolv sådana sedda, ingen försvann |
| `RUM-3D.md` visar vägen tillbaka till 2D | Ja | [Vägen tillbaka](RUM-3D.md#vägen-tillbaka). Provad igen i en kopia i #1049, efter sammanslagningen: [§8](#8-sammanslagningen-med-main) |

## 5. Testerna

Talen här är från före sammanslagningen med `main`. De nya står i [§8](#8-sammanslagningen-med-main).

Varje testfil i git har körts, på grenen och på `main`. **Inget som fortfarande är rött på grenen är grönt på `main`.**

| Testfiler | Grenen | `main` |
| --- | --- | --- |
| Gröna, en av dem först vid omkörning | 728 | 644 |
| Röda | 1 | 1 |
| Körda i två delar, mäter bara | 1 | 1 |
| Inte körda | 0 | 0 |
| **Summa** | **730** | **646** |

**Vilken version talen gäller:**

- **De vanliga testfilerna** är 512 med 7128 test: 7121 gröna, 7 överhoppade och inget rött. Appens kod är densamma i alla delar här, `bb49bf24` och `6b06e855`:
  - 511 filer och 7116 test kördes på `bb49bf24`, i epicens egen körning utan internet.
  - `test/admin-credential.test.mjs`, 9 test, kördes i #1045 i en kopia, för den behöver ett paket till.
  - Tre nya test i `test/rum3d-matare.test.js` kom till i #1045, efter den körningen. Filen kördes där, 10 av 10 gröna. `test/rum3d-djur-hela.test.js`, som också ändrades, är 6 av 6.
- **Rummets och figurernas 63 testfiler** ingår i de vanliga. De kördes också för sig i #1048 på `bb49bf24`: 966 test, alla gröna i två omgångar. Med de tre nya är de 969.
- **Reglerna och Räknare i Prov** kördes på `5f3a3c5a`: 135 filer och 1463 test, inget rött. [Fil för fil](rum-3d/regeltester-1045.md). Reglerna, functions och testfilerna för reglerna är oförändrade sedan dess.
- **Functions, import, inloggningskedjan och Matchdagen** är från #1024 och kördes inte om. Det är `main` också.

Antal filer, och antal test i dem:

| Grupp | Grenen | `main` |
| --- | --- | --- |
| Vanliga, utan emulator | 512 filer, 7128 test | 432 filer, 6060 test |
| Reglerna i Firestore | 129 filer, 1414 test | 125 filer, 1386 test |
| Reglerna för filer | 1 fil, 14 test | 1 fil, 14 test |
| Reglerna i Realtime Database | 2 filer, 24 test | 2 filer, 24 test |
| Functions | 76 filer, 767 test | 76 filer, 767 test |
| Import av elever och konton | 5 filer, 46 test, ett rött | 5 filer, 46 test, ett rött |
| Inloggning, regler och data i en kedja | 1 fil, 5 test | 1 fil, 5 test |
| Räknare i Prov | 3 filer, 11 test | 3 filer, 11 test |
| Marginalen i Matchdagen | 1 fil | 1 fil |

- Den röda är `test/elevkonto-klient.test.mjs`, samma test på båda sidor. Orsaken står under "Bra att veta".
- Sju test på grenen hoppas över, och ett på `main`. Sex av grenens gäller ett läge i taget: gården gömd eller visad.
- Två test i Functions är märkta som ännu inte gjorda, på båda sidor.
- Fem äldre testfiler har färre test än på `main`. De borttagna testen gällde hur 2D-rummet ritades och möblerades.

Ingen testfil från `main` är borttagen, och 84 är nya i epicen. Reglerna för 3D-rummet (`firestore-rules-rum3d.test.js`) och för Rumstid
(`firestore-rules-rumstid.test.js`) är gröna mot emulatorn.

**Så kördes de:**

- En fil i taget, med högst 3 GB minne, och utan internet.
- Emulatortesterna kördes i kopior av grenen och `main`. Där var projektets riktiga id utbytt mot det påhittade `demo-qa-1024`, så att inget kunde nå det riktiga projektet. Inget annat var ändrat.
- Kommandona i `package.json`, till exempel `npm run test:rules`, kördes inte rakt av, för de saknar `--project`. Samma testfiler kördes i stället för hand.
- Det finns ingen låsfil i git. Paketen är därför de versioner som `npm install` gav den här dagen.

**Bra att veta:**

- `test/rum3d-djur-hela.test.js` var röd en gång i #1045, för att testet tryckte innan panelen var klar. Testet är rättat, inte appen. Efter det var den grön fem gånger i rad.
- **Functions-testerna klarar inte att köras i ett svep med 3 GB.** Emulatorn startar en process per funktion och behåller dem. Minnet tog slut två gånger, efter 28 filer och sedan efter sex. Inget test blev rött av det, och filen som var igång kördes om. Därför kördes de första 34 filerna på grenen i större omgångar, och resten med tre filer i taget. På `main` kördes alla med tre i taget.
- `admin/qa-matchdagen-marginal.test.js` mäter marginalen i Matchdagens regler och ställer inga krav. Den kördes i två delar, för den blev inte klar i ett svep på någon sida: på grenen tog emulatorns minne slut, på `main` tiden.
  Alla 18 mätningar är klara, och talen är lika på grenen och `main`. En av dem, `lagerMatch`, får nej direkt på båda sidor och ger därför inget mått.
- `test/elevkonto-klient.test.mjs` har ett rött test när den körs direkt efter `importera-elever.test.mjs`, som lämnar kvar klasser i emulatorn. Det är likadant på `main`. Ensam är den grön på båda sidor.
- `test/firestore-rules-matchdagen-namne-919.test.js` föll 8 av 8 på grenen när hela gruppen kördes. Det berodde på en inställning i testarens egen uppställning, inte på koden. Filen räknas som grön.
  - **Så vet vi:** filen kördes om med och utan inställningen: ensam, i en grupp med sju filer och i en med 50. Utan den var alla 8 test gröna varje gång, och med den var alla 8 röda. Alla andra filer i grupperna var gröna båda gångerna.
  - På `main` var filen grön både i gruppen och ensam, utan inställningen.
- `laxor-lank-982.test.js` har varit röd ibland på en upptagen dator, också utan våra ändringar. Den här gången var den grön på båda sidor.
- När läraren loggar in skrivs ett fel i webbläsarens logg (`Failed to construct 'URL'`, `pages-varld.js`). Inloggningen fungerar ändå, och läraren ser inget. Det är likadant på `main`.
- I provappen visar drakens panel ett ägg med 0 stjärnor fast draken är stor. Det beror på låtsasdatan: mot emulatorn visar panelen rätt.

## 6. Gården

**Gården är gömd, inget är raderat.** Gamla länkar till gården öppnar huset. Grödorna står still så länge.

**Djuren matas utan odling:** hästen, kon och grisen får hö i 3D-rummet. Det är gratis och tar aldrig slut. Hö en gång om dagen ger +25 trivsel. Ställ ut djuret i rummet och
tryck på **Sköt om**.

**Det blir ingen gård i 3D.** Det har du bestämt. Gården förblir gömd.

**Vill du ändå visa den gamla gården igen:** sätt `GARDEN_SYNS` till `true` i `src/gard-syns.js` och merga. Inga regler eller functions behövs. Stegen: [RUM-3D.md](RUM-3D.md#visa-gården-igen).

Provat med gården påslagen: skylten vid huset, laggården, skörda, så, och mata Rosa med klöver i 3D-rummet i stället för hö. Knappen "Till gården" finns i rutan utan 3D, också på besök.
De 25 testfilerna som guiden räknar upp är gröna också med gården på.

## 7. Dokumenten

- [RUM-3D.md](RUM-3D.md) är läst mot koden: adresserna, sparningen, rutorna, Rumstid och gården stämmer. Alla länkar i den och i `rum-3d/` leder till en fil.
- **Vägen tillbaka** är provad i #1045, i en kopia av repot med en låtsasmerge av `5f3a3c5a`, på två sätt: med och utan 3D-figurernas kod kvar.
  - `git revert` gick utan krockar båda gångerna. Resultatet var lika med `main` före bytet, utom det guiden själv säger ska vara kvar: reglerna, kopian av `klass-membership.js`, guiden och i ena fallet figurerna med sina test.
  - Startgrafen blev 109 filer, som guiden säger. Den är 100 på grenen. De sju testfilerna i guiden är gröna, 73 av 73, båda gångerna. Med figurerna kvar är deras 500 test gröna.
  - Revert gjordes om med `bb49bf24`, där stoppet är rättat, utan figurerna kvar: startgrafen blev 109 igen, och guidens sju testfiler är gröna, 73 av 73. De 500 testen med figurerna kvar kördes bara på `5f3a3c5a`.
  - "Till 3D igen" gav exakt samma kod som epicen. Avsnittet "Om revert krockar" är bara läst, för inget krockade.
- Tre inaktuella rader är rättade i [DATAMODELL.md](DATAMODELL.md) och [VAL.md](rum-3d/VAL.md): gårdsdjuren i lådan, maten och figuren. I VAL.md står också att felet med snabba resor är rättat.

## 8. Sammanslagningen med main

Den nya lärarsidan (#985) kom till `main` och togs in i epicen i `34d3d5b3`. Sidan där reglaget för Rumstid låg finns inte längre, så reglaget byggdes om i #1049.

- **Platsen:** Klassen → Vad eleverna ser → Spel och delar, på raden **Rumstid** direkt efter spelen. Klick på raden förklarar hur tiden fungerar. Valen: [rumstid.md](rum-3d/val/rumstid.md#lärarens-reglage-1023).
- **Resten av lärarsidan är som på `main`** (`8aa89a69`). Det som skiljer är raden Rumstid, en träff på den i sökningen "Vad vill du göra?", och att fokuslägets hjälptext inte nämner gården när den är gömd.
- **Startvägen har inte vuxit:** 100 filer, mot 109 på `main`.

![Raden Rumstid på den nya lärarsidan](rum-3d/rumstid-larare.webp)

### Testerna efter sammanslagningen

**Alla vanliga testfiler**, körda på `a4ee8852`, före det nya reglaget: 538 filer och 7465 test. 7451 gröna, 7 överhoppade och 7 röda, i fem filer:

| Fil | Varför den var röd | Nu |
| --- | --- | --- |
| `rum3d-besok-tester1020.test.js`, `rum3d-rumstid-lage.test.js` | Testens låtsasdatabas hade fått en ny lyssnare, som räknade sina egna läsningar som appens. Appen läser inte mer än förut | Gröna, testens uppställning är rättad |
| `rumstid-reglage.test.js` | Läste en fil som inte finns längre | Ersatt av `rumstid-larare.test.js` och `rumstid-data.test.js` |
| `qa-vakt.test.mjs` | Ett paket, `firebase-admin`, saknades där testen kördes | Grön, 10 av 10, med paketet på plats |
| `adventure-flee.test.js` | Ett slumptest som missar ungefär en gång av 50, också på `main` | Inte ändrad |

**Alla vanliga testfiler igen, med det nya reglaget**, på `082f3164`: 539 filer och 7471 test. 7461 gröna, 7 överhoppade och 3 röda. De tre röda är `qa-vakt.test.mjs`, som saknar sitt paket i den mappen och är grön där paketet finns.

**De berörda testfilerna med det nya reglaget**, på `960176eb`:

| Testfiler | Filer | Test | Röda |
| --- | --- | --- | --- |
| Rummet, `rum3d-*` | 52 | 461 | 0 |
| Rumstid hos läraren, `rumstid-*` | 2 | 16 | 0 |
| Lärarsidan, `larare-*` och `lararsida-*` | 32 | 454 | 0 |
| De som nämner startvägen | 77 | 1254 | 0 |
| Gården, fokusläget och veckoschemat, som rör samma kod | 9 | 116, ett överhoppat | 0 |

**Testarens körning**, på `3c3035ef`:

| Testfiler | Filer | Test | Röda |
| --- | --- | --- | --- |
| Lärarsidan, Rumstid och klockan i rummet: `larare-*`, `lararsida-*`, `rumstid-*`, `rum3d-rumstid*` | 37 | 512 | 0 |
| Reglerna för databasen, mot emulatorn | 129 | 1414 | 0 |
| Reglerna för filer (läxorna), mot emulatorn | 1 | 14 | 0 |
| Reglerna för Realtime Database (kurragömma), mot emulatorn | 2 | 24 | 0 |

Rumstesternas uppställning räknar fortfarande appens läsningar: `getDoc`, `getDocs`, `getDocFromServer` och läsning i en transaktion gav en var, en lyssnare ingen.

### Lärare och elev samtidigt, mot emulatorn

Den riktiga appen i två fönster, med de riktiga reglerna och påhittade konton:

- **Admin och årskurslärare** slog på Rumstid för 4A. Eleven fick klockan i 3D-rummet inom ungefär en sekund, och den försvann direkt när läraren slog av. Elevens sida laddades inte om.
- **En elev i både 4A och 4B** fick klockan först när båda klasserna hade Rumstid på, och den försvann när den ena slogs av.
- **En klass läraren inte har:** servern nekar, och värdet i databasen är oförändrat. Adressen till en sådan klass visar lärarens egen klass. Förlorar läraren klassen medan sidan är öppen står det "Kontot får inte ändra den här klassen", och reglaget går tillbaka.
- **Sparningen kom inte fram:** efter ungefär sju sekunder går reglaget tillbaka, och det står "Rumstid är fortfarande på. Försök igen."
- **Svaret kom bort, men servern hade sparat:** reglaget visar det som servern har, med "Sparat ✓".
- **Inget nät alls:** reglaget går tillbaka, och det står att vi inte vet om ändringen kom fram.
- **Läraren bytte sida medan det sparades:** raden visade rätt läge efteråt. Gick det inte att spara kom en ruta längst ned som sa vilket val det gällde.
- **Visa alla** ändrade inte Rumstid, och "x av y på" räknade inte med den. Schack och Rumstid ändrade i samma ögonblick sparades båda.
- Bara exakt `true` är på: texten "true" och talet 1 visas som av.
- **Tangentbord:** Tab till raden, Enter öppnar förklaringen, Escape stänger den och fokus är tillbaka på raden, mellanslag slår om reglaget. Namnet för skärmläsare är "Rumstid för 4A", som på de andra raderna.
- I 390 × 844 får raden och felet plats i mörkt och ljust läge, och förklaringen i mörkt. I 1366 × 768 får raden plats i båda lägena, och förklaringen i ljust. De två andra står under "Sett i webbläsaren".

**Lärarsidan jämförd med `main`** (`8aa89a69`), mot samma databas: 20 adresser som admin, i mörkt och ljust, i 1366 × 768. Texter, lägen, storlekar och färger mättes. 16 adresser är exakt lika. De tre för Spel och delar skiljer sig genom raden Rumstid och det som flyttas ned av den. Schema och fokus skiljer sig genom att hjälptexten inte nämner gården.

### Sett i webbläsaren

Förhandsvisningen av lärarsidan, med påhittade klasser och en låtsasdatabas, som admin:

- 1366 × 768 i mörkt läge: raden, förklaringen, "Sparat ✓", och att "4 av 8 på" står still när Rumstid slås på. Reglaget nås med Tab och slås om med mellanslag.
- 390 × 844 i ljust läge: raden och förklaringen får plats, och vägen tillbaka till listan fungerar.
- Läraren gick till Elever och tillbaka medan det sparades. Raden visade rätt läge när det var klart.

### Vägen tillbaka, provad igen

I en kopia av repot, med en låtsasmerge av `960176eb` ovanpå `main`:

- `git revert -m 1` gick utan krockar. Resultatet är lika med `main`, utom det guiden själv säger ska vara kvar: reglerna, kopian av `klass-membership.js` och guiden. Startvägen är 109 filer igen.
- Guidens sju testfiler är gröna, 73 av 73, och lärarsidans 32 testfiler också, 454 av 454.
- I webbläsaren är 2D-rummet tillbaka. 15 av lärarsidans sidor öppnades utan fel, raden Rumstid är borta, och reglaget för Schack går att slå på.
- "Till 3D igen" gav exakt samma kod som epicen, provat på `dfd2eb48`. En påhittad ändring i raden Rumstid fick revert att krocka. Den gick att lösa med guiden, men `ser-spel.js` hämtades hel från taggen i stället för att lösas för hand.
- Guidens sökning efter trasiga importer gav två falska träffar från `main`. Guiden är rättad.

### Inte provat efter sammanslagningen

- Testerna för functions. Functions ändrades inte i #1049.
- Farten i rummet och provrundan i 3D-rummet. De gjordes före sammanslagningen.
- En riktig skärmläsare. Namnen och rollerna är kontrollerade i webbläsaren.
- Jämförelsen med `main` som årskurslärare och i mobilstorlek.
