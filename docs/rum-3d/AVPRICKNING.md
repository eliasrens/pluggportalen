# Avprickning: det 2D-rummet kunde, i 3D (#1019)

Varje rad i [INVENTERING.md](INVENTERING.md) som inte hör till djuren (#1018), besöken, Rumstid eller bytet. Raderna är jämförda med
2D-koden: ingen funktion i rummets filer saknas i inventeringen.

**Provat** säger vad som är gjort: **test** = ett automatiskt test, filen står i raden. **emulator** = mot `firestore.rules`.
**kod** = bara läst i koden. **EJ I WEBBLÄSARE** = kodaren har inte sett raden på skärmen. Testaren behöver börja där.

Provappen: `PORT=8000 node server.mjs` och <http://localhost:8000/preview/preview-rum-3d-app.html?reset>, se [RUM-3D.md](../RUM-3D.md).
Ta bort `?reset` före omladdning. Inget annat sägs: använd `elev1`.

## Saknas eller är osäkert

| Vad | Läge |
| --- | --- |
| Inget i 3D-rummet är provat i webbläsaren av kodaren i den här delen än | Väntar på webbläsaren |
| Har eleven varit i byn och sedan byter kläder visar byn de gamla kläderna tills sidan laddas om | Så är det i dagens app också. Inte ändrat |

## Mat, kläder och pokaler

| Rad | Var i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| En tugga i taget: hel, 3/4, 1/2, 1/4, borta | `rum-mat.js`, `tugga` i `rum-andra.js` | Ställ fram pizzan, Gå in, gå till den, E. För `elev1` är pizzan redan halv, så den tar slut efter två tuggor. Tårtan är hel | test `rum3d-mat`, emulator. EJ I WEBBLÄSARE |
| "Nom!" och "Mums!" ovanför rätten, ljudet, beskedet när den är slut | `rum-mat.js` | Samma. Ljudet hörs om det inte är avstängt | test (texterna). EJ I WEBBLÄSARE, ljudet är inte lyssnat på |
| Nekas tuggan går rätten tillbaka, och eleven får veta det | `rum-ko.js`, `vidLage` i `rum-sida.js` | Rutan Servern: "nekar". Tryck E | test `rum3d-spara-fel`, `rum3d-mat` (formen). Beskedet: EJ I WEBBLÄSARE |
| Steget är kvar efter omladdning, `placements` är orörd | `matSteg`, `stegFor` i `rum-scen.js` | En tugga, ladda om | test, emulator. EJ I WEBBLÄSARE |
| Lådan visar en halväten rätt som den ser ut | `rum-lada-vy.js`, `sakSvg` i `rum-bild.js` | Fliken Mat för `elev1`: pizzan är halv | test (bilden). EJ I WEBBLÄSARE |
| Klädlådan: på, av, en sak per plats på kroppen. Finns i rummet och framför huset | Panelen Kläder: 🧰 Verktyg → 👗 Kläder. `mountWearTray` i `varld-rum-wear.js`, samma som förut | Gå in, öppna Kläder, ta på kepsen och halsduken | test `rum3d-klader`. EJ I WEBBLÄSARE |
| Figuren i 3D byter direkt, också medan den går | `onEquippedChange` i `pages-varld.js` → `nyaKlader` i `rum-ga.js` → `byt` i `rum-inne.js` | Samma. Figuren byter medan panelen är öppen | test `rum3d-ga` (tre test om klädbyten). EJ I WEBBLÄSARE |
| Figuren framför huset och i menyn byter | `pages-varld.js`, `renderTopbar` | Gå ut efter bytet | kod. EJ I WEBBLÄSARE |
| Kläderna syns i byn och för klassen | `saveAvatarItems` i `data-room.js`, orörd | Byt, ladda om, gå till byn | test `rum3d-klader` (klassens lista). EJ I WEBBLÄSARE |
| Julens och Halloweens kläder | Samma panel, `wearableSvg` | Finns inte i provappens data. Lägg till ett id i `seed.js` | kod |
| Pokalerna laddas efter rummet | `hamtaPokaler` i `rum-pokaler.js` | Fliken Pokaler för `elev1`: Sveriges län och Damens besegrare | kod. EJ I WEBBLÄSARE |
| Pokalen går att ställa ut, flytta, vrida och lägga i lådan. 2D:s plats är orörd | `rum-mobler.js`, som en möbel. `laddaHusPokaler` anropas utan `rum` | Ställ ut båda, flytta, Lägg i lådan, ladda om. `placements` i databasen har kvar `hrpokal-sverige-lan` | test `rum3d-mat`. EJ I WEBBLÄSARE |
| Tappad ledning: pokalen försvinner | `agerPokal` i `rum-agda.js` | Ta bort `elev1` ur `hittaRattMeta/ledare` i `seed.js`, ladda om med `?reset` | test `rum3d-lada` |
| "Du leder topplistan! …" en gång | `pokalBesked` i `rum-pokaler.js` | Syns när rummet öppnas för `elev1`, inte nästa gång man går in från huset | test `rum3d-mat`. EJ I WEBBLÄSARE |
| Pokalens namn (skylten) | Raden för vald sak och `title` i lådan | Välj pokalen | test `rum3d-pokalnamn` |

## Rummet, sakerna och lådan

| Rad | Var i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| Rummet ritas med vägg, golv, fönster, mattor och möbler | `rum-scen.js`, `rum-saker.js`, `rum-skal.js` | Öppna rummet | test `rum3d-scen` |
| Bara det eleven äger ritas | `lasRum3d` i `rum-data.js` | – | test `rum3d-lada` |
| Texten i ett tomt rum | `tomtRum` i `rum-tips.js` | `?reset`: välkomsttexten. Ställ ut en sak, gå till rum 2: "Rum 2 är tomt …" | test `rum3d-mat`. EJ I WEBBLÄSARE |
| Ett klick ställer ut saken | `m.laggUt` i `rum-mobler.js` | Klicka i lådan | test `rum3d-mobler` |
| Lådan visar det som är kvar, med antal, över alla rum | `rum-lada.js`, `rum-lada-vy.js` | Ställ ut en av fyra stolar: 3 kvar | test `rum3d-lada` |
| Tips i lådan: inga saker, allt framme | `tomLada` i `rum-tips.js`, på fliken Väggfärg | `?som=elev2`: ställ ut soffan och lampan, välj Väggfärg | test `rum3d-mat`. EJ I WEBBLÄSARE |
| Dra en sak på golvet och på väggen | `rum-styr.js`, `rum-ledigt.js` | Dra soffan och tavlan | test `rum3d-styr`, `rum3d-mobler` |
| Köksmöblerna kant i kant | Rutnätet, `rum-ledigt.js` | Två köksbänkar bredvid varandra | test `rum3d-mobler` |
| Klick markerar, tom yta avmarkerar | `rum-styr.js`, `rum-markor.js` | Klicka | test `rum3d-styr`, `rum3d-markor` |
| Vrid med knappen och R | `m.vrid` | Välj soffan, R | test `rum3d-mobler`. Vänd finns inte i 3D: en 3D-sak vrids |
| Lägg i lådan, också fönstret | `m.iLadan` | Välj, Delete | test `rum3d-mobler` |
| Sparas en stund efter ändringen, och direkt vid rumsbyte | `rum-spara.js`, `rum-ko.js` | Flytta, ladda om | test `rum3d-spara`, `rum3d-spara-ko`, `rum3d-spara-fel` |
| Byta rum: knapparna och dörrarna | `rum-hud.js`, `rum-inne.js` | Rum 2, och gå genom dörren | test `rum3d-inne` |
| Väggfärgen i rummet man är i. Rum 1 är också husets | `rum-lada-vy.js`, `farg` i `rum-sida.js` | Väggfärg, sedan Gå ut | test `rum3d-spara-fel`, `rum3d-mobler` |

## Fönster, dörrar och säsong

| Rad | Var i 3D | Så provas det | Provat |
| --- | --- | --- | --- |
| Fönstret: dra, ta ner, sätt upp | `stallFonster` i `rum-andra.js`, fliken Fönster | Fliken Fönster | test `rum3d-mobler`, `rum3d-fonster` |
| Utsikten och årstiden, julens ljus | `rum-fonster.js` | `/preview/preview-rum-3d.html` | test `rum3d-fonster`, `rum3d-sasong` |
| Rumslistan | `visaRum` i `rum-hud.js` | `elev1` har tre rum, `elev2` ett | kod |
| Dra dörrarna | Finns inte, med flit: fast dörr i 3D | – | – |
| Säsongens saker och mysterysakerna | `recept/` | `?som=elev3` | test `rum3d-sasong` |

## Husvärlden runt rummet

| Rad | Var | Så provas det | Provat |
| --- | --- | --- | --- |
| Klick på huset går in. Gå ut och bakåtknappen går ett steg ut | `pages-varld.js`, orörd | Ut, in, bakåt | test `varld-resor-rum` |
| `#/elev/rum` direkt | `pages-varld.js` | Adressen | kod |
| Verktyg: öppna, Escape stänger, en panel i taget, ✕ | `pages-varld.js`, `stangOverst` | Öppna Kläder i rummet, Escape: panelen stängs, eleven står kvar | test `rum3d-ga` |
| Måla om huset | Framför huset. I rummet: fliken Väggfärg | – | kod |
| Lås och lås upp huset, från rummet | `las-btn` i `pages-varld.js`, orörd | Verktyg → Lås huset | kod. EJ I WEBBLÄSARE |
| Nytt hus, Trädgård | Utsidan, orörd | – | – |
| Klasscentret, gården och trädgården använder 2D-rummets delade filer | Inte ändrade här | – | – |

## Shoppen

| Rad | Var | Så provas det | Provat |
| --- | --- | --- | --- |
| Texten efter ett köp stämmer med 3D | `pages-shop-kopt.js` | Köp en möbel, ett klädesplagg och ett rum | kod. EJ I WEBBLÄSARE. Djurens texter: #1018 |
| Texten för en vinst i mysteryboxen | `pages-shop-mystery.js` | Öppna en box | kod. EJ I WEBBLÄSARE |

## Ritanrop

40 saker på kvällen, alla rätter halvätna: högst 120 (`test/rum3d-mat.test.js`). Inte mätt på Intel-kortet i den här delen.
