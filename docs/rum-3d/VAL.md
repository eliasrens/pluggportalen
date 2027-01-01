# Rummet i 3D: val på vägen

Uppdraget: [UTVECKLINGSUPPDRAG_RUM_3D.md](../UTVECKLINGSUPPDRAG_RUM_3D.md). Varje del lägger till sina val här. Gården som göms: [val/garden.md](val/garden.md).

## Val vi gjorde åt dig

### Datan och lådan (#1009)

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Läggs ett bord i lådan följer lampan på bordet med | Annars hänger den i luften |
| Ägg räknas som djur: de ligger i lådan, kan ställas ut och tar en av de 5 platserna | Ett ägg blir ett djur när det kläcks. Då får rummet inte bli för fullt |
| Gårdsdjur ligger alltid i lådan, också de som bor i hagen eller ladan (ändrat i #1018, [val/djur.md](val/djur.md)) | De går att ställa ut i 3D utan att gårdens val ändras |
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
| Rummet är lika stort hur man än snurrar och lutar det (#1028). Tabellen mot skissen: [val/kamera.md](val/kamera.md) | Bara hjulet, två fingrar och knapparna zoomar. Lutar eleven mycket kan ett hörn hamna bakom lådan |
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

**Mätt:** se [MATNING.md](MATNING.md) (#1013).

### Möbleringen, lådan och sparningen (#1011)

Prova själv: [RUM-3D.md](../RUM-3D.md).

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Ett klick i lådan ställer saken längs den bakre väggen, och helst så att vägen från dörren är fri | Rummet ser möblerat ut direkt, och inget hamnar framför dörren |
| En småsak hamnar på ett ledigt bord om det finns ett, annars på golvet | Det är där den hör hemma |
| Vrids en möbel intill en vägg flyttar den sig lite, högst 1,5 meter. Går inte det: "Det är för trångt att vrida den här." | Annars går en soffa längs väggen aldrig att vrida |
| Plattan under en sak som flyttas är exakt lika stor och svag som i skissen, och den valda saken får gul kontur (#1028). Bocken och krysset är kvar, fast skissen inte har dem. Alla skillnader: [val/kamera.md](val/kamera.md) | Färgen får aldrig vara det enda som skiljer |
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

**Går inte att göra i rummet just nu:** Äta maten (Mat). Den är kvar i elevens data. Djuren kom i #1018: [val/djur.md](val/djur.md).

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
| Djur räknas som 1 × 1 meter när eleven ställer ut dem, men är aldrig i vägen för en möbel | De går undan (#1018) |
| Rummets kontroller för gårdsdjur ligger i `src/varld-gard-djurplats.js` | Laggårdens panel lånade dem av 2D-rummet, som inte längre laddas |
| Bootgrafen är 101 filer, förut 109 | 2D-rummets filer laddas inte längre. De ligger kvar till Bytet |

### Gå in i rummet (#1012)

Bilder: [1366×768 på kvällen](ga-in-1366x768.webp), [390×844 med pekskärm](ga-in-390x844.webp).

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Dörren till nästa rum sitter på höger vägg, mitt emot dörren till rummet före | Som i 2D: vänster är bakåt, höger är framåt |
| Hänger det redan något där när rummet köps, sitter dörren på närmaste lediga plats på väggen | Inget som eleven har hängt upp flyttas |
| Dörren på vänster vägg i rum 1 leder ingenstans | Den är husets dörr. Den fanns redan där |
| Eleven går genom en dörr genom att gå rakt in i den, eller med E. Baklänges räknas inte | Annars kan figuren studsa fram och tillbaka mellan rummen |
| Knapparna Rum 1, Rum 2 … fungerar också när eleven går | En genväg för den som har många rum |
| Är rummet helt fullt går det inte att gå in. Eleven får veta varför | Figuren har ingenstans att stå |
| Når eleven inte en dörr till ett annat rum, eller det mesta av golvet, kommer ett tips om att trycka på Möblera | Ingen ska tro att spelet har hängt sig |
| Escape stänger först menyn eller panelen som är öppen ovanpå rummet. Nästa Escape går ut till möbleringen | Annars åker eleven ut när hen bara ville stänga klädlådan |
| Går eleven ut och in igen står figuren kvar på samma ställe | Man kan flytta en möbel och se den direkt |
| Djuren är inte i vägen. De stannar när eleven är nära | Eleven ska kunna klappa dem och aldrig fastna |
| Dag eller kväll, och vilka lampor och TV-apparater som är släckta, gäller i den här fliken. Det överlever en omladdning men sparas inte på servern | Det är ett läge, inget eleven äger |
| Lampor och TV är tända från början. Lamporna lyser upp rummet bara på kvällen | Då ser rummet ut som i möbleringen |
| Når figuren flera saker gäller den som eleven tittar på | Annars går lampan bredvid soffan inte att tända |
| Kameran står kvar när figuren sätter sig, och benen sjunker ner i sitsen | Då syns ansiktet. Figuren är en platt bild och kan inte böja benen |
| Pil framåt, mellanslag eller E reser figuren. En pil som redan hölls nere gör det inte | Annars reser den sig direkt |
| Dra fingret dit figuren ska gå. En tapp använder saken, eller hoppar om det inte finns någon | Samma styrning som i 3D-Gruvan |
| Pilarna och Hoppa på skärmen syns bara för den som använder fingret | De är i vägen för den som har tangentbord |
| Det som står mellan kameran och figuren blir osynligt, med det som står på det | Annars ser eleven inte sig själv |

**Sådant som rör koden**

| Val | Varför |
| --- | --- |
| Det går att sitta på allt vars recept har `sitt`, och tända allt vars recept har `lyser` | Barstolen och enkelsängen får det när deras recept byggs (F och G) |
| Styrningen är densamma i alla rum. Bara rummet byts | Då släpps aldrig en tangent i dörren |
| Tappar fönstret fokus, eller döljs fliken, släpps alla tangenter | Webbläsaren berättar inte att tangenten släpptes |
| Meddelandet om att dörren är stängd gäller nu också dörren till nästa rum | Båda ska gå att nå |
| `test/boot-graph*.test.js` finns inte i repot. `test/hopp-bootgraf.test.js` och `admin/qa-bootgraf-bfs.mjs` är körda i stället | Det är de som mäter samma sak |

### Mätningen på Intel-kortet (#1013)

Siffrorna står i [MATNING.md](MATNING.md), och vad en ny möbel får kosta i [matning-1013.md](matning-1013.md). Målen är nådda på en dator med Intel-kortet. Elevernas HP-datorer är
inte provade.

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Rummet tas bort först när datorn varit för långsam fyra omgångar i rad på Låg | Ett kort hack ska inte ta bort rummet |
| Pauser när inget rör sig räknas inte som långsamt | Annars försvann rummet för den som drog en möbel lite i taget |
| Tappar webbläsaren grafiken byggs rummet upp igen efter en sekund, och eleven är kvar i det. Händer det igen inom en minut kommer rutan med "Försök igen" | Det säger inget om hur snabb datorn är. Men det ska inte börja om för evigt |
| Ett klick på en skuggfläck väljer inte längre saken. Eleven klickar på saken | Alla fläckar ritas nu tillsammans |

**Sådant som rör koden**

| Val | Varför |
| --- | --- |
| Möbeln och dess kontur är en enda form | Ett ritanrop per möbel i stället för två. En bild på dagen tar 0,7 ms längre, men i fem jämförda bilder skilde sig bara två bildpunkter |
| Alla skuggfläckar är ett ritanrop | Förut var det ett per sak |
| Skuggan räknas om bara när en sak har fått en ny plats | Förut också när inget hade flyttats |
| Med 60 saker får det bli 150 ritanrop i den bild där skuggan räknas om. Annars högst 120 | Målet i uppdraget gäller 40 saker |
| `src/tre/` är inte ändrad | Den delas med Gruvan, Havshoppet, Kurragömma och Matchdagen |
| Testet i `rum3d-scen.test.js` kräver nu minst 30 ritanrop, förut 40 | Det blir färre ritanrop av samma rum |
| Testernas räknare räknar en platt bild som två ritanrop | Så ritar three den. Nu ger testet samma tal som webbläsaren |
| Mätkommandot räknar bara bilder som rummet ritar, och rumsbytena har samma gränser som resten | Webbläsaren visar 60 bilder i sekunden också när rummet står stilla |
| Ett fall räknas inte om andra program tar mer än 15 % av datorn | Då mäts något annat än rummet |

**Inte rättat:** går eleven till gården och direkt tillbaka kan rummet försvinna när datorn är upptagen. Orsaken ligger troligen i resan till gården, utanför
`src/rum3d/`. Det får ett eget ärende i epicen. Minnesmätningen går därför via huset, inte gården.
