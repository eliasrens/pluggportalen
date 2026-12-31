# Rummet i 3D: val på vägen

Uppdraget: [UTVECKLINGSUPPDRAG_RUM_3D.md](../UTVECKLINGSUPPDRAG_RUM_3D.md). Varje del lägger till sina val här.

## Val vi gjorde åt dig

### Datan och lådan (#1009)

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Läggs ett bord i lådan följer lampan på bordet med | Annars hänger den i luften |
| Ägg räknas som djur: de ligger i lådan, kan ställas ut och tar en av de 5 platserna | Ett ägg blir ett djur när det kläcks. Då får rummet inte bli för fullt |
| Gårdsdjur syns i lådan bara om gården säger att de bor i huset | Samma ko ska inte stå både i hagen och i rummet. Eleven väljer på gården, som i dag |
| Fönstret hänger där det hänger i 2D tills eleven flyttar det i 3D | Fönstret finns redan i alla rum och ligger inte i lådan |
| Trägolv från början, och skissens fyra golv att välja på | Trägolv liknar dagens rum mest |
| Säsongssaker och pokaler har egna flikar i lådan. Värmelampan ligger under Dekor | Lätta att hitta, och det finns bara en värmelampa |
| En sak som koden inte känner igen visas i lådan i stället för att döljas | Eleven har betalat för den |
| En maträtt som äts upp i 3D står kvar som hel rätt i det gamla rummet | 3D får inte ändra det gamla rummet. Tuggorna däremot är gemensamma |
| "Logga in igen för att ändra i rummet." när en annan elev har loggat in i samma webbläsare | På en delad dator får ingen ändra i en kamrats rum |

**Sådant som rör datan**

| Val | Varför |
| --- | --- |
| Står samma sak framme på för många ställen gäller det första rummet, resten hamnar i lådan | Då händer samma sak varje gång, och inget försvinner |
| Trasig data städas först när eleven ändrar något | Att bara titta ska aldrig skriva |
| Går pokallistan inte att läsa står pokalerna kvar | Ett nätfel ska inte se ut som en förlorad pokal |
| Ändringar sparas 0,8 sekunder efter den sista, tuggor direkt, och allt kvar vid utloggning | Få skrivningar utan att något tappas |
| En gammal flik får inte ändra ett rum som är sparat med nyare kod | Annars kan den skriva fel form |
| Ångra lägger bara tillbaka saker som eleven fortfarande äger | En pokal kan ha gått till någon annan sedan dess |
| En enhet i 3D-rummet är en meter | Det stämmer med skissens mått: dörren är 2 hög, matbordet 0,8 och sängen 2,5 lång. Rummet är alltså 8 × 6 meter |
| Datan kontrollerar inte om möbler krockar | Det beror på möblernas form och görs i möbleringen (B2) |
| Måtten på saker som skissen saknar är förslag | De bestäms när varje möbel byggs |

### Scenen, kameran och de första möblerna (#1010)

Bilder bredvid skissen: [1366×768](jamfor-1366x768.webp), [820×1180](jamfor-820x1180.webp), [390×844](jamfor-390x844.webp),
[litet rum och kväll](litet-och-kvall-1366x768.webp). Prova själv: `preview/preview-rum-3d.html` och `preview/rum-3d-mobler.html`.

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Rummet är lite mindre på skärmen än i skissen | Annars hamnar ett hörn bakom lådan |
| Rummet är lika stort hur man än snurrar det | Det ser lugnare ut, och inget hörn försvinner på vägen |
| En sak utan recept står som en platt bild vänd mot eleven, med en mjuk skugga under. Mattor ligger ner och väggsaker hänger platt på väggen | En matta eller en tavla som reser sig och följer kameran ser fel ut |
| Discokulan och misteln hänger på väggen | Rummet har inget tak |
| En sak som koden inte känner igen blir ett paket med ett frågetecken | Eleven ska se att saken finns kvar |
| På kvällen är det mörk himmel, måne och stjärnor i fönstret. Skissen hade sol | Sol i fönstret ser konstigt ut när rummet är mörkt |
| Fler än tre lampor: de tre första lyser upp rummet, resten har bara en ljus skärm | Fler ljus gör en Chromebook långsam |
| Dörren sitter på vänster vägg, som i skissen | Den flyttas inte i 2D heller |
| Fönstret hamnar i samma höjd och sida som i 2D, på den bakre väggen | 2D har bara en vägg |

**Sådant som rör koden**

| Val | Varför |
| --- | --- |
| Skissens katalog är 22 saker. Med fönstret och dörren blir det 24 recept | Uppdraget säger 23, men det är så många som finns i skissen |
| Fönstret och dörren har en egen fil, `recept/rummet.js` | De ligger inte i lådan |
| I vila ritas två bilder i sekunden. De första 16 sekunderna ritas alla | Vakten behöver tiden för att se om datorn orkar högre skärpa |
| Orkar datorn inte ens Låg säger scenen till (`tillReserv`), och 3D provas inte igen i den fliken | Samma regel som i Gruvan och Havshoppet. Vad som visas i stället bestäms i B2 |

**Inte byggt här:** julljus och väder i fönstret. Det har flyttats till G (#1016). Själva fönstret, med dag och kväll, är byggt här.

**Mätt** med 40 saker på 1366×768: 89 ritanrop när alla har recept, 95 när de är blandade. Webbläsaren i testet saknade grafikkort
och ritade med processorn (i5-12450H): 22 till 26 bilder i sekunden i 946×532 på nivå Hög. En riktig Chromebook är inte mätt.

### Möbleringen, lådan och sparningen (#1011)

Prova själv: [RUM-3D.md](../RUM-3D.md).

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Ett klick i lådan ställer saken längs den bakre väggen, och helst så att vägen från dörren är fri | Rummet ser möblerat ut direkt, och inget hamnar framför dörren |
| En småsak hamnar på ett ledigt bord om det finns ett, annars på golvet | Det är där den hör hemma |
| Vrids en möbel intill en vägg flyttar den sig lite, högst 1,5 meter. Går inte det: "Det är för trångt att vrida den här." | Annars går en soffa längs väggen aldrig att vrida |
| Väggsaker och djur går inte att vrida | De är platta bilder |
| Fönstret tas ner och sätts upp i fliken Fönster, och dras längs väggarna | Det ligger inte i lådan, men det ska gå att flytta |
| Släpps saken över lådan läggs den i lådan. Det gäller allt i höjd med lådan och nedanför, också bredvid den | Det är dit eleven drar den. Ett finger som dras i sidled ur lådan hamnar lätt bredvid |
| Enter på rött släpper inte saken. Med musen går den tillbaka | Med tangentbordet vill man flytta ett steg till, inte börja om |
| R och Delete gäller den valda saken också när lådan har fokus | Annars händer inget när eleven just dragit ut något |
| Ett finger som rör sig mest i sidled över lådan bläddrar, om det finns mer åt det hållet. Annars tar det ut saken, precis som uppåt | Ett snabbt svep ska inte plocka ut något av misstag, men den första saken ska gå att dra snett till rummets mitt |
| Webbläsarens svep för "bakåt" är avstängt medan rummet är öppet | Ett svep i lådan kunde annars kasta ut eleven ur rummet |
| Ångra gäller också väggfärg och golv, och går till rummet där ändringen gjordes. Det börjar om när rummet stängs | Eleven ser vad som ångras |
| Välkomstraden står kvar så länge alla rum är tomma | Den som inte hunnit börja ska få den igen |
| "Måla om" på framsidan målar huset och rum 1, som i dag. Inne i rummet väljs färgen i lådan | Husets färg är rum 1:s färg |
| En sak som koden inte känner igen heter "Hemlig sak" och ligger under Annat | Eleven har betalat för den |
| Helskärm visar rummet, lådan och knapparna | Man möblerar lika bra där |
| Går 3D inte att visa kommer en vänlig ruta med "Försök igen", inte 2D-rummet. Har datorn varit för långsam körs nästa försök med lägsta skärpan | 2D-rummet ska inte gå att nå. Två rum som ser olika ut förvirrar |
| Flyttas en ko från gården till huset står det "Djuret väntar nu i lådan i ditt rum! 🛏️" | Eleven väljer själv var i 3D-rummet den ska stå |

**Går inte att göra i rummet just nu:** Mysterymat, mata, döpa och kläcka djur, djurens promenader (Djur). Äta maten (Mat). Gå runt i
rummet och välja kväll (C). Allt sådant är kvar i elevens data.

**Sådant som rör datan och koden**

| Val | Varför |
| --- | --- |
| En misslyckad sparning rullas inte tillbaka. Den ligger kvar, provas igen och finns i webbläsaren tills servern svarat | Eleven ska inte se möbler hoppa tillbaka. Det ändrar #1009, som backade |
| Det osparade görs bara om när servern har kvar värdet från före ändringen | Annars kan en gammal dator skriva över nyare möblering |
| Varje elev har en enda kö till servern så länge fliken är öppen. Öppnas rummet igen medan nätet är segt fortsätter det på samma kö | Annars kan en gammal ändring komma fram efter en nyare |
| Målas huset om medan rummet sparas går färgen sist i samma kö | Den sista färgen eleven valde ska gälla |
| Går det inte att spara när huset målas om, och servern sedan svarar igen, kan rum 1 få den färg som valdes i rummet strax innan | Eleven ser "Kunde inte spara färgen" och kan måla om igen |
| Möblerar eleven på två datorer samtidigt kan två saker hamna på samma plats. Inget försvinner, och det går att flytta isär dem | Varje sak sparas för sig. Att stoppa det kräver att hela rummet läses före varje sparning |
| En nekad tugga görs inte om | Reglerna tar ett steg i taget. Två försök kan bli två tuggor |
| Djur räknas som 1 × 1 meter när platsen kontrolleras | De är bilder tills Djur bygger dem |
| Rummets kontroller för gårdsdjur ligger i `src/varld-gard-djurplats.js` | Laggårdens panel lånade dem av 2D-rummet, som inte längre laddas |
| Bootgrafen är 101 filer, förut 109 | 2D-rummets filer laddas inte längre. De ligger kvar till Bytet |
