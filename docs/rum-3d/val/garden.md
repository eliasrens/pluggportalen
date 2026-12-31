# Gården göms, och djuren sköts i 3D-rummet (#1027): val på vägen

**En konstant styr allt:** `GARDEN_SYNS` i `src/gard-syns.js`. Den är `false`: gården är gömd. Sätt den till `true` så fungerar gården som förut.

**Det blir ingen gård i 3D** (Elias 2027-01-01). Gården förblir gömd, och elevernas uppgifter ligger kvar.

Inget på gården raderas. Inga nya priser, inga nya sätt att tjäna mynt, och inget har ändrats på servern eller i Firestore-reglerna.

## Sådant eleven märker

| Val | Varför |
| --- | --- |
| Hästen, kon och grisen äter hö 🌾. Det är gratis och tar aldrig slut | Utan odling får nya elever ingen skörd. Höet följer samma regler som moroten: +25 trivsel en gång om dagen, sedan bara hjärtan. Gåvan och dagstaket är som förut |
| De tre djuren får bara hö, också när eleven har morötter eller klöver | Höet ger samma sak. Skörden ligger kvar orörd. Det blir ingen gård i 3D: den förblir gömd, och uppgifterna raderas inte |
| Magiska bär går att använda som förut: ett klick tar ett bär | De är det enda som kan minska skörden, och bara när eleven klickar. Gratis bär vore ett nytt sätt att få djuren att växa |
| Den som saknar bär ger Mysterymat | Bären kan bara växa i odlingsbädden på gården, inte på framsidan |
| Hunden, katten och de andra vanliga djuren bjuds på skörden som förut, och inget dras. Utan skörd finns ingen rad om mat | De behöver ingen mat. Klappa finns alltid |
| Fliken "Baksidan" i shoppen heter "Trädgård" 🌳 och har två underflikar: Bondgårdsdjur, och Trädgård & pynt | Den gamla texten handlade om gården |
| Gamla länkar till gården och laggården öppnar huset | Adressen byts ut. Bakåtknappen går till där eleven var |
| Öppnas en gammal länk när eleven redan står vid huset behövs ett extra tryck på bakåt | Webbläsaren har då huset två gånger i rad. Knappen fastnar inte |
| Trädgårdssaker som står på gården ligger som lediga i lådan på framsidan | Annars vore de inlåsta. Finns det ett exemplar som inte står någonstans används det först |
| En sak som eleven ställer ut på framsidan står kvar där | Eleven valde den platsen sist. Resten ligger kvar i gårdens uppgifter, som inte raderas |
| Grödorna står still och raderas inte | Uppdraget säger att `farm.gardenSlots` ska vara orörd |
| Lärarens text om fokusläget nämner inte gården | Den ska stämma med det eleven ser |

## Två delar av uppdraget sa olika saker

Acceptansen säger att skörden (`inventoryHarvest`) aldrig ändras. Punkt 5 säger att bären ska gå att använda som i dag, och då dras ett bär.
Issue-leaden bestämde: bären är det enda undantaget, och hästen, kon och grisen får bara hö.

## Vad som får ändras i datan

| Fält | När |
| --- | --- |
| `trivsel`, `lastFedAt` på djuret | Eleven ger hö |
| `lastGiftAt` på djuret | Eleven hämtar gåvan |
| `name` på djuret | Eleven döper det |
| `inventoryHarvest.crop_berries`, ett i taget | Eleven ger ett magiskt bär |
| `garden.placements` | Eleven ställer ut, flyttar eller tar bort en trädgårdssak |

Hagen och ladan (`placedAnimals`), grödorna, nivåerna och ladans utseende skrivs aldrig.

## Sådant som rör koden

| Val | Varför |
| --- | --- |
| Konstanten ligger i en egen fil utan importer | Bootgrafen växer med en enda fil, från 101 till 102. 19 test som räknar filerna har fått det nya talet |
| Adressen byts i `pages-varld.js`, inte i `app.js` | Då provas den av samma rigg som resorna i #1025 |
| Höet (`feedFarmAnimalHay` i `data-farm.js`) lånar en portion av djurets favoritgröda till `feedFarmAnimalIn` | Reglerna finns bara på ett ställe, och `farm-core.js` och serverns kopia är oförändrade |
| Servern säljer fortfarande frön och lador om någon anropar den direkt | Att stoppa det kräver ny serverkod. Shoppen visar dem inte, och ett köp vore inte förlorat |
| En testfil som slutar på `-pa` kör samma prov med gården påslagen | Båda lägena provas varje gång, vad konstanten än säger |

## Sökningen efter texter och vägar

Sökt i `src/` och `index.html` efter gården, laggård, hagen, ladan, odla, odling, skörd, baksidan, bondgård, frön, `elev/gard` och `elev/laggard`.
Kommentarer och övningarnas egna texter (Läsresan, matte, prov) är borträknade.

| Var | Med gården gömd |
| --- | --- |
| `varld-navskylt.js`: skylten "Till gården" | Skapas inte |
| `pages-varld.js`: titlarna, ut-knappen, felbeskedet | Nås inte: adressen byts mot huset först |
| `app.js`: adresserna `#/elev/gard` och `#/elev/laggard` | Finns kvar och leder till huset |
| `varld-tradgard.js`: knappen Verktyg och texterna på gården | Skapas inte |
| `pages-shop.js`: Baksidan, Odling, Uppgraderingar, Lada-typer | Fliken heter Trädgård. De tre underflikarna visas inte |
| `pages-shop-kopt.js`: häst, ko och gris | Raden om laggården är borta |
| `pages-shop-kopt.js`: frön, bäddar, lador | Visas inte: varorna säljs inte |
| `rum3d/djur-mat.js`, `rum3d/djur-gard.js`: "Skörda grödor …", "Odla fler …", "Förrådet är tomt …" | Borta, eller utbytta mot hö och Mysterymat |
| `teacher-class-lock.js`: "… huset, gården och rummet" | "… huset och rummet" |
| `varld-gard.js`, `varld-odling.js`, `varld-foder.js`, `varld-lada-*.js`, `varld-gard-djurplats.js`, `gard-djur.js`, `art-gard.js`, tomten i `jul-varld.js` | Laddas eller visas bara på gården |
| "Bondgårdsdjur" i shoppen | Kvar. Det är namnet på djuren |

## Visa gården igen

Stegen står i [RUM-3D.md](../../RUM-3D.md), "Visa gården igen".

## Test

`test/gard-vagar`, `gard-tradgard`, `gard-butik` och `gard-odling` körs i båda lägena, och det gör också #1025:s `varld-resor` och `varld-resor-rum`.
`gard-djur` provar den gömda gården. `rum3d-djur-klack`, `-server` och `-hela` provar maten med gården påslagen.
