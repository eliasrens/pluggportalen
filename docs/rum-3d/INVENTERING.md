# Inventering av dagens rum (2D)

Läst ur koden på `a54c5ea6`, 31 december 2026 (#1009). Tre delar: vad rummet gör, vilka saker som kan stå i det, och vad
i resten av appen som läser eller skriver rummet.

**Delarna som bygger det i 3D:** **B1** scenen · **B2** möbleringen · **C** gå in · **Djur** djurdelen ·
**Mat** mat, kläder och pokaler · **Besök** hos klasskamrater · **F** och **G** möblernas recept · **D/E** Rumstid ·
**Bort** borttagningen av 2D. **–** betyder att det inte behövs i 3D (skälet står i raden).
Fälten ligger i `studentData/{uid}` om inget annat står.

# 1. Vad rummet gör

## 1.1 Rummet, sakerna och lådan – `src/varld-rum.js` (`mountRumScen`)

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Rummet ritas: vägg, golv, fönster, mattor underst, möbler, mat överst, djur | `renderStage` (`iRam`, `ram`) | `room`, `extraRooms`, `ownedItems`, `ownedCounts` → – | B1, B2 |
| Bara saker eleven äger och som hör hemma i rummet ritas, inom ramen | `filterPlacements`, `isFloorItem`, `arMat`, `arHrPokal` | `placements`, `ownedCounts` → – | klart i A (`rum-data.js`) |
| Tomt rum: "Ditt rum är tomt – öppna Möbler 📦 …" / "Rum N är tomt …" | `renderStage` | – | B2 (egen text: "Välkommen till ditt rum i 3D!") |
| Klick på en sak i lådan ställer ut den på en ledig plats | klick på `tray`, `nastaPlats`, `nyPlaceringsNyckel` | → `placements` | B2 (`stallUt`) |
| Lådan visar det som är kvar, med antal "(3)", över alla rum | `renderTray`, `remainingToPlace`, `placedCountAllRooms` | `ownedCounts`, alla rum → – | klart i A (`ladan`), ritas i B2 |
| Tips i lådan: inga saker än / allt står framme / klicka för att ställa ut | `renderTray` | – | B2 |
| Dra en sak: golvsaker på golvet, väggsaker på hela väggen | `kopplaRumDrag` (`zon`, `flytt`, `slapp`) | → `placements` | B2 |
| Köksmöbler snäpper kant i kant i samma rad | `radGrannar`, `snappaRad` | `rad` i katalogen → `placements` | B2 (rutnätet gör det mesta) |
| Klick markerar, klick på tom yta avmarkerar | `slapp`, `tomYta` | – | B2 |
| ⟳ vrid och ↔ spegelvänd, knappar vid saken och **R** / **F** på tangentbordet | `vridbar`, `verktygFor`, `vrid`, `kopplaVridTangenter` | → `placements.<nyckel>.rot/flip` | B2 (vrid). Vänd: –, en 3D-sak vrids |
| 🗑️ lägger saken i lådan (fönstret också) | klick på `stage`, `[data-remove]` | → `placements`, `window` | B2 ("Lägg i lådan") |
| Ändringar sparas 250 ms efter den sista, och direkt vid rumsbyte | `scheduleSaveRoom`, `flushRoomSave` | → `placements` | klart i A (`rum-spara.js`) |
| Klick på en maträtt = en tugga (hel, 3/4, 1/2, 1/4, borta), "Nom!" / "Mums!", **ljud** `sound.nom`, flash; backar om det inte sparades | `tugga`, `matSteg` | `matTugg` → `matTugg`, `placements` | Mat (`tugga` finns i A) |
| Byta rum: sparar, byter vägg, möbler, fönster, djur och mat; avmarkerar | `goToRoom`, `applyWallPalette` | `rooms` → – | B1 (väggen), C (dörren), B2 (rumsväljaren) |
| Pokalerna laddas efter rummet. Tappad ledning → pokalen försvinner. Ny pokal → "🏆 Du leder topplistan! …" (en gång per sidladdning) | sist i `mountRumScen`, `laddaHusPokaler` | `hittaRattMeta/ledare`, `schack.pokaler` → `placements` (städning) | Mat |
| Bråkdraken laddas efter rummet, ritas under djuren | import av `rum-drake.js` | `brakdrake` → – | Djur |
| Väggfärg för rummet man är i | `setWallPalette`, `wallPaletteId` | → `paletteId` (rum 1 även klassprojektionen) | B2 (`vagg` finns i A) |
| Mat-läget och panelerna stänger varandra | `exitMat`, `onMatActivate` | – | Mat |
| Antal rum och rummet man är i, till husvärlden | `count`, `current`, `onRoomChange` | – | B1 |

## 1.2 Djuren i rummet – `src/varld-rum.js`, `varld-rum-djur.js`, `pages-rum-pet*.js`

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Husdjuren i det här rummet ritas (inte de undanstuvade) | `petRoom`, `roomPets`, `walkers`, `djurHar`, `petStageNode`, `petArtHtml`, `isSpritePet` | `pets`, `farm.placedAnimals` → – | Djur |
| Vanliga djur och gårdsdjur ritas i fast storlek | `mountRumDjur`, `stageNode`, `roomOf`, `animalsFromData` | `roomAnimals`, `farm.animals`, `farm.placedAnimals` → – | Djur |
| Ägg står i rum 1 med "ruvar…" och går inte att stuva undan | `petEggSvg`, `petStageNode` | `pets[]` utan `hatchedAt` → – | Djur (i 3D ligger de i lådan) |
| Djuren går omkring, pausar, undviker möbler och varandra | `startPetPromenad` (1.6) | → `pos`, högst en gång i minuten | Djur (3D sparar inte vandringen) |
| Klappa husdjur: på rygg och sprattlar, 💖 | `petBellyFlop`, `markPatBusy`, `isPetBusy` | – | Djur |
| Klappa vanligt djur: skutt med 💖 | `petPat` | – | Djur |
| Håll musen över ett husdjur: nyfiken min. Humör en stund efter mat och lek | `petStageNode`, `setPetMood`, `swapArt`, `idleExpression`, `findPetNode` | – | Djur |
| Namnskylten under djuret (✏️ tills det har ett namn) öppnar panelen | klick på `[data-rename]`, `renderPets`, `petDisplayName`, `displayName` | – | Djur |
| Äggpanelen: nedräkning var 30:e sekund, värmelampan, vem som bor i valda ägg | `renderPetPanel`, `eggPanel`, `countdownText` | `pets`, `ownedItems` (lampan) → – | Djur |
| Djurpanelen: steg 1–3 (Bebis, Halvstor, Fullvuxen), mätare 🍎 n / 10, tips om Mysterymat | `creaturePanel`, `stageNameFor`, `stageForFeeds`, `feedsToNextStage`, `isFullGrown` | `pets` → – | Djur |
| Döpa och byta namn på husdjur (högst 16 tecken, konfetti) | `wireNameForm`, `nameFormHtml`, `setPetName`, `cleanPetName` | → `pets[].name` | Djur |
| Döpa vanligt djur eller gårdsdjur | `animalNamePanel`, `saveName`, `saveAnimalName`, `saveFarmAnimalName` | → `roomAnimals[].name` / `farm.animals[].name` | Djur |
| Ge ett magiskt bär (räknas som en matning) | `onFeedBerry` i `renderPets`, `feedPetBerry` | `farm.inventoryHarvest` → den, `pets` | Djur |
| Bjuda ett vanligt djur på gröda: bara hjärtan, inget dras, 8 s mellan | `djurMatSektion` | `farm.inventoryHarvest` → – | Djur |
| Mata gårdsdjur i rummet: trivsel, favoritmat, 🎁 dagens gåva | `foderInnehall`, `rita`, `giftBadge`, `hjartFx`, `uppdateraDjurNod` (`varld-foder.js`) | `farm` → `farm.animals`, `farm.inventoryHarvest`, `coins` | Djur |
| Stuva undan och ta fram ett djur ("Djuret vilar nu i Mina djur 🐾") | `setStowed`, `setPetStowed`, `setAnimalStowed` | → `pets[].stowed`, `roomAnimals[].stowed`, `brakdrake.stowed` | Djur (`djurUt`, `djurILada`; 3D skriver aldrig `stowed`) |
| Dra ett djur på golvet | `flytt`, `sparaDjurPlats`, `scheduleSavePets`, `savePositions`, `scheduleSave` | → `pos` | Djur |
| Dra ett djur till en dörr: dörren lyser, djuret flyttar till nästa rum | `dorrUnder`, `markeraDorr`, `slapptPaDorr` | → `farm.placedAnimals`, `brakdrake.room` | Djur (`djurUt` till annat rum) |
| Vandringen sparas | `saveWalkPositions` (båda filerna), `savePetPositions`, `saveAnimalPositions`, `saveFarmAnimalPositions` | → `pos` | – (3D ändrar aldrig `pos`) |
| Ägg kläcks när rummet öppnas, och var 15:e sekund medan det är öppet: konfetti, "Ett ägg har kläckts i ditt rum! 🎉", panelen öppnas | `hatchReadyPets`, `anyEggDue`, `hatchTimeFor` (24 h, 10 min med lampa) | `pets`, `ownedItems` → `pets` | Djur. Måste fungera även när ägget ligger i lådan |

**Panelen "Mina djur" 🐾** – `src/varld-rum-djurtray.js` (`mountRumDjurTray`, `render`, `rad`, `platsKnapp`, `rumKnappar`)

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Undanstuvade djur, klick tar fram dem i rummet man är i | `listStowed`, `stowedList`, `onReturn`, `petArtThumb` | → `stowed`, `farm.placedAnimals` | Djur (fliken Djur) |
| Välja rum för varje djur när man har flera rum | `listHusDjur`, `houseList`, `placeraDjur`, `sattPlats`, `flyttaTillRum` | → `farm.placedAnimals`, `brakdrake.room` | Djur |
| Gårdsdjur: rum, 🌾 Hagen eller 🏠 Ladan. "Ladan är full! …" | `listFarmDjur`, `farmList`, `setLocation`, `barnCap` | → `farm.placedAnimals` | Hagen och ladan: gården (del 3). Rummet: Djur |

## 1.3 Mysterymat – `src/varld-rum-mat.js` (`mountRumMat`), `src/data-pet-mat.js`, `src/data-pet.js`

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Knappen 🍎 Mysterymat (n), grå när ingen finns | `updateMatBtn` | `appleCount`, `floorApples` → – | Djur |
| Placera-läget: klick på golvet lägger ut, klick på maten plockar upp, **Esc** avslutar | `setPlacing`, `onPlaceClick`, `onKeyDown` | – | Djur |
| Lägga ut (syns direkt, backas om det nekas) | `placeAt`, `placeApple`, `newAppleId` | → `appleCount`, `floorApples` | Djur |
| Plocka upp | `pickUp`, `pickUpApple` | → `appleCount`, `floorApples` | Djur |
| Maten i rummet ritas utan att djuren stannar | `appleNode`, `syncApples`, `here`, `appleRoom` | `floorApples[].room` → – | Djur |
| Ett hungrigt mysterydjur går dit och äter, växer vid 10 och 20 matningar (konfetti) | `onEat`, `eatApple`, `isHungry`, `isMysteryPet` | → `floorApples`, `pets[].feedCount/stage` | Djur |

`floorApples` har en plats i procent i ett 2D-rum och är gemensam. Matar man i 3D måste biten läggas där innan `eatApple`
går att köra. Då ändras 2D:s mat på golvet, vilket är rätt: maten är uppäten. Bitar som redan ligger i 2D får inte fastna
utan att synas: djurdelen måste visa dem i 3D eller låta eleven plocka upp dem.

## 1.4 Fönster, dörrar och rumsval – `src/varld-rum-fonster.js`, `src/varld-rum-vaxlare.js`, `src/art-room.js`

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Fönstret på väggen: dra, ta bort, lägg tillbaka från lådan. Ett per rum | `mountRumFonster` (`stageNode`, `trayNode`, `setPos`, `remove`, `restore`, `scheduleSave`) | `window` → `window` | B2 (`stallFonster`; `fonsterLage` börjar från 2D) |
| Utsikten med moln och kullar; bilden av väggen och golvet | `windowItemHtml`, `fonsterLeft`, `moln`, `buildFloorSvg`, `roomBackdropHtml` | – | B1 |
| Rumslistan "Rum 1, Rum 2 …" (bara med fler än ett rum) | `mountRumVaxlare`, `render` | `ownedItems` → – | B2 |
| Dörrarna till förra och nästa rum: klick byter rum | klick på `doorsWrap` | – | C, B1 |
| Dra dörrarna på väggen | `sideOf`, `applyDoorPos`, `onDown`, `onMove`, `onUp`, `scheduleSaveDoors` | `doors` → `doors` | – (fast dörr i 3D, som i skissen) |

## 1.5 Kläder – `src/varld-rum-wear.js` (`mountWearTray`)

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Panelen "Klä på din figur 👗": på eller av, en sak per plats (hatt, ansikte, hals, hand, rygg). Finns i rummet och framför huset | `renderWearTray`, klick på `wearTray` | `ownedItems`, `avatarItems` → `avatarItems` + klassprojektionen | Mat (kläder) |
| Figuren framför huset och i sidomenyn byter direkt | `onEquippedChange`, `renderTopbar` | – | Mat; C ritar figuren i rummet |

## 1.6 Delad kärna – `src/rum-promenad-golv.js`, `src/rum-promenad.js`, `src/rum-inredning.js`

| Vad den gör | Funktion | Del |
| --- | --- | --- |
| Rummets ram: normalt 0–100 %, litet 25–75 % | `rumRam`, `arSmalRam`, `iRamen`, `applyRam`, `ramLeft` | klart i A (`RUM_MATT` + `getRoomSize`) |
| Var något får stå, dras och snäppa | `dragPos`, `clampRange`, `klampa`, `snappaRad`, `nastaPlats`, `petWalkZone` | B2, Djur |
| Ritordning, unik nyckel, HTML för saken och verktygen | `ordnaNycklar`, `nyPlaceringsNyckel` (används av 3D), `rumSakHtml`, `sakVerktygHtml` | B2 |
| Drag med mus och pekskärm, 3 px innan det räknas som drag. R och F (inte i textfält) | `kopplaRumDrag`, `endDrag`, `kopplaVridTangenter`, `onKey` | B2 |
| Djurens gång: vila, mål, hinder, avstånd, gå till maten | `startPetPromenad`, `pickIdle`, `refreshObstacles`, `hitsObstacle`, `pathClear`, `nearOtherPet`, `statesHalfW`, `nodeFor`, `walkZone`, `pickTarget`, `walkStep`, `settle`, `releaseClaim`, `claimedApple`, `claimNearestApple`, `seekStep`, `tick`, `stop`, `rand` | Djur. Minskad rörelse: djuren står still |
| Möblering med adapter, **används bara av Klasscentret** | `mountInredning`, `rita`, `ritaLada`, `andrat`, `kvarILadan`, `sakIdFranNyckel`, `esc` | – (får inte tas bort) |

## 1.7 Bråkdraken och pokalerna

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Draken står still, blinkar och andas, storlek efter nivå 1–15 | `mountRumDrake`, `stageNode`, `nodHtml`, `nivaAv`, `fotAndel`, `fotY`, `scenMatt`, `rumFor`, `harHusdrake`, `installeraCss` | `brakdrake` → – | Djur |
| "… har vuxit och får inte plats där den står …" (en gång per nivå) | `stageNode` | – | Djur |
| Klick öppnar drakpanelen: namn, stjärnor, Guldjakt, "Låt draken vila i Mina djur 🐾" | `oppnaDrakpanel`, `oppnaPanel` | Bråkresans `state` → namn och jakt via Cloud Functions | Djur |
| Dra, byta rum, stuva undan | `flytt`, `setRoom`, `setStowed`, `scheduleSave`, `skriv` | → `brakdrake.pos/room/stowed` | Djur (3D skriver bara `tre.djur.brakdraken`) |
| Pokaler: Kartmästare per karta och schackpokaler, med skylt | `laddaHusPokaler`, `laddaSchackPokaler`, `hamtaLedare`, `invalideraLedare`, `pokalSakHtml`, `pokalLadaHtml`, `pokalLasHtml`, `ritaPokal`, `skylt`, `esc`, `ensureStyles`, `minaPokaler`, `schackPokaler`, `rensaPokaler` | `hittaRattMeta/ledare`, `schack.pokaler` → – | Mat |

`laddaHusPokaler({ rum })` tar bort tappade pokaler ur kartorna den får. 3D ska anropa den **utan** `rum`, så att 2D:s
placeringar inte ändras, och ge `[...pokaler.values()]` till `ladan` och `lasRum3d`. Blir svaret `null` ska `pokaler` vara `null`.

## 1.8 Husvärlden runt rummet – `src/pages-varld.js` (`pageElevVarld`)

| Vad eleven gör eller ser | Funktion | Läser → skriver | Del |
| --- | --- | --- | --- |
| Klick (eller Enter) på huset zoomar in i rummet | `gaIn`, `kamera.gaTill` | – | C |
| 🚪 Gå ut, och webbläsarens bakåtknapp: alltid ett steg ut | `sakraHistorik`, `ettStegUt`, `utBtn` | – | C |
| `#/elev/rum` direkt, `#/elev/husdjur` skickar hit. Allt laddas innan sidan visas | `pageElevVarld`, `liveScen.visaNiva` | `studentData`, `classes` → `pets` (kläckning) | B1 |
| Titel "Mitt rum 🛏️", vilka knappar som syns | `updateUi` | – | B1 |
| Menyn 🧰 Verktyg: Enter öppnar, fokus på första valet, **Esc** eller klick utanför stänger | `oppnaMeny`, `stangMeny` | – | B2 |
| En panel öppen åt gången, ✕ stänger | `stangPaneler`, `[data-panel]` | – | B2 |
| 🎨 Måla om: väggen i rummet man är i. I rum 1 ändras huset också | `renderPalett`, `applyExterior`, `renderPalettePicker`, `getPalette`, `paletteIdFromStudentData` | → `paletteId` | B2 |
| 🏠 Nytt hus | `renderHusSkalPicker`, `saveHusSkal` | → `husSkalId` | – (utsidan, orörd) |
| 🌳 Trädgård (bara utanför huset) | `mountTradgard` | → `garden` | – (utsidan, orörd) |
| 🔓 Lås huset / 🔒 Lås upp, från rummet och huset | `renderLasBtn`, `setHusLast`, `isHouseLocked` | → `husLast` + klassprojektionen | B2 (knappen), Besök (följs) |
| Säsong: julljus och väder i fönstret, årets färger | `applyCachedTheme`, `mountVarldSasong`, `paletteCss`, `julFyll` | `config/season` → – | G (#1016) |
| Resten av världen: byn, skolan, grannbyar, gården, klasspoäng, låst hus-bubblan | `laddaBy`, `laddaSkola`, `laddaGrannbyData`, `laddaGardVy`, `visaKlassStats`, `visaLastBubbla`, `tillByn` | klassprojektioner | – (orört) |

## 1.9 Besöket hos en klasskamrat – `src/pages-klasskamrat.js` (`pageElevKlasskamrat`)

Skriver aldrig. `#/elev/klasskamrat?id=…` (och `&klass=…` från en grannby). Allt byggs av **Besök**.

| Vad besökaren ser eller gör | Funktion | Läser |
| --- | --- | --- |
| Låst hus: "Dörren verkar vara låst 🔒", även när reglerna nekar läsningen | `isPermissionDenied`, `showLocked`, `isHouseLocked` | `husLast`, `students/{id}` |
| Eget id skickar till eget rum, saknat id till byn | `pageElevKlasskamrat` | – |
| Figuren med kläder, "Alvas rum 🛏️", "Du tittar in i …" | `avatarMarkup`, `possessiv`, `esc` | `avatarId`, `avatarItems` |
| Rummet: vägg, fönster, möbler vridna som de står, mat i sitt tuggsteg. Går inte att äta | `renderRoomStage`, `ramI` | `room`, `extraRooms`, `ownedItems`, `matTugg` |
| Bläddra mellan rummen med dörrar och rumslista. Dörrarna står på standardplatsen | `mountRumVaxlare` | `ownedItems` |
| Husdjur med namn, vanliga djur med **artens** namn, stilla. Undanstuvade djur visas också. Ägg och gårdsdjur visas inte | `petReadonlyNode`, `animalReadonlyNode`, `djurI`, `homeRoomFor` | `pets`, `roomAnimals`, `farm.placedAnimals` |
| Pokaler och Bråkdraken (inte om den är undanstuvad) | `laddaHusPokaler`, `drakeLasNod` | `hittaRattMeta/ledare`, `schack`, `brakdrake` |
| "Rum 2 är fortfarande tomt. 🕸️", tillbaka till klassbyn eller klassens by | `renderRoomStage`, `#back`, `#to-klass` | – |

Den som inte har möblerat i 3D har ett tomt rum för besökaren. Besöksdelen behöver en vänlig text för det.

## 1.10 Datafilerna

| Fil | Funktioner | Del |
| --- | --- | --- |
| `src/data-room.js` | Rummet: `getRoom`, `saveRoom`, `emptyRoom`, `normalizeRoom`, `getRoomCount`, `roomUpgradeOrder`, `getRoomSize`, `roomUpgradeLabel`, `getRooms`, `saveRoomAt`, `matSteg`, `sparaMatTugga` | Används av 3D, utom `sparaMatTugga` (skriver `placements`) |
| | Annat: `getAvatarItems`, `saveAvatarItems`, `getGardenFrom`, `getGarden`, `saveGarden`, `getHusSkal`, `saveHusSkal`, `isHouseLocked`, `getHusLast`, `setHusLast`, `getAvatar`, `setAvatar`, `hasChosenAvatar` | – (orört) |
| `src/data-pet.js` | `getPets`, `updatePets`, `hatchReadyPets`, `eatApple`, `feedPetBerry`, `setPetName` + de rena i 1.2 | Djur. Inte `setPetStowed` och `savePetPositions` |
| `src/data-animals.js` | `animalsFromData`, `randomFloorPos`, `newAnimalUid`, `saveAnimalName` | Djur. Inte `setAnimalStowed` och `saveAnimalPositions` |
| `src/farm-core.js` | Djurens plats: `placementFor`, `setPlacementIn`, `homeRoomFor`, `roomIndexOf`, `roomLocation`, `isRoomLocation`, `isValidLocation`, `barnPlaceCountForLevel` | Läses av 3D, skrivs bara från gården |
| | Gårdsdjuren: `addFarmAnimalIn`, `renameFarmAnimalIn`, `feedFarmAnimalIn`, `claimGiftIn`, `giftReadyIn`, `trivselNow`, `moodForTrivsel`, `clampTrivsel`, `sammaDygn`, `withFarmAnimalPositions` | Djur (mata, namn, gåva) |
| | Gården i övrigt: `farmFromData`, `defaultFarm`, `clampLevel`, `slotCountForTier`, `cropInSlot`, `plantCropIn`, `advanceGrowthIn`, `advanceAllGrowthIn`, `harvestFrom`, `adjustInventoryIn` | – (orört) |
| `src/data-farm.js` | Djurens plats: `setAnimalPlacement`. Läser `farm`, skriver `farm.placedAnimals`. Anropas av 2D-rummet (`sattPlats` i `varld-rum.js`, `setLocation` i `varld-rum-djur.js`) | 3D anropar den inte för att flytta djur mellan rum. Bara om eleven väljer hagen eller ladan |
| | Mata: `feedFarmAnimal`. Läser `farm`, skriver `farm.animals` (trivsel, `lastFedAt`) och `farm.inventoryHarvest` | Djur |
| | Dagens gåva: `claimFarmAnimalGift`. Läser `farm` och `agdaDjur`, skriver `farm.animals` (`lastGiftAt`), `coins` och dagskvittot `myntDag/{dag}` i en transaktion (`data-mynt.js`) | Djur |
| | Namn: `saveFarmAnimalName`, `cleanFarmAnimalName`. Skriver `farm.animals` | Djur |
| | Vandringen: `saveFarmAnimalPositions`. Skriver `farm.animals[].pos` | – (3D ändrar aldrig `pos`) |
| | Läsa och skriva gården: `getFarm` (via `getStudentData`), `updateFarm` (en transaktion, bara de ändrade fälten i `farm`) | Djur |
| | Odlingen och ladan: `plantCrop`, `plantSeed` (`farm.gardenSlots`, `ownedCounts`, `lastFro`), `advanceCropGrowth`, `advanceAllCropsGrowth`, `growCropsFromExercise`, `harvestCrop` (`farm.gardenSlots`, `farm.inventoryHarvest`), `adjustHarvestInventory`, `setBarnSkin` (`farm.barnSkin`) | – (orört) |
| `src/shop-items.js` | Vad en sak är: `getItem`, `itemIdFromKey`, `isWearable`, `isFlatItem`, `isHouseItem`, `isAnimalItem`, `isFarmAnimalItem`, `isGardenItem`, `isMultiItem`, `isRoomUpgrade`, `roomUpgradeCount`, `registerShopItems` | Används av 3D |
| | Butiken: `isSeedItem`, `isFarmUpgradeItem`, `isConsumable`, `isMysteryBox`, `itemCollection`, `itemsInCategory`, `itemsInCollection` | – (orört) |
| `src/mystery-items.js` | `getMysteryItem`, `isMysteryItem`, `rarityOf`, `rarityInfo`, `dupCoins`, `itemsOfRarity`, `weightedTier`, `rollMysteryItem` | – (lottningen, orörd) |
| `src/samling-butik.js` | `standardUndergrupper`, `skapaSamlingsFlik` | – (butiken, orörd) |
| `src/art-items.js` | `loadCollectionArt` måste köras före lådan. `itemSvg`, `itemSize`, `itemVy`, `itemRiktning`, `kanRoteras`, `kanVandas`, `rotAv`, `riktningsFalt`, `vridPlacering` | B1 (reservbilden), F, G |
| `src/kok-katalog.js`, `matplats-katalog.js`, `mat-katalog.js`, `jul/jul-katalog.js`, `halloween/hw-konst.js` | Bara varor, inga funktioner utöver registreringen (`registreraHalloweenKonst`, `registreraJulKonst`) | F, G |

## 1.11 Små hjälpare inne i funktionerna

Koppling mellan delarna, inget eleven gör. Med för att listan ska vara hel. Inget av det byggs om för sig.

| Fil | Hjälpare |
| --- | --- |
| `src/varld-rum.js` | Till äggpanelen: `onUpdate`. Till R och F: `aktiv`, `gor`. Till Mysterymat: `renderScene`, `renderApples`, `renderPanel`, `isSelected`. Till promenaden: `zoneFor`, `isPetPaused`, `getApples`, `onSettled` |
| `src/varld-rum-mat.js` | `stopPlacing` (= `cancelPlacing`, `exitPlacing`), `apples` |
| `src/varld-rum-vaxlare.js`, `varld-rum-fonster.js`, `varld-rum-djur.js` | `stageOf`, `isRemoved`, `list`, `byId` |
| `src/brakresan/rum-drake.js` | `ref`, `list`, `byId`, `tumnagel` (bilden i Mina djur), `stopp` |
| `src/rum-promenad-golv.js`, `rum-promenad.js`, `rum-inredning.js` | `iRaden`, `upptagen` · `apples` · `sakFor`, `pagarDrag`, `avmarkera`, `pl` |
| `src/pages-rum-pets.js`, `data-pet.js`, `data-pet-mat.js` | `calm` · `left` · `floorApplesFromData` |
| `src/pages-klasskamrat.js` | `rang` (mattor underst, mat överst) |
| `src/pages-varld.js` | `onAndraByar`, `onTillGarden`, `onNiva`, `onStats`, `onPick`, `utanfor`, `vidEsc` (byn, gården, husvalet, låst hus-bubblan) |
| `src/varld-foder.js` | `djurNod`. `mountFoder` med `oppna` är matpanelen på gården, orörd |
| `src/samling-butik.js` | `registreraUndergrupp` (kostymer i butiken) |

## 1.12 Säsongerna och pokalbilderna

Säsongsfilerna är nästan bara bilder. *Förlaga* = 2D-bilden visar hur saken ska se ut, 3D får ett eget recept.

| Fil | Vad den gör | Funktioner | Del |
| --- | --- | --- | --- |
| `src/jul/jul-katalog.js` | Julens varor: dekor, möbler, trädgård, husskal | `vara` | G |
| `src/jul/jul-konst.js` | Lägger in julens varor och bilder i registren | `registreraJulKonst`, `registreraJulKostymer` | – (behålls) |
| `src/jul/jul-art-inne.js` | 2D-bilderna av julens möbler och dekor | `pepparkaka`, `strumpa`, `blad` | G (förlaga) |
| `src/jul/jul-art-delar.js` | Byggdelar till bilderna | `glod`, `stjarna5`, `ljus`, `kula`, `gran`, `bock`, `tomte`, `paket` | G (förlaga) |
| `src/jul/jul-art-varld.js` | Julljusen i rummets fönster (`fonsterJul`), resten är byn och porten | `f`, `lampa`, `slingaDelar`, `blinkGrupp`, `ljusslinga`, `langsLinje`, `adventsstjarna`, `toppstjarna`, `julgran`, `julklappar`, `paket`, `julbock`, `tomte`, `snolykta`, `boll`, `granris`, `rosett`, `stjarnor`, `mane`, `norrsken`, `band`, `portJul`, `gateJul`, `hornRis`, `fonsterJul` | G (#1016, `fonsterJul`) |
| `src/jul/jul-varld.js` | Lägger in julen i scenerna, även `.room-window` | `svgFragment`, `takLinje`, `husKopia`, `hittaFonster`, `husForm`, `husStjarna`, `husJul`, `minihusJul`, `ledig`, `nastaHus`, `harJul`, `dekoreraHus`, `pct`, `byGran`, `skolBock`, `enGang`, `julFyll`, `stilla`, `julMontera` | G (#1016, fönstret) |
| `src/jul/jul-djur-katalog.js` | Julklappsäggen i butiken | inga, bara data | – |
| `src/jul/jul-djur.js` | Lägger in de tio juldjuren och ägget | `julklappsagg`, `djurKort`, `registreraJulDjur` | Djur |
| `src/jul/jul-djur-a.js` | Bilder av juldjur 1–5 | `kvist`, `snois`, `horn`, `renOra`, `renis`, `pingvis`, `fena`, `vag`, `pepparis`, `bjOra`, `isbjornis` | Djur (förlaga) |
| `src/jul/jul-djur-b.js` | Bilder av juldjur 6–10 | `tomtis`, `ravOra`, `ravis`, `snougglis`, `vinge`, `glittris`, `rosett`, `julklappis` | Djur (förlaga) |
| `src/jul/jul-djur-delar.js` | Byggdelar till juldjuren | `julsak`, `tomteluva`, `halsduk`, `julstjarna`, `bjallra`, `snoboll` | Djur (förlaga) |
| `src/jul/jul-kostymer.js` | Julens kläder som varor | `kostym` | Mat (kläder) |
| `src/jul/jul-art-kostymer.js` | Bilder av julens kläder | `spegel`, `snoflinga`, `kronljus` | Mat (kläder) |
| `src/jul/jul-avatarer.js` | Julfigurer att köpa | `glasyr`, `pepparkaksArt`, `snogubbeArt`, `renArt`, `pingvinArt`, `isbjornArt`, `tomtenisseArt`, `registreraJulAvatarer` | C (figuren) |
| `src/jul/jul-art-hus.js` | Julens husskal | `kristyr`, `fonster`, `godis`, `polkagris`, `pepparkakshusMarkup`, `tomteverkstadMarkup`, `snohyddaMarkup`, `isfonster` | – (utsidan) |
| `src/jul/jul-art-ute.js` | Julens trädgårdssaker | `snoboll`, `ruska`, `talgboll` | – (utsidan) |
| `src/jul/jul-butik.js` | Julfliken i butiken | inga, bara data | – (butiken) |
| `src/halloween/hw-konst.js` | Lägger in Halloweens varor och bilder i registren | `registreraHalloweenKonst` | – (behålls) |
| `src/halloween/hw-art-inne.js` | 2D-bilderna av Halloweens möbler och dekor | `spindelnat`, `p`, `spindel`, `karamell`, `ljus` | G (förlaga) |
| `src/halloween/hw-art-delar.js` | Byggdelar till bilderna | `skugga`, `anim`, `oga`, `pumpa`, `ljus`, `fladdermus`, `spoke`, `glitter` | G (förlaga) |
| `src/halloween/hw-djur-katalog.js` | Pumpaäggen i butiken | inga, bara data | – |
| `src/halloween/hw-djur.js` | Lägger in de tio Halloweendjuren och ägget | `pumpaagg`, `djurKort`, `registreraHalloweenDjur` | Djur |
| `src/halloween/hw-djur-a.js` | Bilder av Halloweendjur 1–5 | `spokKropp`, `spokis`, `pumpaKropp`, `blad`, `pumpis`, `flOron`, `flVinge`, `d`, `fladdis`, `hjartSvans`, `runtaggar`, `grVinge`, `horn`, `gruffe`, `svOron`, `ora`, `morrhar`, `svNos`, `haxhatt`, `svartis` | Djur (förlaga) |
| `src/halloween/hw-djur-b.js` | Bilder av Halloweendjur 6–10 | `lindor`, `muOron`, `springa`, `losLinda`, `mumme`, `spBen`, `ben`, `sida`, `smaOgon`, `nat`, `fluff`, `spindis`, `revben`, `skOron`, `flackar`, `skNos`, `rosett`, `benSvans`, `skelli`, `ansiktsskiva`, `nabb`, `tofsar`, `fjader`, `ugVinge`, `ugFotter`, `uggli`, `bubblor`, `blank`, `slemmis` | Djur (förlaga) |
| `src/halloween/hw-djur-delar.js` | Byggdelar till Halloweendjuren | `golv`, `oga`, `mun`, `zzz`, `ansikte`, `krona`, `glod`, `glimtar`, `fot`, `stjarnaK`, `mane` | Djur (förlaga) |
| `src/halloween/hw-kostymer.js` | Halloweens kläder som varor | `kostym` | Mat (kläder) |
| `src/halloween/hw-art-kostymer.js` | Bilder av Halloweens kläder | `spegel`, `gladMin` | Mat (kläder) |
| `src/halloween/hw-avatarer.js` | Halloweenfigurer att köpa | `oMun`, `kattOga`, `spokeArt`, `pumpgubbeArt`, `fladdermusArt`, `haxkattArt`, `mumieArt`, `band`, `vampyrArt`, `registreraHalloweenAvatarer` | C (figuren) |
| `src/halloween/hw-art-hus.js` | Halloweens husskal | `lilaFonster`, `spokhusMarkup`, `pumpahusMarkup`, `lob`, `rund`, `skallehusMarkup`, `oga` | – (utsidan) |
| `src/halloween/hw-art-ute.js` | Halloweens trädgårdssaker | `lov`, `svamp` | – (utsidan) |
| `src/halloween/hw-butik.js` | Halloweenfliken i butiken | inga, bara data | – (butiken) |
| `src/hitta-ratt/hr-pokal.js` | Pokalernas nycklar och vem som leder | `arPokalNyckel`, `pokalNyckel`, `packIdFranNyckel`, `pokalNamn`, `minaPokaler`, `schackPokaler`, `rensaPokaler` | Mat |
| `src/hitta-ratt/hr-pokal-art.js` | Bilden av Kartmästarpokalen | `bandFarg`, `motivFor`, `markor`, `stjarna`, `kartmastareMarkup`, `esc`, `kartmastareSvg` | Mat (förlaga) |

# 2. Sakerna

Alla saker som kan stå i ett rum står i [INVENTERING-SAKER.md](INVENTERING-SAKER.md): mått, matta, vägg, liten sak, bord,
ljus, sittplats och om skissen redan har den.

# 3. Vad i resten av appen som läser eller skriver rummet

## 3.1 Måste fungera när 2D tas bort

| Var | Vad den gör med rummet | Att tänka på |
| --- | --- | --- |
| **Gården:** `src/varld-lada-verktyg.js` (`mountLadaVerktyg`, `rita`, `stang`, `visa`), kopplad i `src/varld-gard.js` | Flyttar gårdsdjur mellan huset, hagen och ladan genom **2D-rummets kontroller**: `listFarmDjur`, `placeraFarmDjur`, `farmBarnCap` från `mountRumScen` | Försvinner 2D-rummet slutar panelen i laggården fungera. De tre funktionerna måste finnas kvar någon annanstans (Djur eller Bort) |
| **Gården:** `src/data-farm.js` (`setAnimalPlacement`) | Den enda vägen som skriver `farm.placedAnimals` från appen. 2D-rummet, Mina djur och laggårdens panel går alla genom den | När 2D tas bort är laggårdens panel den som är kvar. Filen behålls |
| **Gården:** `src/gard-djur.js` | Ritar gårdsdjur vars plats är hage eller lada, och lånar `rum-promenad.js` | `placedAnimals` är sanningen. 3D läser den (`agdaDjur`) och får inte kopiera den. `rum-promenad.js` behålls |
| **Klasscentret:** `src/klasscenter/kc-rum-session.js`, `kc-rum-vy.js`, `kc-layout-plan.js` | Egen data (klassens layout), men samma kod: `rum-inredning.js`, `rum-promenad-golv.js` och CSS:en `.room-stage` / `.room-item` | Filerna och stilarna måste vara kvar |
| **Trädgården:** `src/varld-tradgard.js` | Lånar `sakVerktygHtml` och `kopplaVridTangenter`. Data i `garden`, inte rummet | `rum-promenad-golv.js` behålls |
| **Byn:** `src/class-projection-entries.js`, `class-projection.js`, `projection-sync.js`, `data-content.js` (`getStudentsWithLooks`) | Läser `room.paletteId` och `husLast` till klassens by | 3D skriver samma `paletteId` via `saveRoomAt`, som också uppdaterar byn |
| **Husen:** `src/varld-by-scen.js`, `varld-kompis.js`, `varld-grannby.js`, `pages-varld.js` | Husets färg ur `paletteId`, dörren leder till besöket | Adressen `#/elev/klasskamrat?id=` måste fungera |
| **Säsong:** `src/season-world.js`, `src/jul/jul-varld.js` (`julFyll`) | Letar upp `.room-window` och lägger in väder och julljus | Hittar inget i en 3D-scen. G (#1016) måste rita årstiden i fönstret själv |
| **Butiken:** `src/pages-shop.js`, `pages-shop-kopt.js`, `pages-shop-mystery.js` | `roomUpgradeLabel`, antal djur, texterna "Placera den i Mitt rum" och "gå in och byt rum via dörren eller rumslistan" | Texterna ska stämma med 3D: saken hamnar i lådan, djuret väntar i lådan |
| **Profilen:** `src/pages-elev.js`; menyn i `src/ui.js` | Knapparna "🛏️ Mitt rum" och "Hem" till `#/elev/rum` och `#/elev/hus` | Behåll adresserna |
| **Bråkresan:** `src/brakresan/drakpanel.js` | Samma drakpanel som i rummet | Behålls |
| **Hitta rätt:** `src/hitta-ratt/hr-data.js` | Anropar `invalideraLedare` när topplistan ändras | `hr-pokal-rum.js` kan inte tas bort helt |

## 3.2 Servern och reglerna

| Var | Vad den gör | Rör den `tre`? |
| --- | --- | --- |
| `functions/butik-kop.js` med `functions/butik/*` (kopia av `src/`) | Köp: `ownedItems`, `ownedCounts`, `coins`, `pets`, `roomAnimals`, `agdaDjur`, `farm`, `appleCount`. Patch med bara de fälten | Nej |
| `functions/brakresan-core.js`, `brakresan-avslut.js` | Drakens nivå och namn (`merge`) | Nej |
| `functions/hitta-ratt-core.js` | Ledarna i `hittaRattMeta/ledare` | Nej |
| Schackets funktioner | `schack.pokaler` | Nej |
| `src/klass-membership.js` (`defaultStudentData`) | `room: { placements: {} }`, bara när dokumentet saknas | Nej |
| `firestore.rules` | Eleven får skriva sitt eget dokument. Skydd för `matTugg`, `brakdrake`, `schack`, köpta figurer. `husLast` stänger för klasskamrater. Läraren får bara skriva läsresan och mynt | `tre` går igenom utan ny regel (provat i emulatorn) |

**Lärarsidan** visar inget rum. `getStudentsWithLooks` läser hela elevens dokument men tar bara färg, figur och lås.

## 3.3 Skript i `admin/`

| Skript | Vad det gör | Att tänka på |
| --- | --- | --- |
| `migrera-mynt-las-core.mjs` | Flyttar äldre djur till `roomAnimals` och `pets` | Ett äldre djur får samma nyckel som före (art-id) |
| `importera-elever-core.mjs` | Nya elever får `defaultStudentData` | Orört |
| `qa-*-seed.mjs` med `set(...)` utan `merge` | Skriver över hela testelever, även `tre` | Bara emulatorn |

## 3.4 Fällor för nästa del

1. `mountRumScen` skriver `placements` när en pokal är tappad och `pos` när djuren går. Kör aldrig 2D-scenen samtidigt som 3D.
2. `sparaMatTugga` tar bort rätten ur 2D:s `placements` vid sista tuggan. 3D använder `tugga` i `rum-andra.js`, som inte gör det.
3. `setPetStowed`, `setAnimalStowed` och `brakdrake.stowed` gäller bara 2D. 3D läser dem inte.
4. Lådan är fel tills `loadCollectionArt()` är klar. Vänta på den innan `ladan(...)` visas.
