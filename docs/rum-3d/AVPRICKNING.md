# Avprickning: det 2D-rummet kunde, i 3D (#1019)

Varje rad i [INVENTERING.md](INVENTERING.md) som inte hör till djuren (#1018), besöken, Rumstid eller bytet, även de som är orörda. Siffran i rubriken är avsnittet där. Raderna är jämförda med
2D-koden: ingen funktion i rummets filer saknas i inventeringen.

**Provat** säger vad som är gjort: **test** = ett automatiskt test, filen står i raden. **emulator** = mot `firestore.rules`.
**kod** = bara läst i koden. **webbläsare** = kodaren har sett det i provappen (`f37e42d3`). **testaren** = testaren har sett det där, på den sammanslagna koden (`2976fc56`). En rad utan de orden har ingen sett i webbläsaren. De viktigaste luckorna står under nästa rubrik.

Provappen: `PORT=8000 node server.mjs` och <http://localhost:8000/preview/preview-rum-3d-app.html?reset>, se [RUM-3D.md](../RUM-3D.md).
Ta bort `?reset` före omladdning. Inget annat sägs: använd `elev1`.

## Saknas eller är osäkert

| Vad | Läge |
| --- | --- |
| Ett riktigt grafikkort | Inte provat. All titt i webbläsaren är gjord med programvarugrafik, i låg upplösning |
| Ljudet när man äter | Inte lyssnat på |
| Klassvyn | Inte provad i webbläsaren. Klassens lista, som den läser, har test |
| Åtta av de tio rätterna | Inte provade i webbläsaren, bara pizzan och tårtan. Alla tio har test och är provade i emulatorn |
| Julens och Halloweens kläder | Inte provade. Bara läst i koden |
| Partyhatten | Inte provad av testaren. Kodaren såg att den ersätter kepsen i det sparade, men tittade inte på hatten på figuren |
| En tugga kan gå förlorad om sidan laddas om innan servern har svarat | Med flit, se "Sparningen" i [RUM-3D.md](../RUM-3D.md). Eleven förlorar ingen mat |
| Har eleven varit i byn och sedan byter kläder visar byn de gamla kläderna tills sidan laddas om | Så är det i dagens app också. Inte ändrat |
| Molnen, kullen och krukan i fönstret | Sedda dag och kväll utan årstid. Testaren har sett hösten dag och kväll, vintern på kvällen, julen dag och kväll, och minskad rörelse. Vintern på dagen är bara testad. Molnen glider när rummet ändå ritas och står stilla när det vilar |
| Raden "Klicka på en sak för att ställa ut den" i lådan | Finns inte i 3D. I ett tomt rum står "Dra ut saker ur lådan …" i stället, och ett klick fungerar ändå |

## Mat, kläder och pokaler (1.1, 1.5, 1.7, 1.12)

| Rad | Var i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| Äta när en stol står intill maten | `narmastAnvandbar` i `rum-anvand.js` | Ställ en stol tätt framför bordet: E gäller det man är vänd mot, "ta en tugga" eller "sätt dig" | webbläsare |
| En tugga i taget: hel, 3/4, 1/2, 1/4, borta | `rum-mat.js`, `tugga` i `rum-andra.js` | Ställ fram pizzan, Gå in, gå till den, E. För `elev1` är pizzan redan halv, så den tar slut efter två tuggor. Tårtan är hel | test `rum3d-mat`, emulator. webbläsare (pizzan halv, 1/4, borta, och tårtans första tugga). De andra åtta rätterna: inte provade i webbläsaren |
| "Nom!" och "Mums!" ovanför rätten, ljudet, beskedet när den är slut | `rum-mat.js` | Samma. Ljudet hörs om det inte är avstängt | test (texterna). webbläsare. Ljudet är inte lyssnat på |
| Nekas tuggan går rätten tillbaka, och eleven får veta det | `rum-ko.js`, `vidLage` i `rum-sida.js` | Rutan Servern: "nekar". Tryck E | test `rum3d-spara-fel`, `rum3d-mat` (formen). webbläsare: beskedet kommer, inget sparas och nästa tugga går bra |
| Steget är kvar efter omladdning, `placements` är orörd | `matSteg`, `stegFor` i `rum-scen.js` | En tugga, ladda om | test, emulator. webbläsare |
| Lådan visar en halväten rätt som den ser ut | `rum-lada-vy.js`, `sakSvg` i `rum-bild.js` | Fliken Mat för `elev1`: pizzan är halv | test (bilden). testaren |
| Klädlådan: på, av, en sak per plats på kroppen. Finns i rummet och framför huset | Panelen Kläder: 🧰 Verktyg → 👗 Kläder. `mountWearTray` i `varld-rum-wear.js`, samma som förut | Gå in, öppna Kläder, ta på kepsen och halsduken | test `rum3d-klader`. webbläsare (i rummet: på, och partyhatten ersätter kepsen i det sparade). Framför huset: testaren |
| Figuren i 3D byter direkt, också medan den går | `onEquippedChange` i `pages-varld.js` → `nyaKlader` i `rum-ga.js` → `byt` i `rum-inne.js` | Samma. Figuren byter medan panelen är öppen | test `rum3d-ga` (tre test om klädbyten). webbläsare (stillastående). Medan den går: testaren |
| Figuren framför huset och i menyn byter | `pages-varld.js`, `renderTopbar` | Gå ut efter bytet | kod. webbläsare |
| Kläderna syns i byn och för klassen | `saveAvatarItems` i `data-room.js`, orörd | Byt, ladda om, gå till byn | test `rum3d-klader` (klassens lista). webbläsare (byn). Klassvyn: inte provad i webbläsaren |
| Julens och Halloweens kläder | Samma panel, `wearableSvg` | Finns inte i provappens data. Lägg till ett id i `seed.js` | kod. Inte provat i webbläsaren |
| Julens och Halloweens figurer | `hamtaFigur` i `rum-ga.js` hämtar bilden för elevens `avatarId` | Finns inte i provappens data | kod |
| Pokalerna laddas efter rummet | `hamtaPokaler` i `rum-pokaler.js` | Fliken Pokaler för `elev1`: Sveriges län och Damens besegrare | kod. webbläsare |
| Pokalen går att ställa ut, flytta, vrida och lägga i lådan. 2D:s plats är orörd | `rum-mobler.js`, som en möbel. `laddaHusPokaler` anropas utan `rum` | Ställ ut båda, flytta, Lägg i lådan, ladda om. `placements` i databasen har kvar `hrpokal-sverige-lan` | test `rum3d-mat`. webbläsare: ställa ut, och kvar efter omladdning. Flytta, vrida och lägga i lådan: testaren |
| Tappad ledning: pokalen försvinner | `agerPokal` i `rum-agda.js` | Töm `packs` i `hittaRattPokaler/elev1` i `seed.js`, ladda om med `?reset` | test `rum3d-lada`, `rum3d-pokaler-las` |
| "Du leder topplistan! …" en gång | `pokalBesked` i `rum-pokaler.js` | Syns när rummet öppnas för `elev1`, inte nästa gång man går in från huset | test `rum3d-mat`. webbläsare |
| Pokalens namn (skylten) | Raden för vald sak och `title` i lådan | Välj pokalen | test `rum3d-pokalnamn` |

## Rummet, sakerna och lådan (1.1)

| Rad | Var i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| Rummet ritas med vägg, golv, fönster, mattor och möbler | `rum-scen.js`, `rum-saker.js`, `rum-skal.js` | Öppna rummet | test `rum3d-scen` |
| Bara det eleven äger ritas | `lasRum3d` i `rum-data.js` | – | test `rum3d-lada`, `rum3d-pokaler-las` |
| Texten i ett tomt rum | `tomtRum` i `rum-tips.js` | `?reset`: välkomsttexten. Ställ ut en sak, gå till rum 2: "Rum 2 är tomt …" | test `rum3d-mat`. webbläsare (välkomsttexten). Rum 2: testaren |
| Ett klick ställer ut saken | `m.laggUt` i `rum-mobler.js` | Klicka i lådan | test `rum3d-mobler` |
| Lådan visar det som är kvar, med antal, över alla rum | `rum-lada.js`, `rum-lada-vy.js` | Ställ ut en av fyra stolar: 3 kvar | test `rum3d-lada`, `rum3d-pokaler-las` |
| Tips i lådan: inga saker, allt framme | `tomLada` i `rum-tips.js`, på fliken som öppnas först: Djur eller Väggfärg | `?som=elev2`: ställ ut soffan och lampan, ladda om | test `rum3d-mat`. webbläsare (Väggfärg, i mobilens storlek). På Djur: testaren |
| Dra en sak på golvet och på väggen | `rum-styr.js`, `rum-ledigt.js` | Dra soffan och tavlan | test `rum3d-styr`, `rum3d-mobler` |
| Köksmöblerna kant i kant | Rutnätet, `rum-ledigt.js` | Två köksbänkar bredvid varandra | test `rum3d-mobler` |
| Klick markerar, tom yta avmarkerar | `rum-styr.js`, `rum-markor.js` | Klicka | test `rum3d-styr`, `rum3d-markor` |
| Vrid med knappen och R | `m.vrid` | Välj soffan, R | test `rum3d-mobler`. Vänd finns inte i 3D: en 3D-sak vrids |
| Lägg i lådan, också fönstret | `m.iLadan` | Välj, Delete | test `rum3d-mobler` |
| Sparas en stund efter ändringen, och direkt vid rumsbyte | `rum-spara.js`, `rum-ko.js` | Flytta, ladda om | test `rum3d-spara`, `rum3d-spara-ko`, `rum3d-spara-fel` |
| Byta rum: knapparna och dörrarna | `rum-hud.js`, `rum-inne.js` | Rum 2, och gå genom dörren | test `rum3d-inne` |
| Väggfärgen i rummet man är i. Rum 1 är också husets | `rum-lada-vy.js`, `farg` i `rum-sida.js` | Väggfärg, sedan Gå ut | test `rum3d-spara-fel`, `rum3d-mobler` |
| Mat-läget och panelerna stänger varandra | Mat-läget finns inte i 3D: maten är en flik i lådan. Panelerna under Verktyg stänger varandra (`stangPaneler` i `pages-varld.js`). Mysterymat: #1018 | Öppna Kläder, sedan en annan panel | kod |
| Antal rum och rummet man är i | `m.antalRum` och `m.rum.index`, visas av `visaRum` i `rum-hud.js`. Husvärlden behöver dem inte längre | `elev1` har tre rum. Byt rum: rätt knapp är markerad | kod |

## Fönster, dörrar och säsong (1.4, 1.8, 1.12)

| Rad | Var i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| Fönstret: dra, ta ner, sätt upp | `stallFonster` i `rum-andra.js`, fliken Fönster | Fliken Fönster | test `rum3d-mobler`, `rum3d-fonster` |
| Utsikten med moln, kulle och blomkruka | `recept/rummet.js`, `rum-moln.js` | Titta i fönstret, dag och kväll. Molnen driver åt höger medan man går, och står stilla med minskad rörelse | test `rum3d-fonster`. webbläsare, uppifrån och på nära håll. Minskad rörelse: testaren |
| Årstiden, årets färger och julens ljus. Väder faller inte i fönstret, som i 2D-rummet | `rum-fonster.js`, `recept/fonster-sasong.js` | `/preview/preview-rum-3d.html` | test `rum3d-fonster`, `rum3d-sasong`. testaren: hösten dag och kväll, vintern på kvällen, julen dag och kväll |
| Bilden av väggen och golvet | `rum-skal.js`. Golvet går att byta i 3D | Fliken Golv | test `rum3d-scen` |
| Rumslistan | `visaRum` i `rum-hud.js` | `elev1` har tre rum, `elev2` ett | kod |
| Dra dörrarna | Finns inte, med flit: fast dörr i 3D | – | – |
| Säsongens saker och mysterysakerna | `recept/` | `?som=elev3` | test `rum3d-sasong` |

## Den delade kärnan (1.6)

Filerna `rum-promenad-golv.js`, `rum-promenad.js` och `rum-inredning.js` är orörda. Trädgården, gården och Klasscentret använder dem.

| Rad | Var i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| Rummets ram, normalt och litet rum | `RUM_MATT` i `rum-tal.js` och `getRoomSize` | Byt till ett litet rum | test `rum3d-lada`, `rum3d-scen` |
| Var något får stå, dras och snäppa | `rum-ledigt.js`, rutnätet på 0,5 m | Dra soffan mot väggen och mot en annan möbel: röd platta när det inte går | test `rum3d-mobler`, `rum3d-styr` |
| Ritordning, unik nyckel, HTML för saken och verktygen | Djupet i 3D-scenen ersätter ritordningen. Nyckeln: `nyPlaceringsNyckel`, samma funktion. Knapparna: `rum-hud.js` | Två likadana stolar: båda går att flytta var för sig | test `rum3d-mobler` |
| Drag med mus och pekskärm, R och F | `rum-styr.js`. Ett drag börjar efter 6 px i rummet och 8 px i lådan (2D: 3 px). F finns inte, en 3D-sak vrids | Klicka utan att dra: saken väljs och står kvar | test `rum3d-styr` |
| Djurens gång | #1018 | – | – |
| Möbleringen med adapter (`mountInredning`) | Används bara av Klasscentret | Klasscentret | orörd, läst i koden |

## Husvärlden runt rummet (1.8)

| Rad | Var | Så provas det | Provat |
| --- | --- | --- | --- |
| Klick på huset går in. Gå ut och bakåtknappen går ett steg ut | `pages-varld.js`, orörd | Ut, in, bakåt | test `varld-resor-rum` |
| `#/elev/rum` direkt, och `#/elev/husdjur` skickar hit | `pages-varld.js`, `app.js` | Adressen | kod |
| Titeln "Mitt rum 🛏️" och vilka knappar som syns | `updateUi` i `pages-varld.js`. Med ett rum står titeln kvar, med fler visar raden rummen i stället (`visaRum` i `rum-hud.js`) | `elev2` har ett rum, `elev1` tre | kod. webbläsare. Titeln syntes knappt på kvällen: den har fått ljus bakgrund |
| Verktyg: öppna, Escape stänger, en panel i taget, ✕ | `pages-varld.js`, `stangOverst` | Öppna Kläder i rummet, Escape: panelen stängs, eleven står kvar | test `rum3d-ga`, webbläsare |
| Måla om huset | Framför huset. I rummet: fliken Väggfärg | – | kod |
| Lås och lås upp huset, från rummet | `las-btn` i `pages-varld.js`, orörd | Verktyg → Lås huset | kod. webbläsare (låsa). Låsa upp: testaren |
| Nytt hus, Trädgård | Utsidan, orörd | – | – |
| Resten av världen: byn, skolan, grannbyarna, gården, klasspoängen, bubblan vid ett låst hus | `pages-varld.js` med `varld-*.js` | Gå ut, vidare till byn och tillbaka in | orörd, läst i koden. Vägen ut och in: test `varld-resor`, `varld-resor-rum` |

## Shoppen

| Rad | Var | Så provas det | Provat |
| --- | --- | --- | --- |
| Texten efter ett köp stämmer med 3D | `pages-shop-kopt.js` | Köp en möbel, ett klädesplagg och ett rum | kod. webbläsare (möbel och plagg). Ett rum: testaren. Djurens texter: #1018 |
| Texten för en vinst i mysteryboxen | `pages-shop-mystery.js` | Öppna en box | kod. testaren |

## Datafilerna och sakerna (1.10, 1.11, 2)

| Rad | Läge | Provat |
| --- | --- | --- |
| `data-room.js` | 3D använder den, utom `sparaMatTugga`. Lås, figur, trädgård och husskal är orörda | test `rum3d-klader`, `rum3d-mat` |
| `data-pet.js`, `data-animals.js`, `farm-core.js`, `data-farm.js` | Djuren: #1018. Odlingen och ladan är orörda | läst i koden |
| `shop-items.js`, `mystery-items.js`, `samling-butik.js`, katalogerna, säsongernas filer | 3D läser vad en sak är. Butiken och lottningen är orörda | test `rum3d-recept`, `rum3d-lada` |
| `art-items.js` | Ger reservbilden för en sak utan recept, och bilderna i lådan | test `rum3d-recept` |
| Små hjälpare inne i 2D:s funktioner (1.11) | Hör till 2D-koden. Inget eleven gör | läst i koden |
| Alla saker som kan stå i ett rum (del 2) | Recepten, eller en platt bild | test `rum3d-recept`, `rum3d-sasong` |

## Resten av appen som rör rummet (3.1)

| Rad | Läge i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| Gården: laggårdens panel, `setAnimalPlacement`, `gard-djur.js` | Orörda här. Djuren mellan huset och gården: #1018 | Gården → laggården | läst i koden |
| Klasscentret | Egen data, delar bara filer med 2D-rummet | Klasscentret → möblera | orörd, läst i koden |
| Trädgården | Lånar verktygen ur `rum-promenad-golv.js` | Verktyg → Trädgård, utanför huset | orörd, läst i koden |
| Byn: färg, figur och lås i klassens lista | 3D skriver `paletteId` genom `saveRoomAt` och kläderna genom `saveAvatarItems`, som i 2D | Byt färg i rum 1 och kläder, ladda om, gå till byn | test `rum3d-klader` (klassens lista). webbläsare: kläderna i byn. Färgen i byn: testaren |
| Husen: färgen, och dörren till `#/elev/klasskamrat?id=` | Adressen är densamma. Besöket i 3D är en egen del | Klicka på en kamrats hus i byn | orörd, läst i koden |
| Säsong: `season-world.js`, `julFyll` | Hittar inget fönster i 3D. 3D-fönstret läser årstiden själv | Se Fönster, dörrar och säsong | test `rum3d-fonster` |
| Butiken | Texterna, se Shoppen nedan | – | – |
| Profilen och menyn: "🛏️ Mitt rum" och "Hem" | Går till `#/elev/rum` och `#/elev/hus`, som förut | Profilen → Mitt rum. Menyn → Hem | orörd, läst i koden |
| Bråkresan: `drakpanel.js` | Panelen är orörd på Bråkresans sida. Draken i rummet: #1018 | Bråkresan → draken | orörd, läst i koden |
| Hitta rätt: `invalideraPokaler` | `hr-data.js` tömmer pokalcachen när eleven har skickat en omgång, och 3D läser samma dokument genom `laddaHusPokaler` | Ta ledningen på en karta, gå in i rummet: pokalen ligger i lådan | läst i koden |

## Servern, reglerna och skripten (3.2, 3.3)

| Rad | Läge | Provat |
| --- | --- | --- |
| Köp (`functions/butik-kop.js`), Bråkresan, Hitta rätt och schacket på servern | Orörda. De skriver bara egna fält, aldrig `tre` | läst i koden |
| Nya elevers dokument (`defaultStudentData`) | Orört. 3D klarar ett rum utan `tre` | test `rum3d-mat` (tomt rum) |
| `firestore.rules` | Orörda. De släpper igenom det 3D skriver, och bara ett tuggsteg i taget | emulator |
| Lärarsidan | Visar inget rum | orörd, läst i koden |
| Skripten i `admin/` | Orörda | läst i koden |
| Fällorna för nästa del (3.4) | 2D-scenen körs inte samtidigt som 3D, `sparaMatTugga` används inte, lådan väntar på `loadCollectionArt()` | läst i koden |

## Ritanrop

40 saker på kvällen, alla rätter halvätna: högst 120 (`test/rum3d-mat.test.js`). Inte mätt på Intel-kortet i den här delen.
